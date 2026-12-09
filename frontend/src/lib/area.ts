export type AppArea = "account" | "partner" | "admin" | "public";

export function areaOf(pathname: string | null | undefined): AppArea {
  if (!pathname) return "public";
  if (pathname === "/parceiro" || pathname.startsWith("/parceiro/")) return "partner";
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return "admin";
  if (pathname === "/conta" || pathname.startsWith("/conta/")) return "account";
  return "public";
}

const notificationsPath: Record<AppArea, string> = {
  account: "/conta/notificacoes",
  partner: "/parceiro/notificacoes",
  admin: "/admin/notificacoes",
  public: "/conta/notificacoes",
};

export function notificationsHrefFor(pathname: string | null | undefined): string {
  return notificationsPath[areaOf(pathname)];
}
