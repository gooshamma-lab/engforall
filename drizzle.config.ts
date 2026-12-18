import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

// 로컬 개발: .env.local 의 DATABASE_URL 사용 (배포 환경에서는 환경 변수로 주입)
if (!process.env.DATABASE_URL && existsSync(".env.local")) process.loadEnvFile(".env.local");

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  // 마이그레이션은 Supabase direct(5432) 연결을 권장 — DIRECT_URL 이 있으면 우선 사용
  dbCredentials: { url: (process.env.DIRECT_URL || process.env.DATABASE_URL)! },
  casing: "snake_case",
});
