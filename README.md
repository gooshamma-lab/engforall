# EnQ 영어 문제은행 (가칭 · 엔큐)

모의고사부터 내신까지 대비하는 영어 문제은행 + 학원 관리 서비스입니다.
선생님은 문제를 골라(또는 AI로 만들어) 시험지를 만들고 반에 숙제로 내주고, 학생은 폰으로 풀고, 채점·분석·학부모 리포트는 자동으로 나옵니다.

> 서비스 이름·색은 `src/lib/config.ts` 한 곳에서 바꿀 수 있어요.

## 주요 기능

| 대상 | 기능 |
| --- | --- |
| 선생님 | 오늘 할 일 홈, 반·학생 관리(학생 아이디 일괄 발급), 문제은행 검색·담기, 시험지 자동 구성·문제 교체, 실전 모의고사(18~45번 28문항·63점), 2단 PDF 인쇄(시험지/빠른 정답/해설지), 숙제(마감·제한 시간·재응시), 서술형 AI 1차 채점 → 선생님 확정, 오답 클리닉(쌍둥이 문제 자동 출제·오답 PDF), 학부모 리포트(로그인 없는 링크, 매달 자동), 단어장·단어 시험 |
| 문제 만들기 | AI 새 문제 / 내 지문으로 변형 / 교과서 단원 선택 출제, AI 쌍둥이 문제, 웹 에디터 직접 등록, 시험지 붙여넣기·PDF·HWP(X) 가져오기 |
| 학생 | 숙제 풀기(형광펜·선택지 지우기·표시·OMR), 결과·해설·단어 뜻 보기, 오답노트, 자습(약점 유형 집중), 단어장 플래시카드, 연속 학습일·포인트 |
| 운영자 | 문제 검수·신고 처리, AI 대량 생성, 교과서·단원·본문 등록, 회원·학원 관리, 이용 통계 |
| 공통 | 이메일·카카오·네이버·구글 로그인, 앱 내 알림·휴대폰 푸시(PWA)·이메일, 모바일 웹 + 홈 화면 설치 |

기술: Next.js 16(App Router) · React 19 · Tailwind CSS 4 · Drizzle ORM + PostgreSQL · Better Auth · Google Gemini(무료 등급) · Vercel Schedules

---

## 배포하기 (Vercel + Supabase, 무료) — 내 컴퓨터에서 명령어를 칠 필요 없어요

순서: **Supabase에서 DB 만들기 → Vercel에서 이 저장소 가져오기(환경 변수 입력) → Deploy → 운영자 이메일로 가입**

DB 표 만들기·기본 문제 102개 넣기·보안 설정은 **Vercel이 배포할 때마다 자동으로** 합니다(`vercel.json`의 `pnpm db:setup && pnpm build`).

### 1. Supabase — 데이터베이스

1. [supabase.com](https://supabase.com) 가입 → **New project**.
   - **Region: Northeast Asia (Seoul)**
   - **Database Password**: 비밀번호에 `@ # / ? %` 같은 특수문자가 있으면 주소가 깨져요. **영문 대소문자+숫자로만 길게** 만들고 따로 적어 두세요.
2. 프로젝트가 만들어지면 상단 **Connect** 버튼을 누릅니다. 주소 두 개를 복사해요. 주소 안의 `[YOUR-PASSWORD]`는 1번에서 만든 비밀번호로 바꿉니다.
   - **Transaction pooler** (끝이 `:6543/postgres`) → `DATABASE_URL`
   - **Session pooler** (끝이 `:5432/postgres`) → `DIRECT_URL`

   > "Direct connection" 주소는 IPv6 전용이라 Vercel에서 연결이 안 될 수 있어요. 꼭 **pooler** 두 개를 쓰세요.

> Supabase 무료 플랜은 DB 500MB이고, **7일 동안 요청이 없으면 프로젝트가 일시 정지**돼요(대시보드에서 다시 켤 수 있음). 정식 운영 전에는 유료 플랜을 고려하세요.

### 2. Vercel — 앱

1. [vercel.com](https://vercel.com)에 GitHub 계정으로 가입 → **Add New → Project** → 이 저장소 **Import** (Framework: Next.js 자동 인식, 다른 설정은 그대로).
2. 같은 화면의 **Environment Variables**에 아래 필수 항목을 넣습니다.

| 변수 | 필수 | 설명 |
| --- | --- | --- |
| `DATABASE_URL` | ✅ | Supabase **Transaction pooler** 주소 (6543) |
| `DIRECT_URL` | ✅ | Supabase **Session pooler** 주소 (5432) — 배포 때 DB 표 만들기에 씀 |
| `BETTER_AUTH_SECRET` | ✅ | 32자 이상 임의 문자열 (`openssl rand -base64 32`) |
| `CRON_SECRET` | ✅ | 16자 이상 임의 문자열 (예약 작업 인증) |
| `ADMIN_EMAILS` | ✅ | 운영자로 쓸 내 이메일 (쉼표로 여러 개) |
| `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL` | 도메인 연결 시 | 비워 두면 Vercel 운영 주소(`https://프로젝트이름.vercel.app` 또는 연결한 도메인)를 자동으로 씁니다 |
| `GEMINI_API_KEY` | AI 쓰려면 | [Google AI Studio](https://aistudio.google.com/apikey)에서 무료 발급 |
| `AI_DAILY_LIMIT` | | 학원당 하루 AI 작업 수 (기본 40) |
| `RESEND_API_KEY`, `EMAIL_FROM` | 메일 쓰려면 | [Resend](https://resend.com) 무료 플랜, 보내는 도메인 인증 필요 |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT_EMAIL` | 푸시 쓰려면 | `npx web-push generate-vapid-keys`로 생성 |
| `KAKAO_*`, `NAVER_*`, `GOOGLE_*` | 소셜 로그인 쓰려면 | 아래 4번 참고. 비워 두면 버튼이 숨겨져요 |

3. **Deploy**. 빌드 로그에 `✔ DB 준비 완료`가 보이면 DB 준비가 끝난 거예요(처음엔 2~4분).
4. 배포된 사이트에서 **`ADMIN_EMAILS`에 넣은 이메일로 회원가입**하면 운영자 권한이 붙습니다. 가입 후 화면의 "운영자 화면으로 가기"를 누르세요.
5. 환경 변수를 나중에 추가·변경했다면 **Deployments → 최근 배포 → Redeploy** 해야 반영돼요.

배포할 때 자동으로 일어나는 일 (`scripts/setup-db.ts`):
- `drizzle/` 폴더의 마이그레이션으로 DB 표를 만들거나 바꿉니다.
- 공개 문제·문법 단원·샘플 교재를 넣습니다. **이미 있는 건 건드리지 않아요** — 운영자가 고친 문제·검수 상태는 그대로 남습니다.
- 모든 테이블에 행 수준 보안(RLS)을 켜서 Supabase의 자동 REST API로는 데이터에 접근하지 못하게 막습니다. 앱은 DB에 직접 접속하므로 영향이 없어요.
- **운영(Production) 배포일 때만** 실행돼요. 미리보기(Preview) 배포는 DB를 건드리지 않습니다. 미리보기도 같은 DB를 쓰니, 운영과 나누려면 Preview용 `DATABASE_URL`을 따로 넣으세요.

`vercel.json`에 들어 있는 것:
- `regions: ["icn1"]` — 서버 함수를 서울에서 실행(Supabase 서울 DB와 가깝게)
- `schedules` — 매일 18시(KST) 마감 알림, 매달 1일 07시(KST) 학부모 리포트 자동 생성. Vercel이 `Authorization: Bearer $CRON_SECRET`을 붙여 호출합니다. Hobby 플랜은 실행 시각이 최대 15분 늦어질 수 있어요.

> ⚠️ **Vercel Hobby(무료) 플랜은 개인·비상업용**입니다. 무료 베타 기간에는 괜찮지만, 구독료를 받기 시작하면 Pro 플랜으로 바꿔야 해요.

### 3. 첫 설정 체크리스트

- [ ] `src/lib/config.ts`의 `OPERATOR`(상호·대표자·사업자번호·주소·개인정보 보호책임자)와 `APP.supportEmail`을 실제 정보로 바꾸기 — 이용약관·개인정보처리방침에 그대로 표시됩니다. GitHub에서 파일을 고쳐 저장(commit)하면 Vercel이 자동으로 다시 배포해요.
- [ ] `/legal/terms`, `/legal/privacy` 문구를 법률 검토 받기 (초안입니다)
- [ ] 운영자 화면(`/admin/content`)에서 교과서·단원·본문 등록
- [ ] 운영자 화면(`/admin/generate`)에서 AI로 공개 문제 늘리기 → 검수 후 공개

### 4. 소셜 로그인 (선택)

모든 콘솔에서 Redirect(Callback) URI를 `https://내-서비스-주소/api/auth/callback/{kakao|naver|google}` 형식으로 등록하세요.

- **카카오**: [Kakao Developers](https://developers.kakao.com) → 앱 만들기 → 카카오 로그인 활성화 → 동의항목(닉네임). REST API 키 = `KAKAO_CLIENT_ID`, 보안 → Client Secret = `KAKAO_CLIENT_SECRET`. 이메일 동의항목은 비즈 앱 심사 후 쓸 수 있어요. 심사 후 `KAKAO_EMAIL_SCOPE=true`.
- **네이버**: [네이버 개발자센터](https://developers.naver.com) → 애플리케이션 등록 → 네이버 로그인(이름·이메일).
- **구글**: [Google Cloud Console](https://console.cloud.google.com) → API 및 서비스 → OAuth 동의 화면 → 사용자 인증 정보 → OAuth 클라이언트 ID(웹 애플리케이션).

---

## 로컬에서 개발하기

필요한 것: Node.js 22, pnpm, PostgreSQL 16

```bash
pnpm install
```

```bash
cp .env.example .env.local
```

`.env.local`에서 `DATABASE_URL`(로컬 PostgreSQL 주소), `BETTER_AUTH_SECRET`, `CRON_SECRET`을 채운 뒤(서비스 주소는 비워 두면 `http://localhost:3000`):

```bash
pnpm db:setup
```

```bash
pnpm db:demo
```

```bash
pnpm dev
```

`db:setup`은 배포 때와 똑같이 표 만들기·공개 문제 넣기·RLS를 하고, `db:demo`는 데모 학원을 만듭니다. **`db:demo`는 운영 DB에서 실행하지 마세요.**

| 데모 계정 | 아이디 | 비밀번호 |
| --- | --- | --- |
| 선생님(원장) | teacher@demo.enq | demo1234! |
| 운영자 | admin@enq.local (또는 `ADMIN_EMAILS`의 첫 주소) | demo1234! |
| 학생 | demo.s001 ~ demo.s008 | 1234 |

**DB 구조(`src/db/schema.ts`)를 바꿨다면** 마이그레이션 파일을 만들어 함께 올리세요. 운영 DB에는 다음 배포 때 자동으로 반영됩니다.

```bash
pnpm db:generate
```

```bash
pnpm db:setup
```

검사:

```bash
pnpm typecheck && pnpm lint && pnpm test
```

---

## 꼭 알아 두세요

**저작권**
- 공개 문제은행(`db:seed`)의 지문은 모두 자체 창작이고, 전기문 속 인물은 가상 인물입니다.
- 교과서 본문은 출판사 저작물입니다. 운영자가 `/admin/content`에 등록하기 전에 **출판사 이용 허락을 받을 책임은 운영자에게 있어요.** 본문마다 "출처·라이선스 메모"를 남겨 두세요.
- 기출 원문은 학원 비공개 업로드(가져오기)로만 쓰도록 되어 있고, 공개 풀로 나가지 않습니다.

**AI (Google Gemini 무료 등급)**
- 무료 등급에서는 **입력한 내용이 Google의 제품 개선에 쓰일 수 있습니다.** 그래서 AI에는 지문·문제·학생 답안 텍스트만 보내고 학생 이름 같은 개인정보는 보내지 않도록 만들었어요. 개인정보처리방침에도 국외 이전·처리 위탁으로 적어 두었습니다.
- 무료 등급은 분당·일일 호출 수 제한이 있습니다. 제한에 걸리면 "잠시 후 다시" 안내가 나와요. 학원당 하루 작업 수는 `AI_DAILY_LIMIT`으로 조절합니다.
- AI가 만든 문제는 자동 검수(AI가 직접 풀어 보고 정답 대조) 후 **사람이 승인해야** 공개·사용됩니다.

**가져오기 (HWP)**
- PDF·HWPX·텍스트 붙여넣기는 실제 파일로 확인했습니다.
- **HWP(한글 97~2018 바이너리) 읽기는 실제 시험지 파일로 확인하지 못했어요.** 읽지 못하면 "한글에서 PDF로 저장하거나 내용을 복사해 붙여 넣어 달라"는 안내가 나옵니다.

---

## 폴더 구조

```
src/
  app/            화면 (t: 선생님, s: 학생, admin: 운영자, solve: 풀이, print: 인쇄, r: 학부모 리포트 링크)
  components/     공통 UI, 문제 렌더러(question/), 인쇄·리포트 조각
  db/             스키마(schema.ts), 시드 콘텐츠(seed/)
  lib/            채점·마크업·유형 정의·날짜 등 순수 함수 (테스트 대상)
  server/         서버 액션("use server")과 조회 함수, AI(ai/), 알림(notify.ts)
scripts/          setup-db.ts(배포 때 DB 준비), seed.ts, demo.ts, rls.ts
drizzle/          DB 마이그레이션 (pnpm db:generate 로 생성)
```

문제 지문 마크업: `<u>밑줄</u>`, `<u1>`~`<u5>`(번호 밑줄), `<b>굵게</b>`, `<blank>`, `<blankA>`~`<blankC>`, `<pos1>`~`<pos5>`(문장 삽입 위치), `<n1>`~`<n5>`(문장 번호). 빈 줄은 문단 나눔입니다.
