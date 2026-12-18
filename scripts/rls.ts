/**
 * Supabase 보안 잠금: public 스키마의 모든 테이블에 RLS(행 수준 보안)를 켠다.
 *   pnpm db:rls
 *
 * 이 앱은 Supabase의 자동 REST API(anon 키)를 쓰지 않고 DB에 직접 접속한다.
 * RLS를 켜고 정책을 만들지 않으면 REST API로는 아무 행도 읽고 쓸 수 없고,
 * 테이블 소유자(postgres)로 접속하는 앱은 그대로 동작한다.
 * db:push 로 새 테이블이 생기면 다시 실행하세요. 여러 번 실행해도 안전하다.
 */
import postgres from "postgres";

const url = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");
const sql = postgres(url, { prepare: false, max: 1 });

async function main() {
  const tables = await sql<{ tablename: string }[]>`select tablename from pg_tables where schemaname = 'public'`;
  for (const t of tables) await sql.unsafe(`alter table public."${t.tablename.replace(/"/g, '""')}" enable row level security`);
  console.log(`✔ RLS on: ${tables.length} tables`);
  await sql.end();
}

main().catch(async (e) => {
  console.error(e);
  await sql.end();
  process.exit(1);
});
