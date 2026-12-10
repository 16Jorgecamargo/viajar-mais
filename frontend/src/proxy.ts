import { NextResponse, type NextRequest } from "next/server";

const ACCESS_COOKIE = "vj_access";
const REFRESH_COOKIE = "vj_refresh";

const GUEST_ONLY_PATHS = new Set(["/entrar", "/cadastro", "/confirmar-email"]);

function decodePayload(token: string | undefined): Record<string, unknown> | null {
  if (!token) return null;
  const segment = token.split(".")[1];
  if (!segment) return null;
  try {
    const base64 = segment.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(segment.length / 4) * 4, "=");
    const payload: unknown = JSON.parse(atob(base64));
    return payload && typeof payload === "object" ? (payload as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function decodeRoles(token: string | undefined): string[] | null {
  const roles = decodePayload(token)?.roles;
  return Array.isArray(roles) ? roles.filter((role): role is string => typeof role === "string") : null;
}

function hasLiveAccess(token: string | undefined): boolean {
  const exp = decodePayload(token)?.exp;
  return typeof exp === "number" && exp * 1000 > Date.now();
}

function safeNext(value: string | null): string {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/conta";
}

function requiredRolesFor(pathname: string): string[] | null {
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return ["admin"];
  return null;
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;

  if (GUEST_ONLY_PATHS.has(pathname)) {
    if (!hasLiveAccess(access)) return NextResponse.next();
    return NextResponse.redirect(new URL(safeNext(request.nextUrl.searchParams.get("next")), request.url));
  }

  if (!access && !refresh) {
    const url = request.nextUrl.clone();
    url.pathname = "/entrar";
    url.search = "";
    url.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(url);
  }

  const required = requiredRolesFor(pathname);
  const roles = decodeRoles(access);
  if (required && roles && !roles.some((role) => required.includes(role))) {
    const url = request.nextUrl.clone();
    url.pathname = "/acesso-negado";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/conta/:path*", "/parceiro/:path*", "/admin/:path*", "/entrar", "/cadastro", "/confirmar-email"],
};
