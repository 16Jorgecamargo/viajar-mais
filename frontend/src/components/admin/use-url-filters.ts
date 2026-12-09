"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

export type FilterValues<Keys extends string> = Record<Keys, string>;

export function readPositiveInt(value: string | undefined | null, fallback = 1): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function pickOption<Option extends string>(value: string | undefined | null, options: readonly Option[]): Option | undefined {
  return value && (options as readonly string[]).includes(value) ? (value as Option) : undefined;
}

export function useUrlFilters<Keys extends string>(keys: readonly Keys[]) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const values = useMemo(() => {
    const result = {} as FilterValues<Keys | "pagina">;
    for (const key of keys) result[key] = searchParams.get(key) ?? "";
    result.pagina = searchParams.get("pagina") ?? "";
    return result;
  }, [keys, searchParams]);

  const page = readPositiveInt(values.pagina);

  const update = useCallback(
    (next: Partial<FilterValues<Keys>>, options: { page?: number } = {}) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(next) as [string, string | undefined][]) {
        if (value) params.set(key, value);
        else params.delete(key);
      }
      const targetPage = options.page ?? 1;
      if (targetPage > 1) params.set("pagina", String(targetPage));
      else params.delete("pagina");
      const search = params.toString();
      router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const setPage = useCallback((target: number) => update({}, { page: target }), [update]);

  const clear = useCallback(() => {
    const params = new URLSearchParams(searchParams.toString());
    for (const key of keys) params.delete(key);
    params.delete("pagina");
    const search = params.toString();
    router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
  }, [keys, pathname, router, searchParams]);

  const active = keys.some((key) => Boolean(values[key]));

  return { values, page, update, setPage, clear, active };
}
