'use client';

import { useEffect } from 'react';
import { useRequestContext } from '@/components/currency-provider';
import { useCartRefresh } from '@/components/use-cart-refresh';
import { useCartStore } from '@/stores/cart-store';

/**
 * Reads the persisted cart out of localStorage, once, after the storefront has
 * mounted.
 *
 * The cart store sets `skipHydration` so that React's first client render sees
 * the same empty cart the server rendered (see `stores/cart-store.ts`). Someone
 * then has to actually perform the read, and an effect is the earliest moment
 * that is safe: effects do not run during hydration, so nothing here can change
 * the markup React is still matching against.
 *
 * It lives in the storefront layout rather than in `CartLink`, so the cart is
 * restored because the shop is on screen — not as a side effect of one badge in
 * the header happening to be mounted.
 *
 * It also restates the cart when it was filled in the other language. The
 * switcher does that for its own switch, but a direct link or the back button
 * changes language without it, and the cart would then print a dollar amount
 * with a rouble sign.
 */
export function CartHydrator() {
  const { locale, currency } = useRequestContext();
  const { refresh, error } = useCartRefresh();

  useEffect(() => {
    async function restoreCart() {
      await useCartStore.persist.rehydrate();
      await refresh(locale, currency);
    }

    void restoreCart();
  }, [locale, currency, refresh]);

  return error ? (
    <p role="alert" className="border-line border-b px-6 py-3 text-center text-sm">
      {error}
    </p>
  ) : null;
}
