import type { Metadata } from "next";
import { requireAdmin } from "@/lib/session";
import { DIFFICULTY_LABELS, TYPE_MAP } from "@/lib/question-types";
import { GRADES } from "@/lib/types";
import { AI_TYPES } from "@/server/ai/generate";
import { aiAvailable } from "@/server/ai/provider";
import { adminGenerate } from "@/server/admin-actions";
import { ActionForm, SubmitButton } from "@/components/forms";
import { Alert, Card, Field, Input, PageHeader, Select } from "@/components/ui";

// AI 생성·검수는 1~3분 걸릴 수 있다
export const maxDuration = 300;
export const metadata: Metadata = { title: "AI 대량 생성" };

export default async function AdminGeneratePage() {
  await requireAdmin();
  const groups = [...new Set(AI_TYPES.map((c) => TYPE_MAP[c].group))];
  return (
    <div>
      <PageHeader title="AI 대량 생성" desc="공용 문제은행을 채워요. 만든 문제는 '검수·신고'에서 확인 후 공개하세요." />
      {!aiAvailable() ? <Alert tone="amber" className="mb-6">GEMINI_API_KEY가 설정되지 않았어요.</Alert> : null}
      <Card className="p-5 md:p-6">
        <ActionForm action={adminGenerate} className="space-y-5">
          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-slate-700">유형 (최대 6개)</legend>
            <div className="space-y-3">
              {groups.map((g) => (
                <div key={g}>
                  <div className="mb-1 text-xs font-bold text-slate-500">{g}</div>
                  <div className="flex flex-wrap gap-2">
                    {AI_TYPES.filter((c) => TYPE_MAP[c].group === g).map((c) => (
                      <label key={c} className="cursor-pointer rounded-lg border border-slate-200 px-3 py-1.5 text-sm has-[:checked]:border-brand-500 has-[:checked]:bg-brand-50">
                        <input type="checkbox" name="types" value={c} className="sr-only" />
                        {TYPE_MAP[c].label}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 sm:grid-cols-4">
            <Field label="유형별 개수">
              <Select name="per" defaultValue="3">
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </Select>
            </Field>
            <Field label="난이도">
              <Select name="difficulty" defaultValue="3">
                {[1, 2, 3, 4, 5].map((d) => (
                  <option key={d} value={d}>
                    {DIFFICULTY_LABELS[d]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="학년">
              <Select name="grade" defaultValue="고1">
                {GRADES.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </Select>
            </Field>
            <Field label="소재 (선택)">
              <Input name="topic" />
            </Field>
          </div>
          <p className="text-xs text-slate-500">무료 등급은 분당 요청 수가 적어요. 한 번에 6유형 × 3문제 정도가 적당하고, 1~3분 걸릴 수 있어요.</p>
          <SubmitButton size="lg" pendingText="만들고 검수하는 중… (몇 분 걸릴 수 있어요)">
            ✨ 생성 시작
          </SubmitButton>
        </ActionForm>
      </Card>
    </div>
  );
}
