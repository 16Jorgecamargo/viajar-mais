import { z } from 'zod';
import { idSchema } from './common';
import { CardBrand, cardBrands } from './enums';

export function luhnValid(digits: string): boolean {
  if (!/^\d{12,19}$/.test(digits)) return false;
  let sum = 0;
  let double = false;
  for (let index = digits.length - 1; index >= 0; index -= 1) {
    let value = Number(digits[index]);
    if (double) {
      value *= 2;
      if (value > 9) value -= 9;
    }
    sum += value;
    double = !double;
  }
  return sum % 10 === 0;
}

const eloPrefixes = ['401178', '401179', '431274', '438935', '451416', '457393', '457631', '457632', '504175', '506699', '5067', '509', '627780', '636297', '636368', '650', '6516', '6550'];

export function cardBrandOf(digits: string): CardBrand {
  if (eloPrefixes.some((prefix) => digits.startsWith(prefix))) return 'elo';
  if (/^(606282|3841)/.test(digits)) return 'hipercard';
  if (/^3[47]/.test(digits)) return 'amex';
  if (/^4/.test(digits)) return 'visa';
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(digits)) return 'mastercard';
  return 'other';
}

export const cardBrandLabels: Record<CardBrand, string> = {
  visa: 'Visa',
  mastercard: 'Mastercard',
  amex: 'American Express',
  elo: 'Elo',
  hipercard: 'Hipercard',
  other: 'Cartão',
};

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function cardExpired(expMonth: number, expYear: number, now: Date = new Date()): boolean {
  const currentYear = now.getUTCFullYear();
  const currentMonth = now.getUTCMonth() + 1;
  return expYear < currentYear || (expYear === currentYear && expMonth < currentMonth);
}

export const cardNumberSchema = z
  .string()
  .transform(onlyDigits)
  .pipe(
    z
      .string()
      .min(13, 'O número do cartão tem de 13 a 19 dígitos')
      .max(19, 'O número do cartão tem de 13 a 19 dígitos')
      .refine(luhnValid, 'Número de cartão inválido. Confira os dígitos.'),
  );

export const cardHolderSchema = z.string().trim().min(2, 'Informe o nome impresso no cartão').max(80);

const expMonthSchema = z.number().int().min(1).max(12);
const expYearSchema = z.number().int().min(2000).max(2100);

const notExpired = (value: { expMonth: number; expYear: number }) => !cardExpired(value.expMonth, value.expYear);
const expiredIssue = { message: 'Este cartão está vencido', path: ['expMonth'] };

export const cardDetailsSchema = z
  .object({
    holder: cardHolderSchema,
    number: cardNumberSchema,
    expMonth: expMonthSchema,
    expYear: expYearSchema,
  })
  .refine(notExpired, expiredIssue);
export type CardDetailsInput = z.infer<typeof cardDetailsSchema>;

export const savedCardSchema = z.object({
  id: idSchema,
  brand: z.enum(cardBrands),
  lastDigits: z.string(),
  holder: z.string(),
  expMonth: z.number().int(),
  expYear: z.number().int(),
  nickname: z.string().nullable(),
  expired: z.boolean(),
  createdAt: z.string(),
});
export type SavedCardView = z.infer<typeof savedCardSchema>;

const nicknameSchema = z.string().trim().min(1, 'Informe um apelido').max(40, 'Use até 40 caracteres');

export const savedCardInputSchema = z
  .object({
    holder: cardHolderSchema,
    number: cardNumberSchema,
    expMonth: expMonthSchema,
    expYear: expYearSchema,
    nickname: nicknameSchema.nullable().default(null),
  })
  .refine(notExpired, expiredIssue);
export type SavedCardInput = z.infer<typeof savedCardInputSchema>;

export const savedCardUpdateSchema = z.object({ nickname: nicknameSchema.nullable() });
export type SavedCardUpdateInput = z.infer<typeof savedCardUpdateSchema>;

export const savedCardListSchema = z.object({ items: z.array(savedCardSchema) });
export type SavedCardList = z.infer<typeof savedCardListSchema>;

export function parseExpiry(value: string): { expMonth: number; expYear: number } | null {
  const match = /^(\d{2})\s*\/\s*(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const expMonth = Number(match[1]);
  if (expMonth < 1 || expMonth > 12) return null;
  return { expMonth, expYear: 2000 + Number(match[2]) };
}

export const cardFormSchema = z
  .object({
    holder: cardHolderSchema,
    number: cardNumberSchema,
    expiry: z.string().trim().regex(/^\d{2}\s*\/\s*\d{2}$/, 'Use o formato MM/AA'),
    cvv: z.string().trim().regex(/^\d{3,4}$/, 'O CVV tem 3 ou 4 dígitos'),
    save: z.boolean(),
    nickname: z.string().trim().max(40, 'Use até 40 caracteres'),
  })
  .superRefine((value, context) => {
    const expiry = parseExpiry(value.expiry);
    if (!expiry) {
      context.addIssue({ code: 'custom', message: 'Mês inválido. Use MM/AA', path: ['expiry'] });
      return;
    }
    if (cardExpired(expiry.expMonth, expiry.expYear)) {
      context.addIssue({ code: 'custom', message: 'Este cartão está vencido', path: ['expiry'] });
    }
    const brand = cardBrandOf(value.number);
    const expectedCvv = brand === 'amex' ? 4 : 3;
    if (value.cvv.length !== expectedCvv) {
      context.addIssue({ code: 'custom', message: `O CVV deste cartão tem ${expectedCvv} dígitos`, path: ['cvv'] });
    }
  });
export type CardFormInput = z.input<typeof cardFormSchema>;
export type CardFormValues = z.output<typeof cardFormSchema>;
