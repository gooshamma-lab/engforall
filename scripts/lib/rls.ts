import type { Sql } from "postgres";

/**
 * public 스키마의 모든 테이블에 RLS(행 수준 보안)를 켠다.
 * 이 앱은 Supabase의 자동 REST API(anon 키)를 쓰지 않고 DB에 직접 접속한다.
 * 정책 없이 RLS만 켜 두면 REST API로는 아무 행도 읽고 쓸 수 없고,
 * 테이블 소유자(postgres)로 접속하는 앱은 그대로 동작한다.
 */
export async function enableRls(sql: Sql) {
  const tables = await sql<{ tablename: string }[]>`select tablename from pg_tables where schemaname = 'public' and not rowsecurity`;
  for (const t of tables) await sql.unsafe(`alter table public."${t.tablename.replace(/"/g, '""')}" enable row level security`);
  console.log(`✔ RLS: ${tables.length} table(s) newly locked`);
}
