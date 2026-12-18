import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { username } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { sendEmail } from "@/lib/email";
import { APP } from "@/lib/config";

function adminEmails() {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

/** 소셜 로그인은 환경 변수가 있을 때만 켠다 */
function socialProviders() {
  const p: Record<string, unknown> = {};
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    p.google = {
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      prompt: "select_account",
    };
  }
  if (process.env.KAKAO_CLIENT_ID && process.env.KAKAO_CLIENT_SECRET) {
    const withEmail = process.env.KAKAO_EMAIL_SCOPE === "true";
    p.kakao = {
      clientId: process.env.KAKAO_CLIENT_ID,
      clientSecret: process.env.KAKAO_CLIENT_SECRET,
      // 이메일 동의항목은 비즈 앱 전환이 필요하므로 기본은 닉네임·프로필만 받는다.
      disableDefaultScope: !withEmail,
      scope: withEmail ? [] : ["profile_nickname", "profile_image"],
      mapProfileToUser: (profile: { id: number | string; kakao_account?: { email?: string } }) => {
        const email = profile.kakao_account?.email;
        return email ? {} : { email: `kakao_${profile.id}@users.noemail.invalid`, emailVerified: false };
      },
    };
  }
  if (process.env.NAVER_CLIENT_ID && process.env.NAVER_CLIENT_SECRET) {
    p.naver = {
      clientId: process.env.NAVER_CLIENT_ID,
      clientSecret: process.env.NAVER_CLIENT_SECRET,
    };
  }
  return p;
}

export const enabledSocialProviders = Object.keys(socialProviders());

export const auth = betterAuth({
  appName: APP.name,
  baseURL: process.env.BETTER_AUTH_URL || APP.url,
  // Vercel 미리보기 주소에서도 로그인할 수 있게
  trustedOrigins: [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL].filter(Boolean).map((h) => `https://${h}`),
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    requireEmailVerification: false,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: `[${APP.name}] 비밀번호 재설정`,
        html: `<p>${user.name}님, 아래 링크에서 비밀번호를 다시 설정하세요. (1시간 동안 유효)</p><p><a href="${url}">${url}</a></p>`,
      });
    },
  },
  socialProviders: socialProviders() as never,
  account: {
    accountLinking: { enabled: true, trustedProviders: ["google", "kakao", "naver"] },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
    cookieCache: { enabled: true, maxAge: 60 * 5 },
  },
  user: {
    additionalFields: {
      role: { type: "string", defaultValue: "pending", input: false },
      birthYear: { type: "number", required: false, input: true },
      guardianConsent: { type: "boolean", defaultValue: false, input: true },
      marketingConsent: { type: "boolean", defaultValue: false, input: true },
      managed: { type: "boolean", defaultValue: false, input: false },
      disabled: { type: "boolean", defaultValue: false, input: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (u) => {
          const email = String(u.email ?? "").toLowerCase();
          if (adminEmails().includes(email)) return { data: { ...u, role: "admin" } };
          return { data: u };
        },
      },
    },
    session: {
      create: {
        before: async (s) => {
          // 정지된 계정은 로그인 불가
          const row = await db.query.user.findFirst({
            where: (t, { eq }) => eq(t.id, s.userId),
            columns: { disabled: true },
          });
          if (row?.disabled) return false;
          return { data: s };
        },
      },
    },
  },
  plugins: [
    username({
      minUsernameLength: 3,
      maxUsernameLength: 40,
      usernameValidator: (name) => /^[a-zA-Z0-9_.-]+$/.test(name),
    }),
    nextCookies(),
  ],
});

export type Session = typeof auth.$Infer.Session;
