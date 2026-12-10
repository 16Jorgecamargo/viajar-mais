import { z } from 'zod';
import { idSchema } from './common';
import { partnerKinds, partnerStatuses, roleCodes } from './enums';

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'Informe um e-mail válido' }).max(160));

export const passwordSchema = z
  .string()
  .min(8, 'A senha precisa de pelo menos 8 caracteres')
  .max(72, 'A senha pode ter no máximo 72 caracteres')
  .regex(/[A-Za-z]/, 'A senha precisa ter ao menos uma letra')
  .regex(/\d/, 'A senha precisa ter ao menos um número');

export const phoneSchema = z
  .string()
  .trim()
  .regex(/^\+?[\d\s()-]{10,20}$/, 'Informe um telefone válido com DDD');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome').max(120),
  email: emailSchema,
  phone: phoneSchema,
  password: passwordSchema,
  acceptTerms: z.literal(true, { error: 'É preciso aceitar os termos e a política de privacidade' }),
  marketingOptIn: z.boolean().default(false),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const verificationCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'O código tem 6 números');

export const verifyEmailSchema = z.object({ email: emailSchema, code: verificationCodeSchema });
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;

export const resendVerificationSchema = z.object({ email: emailSchema });
export type ResendVerificationInput = z.infer<typeof resendVerificationSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Informe sua senha').max(72),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({ email: emailSchema });
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z.object({
  token: z.string().min(32).max(128),
  password: passwordSchema,
});
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Informe a senha atual').max(72),
    newPassword: passwordSchema,
  })
  .refine((value) => value.currentPassword !== value.newPassword, {
    message: 'A nova senha precisa ser diferente da atual',
    path: ['newPassword'],
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const sessionPartnerSchema = z.object({
  id: idSchema,
  kind: z.enum(partnerKinds),
  status: z.enum(partnerStatuses),
  tradeName: z.string(),
});

export const sessionUserSchema = z.object({
  id: idSchema,
  name: z.string(),
  email: z.string(),
  avatarUrl: z.string().nullable(),
  roles: z.array(z.enum(roleCodes)),
  partner: sessionPartnerSchema.nullable(),
  pushTopic: z.string(),
});
export type SessionUser = z.infer<typeof sessionUserSchema>;

export const sessionResponseSchema = z.object({ user: sessionUserSchema });
export type SessionResponse = z.infer<typeof sessionResponseSchema>;

export const registerResultSchema = z.object({
  verificationRequired: z.boolean(),
  email: z.string(),
  user: sessionUserSchema.nullable(),
});
export type RegisterResult = z.infer<typeof registerResultSchema>;
