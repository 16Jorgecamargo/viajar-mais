import { Body, Controller, Get, HttpCode, HttpStatus, Patch, Post, Req, Res } from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse, ApiTags, ApiTooManyRequestsResponse } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { ZodResponse } from 'nestjs-zod';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { AuthenticatedUser } from '../../common/http/authenticated-request';
import { REFRESH_COOKIE } from '../../common/http/cookies';
import { authThrottle } from './auth-rate-limit';
import { AuthService } from './auth.service';
import {
  ChangePasswordDto,
  ForgotPasswordDto,
  LoginDto,
  MessageResponseDto,
  RegisterDto,
  ResetPasswordDto,
  SessionResponseDto,
} from './dto/auth.dto';
import { SessionCookies } from './session-cookies.service';

function userAgentOf(request: Request): string | null {
  return request.headers['user-agent'] ?? null;
}

function refreshTokenOf(request: Request): string | undefined {
  return (request.cookies as Record<string, string | undefined> | undefined)?.[REFRESH_COOKIE];
}

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly sessionCookies: SessionCookies,
  ) {}

  @Public()
  @Throttle(authThrottle)
  @Post('register')
  @ApiTooManyRequestsResponse({ description: 'Muitas tentativas' })
  @ZodResponse({ status: HttpStatus.CREATED, type: SessionResponseDto })
  async register(@Body() body: RegisterDto, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const session = await this.authService.register(body, userAgentOf(request));
    this.sessionCookies.set(response, session.accessToken, session.refreshToken);
    return { user: session.user };
  }

  @Public()
  @Throttle(authThrottle)
  @Post('login')
  @ApiTooManyRequestsResponse({ description: 'Muitas tentativas' })
  @ZodResponse({ status: HttpStatus.OK, type: SessionResponseDto })
  async login(@Body() body: LoginDto, @Req() request: Request, @Res({ passthrough: true }) response: Response) {
    const session = await this.authService.login(body, userAgentOf(request));
    this.sessionCookies.set(response, session.accessToken, session.refreshToken);
    return { user: session.user };
  }

  @Public()
  @Post('refresh')
  @ZodResponse({ status: HttpStatus.OK, type: SessionResponseDto })
  async refresh(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    try {
      const session = await this.authService.refresh(refreshTokenOf(request), userAgentOf(request));
      this.sessionCookies.set(response, session.accessToken, session.refreshToken);
      return { user: session.user };
    } catch (error) {
      if (refreshTokenOf(request)) this.sessionCookies.clear(response);
      throw error;
    }
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Sessão encerrada' })
  async logout(@Req() request: Request, @Res({ passthrough: true }) response: Response): Promise<void> {
    await this.authService.logout(refreshTokenOf(request));
    this.sessionCookies.clear(response);
  }

  @Get('me')
  @ApiCookieAuth('vj_access')
  @ZodResponse({ type: SessionResponseDto })
  async me(@CurrentUser() user: AuthenticatedUser) {
    return { user: await this.authService.sessionUser(user.id) };
  }

  @Public()
  @Throttle(authThrottle)
  @Post('forgot-password')
  @ZodResponse({ status: HttpStatus.OK, type: MessageResponseDto })
  forgotPassword(@Body() body: ForgotPasswordDto) {
    return this.authService.forgotPassword(body);
  }

  @Public()
  @Throttle(authThrottle)
  @Post('reset-password')
  @ZodResponse({ status: HttpStatus.OK, type: MessageResponseDto })
  resetPassword(@Body() body: ResetPasswordDto) {
    return this.authService.resetPassword(body);
  }

  @Patch('password')
  @ApiCookieAuth('vj_access')
  @ZodResponse({ type: MessageResponseDto })
  async changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: ChangePasswordDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const session = await this.authService.changePassword(user.id, body, userAgentOf(request));
    this.sessionCookies.set(response, session.accessToken, session.refreshToken);
    return { message: 'Senha alterada. As outras sessões foram encerradas.' };
  }
}
