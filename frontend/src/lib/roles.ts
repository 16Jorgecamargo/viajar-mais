import type { RoleCode } from "@viajar/contracts";

const SAME_ORIGIN_BASE = "http://viajar.local";

export const partnerRoles: readonly RoleCode[] = ["lodging_owner", "experience_provider"];

export function isAdmin(roles: readonly string[]): boolean {
  return roles.includes("admin");
}

export function isPartner(roles: readonly string[]): boolean {
  return roles.some((role) => (partnerRoles as readonly string[]).includes(role));
}

export function homeForRoles(roles: readonly string[]): string {
  if (isAdmin(roles)) return "/admin";
  if (isPartner(roles)) return "/parceiro";
  return "/conta";
}

export function safeNextPath(value: string | null | undefined): string | null {
  if (!value) return null;
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  let parsed: URL;
  try {
    parsed = new URL(value, SAME_ORIGIN_BASE);
  } catch {
    return null;
  }
  if (parsed.origin !== SAME_ORIGIN_BASE) return null;
  const path = `${parsed.pathname}${parsed.search}${parsed.hash}`;
  if (path.startsWith("/entrar") || path.startsWith("/cadastro")) return null;
  return path;
}

export function canAccessPath(path: string, roles: readonly string[]): boolean {
  if (path.startsWith("/admin")) return isAdmin(roles);
  if (path.startsWith("/parceiro")) return isPartner(roles);
  return true;
}
