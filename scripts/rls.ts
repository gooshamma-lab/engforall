/**
 * Supabase 보안 잠금: public 스키마의 모든 테이블에 RLS를 켠다. (배포 시 db:setup 이 자동으로 실행)
 *   pnpm db:rls
 */
import postgres from "postgres";
import { directDatabaseUrl, pgOptions } from "../src/db/connection";
import { enableRls } from "./lib/rls";

const url = directDatabaseUrl();
if (!url) throw new Error("DATABASE_URL is required");
const sql = postgres(url, pgOptions(url, 1));

enableRls(sql)
  .then(() => sql.end())
  .catch(async (e) => {
    console.error(e);
    await sql.end();
    process.exit(1);
  });
