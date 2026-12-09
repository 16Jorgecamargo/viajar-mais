"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";
import * as searchApi from "./api";
import { parseSearchFilters, serializeSearchFilters, toApiQuery, type SearchFilters, type SearchMode } from "./filters";
import { searchKeys } from "./keys";

export function useSearchFilters(mode: SearchMode) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const filters = useMemo(() => parseSearchFilters(params, mode), [params, mode]);

  const replace = useCallback(
    (next: SearchFilters) => {
      const query = serializeSearchFilters(next, mode);
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [router, pathname, mode],
  );

  const update = useCallback(
    (patch: Partial<SearchFilters>) => {
      replace({ ...filters, ...patch, page: patch.page ?? 1 });
    },
    [filters, replace],
  );

  return { filters, update, replace };
}

export function useSearchResultsQuery(filters: SearchFilters) {
  const query = toApiQuery(filters);
  return useQuery({
    queryKey: searchKeys.results(filters.type, query),
    queryFn: () => searchApi.searchCatalog(filters.type, query),
    placeholderData: keepPreviousData,
  });
}
