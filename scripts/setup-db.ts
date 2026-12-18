/**
 * 배포용 DB 준비: 스키마 마이그레이션 → 기본 콘텐츠(없는 것만) → RLS 잠금.
 *   pnpm db:setup
 *
 * Vercel 운영(Production) 빌드에서 자동으로 실행된다 (vercel.json buildCommand).
 * 여러 번 실행해도 안전하다. 미리보기(Preview) 빌드에서는 운영 DB를 건드리지 않도록 건너뛴다.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import * as schema from "../src/db/schema";
import { directDatabaseUrl, pgOptions } from "../src/db/connection";
import { seedContent } from "./lib/seed-content";
import { enableRls } from "./lib/rls";

const MIGRATIONS = "drizzle";

if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
  console.log(`▷ db:setup 건너뜀 (VERCEL_ENV=${process.env.VERCEL_ENV}) — 운영 배포에서만 DB를 바꿉니다.`);
  process.exit(0);
}

const url = directDatabaseUrl();
if (!url) {
  console.error("✖ DATABASE_URL 환경 변수가 없어요. Vercel 프로젝트 Settings → Environment Variables에 Supabase 연결 주소를 넣어 주세요.");
  process.exit(1);
}
const sql = postgres(url, { ...pgOptions(url, 1), onnotice: () => {} });
const db = drizzle(sql, { schema, casing: "snake_case" });

/**
 * 마이그레이션 도입 전에 db:push 로 만든 DB라면, 첫 마이그레이션(전체 스키마)은 이미 반영된 것으로 기록한다.
 * (그러지 않으면 CREATE TABLE 이 "이미 있음" 오류로 실패한다)
 */
async function baselineIfPushed() {
  const [{ pushed }] = await sql<{ pushed: boolean }[]>`select to_regclass('public.academies') is not null as pushed`;
  if (!pushed) return;
  await sql`create schema if not exists drizzle`;
  await sql`create table if not exists drizzle.__drizzle_migrations (id serial primary key, hash text not null, created_at bigint)`;
  const [{ n }] = await sql<{ n: number }[]>`select count(*)::int as n from drizzle.__drizzle_migrations`;
  if (n > 0) return;
  const journal = JSON.parse(readFileSync(`${MIGRATIONS}/meta/_journal.json`, "utf8")) as { entries: { tag: string; when: number }[] };
  const first = journal.entries[0];
  const hash = createHash("sha256").update(readFileSync(`${MIGRATIONS}/${first.tag}.sql`, "utf8")).digest("hex");
  await sql`insert into drizzle.__drizzle_migrations (hash, created_at) values (${hash}, ${first.when})`;
  console.log(`▷ 기존 스키마를 ${first.tag} 로 기록했어요.`);
}

async function main() {
  const t0 = Date.now();
  console.log("▶ 스키마 마이그레이션");
  await baselineIfPushed();
  await migrate(db, { migrationsFolder: MIGRATIONS });
  console.log("▶ 기본 콘텐츠 (없는 것만 추가)");
  await seedContent(db, { keepExisting: true });
  console.log("▶ 보안 잠금 (RLS)");
  await enableRls(sql);
  console.log(`✔ DB 준비 완료 (${((Date.now() - t0) / 1000).toFixed(1)}초)`);
  await sql.end();
}

main().catch(async (e) => {
  console.error("✖ DB 준비 실패:", e instanceof Error ? e.message : e);
  console.error("  연결 주소(DATABASE_URL / DIRECT_URL)와 비밀번호를 확인해 주세요. 비밀번호에 특수문자가 있으면 주소에서 오류가 날 수 있어요.");
  await sql.end();
  process.exit(1);
});
