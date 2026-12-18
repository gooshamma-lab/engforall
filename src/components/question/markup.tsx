import { Fragment, type ReactNode } from "react";
import { parseMarkup, parseInline, CIRCLED, type MarkupNode } from "@/lib/markup";

export type WordRenderer = (word: string, index: number) => ReactNode;

type Ctx = { renderWord?: WordRenderer; counter: { i: number }; reveal?: Record<string, string> };

function renderText(text: string, ctx: Ctx, key: string): ReactNode {
  if (!ctx.renderWord) return text;
  // 단어 단위로 감싸서 형광펜·단어 뜻 보기에 쓴다
  const parts = text.split(/(\s+)/);
  return parts.map((p, i) => {
    if (!p) return null;
    if (/^\s+$/.test(p)) return <Fragment key={`${key}-${i}`}>{p}</Fragment>;
    const idx = ctx.counter.i++;
    return <Fragment key={`${key}-${i}`}>{ctx.renderWord!(p, idx)}</Fragment>;
  });
}

function renderNodes(nodes: MarkupNode[], ctx: Ctx, keyPrefix: string): ReactNode[] {
  return nodes.map((n, i) => {
    const key = `${keyPrefix}.${i}`;
    switch (n.t) {
      case "text":
        return <Fragment key={key}>{renderText(n.v, ctx, key)}</Fragment>;
      case "br":
        return <br key={key} />;
      case "b":
        return <strong key={key}>{renderNodes(n.children, ctx, key)}</strong>;
      case "u":
        return (
          <Fragment key={key}>
            {n.label ? <span className="mk-label">{n.label}</span> : null}
            <span className="mk-u">{renderNodes(n.children, ctx, key)}</span>
          </Fragment>
        );
      case "blank": {
        const filled = ctx.reveal?.[n.label ?? "_"];
        return (
          <span key={key} className="mk-blank">
            {n.label ? `(${n.label})` : filled ? null : "\u00a0"}
            {filled ? <b className="text-brand-700"> {filled}</b> : null}
          </span>
        );
      }
      case "pick":
        return (
          <Fragment key={key}>
            <span className="mk-label">({n.label})</span>
            <span className="mk-pick">{renderNodes(n.children, ctx, key)}</span>
          </Fragment>
        );
      case "pos":
        return (
          <span key={key} className="mk-pos">
            ( {CIRCLED[n.n - 1]} )
          </span>
        );
      case "num":
        return (
          <span key={key} className="mk-label font-semibold">
            {CIRCLED[n.n - 1]}{" "}
          </span>
        );
    }
  });
}

/** 여러 문단 마크업 */
export function Markup({
  text,
  className,
  renderWord,
  counterStart = 0,
}: {
  text: string;
  className?: string;
  renderWord?: WordRenderer;
  counterStart?: number;
}) {
  const ctx: Ctx = { renderWord, counter: { i: counterStart } };
  const paras = parseMarkup(text);
  return (
    <div className={className ?? "passage"}>
      {paras.map((p, i) => (
        <p key={i}>{renderNodes(p, ctx, String(i))}</p>
      ))}
    </div>
  );
}

/** 한 줄(선택지 등) 마크업 */
export function InlineMarkup({ text }: { text: string }) {
  const ctx: Ctx = { counter: { i: 0 } };
  return <>{renderNodes(parseInline(text ?? ""), ctx, "i")}</>;
}
