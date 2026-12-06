/// https://github.com/mufarodev/discord-mana/blob/0dddd0fc010b6e3dbe8d5aeafea1321a639132d6/packages/blocks/src/markdown/Markdown.tsx

import { createContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { AstView, SpoilerScope } from "discord-mana-ui/blocks";
import { isJumboable, type MdNode } from "discord-mana-ui/blocks";
import { MarkdownCtx, type MarkdownContextValue } from "discord-mana-ui/blocks";
import { INLINE_FORMAT_SYNTAX, MESSAGE_SYNTAX } from "discord-mana-ui/blocks";
import { initMarkdownWasm, isMarkdownWasmReady, parseMarkdown } from "discord-mana-ui/blocks";

export const JumboCtx = createContext(false);
let initPromise: Promise<void> | null = null;
const listeners = new Set<() => void>();

export function initMarkdown(source?: BufferSource | Response | URL | string): Promise<void> {
  if (isMarkdownWasmReady()) return Promise.resolve();
  initPromise ??= initMarkdownWasm(source ?? new URL("./discord_markdown_wasm_bg.wasm", import.meta.url)).then(
    () => listeners.forEach((l) => l()),
    (e) => { initPromise = null; throw e; },
  );
  return initPromise;
}

function useMarkdownReady(): boolean {
  const [ready, setReady] = useState(isMarkdownWasmReady());
  useEffect(() => {
    if (ready) return;
    const l = () => setReady(true);
    listeners.add(l);
    initMarkdown().catch(() => {});
    return () => { listeners.delete(l); };
  }, [ready]);
  return ready;
}

export function useParsedMarkdown(content: string | null | undefined, syntax = MESSAGE_SYNTAX) {
  const ready = useMarkdownReady();
  return useMemo(() => {
    if (!ready || content == null) return null;
    try { return { ast: parseMarkdown(content, syntax) as MdNode[] }; } catch (error) { return { error: error as Error }; }
  }, [ready, content, syntax]);
}

export interface MarkdownProps extends MarkdownContextValue {
  content: string;
  className?: string;
  wrap?: boolean;
  allowJumboEmoji?: boolean;
  syntax?: number;
  fallback?: ReactNode;
}

export function Markdown({ content, className, wrap = true, allowJumboEmoji = true, fallback, syntax, ...ctx }: MarkdownProps) {
  const parsed = useParsedMarkdown(content, syntax ?? (ctx.formatInline ? INLINE_FORMAT_SYNTAX : MESSAGE_SYNTAX));
  const ast = parsed && "ast" in parsed ? parsed.ast : null;
  const jumbo = useMemo(() => allowJumboEmoji && ast != null && isJumboable(ast), [allowJumboEmoji, ast]);
  const value = useMemo(() => ctx, [ctx.users, ctx.roles, ctx.channels, ctx.emojis, ctx.formatInline, ctx.noStyleAndInteraction, ctx.onMention, ctx.onLink]); // eslint-disable-line react-hooks/exhaustive-deps
  const body =
    ast != null ? (
      <MarkdownCtx.Provider value={value}>
        <JumboCtx.Provider value={jumbo}>
          <SpoilerScope><AstView nodes={ast} /></SpoilerScope>
        </JumboCtx.Provider>
      </MarkdownCtx.Provider>
    ) : (
      fallback ?? <span>{content}</span>
    );
  return wrap ? <div className={["markup_ku1OHH", className].filter(Boolean).join(" ")}>{body}</div> : <>{body}</>;
}
