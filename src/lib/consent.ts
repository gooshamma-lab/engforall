/** 만 나이 계산 (출생연도만 받으므로 보수적으로: 올해 - 출생연도 - 1) */
export function minAgeFromBirthYear(birthYear: number, now = new Date()) {
  return now.getFullYear() - birthYear - 1;
}

/** 만 14세 미만일 가능성이 있으면 법정대리인 동의가 필요 */
export function needsGuardianConsent(birthYear: number | null | undefined, now = new Date()) {
  if (!birthYear) return false;
  return minAgeFromBirthYear(birthYear, now) < 14;
}
