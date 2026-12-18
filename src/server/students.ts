import "server-only";
import { hashPassword } from "better-auth/crypto";
import { and, eq, like } from "drizzle-orm";
import { customAlphabet } from "nanoid";
import { db } from "@/db";
import { academyMembers, account, classStudents, user } from "@/db/schema";
import { newId } from "@/lib/ids";

export const genPassword = customAlphabet("23456789abcdefghjkmnpqrstuvwxyz", 6);

export type NewStudent = { name: string; loginId?: string; password?: string };
export type CreatedStudent = { name: string; username: string; password: string; existed?: boolean };

function normalizeLoginId(s: string) {
  return s
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "");
}

/** 선생님이 학생 계정을 만든다 (이메일 없이 아이디·비밀번호) */
export async function createManagedStudents(opts: {
  academyId: string;
  prefix: string;
  classId?: string;
  students: NewStudent[];
}): Promise<{ created: CreatedStudent[]; errors: string[] }> {
  const created: CreatedStudent[] = [];
  const errors: string[] = [];
  // 다음 자동 번호
  const existing = await db
    .select({ username: user.username })
    .from(user)
    .where(like(user.username, `${opts.prefix}.%`));
  const taken = new Set(existing.map((e) => e.username));
  let seq = 1;
  const nextAuto = () => {
    while (taken.has(`${opts.prefix}.s${String(seq).padStart(3, "0")}`)) seq++;
    return `s${String(seq++).padStart(3, "0")}`;
  };

  for (const s of opts.students) {
    const name = s.name.trim().slice(0, 30);
    if (!name) continue;
    const local = s.loginId ? normalizeLoginId(s.loginId) : nextAuto();
    if (!local || local.length < 2) {
      errors.push(`${name}: 아이디는 영문·숫자 2자 이상이어야 해요.`);
      continue;
    }
    const username = `${opts.prefix}.${local}`;
    if (taken.has(username)) {
      errors.push(`${name}: 아이디 '${username}'는 이미 사용 중이에요.`);
      continue;
    }
    taken.add(username);
    const password = s.password && s.password.length >= 4 ? s.password : genPassword();
    const id = newId();
    await db.insert(user).values({
      id,
      name,
      email: `${username}@students.noemail.invalid`,
      emailVerified: true,
      username,
      displayUsername: username,
      role: "student",
      managed: true,
    });
    await db.insert(account).values({
      id: newId(),
      accountId: id,
      providerId: "credential",
      userId: id,
      password: await hashPassword(password),
    });
    await db.insert(academyMembers).values({ id: newId(), academyId: opts.academyId, userId: id, role: "student" });
    if (opts.classId) await db.insert(classStudents).values({ classId: opts.classId, studentId: id }).onConflictDoNothing();
    created.push({ name, username, password });
  }
  return { created, errors };
}

export async function resetStudentPassword(studentId: string) {
  const password = genPassword();
  const hashed = await hashPassword(password);
  const acc = await db.query.account.findFirst({ where: and(eq(account.userId, studentId), eq(account.providerId, "credential")) });
  if (acc) await db.update(account).set({ password: hashed, updatedAt: new Date() }).where(eq(account.id, acc.id));
  else await db.insert(account).values({ id: newId(), accountId: studentId, providerId: "credential", userId: studentId, password: hashed });
  return password;
}

/** "이름", "이름 아이디", "이름, 아이디, 비밀번호" 한 줄씩 */
export function parseStudentLines(text: string): NewStudent[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 200)
    .map((line) => {
      const parts = line.split(/[,\t]|\s{1,}/).map((p) => p.trim()).filter(Boolean);
      // 한글 이름에 공백이 있을 수 있으니: 영문/숫자 토큰은 아이디·비밀번호로 본다
      const nameParts: string[] = [];
      const rest: string[] = [];
      for (const p of parts) (/^[A-Za-z0-9_.-]+$/.test(p) && nameParts.length ? rest : nameParts).push(p);
      return { name: nameParts.join(" "), loginId: rest[0], password: rest[1] };
    });
}
