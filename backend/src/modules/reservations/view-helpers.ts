import { randomInt } from 'node:crypto';

export function toIso(value: Date | string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return new Date(value).toISOString();
}

export function requiredIso(value: Date | string): string {
  return new Date(value).toISOString();
}

export function secureRandom(max: number): number {
  return randomInt(max);
}
