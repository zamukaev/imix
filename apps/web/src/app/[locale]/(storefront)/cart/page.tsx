'use client';

import { useTranslations } from 'next-intl';
import { CartLineItem } from '@/components/cart-line-item';
import { CartReservation } from '@/components/cart-reservation';
import { useMoney, useRequestContext } from '@/components/currency-provider';
import { ButtonLink } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import { cartSubtotal, isStale } from '@/lib/cart';
import { onlineOrderingEnabled } from '@/lib/online-ordering';
import { useCartStore } from '@/stores/cart-store';
import { MAIN_CONTENT_ID } from '@/lib/main-content';

export default function CartPage() {
  const t = useTranslations('cart');
  const money = useMoney();
  const lines = useCartStore((state) => state.lines);
  const hasHydrated = useCartStore((state) => state.hasHydrated);
  const { locale, currency } = useRequestContext();
  const subtotal = cartSubtotal(lines);
  // Prices still in the other currency are not shown: `CartHydrator` is
  // re-fetching them, and until it has, every amount here would be wrong.
  const isReady = hasHydrated && !isStale(lines, locale, currency);

  return (
    <main id={MAIN_CONTENT_ID} className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{t('title')}</h1>

      {!isReady ? null : lines.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-ink-muted">{t('empty')}</p>
          <Link href="/" className="text-brand mt-4 inline-block text-sm hover:underline">
            {t('continueBrowsing')}
          </Link>
        </div>
      ) : (
        <>
          <ul className="mt-10">
            {lines.map((line) => (
              <CartLineItem key={line.variantId} line={line} />
            ))}
          </ul>

          <div className="border-line mt-6 flex items-center justify-between border-t pt-6">
            <p className="text-ink-muted text-sm">{t('subtotal')}</p>
            <p className="text-xl font-medium tracking-tight">{money(subtotal)}</p>
          </div>

          {onlineOrderingEnabled ? (
            <ButtonLink href="/checkout" fullWidth className="mt-8">
              {t('checkout')}
            </ButtonLink>
          ) : (
            <CartReservation lines={lines} />
          )}
        </>
      )}
    </main>
  );
}
