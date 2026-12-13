import type { Currency, Locale } from '@imix/types';

/**
 * The currency each language is priced in.
 *
 * One choice, not two: a Russian shopper pays in roubles and an English-reading
 * one sees dollars, so the header offers a single switch and the currency
 * follows the language. Both prices are still stored per product — this only
 * decides which of the two a page prints.
 */
const CURRENCY_BY_LOCALE: Record<Locale, Currency> = {
  ru: 'RUB',
  en: 'USD',
};

export function currencyForLocale(locale: Locale): Currency {
  return CURRENCY_BY_LOCALE[locale];
}
