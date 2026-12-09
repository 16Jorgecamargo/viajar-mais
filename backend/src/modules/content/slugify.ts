import { randomBytes } from 'node:crypto';

export function slugify(text: string, maxLength = 100): string {
  const slug = text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength)
    .replace(/-+$/g, '');
  return slug.length >= 2 ? slug : '';
}

export function uniqueSlug(text: string, fallback: string): string {
  const base = slugify(text, 100) || fallback;
  return `${base}-${randomBytes(3).toString('hex')}`;
}
