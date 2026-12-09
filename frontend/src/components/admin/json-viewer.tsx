import { cn } from "@/lib/cn";

export function JsonViewer({ value, className }: { value: unknown; className?: string }) {
  if (value === null || value === undefined) {
    return <p className={cn("rounded-field border border-dashed border-cream-500 px-4 py-3 text-[0.95rem] text-ink-muted", className)}>Sem dados adicionais registrados.</p>;
  }
  return (
    <pre className={cn("max-h-[50vh] overflow-auto rounded-field border border-forest-800 bg-forest-950 p-4 font-mono text-[0.85rem] leading-relaxed text-cream-200 scrollbar-thin", className)}>
      <code>{JSON.stringify(value, null, 2)}</code>
    </pre>
  );
}
