export function verifyEmailHref(email: string, next: string | null, fromLogin = false): string {
  const params = new URLSearchParams({ email });
  if (next) params.set("next", next);
  if (fromLogin) params.set("origem", "entrar");
  return `/confirmar-email?${params.toString()}`;
}
