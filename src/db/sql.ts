import { getTableName, sql, type Column } from "drizzle-orm";

/**
 * "table"."column" 형태로 완전히 한정한 열 이름.
 * 상관 서브쿼리 안에서 바깥 테이블 열을 가리킬 때 쓴다.
 * (drizzle은 단일 테이블 select에서 열 이름을 한정하지 않아, 서브쿼리 안의 같은 이름 열로 잘못 해석될 수 있다)
 */
export function outer(col: Column) {
  return sql.raw(`"${getTableName(col.table)}"."${col.name}"`);
}
