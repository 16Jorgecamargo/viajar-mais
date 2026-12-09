import { Injectable } from '@nestjs/common';
import { CookieOptions, Response } from 'express';
import { AppConfigService } from '../../config/app-config.service';
import { ACCESS_COOKIE, REFRESH_COOKIE } from '../../common/http/cookies';

@Injectable()
export class SessionCookies {
  constructor(private readonly config: AppConfigService) {}

  set(response: Response, accessToken: string, refreshToken: string): void {
    response.cookie(ACCESS_COOKIE, accessToken, {
      ...this.baseOptions(),
      maxAge: this.config.get('JWT_ACCESS_TTL_SECONDS') * 1000,
    });
    response.cookie(REFRESH_COOKIE, refreshToken, {
      ...this.baseOptions(),
      maxAge: this.config.get('REFRESH_TTL_DAYS') * 24 * 60 * 60 * 1000,
    });
  }

  clear(response: Response): void {
    response.clearCookie(ACCESS_COOKIE, this.baseOptions());
    response.clearCookie(REFRESH_COOKIE, this.baseOptions());
  }

  private baseOptions(): CookieOptions {
    return { httpOnly: true, sameSite: 'lax', secure: this.config.get('COOKIE_SECURE'), path: '/' };
  }
}
