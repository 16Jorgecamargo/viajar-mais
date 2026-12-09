const documentRoutes = new Set(["/", "/landing.html"]);

export function isDocumentRoute(path: string): boolean {
  return documentRoutes.has(path.split(/[?#]/)[0] ?? path);
}

export function hardNavigate(path: string) {
  window.location.assign(path);
}

export function navigateTo(path: string, push: (href: string) => void) {
  if (isDocumentRoute(path)) {
    hardNavigate(path);
    return;
  }
  push(path);
}
