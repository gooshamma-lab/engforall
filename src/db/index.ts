import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { appDatabaseUrl, pgOptions } from "./connection";

const globalForDb = globalThis as unknown as { pgClient?: ReturnType<typeof postgres> };

function createClient() {
  const url = appDatabaseUrl();
  if (!url) throw new Error("DATABASE_URL 환경 변수가 없습니다. .env.example을 참고하세요.");
  return postgres(url, pgOptions(url, process.env.NODE_ENV === "production" ? 5 : 10));
}

const client = globalForDb.pgClient ?? createClient();
if (process.env.NODE_ENV !== "production") globalForDb.pgClient = client;

export const db = drizzle(client, { schema, casing: "snake_case" });
export type DB = typeof db;
export { schema };
