export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function readParam(searchParams: SearchParams, key: string): Promise<string | null> {
  const value = (await searchParams)[key];
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}
