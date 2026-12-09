import { Injectable } from '@nestjs/common';
import { LandingResponse } from '@viajar/contracts';

export const LANDING_CACHE_TTL_MS = 60_000;

@Injectable()
export class LandingCache {
  private entry: { value: LandingResponse; expiresAt: number } | null = null;
  private pending: Promise<LandingResponse> | null = null;

  async get(load: () => Promise<LandingResponse>, now: number = Date.now()): Promise<LandingResponse> {
    if (this.entry && this.entry.expiresAt > now) return this.entry.value;
    if (this.pending) return this.pending;
    this.pending = load()
      .then((value) => {
        this.entry = { value, expiresAt: Date.now() + LANDING_CACHE_TTL_MS };
        return value;
      })
      .finally(() => {
        this.pending = null;
      });
    return this.pending;
  }

  clear(): void {
    this.entry = null;
  }
}
