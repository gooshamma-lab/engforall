/** 서비스 이름·색상 등 브랜드 설정. 이름을 바꾸려면 이 파일만 고치면 된다. */
export const APP = {
  name: "EnQ",
  nameKo: "엔큐",
  fullName: "EnQ 영어 문제은행",
  tagline: "모의고사부터 내신까지, 영어 수업을 한 곳에서",
  description:
    "선생님은 클릭 몇 번으로 시험지를 만들어 반에 내주고, 학생은 폰으로 풀고, 채점과 분석은 자동으로. 중1~고3 영어 문제은행.",
  supportEmail: "support@example.com",
  /** 서비스 주소. 비워 두면 Vercel 운영 주소(https://프로젝트.vercel.app)를 자동으로 쓴다. */
  url:
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
};

/**
 * 약관·개인정보처리방침에 들어가는 운영자 정보.
 * 정식 서비스 전에 실제 정보로 바꿔 주세요. (사업자 등록 전이면 개인 운영자 이름·연락처)
 */
export const OPERATOR = {
  company: "[운영자 상호]",
  ceo: "[대표자 이름]",
  bizNo: "[사업자등록번호]",
  address: "[주소]",
  privacyOfficer: "[개인정보 보호책임자 이름]",
  email: APP.supportEmail,
  effectiveDate: "2027년 1월 1일",
};
