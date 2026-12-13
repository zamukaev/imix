import { describe, expect, it } from 'vitest';
import { currencyForLocale } from './currency';

describe('currencyForLocale', () => {
  it('prices the Russian storefront in roubles', () => {
    expect(currencyForLocale('ru')).toBe('RUB');
  });

  it('prices the English storefront in dollars', () => {
    expect(currencyForLocale('en')).toBe('USD');
  });
});
