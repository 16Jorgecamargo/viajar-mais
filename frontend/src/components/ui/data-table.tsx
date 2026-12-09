import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Skeleton } from "./skeleton";

export interface DataTableColumn<Row> {
  id: string;
  header: ReactNode;
  cell: (row: Row) => ReactNode;
  align?: "start" | "end" | "center";
  className?: string;
  sortable?: boolean;
}

export interface DataTableSort {
  columnId: string;
  direction: "asc" | "desc";
}

interface DataTableProps<Row> {
  columns: DataTableColumn<Row>[];
  rows: Row[];
  getRowId: (row: Row) => string;
  caption: string;
  showCaption?: boolean;
  loading?: boolean;
  loadingRows?: number;
  empty?: ReactNode;
  sort?: DataTableSort;
  onSortChange?: (sort: DataTableSort) => void;
  className?: string;
}

const alignClass = { start: "text-left", end: "text-right", center: "text-center" };

export function DataTable<Row>({
  columns,
  rows,
  getRowId,
  caption,
  showCaption,
  loading,
  loadingRows = 5,
  empty,
  sort,
  onSortChange,
  className,
}: DataTableProps<Row>) {
  const showEmpty = !loading && rows.length === 0;
  return (
    <div className={cn("overflow-hidden rounded-card border border-cream-500/80 bg-cream-50 shadow-[var(--shadow-paper)]", className)}>
      <div className="relative overflow-x-auto scrollbar-thin" tabIndex={0} role="region" aria-label={caption}>
        <table className="w-full min-w-[40rem] border-collapse text-[0.98rem]">
          <caption className={cn("px-5 pt-4 text-left font-serif text-lg font-bold text-forest-900", !showCaption && "sr-only")}>{caption}</caption>
          <thead>
            <tr className="border-b border-cream-500 bg-cream-200/70">
              {columns.map((column) => {
                const active = sort?.columnId === column.id;
                const ariaSort = active ? (sort?.direction === "asc" ? "ascending" : "descending") : column.sortable ? "none" : undefined;
                return (
                  <th
                    key={column.id}
                    scope="col"
                    aria-sort={ariaSort}
                    className={cn("h-11 whitespace-nowrap px-4 font-semibold text-ink-soft first:pl-5 last:pr-5", alignClass[column.align ?? "start"], column.className)}
                  >
                    {column.sortable && onSortChange ? (
                      <button
                        type="button"
                        onClick={() =>
                          onSortChange({ columnId: column.id, direction: active && sort?.direction === "asc" ? "desc" : "asc" })
                        }
                        className="inline-flex items-center gap-1.5 rounded-xs hover:text-forest-900"
                      >
                        {column.header}
                        {active ? (
                          sort?.direction === "asc" ? (
                            <ArrowUp aria-hidden="true" className="size-3.5" />
                          ) : (
                            <ArrowDown aria-hidden="true" className="size-3.5" />
                          )
                        ) : (
                          <ArrowUpDown aria-hidden="true" className="size-3.5 opacity-50" />
                        )}
                      </button>
                    ) : (
                      column.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody aria-busy={loading || undefined}>
            {loading
              ? Array.from({ length: loadingRows }, (_, index) => (
                  <tr key={`loading-${index}`} className="border-b border-cream-300 last:border-0">
                    {columns.map((column) => (
                      <td key={column.id} className="px-4 py-3.5 first:pl-5 last:pr-5">
                        <Skeleton className="h-4 w-full max-w-40" />
                      </td>
                    ))}
                  </tr>
                ))
              : rows.map((row) => (
                  <tr key={getRowId(row)} className="border-b border-cream-300 transition-colors last:border-0 hover:bg-cream-200/50">
                    {columns.map((column) => (
                      <td key={column.id} className={cn("px-4 py-3.5 align-middle first:pl-5 last:pr-5", alignClass[column.align ?? "start"], column.className)}>
                        {column.cell(row)}
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
      {showEmpty ? <div className="border-t border-cream-300 p-6">{empty}</div> : null}
    </div>
  );
}
