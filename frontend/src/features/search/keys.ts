import type { SearchType } from "@viajar/contracts";
import type { ApiSearchQuery } from "./filters";

export const searchKeys = {
  all: ["search"] as const,
  results: (type: SearchType, query: ApiSearchQuery) => [...searchKeys.all, type, query] as const,
};
