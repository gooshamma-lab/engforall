import "server-only";
import { TYPE_MAP } from "@/lib/question-types";
import { getGrammarTree, getTextbooksWithUnits } from "@/server/curriculum";

/** 편집기에 필요한 선택지 목록 */
export async function editorOptions() {
  const [tbs, grammar] = await Promise.all([getTextbooksWithUnits(), getGrammarTree()]);
  const types = Object.values(TYPE_MAP)
    .filter((t) => !["vocab_meaning", "vocab_spelling", "long_title", "long_vocab", "set_order", "set_reference", "set_content"].includes(t.code))
    .map((t) => ({ value: t.code, label: `${t.label}${t.mockNo ? ` (${t.mockNo}번)` : ""}`, group: t.group }));
  const units = tbs.flatMap((t) => t.units.map((u) => ({ value: u.id, label: `${t.grade} ${t.title} · ${u.title}` })));
  const gps = grammar.flatMap((g) => g.children.map((c) => ({ value: c.id, label: `${g.name} › ${c.name}` })));
  return { types, units, grammar: gps };
}
