"use client";

import { Bold, Heading2, Italic, Link2, List, ListOrdered, Quote } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { fieldBase } from "@/components/ui/field-styles";
import type { FieldControlProps } from "@/components/ui/form-field";
import { cn } from "@/lib/cn";
import { MarkdownPreview } from "./markdown-preview";

interface MarkdownEditorProps extends FieldControlProps {
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
}

type Action = { label: string; icon: ReactNode; apply: (selected: string) => { text: string; cursorStart: number; cursorEnd: number } };

function wrap(selected: string, marker: string, placeholder: string) {
  const content = selected || placeholder;
  return { text: `${marker}${content}${marker}`, cursorStart: marker.length, cursorEnd: marker.length + content.length };
}

function prefixLines(selected: string, prefix: (index: number) => string, placeholder: string) {
  const content = selected || placeholder;
  const text = content
    .split("\n")
    .map((line, index) => `${prefix(index)}${line}`)
    .join("\n");
  return { text, cursorStart: 0, cursorEnd: text.length };
}

const actions: Action[] = [
  { label: "Negrito", icon: <Bold aria-hidden="true" />, apply: (selected) => wrap(selected, "**", "texto em destaque") },
  { label: "Itálico", icon: <Italic aria-hidden="true" />, apply: (selected) => wrap(selected, "_", "texto em itálico") },
  { label: "Título de seção", icon: <Heading2 aria-hidden="true" />, apply: (selected) => prefixLines(selected, () => "## ", "Título da seção") },
  { label: "Lista", icon: <List aria-hidden="true" />, apply: (selected) => prefixLines(selected, () => "- ", "Item da lista") },
  { label: "Lista numerada", icon: <ListOrdered aria-hidden="true" />, apply: (selected) => prefixLines(selected, (index) => `${index + 1}. `, "Primeiro passo") },
  { label: "Citação", icon: <Quote aria-hidden="true" />, apply: (selected) => prefixLines(selected, () => "> ", "Uma frase marcante") },
  {
    label: "Link",
    icon: <Link2 aria-hidden="true" />,
    apply: (selected) => {
      const content = selected || "texto do link";
      const text = `[${content}](https://)`;
      return { text, cursorStart: content.length + 3, cursorEnd: text.length - 1 };
    },
  },
];

export function MarkdownEditor({ value, onChange, onBlur, ...control }: MarkdownEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [mode, setMode] = useState<"write" | "preview">("write");

  const run = (action: Action) => {
    const element = textareaRef.current;
    if (!element) return;
    const start = element.selectionStart;
    const end = element.selectionEnd;
    const result = action.apply(value.slice(start, end));
    const next = `${value.slice(0, start)}${result.text}${value.slice(end)}`;
    onChange(next);
    setMode("write");
    requestAnimationFrame(() => {
      element.focus();
      element.setSelectionRange(start + result.cursorStart, start + result.cursorEnd);
    });
  };

  return (
    <div className="overflow-hidden rounded-field border border-cream-600/70 bg-cream-50 shadow-[var(--shadow-inset-field)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream-500 bg-cream-200/70 px-2 py-1.5">
        <div role="toolbar" aria-label="Formatação do texto" className="flex flex-wrap items-center gap-0.5">
          {actions.map((action) => (
            <button
              key={action.label}
              type="button"
              onClick={() => run(action)}
              title={action.label}
              aria-label={action.label}
              className="inline-flex size-9 items-center justify-center rounded-sm text-forest-900 transition-colors hover:bg-forest-900/10 [&_svg]:size-[1.05rem]"
            >
              {action.icon}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1 lg:hidden" role="group" aria-label="Modo do editor">
          {(["write", "preview"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={mode === option}
              onClick={() => setMode(option)}
              className={cn("h-8 rounded-pill px-3 text-[0.9rem] font-medium", mode === option ? "relief-forest text-cream-50" : "text-ink-soft hover:bg-forest-900/8")}
            >
              {option === "write" ? "Escrever" : "Pré-visualizar"}
            </button>
          ))}
        </div>
      </div>
      <div className="grid lg:grid-cols-2">
        <textarea
          ref={textareaRef}
          {...control}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          rows={18}
          spellCheck
          className={cn(
            fieldBase,
            "min-h-[22rem] resize-y rounded-none border-0 bg-transparent py-4 font-mono text-[0.95rem] leading-relaxed shadow-none focus-visible:ring-inset lg:border-r lg:border-cream-500",
            mode === "preview" && "max-lg:hidden",
          )}
        />
        <div role="region" aria-label="Pré-visualização" className={cn("max-h-[34rem] overflow-y-auto bg-cream-100/70 px-5 py-4 scrollbar-thin", mode === "write" && "max-lg:hidden")}>
          <p className="mb-3 text-[0.8rem] font-semibold uppercase tracking-wider text-ink-muted max-lg:hidden">Pré-visualização</p>
          <MarkdownPreview source={value} />
        </div>
      </div>
    </div>
  );
}
