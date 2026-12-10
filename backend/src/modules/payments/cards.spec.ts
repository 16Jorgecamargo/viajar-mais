import { cardBrandOf, cardExpired, cardFormSchema, luhnValid, parseExpiry } from '@viajar/contracts';

describe('card rules', () => {
  it('accepts numbers that pass the Luhn check and rejects the rest', () => {
    expect(luhnValid('4242424242424242')).toBe(true);
    expect(luhnValid('5555555555554444')).toBe(true);
    expect(luhnValid('378282246310005')).toBe(true);
    expect(luhnValid('4242424242424241')).toBe(false);
    expect(luhnValid('1234')).toBe(false);
    expect(luhnValid('4242-4242-4242-4242')).toBe(false);
  });

  it('detects the brand by the number prefix', () => {
    expect(cardBrandOf('4242424242424242')).toBe('visa');
    expect(cardBrandOf('5555555555554444')).toBe('mastercard');
    expect(cardBrandOf('2223000048400011')).toBe('mastercard');
    expect(cardBrandOf('378282246310005')).toBe('amex');
    expect(cardBrandOf('6362970000457013')).toBe('elo');
    expect(cardBrandOf('6062825624254001')).toBe('hipercard');
    expect(cardBrandOf('9999999999999995')).toBe('other');
  });

  it('treats a card as valid through the last day of its expiry month', () => {
    const now = new Date('2027-03-31T12:00:00.000Z');
    expect(cardExpired(3, 2027, now)).toBe(false);
    expect(cardExpired(2, 2027, now)).toBe(true);
    expect(cardExpired(12, 2026, now)).toBe(true);
    expect(parseExpiry('07/29')).toEqual({ expMonth: 7, expYear: 2029 });
    expect(parseExpiry('13/29')).toBeNull();
  });

  it('validates the checkout card form, including the CVV length for the brand', () => {
    const year = String((new Date().getUTCFullYear() + 2) % 100).padStart(2, '0');
    const base = { holder: 'Ana Souza', number: '4242 4242 4242 4242', expiry: `12/${year}`, cvv: '123', save: false, nickname: '' };
    expect(cardFormSchema.safeParse(base).success).toBe(true);
    const amex = cardFormSchema.safeParse({ ...base, number: '3782 822463 10005', cvv: '123' });
    expect(amex.success).toBe(false);
    expect(amex.error?.issues[0].message).toBe('O CVV deste cartão tem 4 dígitos');
    const expired = cardFormSchema.safeParse({ ...base, expiry: '01/20' });
    expect(expired.error?.issues[0].message).toBe('Este cartão está vencido');
  });
});
