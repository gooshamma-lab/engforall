import type { Metadata } from "next";
import Link from "next/link";
import { getTeacherContext } from "@/lib/session";
import { searchBank } from "@/server/bank";
import { getGrammarTree, getTextbooksWithUnits } from "@/server/curriculum";
import { QUESTION_GROUPS, QUESTION_TYPES, DIFFICULTY_LABELS } from "@/lib/question-types";
import { GRADES } from "@/lib/types";
import { spList, spOne, qs, type SP } from "@/lib/search-params";
import { Card, EmptyState, Input, LinkButton, PageHeader, Select, buttonClass } from "@/components/ui";
import { QuestionCard } from "@/components/question/question-card";
import { QuestionMenu } from "@/components/question/question-menu";
import { aiAvailable } from "@/server/ai/provider";
import { AddAllButton, AddToCartButton, CartBar } from "@/components/cart";

// AI 생성·검수는 1~3분 걸릴 수 있다
export const maxDuration = 300;
export const metadata: Metadata = { title: "문제은행" };

export default async function BankPage({ searchParams }: PageProps<"/t/bank">) {
  const ctx = await getTeacherContext();
  const aiOn = aiAvailable();
  const sp = (await searchParams) as SP;
  const page = Math.max(1, Number(spOne(sp, "page") ?? 1));
  const filters = {
    category: spOne(sp, "category"),
    types: spList(sp, "type"),
    difficulties: spList(sp, "d").map(Number),
    grades: spList(sp, "grade"),
    unitIds: spList(sp, "unit"),
    grammarIds: spList(sp, "grammar"),
    source: (spOne(sp, "source") as "all" | "public" | "academy" | "mine") ?? "all",
    q: spOne(sp, "q"),
    status: (spOne(sp, "status") === "pending" ? "pending" : "approved") as "approved" | "pending",
  };
  const [{ rows, total }, textbooks, grammar] = await Promise.all([
    searchBank(ctx.academy.id, ctx.user.id, filters, page),
    getTextbooksWithUnits(),
    getGrammarTree(),
  ]);
  const ws = spOne(sp, "ws");
  const pages = Math.ceil(total / 20);

  return (
    <div className="pb-24">
      <PageHeader
        title="문제은행"
        desc={`조건으로 찾아 담은 뒤 시험지로 만드세요. 공용 문제 + 우리 학원 문제 ${total.toLocaleString()}개`}
        action={
          <>
            <LinkButton href="/t/worksheets/new" variant="outline">
              🧩 조건으로 자동 출제
            </LinkButton>
            <LinkButton href="/t/create" variant="soft">
              ✨ 문제 만들기
            </LinkButton>
          </>
        }
      />
      {spOne(sp, "saved") ? (
        <div className="mb-4 rounded-lg bg-green-50 px-4 py-3 text-sm text-green-800">문제를 저장했어요. 우리 학원 문제은행에서 바로 쓸 수 있어요.</div>
      ) : null}
      {ws ? (
        <div className="mb-4 rounded-lg bg-brand-50 px-4 py-3 text-sm text-brand-900">
          시험지에 추가할 문제를 담고 아래 <b>[시험지에 추가]</b>를 누르세요.{" "}
          <Link href={`/t/worksheets/${ws}`} className="font-semibold underline">
            시험지로 돌아가기
          </Link>
        </div>
      ) : null}
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <form className="space-y-4" method="get">
          {ws ? <input type="hidden" name="ws" value={ws} /> : null}
          <Card className="space-y-4 p-4">
            <Input name="q" defaultValue={filters.q} placeholder="지문·발문 검색" />
            <div>
              <div className="mb-1.5 text-xs font-bold text-slate-500">구분</div>
              <Select name="category" defaultValue={filters.category ?? ""}>
                <option value="">전체</option>
                <option value="mock">모의고사형</option>
                <option value="naesin">내신 (교과서)</option>
                <option value="grammar">문법</option>
              </Select>
            </div>
            <div>
              <div className="mb-1.5 text-xs font-bold text-slate-500">출처</div>
              <Select name="source" defaultValue={filters.source}>
                <option value="all">전체</option>
                <option value="public">공용 문제</option>
                <option value="academy">우리 학원 문제</option>
                <option value="mine">내가 만든 문제</option>
              </Select>
              <label className="mt-2 flex items-center gap-2 text-sm text-slate-600">
                <input type="checkbox" name="status" value="pending" defaultChecked={filters.status === "pending"} />
                검수 대기 문제만 보기
              </label>
            </div>
            <div>
              <div className="mb-1.5 text-xs font-bold text-slate-500">난이도</div>
              <div className="flex flex-wrap gap-1.5">
                {[1, 2, 3, 4, 5].map((d) => (
                  <label key={d} className="flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-sm has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50">
                    <input type="checkbox" name="d" value={d} defaultChecked={filters.difficulties.includes(d)} className="sr-only" />
                    {DIFFICULTY_LABELS[d]}
                  </label>
                ))}
              </div>
            </div>
            <div>
              <div className="mb-1.5 text-xs font-bold text-slate-500">학년</div>
              <div className="flex flex-wrap gap-1.5">
                {GRADES.map((g) => (
                  <label key={g} className="rounded-md border border-slate-200 px-2 py-1 text-sm has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50">
                    <input type="checkbox" name="grade" value={g} defaultChecked={filters.grades.includes(g)} className="sr-only" />
                    {g}
                  </label>
                ))}
              </div>
            </div>
            <button className={buttonClass("primary", "md", "w-full")}>검색</button>
            <Link href={`/t/bank${ws ? `?ws=${ws}` : ""}`} className="block text-center text-sm text-slate-500">
              조건 초기화
            </Link>
          </Card>
          <Card className="p-4">
            <div className="mb-2 text-xs font-bold text-slate-500">유형</div>
            <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
              {QUESTION_GROUPS.filter((g) => g !== "어휘").map((g) => (
                <div key={g}>
                  <div className="mb-1 text-xs font-semibold text-slate-400">{g}</div>
                  {QUESTION_TYPES.filter((t) => t.group === g).map((t) => (
                    <label key={t.code} className="flex items-center gap-2 py-0.5 text-sm text-slate-700">
                      <input type="checkbox" name="type" value={t.code} defaultChecked={filters.types.includes(t.code)} />
                      {t.label}
                      {t.mockNo ? <span className="text-xs text-slate-400">{t.mockNo}</span> : null}
                    </label>
                  ))}
                </div>
              ))}
            </div>
          </Card>
          <Card className="p-4">
            <div className="mb-2 text-xs font-bold text-slate-500">교과서 단원</div>
            <div className="max-h-64 space-y-2 overflow-y-auto">
              {textbooks.map((t) => (
                <div key={t.id}>
                  <div className="text-xs font-semibold text-slate-400">
                    {t.grade} · {t.title}
                  </div>
                  {t.units.map((u) => (
                    <label key={u.id} className="flex items-center gap-2 py-0.5 text-sm text-slate-700">
                      <input type="checkbox" name="unit" value={u.id} defaultChecked={filters.unitIds.includes(u.id)} />
                      <span className="truncate">{u.title}</span>
                    </label>
                  ))}
                </div>
              ))}
            </div>
          </Card>
          <Card className="p-4">
            <div className="mb-2 text-xs font-bold text-slate-500">문법 단원</div>
            <div className="max-h-64 space-y-2 overflow-y-auto">
              {grammar.map((g) => (
                <div key={g.id}>
                  <label className="flex items-center gap-2 py-0.5 text-sm font-semibold text-slate-700">
                    <input type="checkbox" name="grammar" value={g.id} defaultChecked={filters.grammarIds.includes(g.id)} />
                    {g.name}
                  </label>
                  {g.children.map((c) => (
                    <label key={c.id} className="ml-5 flex items-center gap-2 py-0.5 text-sm text-slate-600">
                      <input type="checkbox" name="grammar" value={c.id} defaultChecked={filters.grammarIds.includes(c.id)} />
                      {c.name}
                    </label>
                  ))}
                </div>
              ))}
            </div>
          </Card>
        </form>

        <div className="min-w-0 space-y-3">
          <div className="flex items-center justify-between text-sm text-slate-500">
            <span>
              {total.toLocaleString()}개 중 {(page - 1) * 20 + (rows.length ? 1 : 0)}–{(page - 1) * 20 + rows.length}
            </span>
            {rows.length ? <AddAllButton ids={rows.map((r) => r.q.id)} /> : null}
          </div>
          {rows.length === 0 ? (
            <Card>
              <EmptyState
                icon="🔍"
                title="조건에 맞는 문제가 없어요"
                desc="조건을 줄이거나, AI로 새 문제를 만들어 보세요."
                action={<LinkButton href="/t/create">문제 만들기</LinkButton>}
              />
            </Card>
          ) : (
            rows.map(({ q, p }) => (
              <QuestionCard
                key={q.id}
                q={q}
                passage={p}
                actions={
                  <>
                    <AddToCartButton id={q.id} />
                    <QuestionMenu q={q} academyId={ctx.academy.id} aiOn={aiOn} />
                  </>
                }
              />
            ))
          )}
          {pages > 1 ? (
            <div className="flex items-center justify-center gap-2 pt-2">
              {page > 1 ? (
                <Link className={buttonClass("outline", "sm")} href={`/t/bank${qs(sp, { page: String(page - 1) })}`}>
                  ← 이전
                </Link>
              ) : null}
              <span className="text-sm text-slate-500">
                {page} / {pages}
              </span>
              {page < pages ? (
                <Link className={buttonClass("outline", "sm")} href={`/t/bank${qs(sp, { page: String(page + 1) })}`}>
                  다음 →
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
      <CartBar worksheetId={ws} />
    </div>
  );
}
