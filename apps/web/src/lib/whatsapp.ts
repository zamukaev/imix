import { cartCurrency, cartSubtotal, type CartLine } from '@/lib/cart';
import type { Currency, Money } from '@imix/types';

/**
 * Reserving a device while the site takes no orders of its own.
 *
 * The visitor sends the message themselves, from their own WhatsApp, so the
 * shop gets the request together with a number to answer — and the site
 * collects no personal data to do it.
 */

const WHATSAPP_ORIGIN = 'https://wa.me';

/**
 * A chat with `e164`, with `message` already typed but not sent. `wa.me` wants
 * the number as bare digits, and spaces as `%20`: a `+` would be shown as is.
 */
export function whatsappUrl(e164: string, message: string): string {
  return `${WHATSAPP_ORIGIN}/${e164.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
}

/**
 * The words around the cart, supplied by the caller from the message
 * catalogues, so the text is in the language the visitor is reading.
 */
export type ReservationCopy = {
  readonly greeting: string;
  readonly line: (line: CartLine) => string;
  readonly total: (total: Money, currency: Currency) => string;
  readonly question: string;
};

export function reservationMessage(lines: readonly CartLine[], copy: ReservationCopy): string {
  const currency = cartCurrency(lines);

  return [
    copy.greeting,
    '',
    ...lines.map((line, index) => `${index + 1}. ${copy.line(line)}`),
    '',
    // No total for a cart in two currencies: there is no such number.
    ...(currency ? [copy.total(cartSubtotal(lines), currency)] : []),
    copy.question,
  ].join('\n');
}
