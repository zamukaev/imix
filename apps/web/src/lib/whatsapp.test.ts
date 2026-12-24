import { describe, expect, it } from 'vitest';
import type { CartLine } from './cart';
import { reservationMessage, whatsappUrl } from './whatsapp';

function line(overrides: Partial<CartLine>): CartLine {
  return {
    variantId: 'v1',
    productSlug: 'iphone-17-pro',
    productName: 'iPhone 17 Pro',
    brand: 'Apple',
    variantLabel: '256 ГБ · Лавандовый',
    unitPrice: 100_00,
    currency: 'RUB',
    locale: 'ru',
    image: null,
    stock: 5,
    quantity: 1,
    ...overrides,
  };
}

describe('whatsappUrl', () => {
  it('addresses the chat by bare digits', () => {
    expect(new URL(whatsappUrl('+79280005383', 'Привет')).pathname).toBe('/79280005383');
  });

  it('carries the message through intact, line breaks and symbols included', () => {
    const message = 'Чехол & кабель\n1 + 1 = 100 %?';
    const url = whatsappUrl('+79280005383', message);

    expect(new URL(url).searchParams.get('text')).toBe(message);
    expect(url).not.toContain('+');
  });
});

describe('reservationMessage', () => {
  it('lists every line with its quantity and the total of the whole cart', () => {
    const message = reservationMessage(
      [
        line({ quantity: 2 }),
        line({ variantId: 'v2', productName: 'AirPods', variantLabel: 'USB-C', unitPrice: 50_00 }),
      ],
      {
        greeting: 'Здравствуйте!',
        line: ({ productName, variantLabel, quantity }) =>
          `${productName}, ${variantLabel}: ${quantity}`,
        total: (total) => `Итого: ${total}`,
        question: 'Есть в наличии?',
      },
    );

    expect(message).toBe(
      'Здравствуйте!\n\n1. iPhone 17 Pro, 256 ГБ · Лавандовый: 2\n2. AirPods, USB-C: 1\n\nИтого: 25000\nЕсть в наличии?',
    );
  });
});
