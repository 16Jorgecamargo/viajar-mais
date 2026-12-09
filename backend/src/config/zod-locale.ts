import { z } from 'zod';

let configured = false;

export function configureZodLocale(): void {
  if (configured) return;
  z.config(z.locales.ptBR());
  z.config({
    customError: (issue) => (issue.code === 'invalid_type' && issue.input === undefined ? 'Campo obrigatório.' : undefined),
  });
  configured = true;
}
