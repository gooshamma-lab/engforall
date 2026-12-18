import type { Metadata } from "next";
import Link from "next/link";
import { getStudentContext } from "@/lib/session";
import { fmtDate, relativeDue } from "@/lib/dates";
import { myAssignments, type MyAssignment } from "@/server/student-data";
import { Badge, Card, EmptyState } from "@/components/ui";

export const metadata: Metadata = { title: "숙제" };

function Row({ a }: { a: MyAssignment }) {
  const due = relativeDue(a.dueAt);
  const href = a.state === "done" || a.state === "pending" ? `/s/results/${a.firstSubmissionId}` : `/s/assignments/${a.id}`;
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 px-5 py-4 hover:bg-slate-50">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate font-semibold text-slate-900">{a.title}</span>
            {a.kind === "mock" ? <Badge tone="navy">모의고사</Badge> : a.kind === "clinic" ? <Badge tone="amber">클리닉</Badge> : null}
            {a.state === "doing" ? <Badge tone="blue">푸는 중</Badge> : null}
            {a.late ? <Badge tone="amber">지각</Badge> : null}
          </div>
          <div className="mt-0.5 text-sm text-slate-500">
            {a.className ? `${a.className} · ` : ""}
            {a.questionCount}문항 ·{" "}
            {a.state === "done" || a.state === "pending" ? (
              `${fmtDate(a.createdAt)} 출제`
            ) : (
              <span className={due.tone === "danger" ? "text-red-600" : due.tone === "warn" ? "text-amber-600" : ""}>
                {a.dueAt ? `${fmtDate(a.dueAt, true)}까지 (${due.label})` : "마감 없음"}
              </span>
            )}
          </div>
        </div>
        {a.state === "done" ? (
          <span className="text-sm tabular-nums">
            <b className="text-slate-900">{a.score}</b>
            <span className="text-slate-400">/{a.maxScore}</span>
          </span>
        ) : a.state === "pending" ? (
          <Badge tone="violet">채점 중</Badge>
        ) : (
          <span className="text-slate-300">›</span>
        )}
      </Link>
    </li>
  );
}

export default async function MyAssignmentsPage() {
  const ctx = await getStudentContext();
  const list = await myAssignments(ctx.user.id, 200);
  const todo = list.filter((a) => (a.state === "todo" || a.state === "doing") && !a.closed);
  const missed = list.filter((a) => (a.state === "todo" || a.state === "doing") && a.closed);
  const done = list.filter((a) => a.state === "done" || a.state === "pending");
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900 md:text-2xl">숙제</h1>
      <Card>
        <div className="border-b border-slate-100 px-5 py-3 text-sm font-bold text-slate-700">해야 할 숙제 {todo.length}</div>
        {todo.length ? <ul className="divide-y divide-slate-100">{todo.map((a) => <Row key={a.id} a={a} />)}</ul> : <EmptyState icon="🎉" title="밀린 숙제가 없어요" />}
      </Card>
      {missed.length ? (
        <Card>
          <div className="border-b border-slate-100 px-5 py-3 text-sm font-bold text-slate-700">마감된 숙제 {missed.length}</div>
          <ul className="divide-y divide-slate-100">{missed.map((a) => <Row key={a.id} a={a} />)}</ul>
        </Card>
      ) : null}
      <Card>
        <div className="border-b border-slate-100 px-5 py-3 text-sm font-bold text-slate-700">제출한 숙제 {done.length}</div>
        {done.length ? <ul className="divide-y divide-slate-100">{done.map((a) => <Row key={a.id} a={a} />)}</ul> : <p className="px-5 py-8 text-center text-sm text-slate-400">아직 없어요.</p>}
      </Card>
    </div>
  );
}
