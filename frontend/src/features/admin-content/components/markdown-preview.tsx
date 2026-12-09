import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type Block =
  | { kind: "heading"; level: 2 | 3 | 4; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "quote"; text: string }
  | { kind: "list"; ordered: boolean; items: string[] }
  | { kind: "rule" };

function parseBlocks(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let quote: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;

  const flush = () => {
    if (paragraph.length) blocks.push({ kind: "paragraph", text: paragraph.join(" ") });
    if (quote.length) blocks.push({ kind: "quote", text: quote.join(" ") });
    if (list) blocks.push({ kind: "list", ordered: list.ordered, items: list.items });
    paragraph = [];
    quote = [];
    list = null;
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    const trimmed = line.trim();
    if (!trimmed) {
      flush();
      continue;
    }
    const heading = /^(#{1,3})\s+(.*)$/.exec(trimmed);
    if (heading) {
      flush();
      const level = Math.min(heading[1]!.length + 1, 4) as 2 | 3 | 4;
      blocks.push({ kind: "heading", level, text: heading[2]! });
      continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      flush();
      blocks.push({ kind: "rule" });
      continue;
    }
    const bullet = /^[-*+]\s+(.*)$/.exec(trimmed);
    const numbered = /^\d+[.)]\s+(.*)$/.exec(trimmed);
    if (bullet || numbered) {
      const ordered = Boolean(numbered);
      if (paragraph.length || quote.length || (list && list.ordered !== ordered)) flush();
      if (!list) list = { ordered, items: [] };
      list.items.push((bullet ?? numbered)![1]!);
      continue;
    }
    const quoted = /^>\s?(.*)$/.exec(trimmed);
    if (quoted) {
      if (paragraph.length || list) flush();
      quote.push(quoted[1]!);
      continue;
    }
    if (list || quote.length) flush();
    paragraph.push(trimmed);
  }
  flush();
  return blocks;
}

function safeHref(href: string): string | null {
  const value = href.trim();
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return null;
  if (/^https?:\/\//i.test(value) || /^mailto:/i.test(value)) return value;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  return null;
}

const inlinePattern = /(\*\*([^*]+)\*\*|__([^_]+)__|\*([^*]+)\*|_([^_]+)_|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\))/;

function renderInline(text: string, keyPrefix = "i"): ReactNode[] {
  const nodes: ReactNode[] = [];
  let rest = text;
  let index = 0;
  while (rest.length) {
    const match = inlinePattern.exec(rest);
    if (!match) {
      nodes.push(rest);
      break;
    }
    if (match.index > 0) nodes.push(rest.slice(0, match.index));
    const key = `${keyPrefix}-${index}`;
    const [whole, , strongA, strongB, emA, emB, code, linkText, linkHref] = match;
    if (strongA ?? strongB) {
      nodes.push(<strong key={key} className="font-semibold text-forest-900">{renderInline((strongA ?? strongB)!, key)}</strong>);
    } else if (emA ?? emB) {
      nodes.push(<em key={key}>{renderInline((emA ?? emB)!, key)}</em>);
    } else if (code) {
      nodes.push(<code key={key} className="rounded-xs bg-cream-300 px-1 py-0.5 font-mono text-[0.9em]">{code}</code>);
    } else if (linkText && linkHref) {
      const href = safeHref(linkHref);
      nodes.push(
        href ? (
          <a key={key} href={href} target={href.startsWith("/") ? undefined : "_blank"} rel="noreferrer noopener" className="font-medium text-petrol-700 underline decoration-petrol-700/40 underline-offset-4">
            {renderInline(linkText, key)}
          </a>
        ) : (
          <Fragment key={key}>{linkText}</Fragment>
        ),
      );
    }
    rest = rest.slice(match.index + whole!.length);
    index += 1;
  }
  return nodes;
}

export function MarkdownPreview({ source, className }: { source: string; className?: string }) {
  const blocks = parseBlocks(source);
  if (blocks.length === 0) {
    return <p className={cn("text-[0.98rem] text-ink-muted", className)}>A pré-visualização aparece aqui conforme você escreve.</p>;
  }
  return (
    <div className={cn("flex flex-col gap-4 text-[1.05rem] leading-relaxed text-ink-soft", className)}>
      {blocks.map((block, index) => {
        const key = `b-${index}`;
        switch (block.kind) {
          case "heading": {
            const Tag = `h${block.level}` as "h2" | "h3" | "h4";
            const size = block.level === 2 ? "text-[1.6rem]" : block.level === 3 ? "text-[1.3rem]" : "text-[1.12rem]";
            return (
              <Tag key={key} className={cn("font-serif font-bold leading-tight text-forest-900", size)}>
                {renderInline(block.text, key)}
              </Tag>
            );
          }
          case "quote":
            return (
              <blockquote key={key} className="border-l-4 border-moss-600/60 pl-4 italic text-ink-soft">
                {renderInline(block.text, key)}
              </blockquote>
            );
          case "list": {
            const ListTag = block.ordered ? "ol" : "ul";
            return (
              <ListTag key={key} className={cn("flex flex-col gap-1.5 pl-6", block.ordered ? "list-decimal" : "list-disc marker:text-moss-600")}>
                {block.items.map((item, itemIndex) => (
                  <li key={`${key}-${itemIndex}`}>{renderInline(item, `${key}-${itemIndex}`)}</li>
                ))}
              </ListTag>
            );
          }
          case "rule":
            return <hr key={key} className="border-cream-500" />;
          default:
            return <p key={key}>{renderInline(block.text, key)}</p>;
        }
      })}
    </div>
  );
}
