/**
 * 기본 콘텐츠 시드: 문법 단원, 샘플 교재, 샘플 문제.
 *   pnpm db:seed
 * 여러 번 실행해도 안전하다 (id 기준 upsert — 시드 문제를 파일 내용으로 덮어쓴다).
 * 배포 때 자동으로 도는 pnpm db:setup 은 덮어쓰지 않고 없는 것만 넣는다.
 */
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema";
import { directDatabaseUrl, pgOptions } from "../src/db/connection";
import { seedContent } from "./lib/seed-content";

const url = directDatabaseUrl();
if (!url) throw new Error("DATABASE_URL is required");
const client = postgres(url, pgOptions(url, 1));
const db = drizzle(client, { schema, casing: "snake_case" });

seedContent(db)
  .then(() => client.end())
  .catch(async (e) => {
    console.error(e);
    await client.end();
    process.exit(1);
  });
