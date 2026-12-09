import { NextResponse, type NextRequest } from "next/server";

const ACCESS_COOKIE = "vj_access";
const REFRESH_COOKIE = "vj_refresh";

function decodeRoles(token: string | undefined): string[] | null {
  if (!token) return null;
  const segment = token.split(".")[1];
  if (!segment) return null;
  try {
    const base64 = segment.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(segment.length / 4) * 4, "=");
    const payload: unknown = JSON.parse(atob(base64));
    if (!payload || typeof payload !== "object") return null;
    const roles = (payload as { roles?: unknown }).roles;
    return Array.isArray(roles) ? roles.filter((role): role is string => typeof role === "string") : null;
  } catch {
    return null;
  }
}

function requiredRolesFor(pathname: string): string[] | null {
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return ["admin"];
  return null;
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;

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
  matcher: ["/conta/:path*", "/parceiro/:path*", "/admin/:path*"],
};
