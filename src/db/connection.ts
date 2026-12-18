import type { Options } from "postgres";

/** 배포 DB 주소: Supabase Transaction pooler(6543) — 앱 실행용 */
export function appDatabaseUrl() {
  return process.env.DATABASE_URL;
}

/** 스키마 반영·시드용 주소: Session pooler(5432)가 있으면 그것, 없으면 앱 주소 */
export function directDatabaseUrl() {
  return process.env.DIRECT_URL || process.env.DATABASE_URL;
}

/**
 * postgres.js 연결 옵션 (앱·스크립트 공용).
 * - prepare: false — Supabase 커넥션 풀러(트랜잭션 모드)는 prepared statement를 지원하지 않는다.
 * - 로컬이 아닌 DB는 TLS로 접속한다 (주소에 sslmode가 있으면 그 값을 따른다).
 */
export function pgOptions(url: string, max: number): Options<Record<string, never>> {
  const local = /@(localhost|127\.0\.0\.1|\[::1\])(:\d+)?\//.test(url);
  const hasSslMode = /[?&]sslmode=/.test(url);
  return {
    prepare: false,
    max,
    // 오래 쉬는 연결은 풀러·네트워크에서 끊길 수 있어 미리 닫는다 (끊긴 연결로 첫 요청이 실패하는 것 방지)
    idle_timeout: 20,
    max_lifetime: 60 * 30,
    ...(local || hasSslMode ? {} : { ssl: "require" as const }),
  };
}
