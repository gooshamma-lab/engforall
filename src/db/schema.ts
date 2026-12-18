import {
  pgTable,
  text,
  timestamp,
  boolean,
  integer,
  real,
  jsonb,
  primaryKey,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import type {
  QuestionContent,
  QuestionAnswer,
  QuestionExplanation,
  AiVerification,
  AnswerResponse,
  WorksheetSettings,
  ReportData,
  PassagePart,
  VocabEntry,
} from "@/lib/types";

const now = () => timestamp({ withTimezone: true }).notNull().defaultNow();

/* ───────────────────────── Better Auth tables ───────────────────────── */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  // username plugin
  username: text("username").unique(),
  displayUsername: text("display_username"),
  // app fields
  role: text("role").notNull().default("pending"), // pending | student | teacher | admin
  birthYear: integer("birth_year"),
  guardianConsent: boolean("guardian_consent").notNull().default(false),
  marketingConsent: boolean("marketing_consent").notNull().default(false),
  managed: boolean("managed").notNull().default(false), // 선생님이 만든 학생 계정
  points: integer("points").notNull().default(0),
  streak: integer("streak").notNull().default(0),
  bestStreak: integer("best_streak").notNull().default(0),
  lastActiveDate: text("last_active_date"), // YYYY-MM-DD (KST)
  disabled: boolean("disabled").notNull().default(false),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ───────────────────────── Organisation ───────────────────────── */

export const academies = pgTable("academies", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  joinCode: text("join_code").notNull().unique(), // 강사 초대 코드
  studentPrefix: text("student_prefix").notNull().unique(), // 학생 아이디 접두어
  logoUrl: text("logo_url"),
  isSolo: boolean("is_solo").notNull().default(false), // 과외 선생님 1인 학원
  ownerId: text("owner_id")
    .notNull()
    .references(() => user.id),
  plan: text("plan").notNull().default("beta"),
  allowSelfStudy: boolean("allow_self_study").notNull().default(true),
  status: text("status").notNull().default("active"), // active | suspended
  createdAt: now(),
});

export const academyMembers = pgTable(
  "academy_members",
  {
    id: text("id").primaryKey(),
    academyId: text("academy_id")
      .notNull()
      .references(() => academies.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: text("role").notNull(), // owner | teacher | student
    status: text("status").notNull().default("active"),
    createdAt: now(),
  },
  (t) => [uniqueIndex("academy_member_uq").on(t.academyId, t.userId), index("academy_member_user").on(t.userId)],
);

export const classes = pgTable(
  "classes",
  {
    id: text("id").primaryKey(),
    academyId: text("academy_id")
      .notNull()
      .references(() => academies.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    grade: text("grade"),
    description: text("description"),
    /** 학생이 직접 가입해 반에 들어올 때 쓰는 코드 */
    joinCode: text("join_code").unique(),
    archived: boolean("archived").notNull().default(false),
    createdBy: text("created_by").references(() => user.id),
    createdAt: now(),
  },
  (t) => [index("classes_academy").on(t.academyId)],
);

export const classTeachers = pgTable(
  "class_teachers",
  {
    classId: text("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.classId, t.userId] })],
);

export const classStudents = pgTable(
  "class_students",
  {
    classId: text("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    studentId: text("student_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    joinedAt: now(),
  },
  (t) => [primaryKey({ columns: [t.classId, t.studentId] }), index("class_students_student").on(t.studentId)],
);

/* ───────────────────────── Curriculum ───────────────────────── */

export const textbooks = pgTable("textbooks", {
  id: text("id").primaryKey(),
  publisher: text("publisher").notNull(),
  title: text("title").notNull(),
  grade: text("grade").notNull(), // 중1..고3
  subject: text("subject").notNull().default("영어"),
  year: integer("year"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: now(),
});

export const textbookUnits = pgTable(
  "textbook_units",
  {
    id: text("id").primaryKey(),
    textbookId: text("textbook_id")
      .notNull()
      .references(() => textbooks.id, { onDelete: "cascade" }),
    order: integer("order").notNull(),
    title: text("title").notNull(),
  },
  (t) => [index("units_textbook").on(t.textbookId)],
);

export const grammarPoints = pgTable("grammar_points", {
  id: text("id").primaryKey(),
  parentId: text("parent_id"),
  name: text("name").notNull(),
  order: integer("order").notNull().default(0),
  level: text("level").notNull().default("공통"), // 중등 | 고등 | 공통
});

/* ───────────────────────── Content ───────────────────────── */

export const passages = pgTable(
  "passages",
  {
    id: text("id").primaryKey(),
    scope: text("scope").notNull().default("public"), // public | academy
    academyId: text("academy_id").references(() => academies.id, { onDelete: "cascade" }),
    createdBy: text("created_by").references(() => user.id),
    title: text("title"),
    body: text("body").notNull(), // markup
    parts: jsonb("parts").$type<PassagePart[]>(),
    translation: text("translation"),
    vocab: jsonb("vocab").$type<VocabEntry[]>(),
    source: text("source").notNull().default("seed"), // seed | ai | teacher | admin | textbook
    sourceNote: text("source_note"),
    textbookUnitId: text("textbook_unit_id").references(() => textbookUnits.id, { onDelete: "set null" }),
    grade: text("grade"),
    wordCount: integer("word_count"),
    status: text("status").notNull().default("approved"),
    createdAt: now(),
  },
  (t) => [index("passages_unit").on(t.textbookUnitId), index("passages_academy").on(t.academyId)],
);

export const questions = pgTable(
  "questions",
  {
    id: text("id").primaryKey(),
    passageId: text("passage_id").references(() => passages.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    format: text("format").notNull(), // mcq | short | essay
    category: text("category").notNull().default("mock"), // mock | naesin | grammar | vocab
    difficulty: integer("difficulty").notNull().default(3), // 1..5
    grade: text("grade"),
    content: jsonb("content").$type<QuestionContent>().notNull(),
    answer: jsonb("answer").$type<QuestionAnswer>().notNull(),
    explanation: jsonb("explanation").$type<QuestionExplanation>(),
    grammarPointId: text("grammar_point_id").references(() => grammarPoints.id, { onDelete: "set null" }),
    textbookUnitId: text("textbook_unit_id").references(() => textbookUnits.id, { onDelete: "set null" }),
    tags: text("tags").array(),
    scope: text("scope").notNull().default("public"), // public | academy | private
    academyId: text("academy_id").references(() => academies.id, { onDelete: "cascade" }),
    createdBy: text("created_by").references(() => user.id),
    status: text("status").notNull().default("approved"), // draft | pending | approved | rejected
    source: text("source").notNull().default("seed"), // seed | ai | teacher | admin
    aiVerification: jsonb("ai_verification").$type<AiVerification>(),
    twinOfId: text("twin_of_id"),
    points: integer("points").notNull().default(2),
    hidden: boolean("hidden").notNull().default(false),
    attempts: integer("attempts").notNull().default(0),
    corrects: integer("corrects").notNull().default(0),
    createdAt: now(),
    updatedAt: now(),
  },
  (t) => [
    index("questions_type").on(t.type),
    index("questions_passage").on(t.passageId),
    index("questions_scope").on(t.scope, t.status),
    index("questions_academy").on(t.academyId),
    index("questions_unit").on(t.textbookUnitId),
    index("questions_grammar").on(t.grammarPointId),
  ],
);

/* ───────────────────────── Worksheets & assignments ───────────────────────── */

export const worksheets = pgTable(
  "worksheets",
  {
    id: text("id").primaryKey(),
    academyId: text("academy_id").references(() => academies.id, { onDelete: "cascade" }),
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id),
    title: text("title").notNull(),
    kind: text("kind").notNull().default("normal"), // normal | mock | clinic | vocab | practice
    settings: jsonb("settings").$type<WorksheetSettings>(),
    questionCount: integer("question_count").notNull().default(0),
    totalPoints: integer("total_points").notNull().default(0),
    archived: boolean("archived").notNull().default(false),
    createdAt: now(),
  },
  (t) => [index("worksheets_academy").on(t.academyId), index("worksheets_creator").on(t.createdBy)],
);

export const worksheetItems = pgTable(
  "worksheet_items",
  {
    id: text("id").primaryKey(),
    worksheetId: text("worksheet_id")
      .notNull()
      .references(() => worksheets.id, { onDelete: "cascade" }),
    questionId: text("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    order: integer("order").notNull(),
    points: integer("points").notNull().default(2),
  },
  (t) => [index("ws_items_ws").on(t.worksheetId)],
);

export const assignments = pgTable(
  "assignments",
  {
    id: text("id").primaryKey(),
    academyId: text("academy_id")
      .notNull()
      .references(() => academies.id, { onDelete: "cascade" }),
    worksheetId: text("worksheet_id")
      .notNull()
      .references(() => worksheets.id, { onDelete: "cascade" }),
    classId: text("class_id").references(() => classes.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    kind: text("kind").notNull().default("homework"), // homework | mock | clinic | vocab
    createdBy: text("created_by")
      .notNull()
      .references(() => user.id),
    dueAt: timestamp("due_at", { withTimezone: true }),
    timeLimitMin: integer("time_limit_min"),
    allowRetry: boolean("allow_retry").notNull().default(true),
    mode: text("mode").notNull().default("both"), // online | paper | both
    status: text("status").notNull().default("active"), // active | closed
    createdAt: now(),
  },
  (t) => [index("assignments_class").on(t.classId), index("assignments_academy").on(t.academyId)],
);

export const assignmentTargets = pgTable(
  "assignment_targets",
  {
    assignmentId: text("assignment_id")
      .notNull()
      .references(() => assignments.id, { onDelete: "cascade" }),
    studentId: text("student_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.assignmentId, t.studentId] }), index("targets_student").on(t.studentId)],
);

export const submissions = pgTable(
  "submissions",
  {
    id: text("id").primaryKey(),
    assignmentId: text("assignment_id").references(() => assignments.id, { onDelete: "cascade" }),
    worksheetId: text("worksheet_id")
      .notNull()
      .references(() => worksheets.id, { onDelete: "cascade" }),
    studentId: text("student_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    attemptNo: integer("attempt_no").notNull().default(1),
    retryOfId: text("retry_of_id"), // 오답 다시 풀기
    mode: text("mode").notNull().default("online"), // online | paper | teacher
    status: text("status").notNull().default("in_progress"), // in_progress | submitted | graded
    startedAt: now(),
    deadlineAt: timestamp("deadline_at", { withTimezone: true }),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    score: real("score"),
    maxScore: real("max_score"),
    correctCount: integer("correct_count"),
    totalCount: integer("total_count"),
    pendingCount: integer("pending_count").notNull().default(0),
    late: boolean("late").notNull().default(false),
  },
  (t) => [
    index("subs_assignment").on(t.assignmentId),
    index("subs_student").on(t.studentId),
  ],
);

export const answers = pgTable(
  "answers",
  {
    id: text("id").primaryKey(),
    submissionId: text("submission_id")
      .notNull()
      .references(() => submissions.id, { onDelete: "cascade" }),
    questionId: text("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    response: jsonb("response").$type<AnswerResponse>(),
    isCorrect: boolean("is_correct"), // null = 채점 대기
    score: real("score"),
    maxScore: real("max_score").notNull().default(2),
    aiScore: real("ai_score"),
    aiFeedback: text("ai_feedback"),
    gradedBy: text("graded_by"), // auto | ai | teacher
    confirmed: boolean("confirmed").notNull().default(false),
    flagged: boolean("flagged").notNull().default(false),
    updatedAt: now(),
  },
  (t) => [uniqueIndex("answers_uq").on(t.submissionId, t.questionId), index("answers_question").on(t.questionId)],
);

/* ───────────────────────── Vocabulary ───────────────────────── */

export const wordLists = pgTable("word_lists", {
  id: text("id").primaryKey(),
  scope: text("scope").notNull().default("public"),
  academyId: text("academy_id").references(() => academies.id, { onDelete: "cascade" }),
  createdBy: text("created_by").references(() => user.id),
  title: text("title").notNull(),
  grade: text("grade"),
  textbookUnitId: text("textbook_unit_id").references(() => textbookUnits.id, { onDelete: "set null" }),
  passageId: text("passage_id").references(() => passages.id, { onDelete: "set null" }),
  createdAt: now(),
});

export const words = pgTable(
  "words",
  {
    id: text("id").primaryKey(),
    listId: text("list_id")
      .notNull()
      .references(() => wordLists.id, { onDelete: "cascade" }),
    word: text("word").notNull(),
    meaning: text("meaning").notNull(),
    pos: text("pos"),
    example: text("example"),
    order: integer("order").notNull().default(0),
  },
  (t) => [index("words_list").on(t.listId)],
);

/* ───────────────────────── Reports, activity, notifications ───────────────────────── */

export const reports = pgTable(
  "reports",
  {
    id: text("id").primaryKey(),
    studentId: text("student_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    academyId: text("academy_id").references(() => academies.id, { onDelete: "cascade" }),
    createdBy: text("created_by"), // null = 자동 생성
    periodStart: text("period_start").notNull(),
    periodEnd: text("period_end").notNull(),
    token: text("token").notNull().unique(),
    teacherComment: text("teacher_comment"),
    data: jsonb("data").$type<ReportData>().notNull(),
    createdAt: now(),
  },
  (t) => [index("reports_student").on(t.studentId)],
);

export const dailyActivity = pgTable(
  "daily_activity",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    date: text("date").notNull(),
    solved: integer("solved").notNull().default(0),
    correct: integer("correct").notNull().default(0),
    points: integer("points").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.date] })],
);

export const badges = pgTable(
  "badges",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    earnedAt: now(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.code] })],
);

export const notifications = pgTable(
  "notifications",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    title: text("title").notNull(),
    body: text("body"),
    link: text("link"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: now(),
  },
  (t) => [index("notifications_user").on(t.userId, t.readAt)],
);

export const pushSubscriptions = pgTable("push_subscriptions", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  createdAt: now(),
});

export const questionReports = pgTable("question_reports", {
  id: text("id").primaryKey(),
  questionId: text("question_id")
    .notNull()
    .references(() => questions.id, { onDelete: "cascade" }),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  reason: text("reason").notNull(),
  detail: text("detail"),
  status: text("status").notNull().default("open"), // open | resolved | dismissed
  createdAt: now(),
});

export const aiJobs = pgTable("ai_jobs", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
  kind: text("kind").notNull(), // generate | variant | twin | import | grade
  status: text("status").notNull().default("done"), // done | error
  input: jsonb("input"),
  resultCount: integer("result_count").notNull().default(0),
  error: text("error"),
  createdAt: now(),
});
