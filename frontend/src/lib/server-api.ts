const apiOrigin = process.env.API_INTERNAL_URL ?? "http://localhost:3333";

export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export type ServerQuery = Record<string, string | number | undefined>;

export interface ServerResult<T> {
  data: T | null;
  notFound: boolean;
}

interface ServerFetchOptions {
  query?: ServerQuery;
  revalidate?: number;
}

function buildUrl(path: string, query?: ServerQuery): string {
  const url = new URL(`/api/v1${path}`, apiOrigin);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

export async function serverGet<T>(path: string, options: ServerFetchOptions = {}): Promise<ServerResult<T>> {
  try {
    const response = await fetch(buildUrl(path, options.query), {
      headers: { Accept: "application/json" },
      next: { revalidate: options.revalidate ?? 60 },
    });
    if (response.status === 404) return { data: null, notFound: true };
    if (!response.ok) return { data: null, notFound: false };
    return { data: (await response.json()) as T, notFound: false };
  } catch {
    return { data: null, notFound: false };
  }
}

export function absoluteUrl(path: string): string {
  return new URL(path, siteUrl).toString();
}
