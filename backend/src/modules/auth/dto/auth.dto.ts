import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  messageResponseSchema,
  registerResultSchema,
  registerSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  sessionResponseSchema,
  verifyEmailSchema,
} from '@viajar/contracts';
import { createZodDto } from 'nestjs-zod';

export class RegisterDto extends createZodDto(registerSchema) {}
export class LoginDto extends createZodDto(loginSchema) {}
export class ForgotPasswordDto extends createZodDto(forgotPasswordSchema) {}
export class ResetPasswordDto extends createZodDto(resetPasswordSchema) {}
export class ChangePasswordDto extends createZodDto(changePasswordSchema) {}
export class SessionResponseDto extends createZodDto(sessionResponseSchema) {}
export class MessageResponseDto extends createZodDto(messageResponseSchema) {}
export class RegisterResultDto extends createZodDto(registerResultSchema) {}
export class VerifyEmailDto extends createZodDto(verifyEmailSchema) {}
export class ResendVerificationDto extends createZodDto(resendVerificationSchema) {}
