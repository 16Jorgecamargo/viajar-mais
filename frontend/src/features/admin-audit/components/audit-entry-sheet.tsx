"use client";

import type { AuditLogEntry } from "@viajar/contracts";
import { JsonViewer } from "@/components/admin/json-viewer";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { formatDateTime } from "@/lib/format";
import { auditEntityLabels, describeAuditAction } from "./audit-labels";

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[8rem_1fr] gap-3 border-b border-cream-300 py-2.5 last:border-0">
      <dt className="text-[0.92rem] font-semibold text-ink-soft">{label}</dt>
      <dd className="min-w-0 break-words text-[0.95rem] text-forest-900">{children}</dd>
    </div>
  );
}

export function AuditEntrySheet({ entry, onOpenChange }: { entry: AuditLogEntry | null; onOpenChange: (open: boolean) => void }) {
  return (
    <Sheet open={entry !== null} onOpenChange={onOpenChange}>
      <SheetContent className="w-[min(36rem,94vw)] overflow-y-auto p-6 sm:p-8">
        {entry ? (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-1 pr-10">
              <SheetTitle className="font-serif text-2xl font-bold text-forest-900">{describeAuditAction(entry.action, entry.entity)}</SheetTitle>
              <SheetDescription className="text-ink-muted">{formatDateTime(entry.createdAt)}</SheetDescription>
            </div>
            <dl className="rounded-card border border-cream-500/80 bg-cream-50 px-4">
              <Detail label="Quem">{entry.actor ? `${entry.actor.name} (${entry.actor.email})` : "Sistema"}</Detail>
              <Detail label="Ação">
                <code className="font-mono text-[0.9rem]">{entry.action}</code>
              </Detail>
              <Detail label="Entidade">{auditEntityLabels[entry.entity] ?? entry.entity}</Detail>
              <Detail label="Identificador">
                <code className="font-mono text-[0.85rem]">{entry.entityId ?? "—"}</code>
              </Detail>
              <Detail label="Endereço IP">
                <code className="font-mono text-[0.9rem]">{entry.ip ?? "—"}</code>
              </Detail>
            </dl>
            <div className="flex flex-col gap-2">
              <h3 className="font-serif text-lg font-bold text-forest-900">Dados registrados</h3>
              <JsonViewer value={entry.payload} />
            </div>
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
