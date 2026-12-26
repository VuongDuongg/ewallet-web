import { describe, expect, it } from 'vitest';
import { PIN_REGEX, isValidVnPhone } from '../utils/validation';

describe('validation rules matching backend DTOs', () => {
  it('accepts valid Vietnamese mobile numbers and rejects incomplete/invalid inputs before lookup', () => {
    expect(isValidVnPhone('0901234567')).toBe(true);
    expect(isValidVnPhone('+84987654321')).toBe(true);
    expect(isValidVnPhone(' 0351234567 ')).toBe(true);

    expect(isValidVnPhone('090123456')).toBe(false);
    expect(isValidVnPhone('0201234567')).toBe(false);
    expect(isValidVnPhone('0123456789')).toBe(false);
    expect(isValidVnPhone('abc')).toBe(false);
  });

  it('requires strictly 6 digits for transaction PIN', () => {
    expect(PIN_REGEX.test('123456')).toBe(true);
    expect(PIN_REGEX.test('12345')).toBe(false);
    expect(PIN_REGEX.test('12345a')).toBe(false);
  });
});
