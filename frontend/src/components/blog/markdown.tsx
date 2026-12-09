import Link from "next/link";
import type { ReactNode } from "react";

type Block =
  | { kind: "heading"; level: 2 | 3 | 4; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "list"; ordered: boolean; items: string[] }
  | { kind: "quote"; text: string };

function parseBlocks(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  let quote: string[] = [];

  const flush = () => {
    if (paragraph.length > 0) blocks.push({ kind: "paragraph", text: paragraph.join(" ") });
    if (list) blocks.push({ kind: "list", ordered: list.ordered, items: list.items });
    if (quote.length > 0) blocks.push({ kind: "quote", text: quote.join(" ") });
    paragraph = [];
    list = null;
    quote = [];
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    const heading = /^(#{1,4})\s+(.+)$/.exec(line);
    if (heading) {
      flush();
      const level = Math.min(4, Math.max(2, (heading[1] ?? "").length + 1)) as 2 | 3 | 4;
      blocks.push({ kind: "heading", level, text: heading[2] ?? "" });
      continue;
    }
    const bullet = /^[-*+]\s+(.+)$/.exec(line);
    const numbered = /^\d+[.)]\s+(.+)$/.exec(line);
    if (bullet || numbered) {
      const ordered = Boolean(numbered);
      if (paragraph.length > 0 || quote.length > 0 || (list && list.ordered !== ordered)) flush();
      list = list ?? { ordered, items: [] };
      list.items.push((bullet?.[1] ?? numbered?.[1] ?? "").trim());
      continue;
    }
    const quoted = /^>\s?(.*)$/.exec(line);
    if (quoted) {
      if (paragraph.length > 0 || list) flush();
      quote.push(quoted[1] ?? "");
      continue;
    }
    if (list || quote.length > 0) flush();
    paragraph.push(line);
  }
  flush();
  return blocks;
}

function safeHref(href: string): string | null {
  const trimmed = href.trim();
  if (/[\u0000-\u001f\u007f\\]/.test(trimmed)) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^mailto:/i.test(trimmed)) return trimmed;
  return null;
}

const inlinePattern = /(\[([^\]]+)\]\(([^)\s]+)\))|(\*\*([^*]+)\*\*)|(__([^_]+)__)|(\*([^*]+)\*)|(_([^_]+)_)/;

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let rest = text;
  let index = 0;
  while (rest.length > 0) {
    const match = inlinePattern.exec(rest);
    if (!match) {
      nodes.push(rest);
      break;
    }
    if (match.index > 0) nodes.push(rest.slice(0, match.index));
    const key = `${keyPrefix}-${index}`;
    if (match[1]) {
      const label = match[2] ?? "";
      const href = safeHref(match[3] ?? "");
      if (!href) nodes.push(label);
      else if (href.startsWith("/"))
        nodes.push(
          <Link key={key} href={href} className="font-medium text-petrol-700 underline decoration-petrol-700/40 decoration-2 underline-offset-4 hover:decoration-petrol-700">
            {renderInline(label, key)}
          </Link>,
        );
      else
        nodes.push(
          <a key={key} href={href} target="_blank" rel="noopener noreferrer nofollow" className="font-medium text-petrol-700 underline decoration-petrol-700/40 decoration-2 underline-offset-4 hover:decoration-petrol-700">
            {renderInline(label, key)}
          </a>,
        );
    } else if (match[4] || match[6]) {
      nodes.push(
        <strong key={key} className="font-semibold text-forest-900">
          {renderInline(match[5] ?? match[7] ?? "", key)}
        </strong>,
      );
    } else {
      nodes.push(<em key={key}>{renderInline(match[9] ?? match[11] ?? "", key)}</em>);
    }
    rest = rest.slice(match.index + match[0].length);
    index += 1;
  }
  return nodes;
}

export function Markdown({ source }: { source: string }) {
  const blocks = parseBlocks(source);
  return (
    <div className="flex flex-col gap-5 text-[1.12rem] leading-[1.75] text-ink-soft">
      {blocks.map((block, index) => {
        const key = `b${index}`;
        if (block.kind === "heading") {
          const Tag = `h${block.level}` as "h2" | "h3" | "h4";
          return (
            <Tag key={key} className={block.level === 2 ? "mt-4 font-display text-[1.8rem] leading-tight text-forest-900" : "mt-2 font-serif text-[1.35rem] font-bold text-forest-900"}>
              {renderInline(block.text, key)}
            </Tag>
          );
        }
        if (block.kind === "list") {
          const Tag = block.ordered ? "ol" : "ul";
          return (
            <Tag key={key} className={block.ordered ? "flex list-decimal flex-col gap-2 pl-6 marker:font-semibold marker:text-terracotta-700" : "flex list-disc flex-col gap-2 pl-6 marker:text-terracotta-700"}>
              {block.items.map((item, itemIndex) => (
                <li key={`${key}-${itemIndex}`}>{renderInline(item, `${key}-${itemIndex}`)}</li>
              ))}
            </Tag>
          );
        }
        if (block.kind === "quote") {
          return (
            <blockquote key={key} className="border-l-4 border-orange-500 bg-orange-100/50 py-3 pl-5 pr-4 font-serif text-[1.2rem] italic text-forest-800">
              {renderInline(block.text, key)}
            </blockquote>
          );
        }
        return <p key={key}>{renderInline(block.text, key)}</p>;
      })}
    </div>
  );
}
