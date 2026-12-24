'use client';

import type { Route } from 'next';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useMoney } from '@/components/currency-provider';
import { ButtonLink } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import { cartCurrency } from '@/lib/cart';
import { isServedAsStored } from '@/lib/image-source';
import { useCartStore, useCartSubtotal } from '@/stores/cart-store';

/**
 * A glance, not a second cart page: past this many lines the panel would grow
 * taller than the viewport on a laptop, and editing belongs on `/cart` anyway.
 */
const MAX_PREVIEW_LINES = 3;

type CartPreviewProps = {
  open: boolean;
};

/**
 * The panel `CartLink` drops under itself on hover. Read-only by design — no
 * quantity pickers or remove buttons, because a control inside something that
 * closes when the pointer drifts away is a control that gets mis-clicked.
 *
 * Always rendered, toggled with `invisible`: that keeps the fade cheap and
 * takes the closed panel out of both the tab order and the accessibility tree.
 */
export function CartPreview({ open }: CartPreviewProps) {
  const t = useTranslations('cart');
  const money = useMoney();
  const lines = useCartStore((state) => state.lines);
  const subtotal = useCartSubtotal();
  const currency = cartCurrency(lines);
  const shown = lines.slice(0, MAX_PREVIEW_LINES);
  const hidden = lines.length - shown.length;

  return (
    <div
      // The top padding is a bridge, not spacing: it fills the gap between the
      // link and the card so the pointer never leaves the wrapper on its way
      // down, and the panel does not close under it. Not below `sm`: a 20rem
      // panel anchored to the cart runs off the left of a window that narrow,
      // and `/cart` is one click away.
      className={`absolute top-full right-0 z-20 w-80 pt-3 max-sm:hidden motion-safe:transition-[opacity,translate] motion-safe:duration-200 ${
        open ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-1 opacity-0'
      }`}
    >
      <section
        aria-label={t('previewLabel')}
        className="border-line bg-surface rounded-card border p-4 shadow-lg"
      >
        {lines.length === 0 ? (
          <p className="text-ink-muted py-4 text-center text-sm">{t('empty')}</p>
        ) : (
          <>
            <ul className="divide-line divide-y">
              {shown.map((line) => (
                <li key={line.variantId} className="flex gap-3 py-3 first:pt-0">
                  <div className="bg-surface-alt size-14 shrink-0 overflow-hidden rounded-lg">
                    {line.image ? (
                      <Image
                        src={line.image}
                        unoptimized={isServedAsStored(line.image)}
                        alt=""
                        width={112}
                        height={112}
                        sizes="56px"
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                  </div>

                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/product/${line.productSlug}` as Route}
                      className="line-clamp-2 text-sm font-medium tracking-tight hover:underline"
                    >
                      {line.productName}
                    </Link>
                    <p className="text-ink-muted truncate text-xs">{line.variantLabel}</p>
                    <p className="text-ink-muted text-xs">
                      {t('lineQuantity', { count: line.quantity })}
                    </p>
                  </div>

                  <p className="text-sm font-medium whitespace-nowrap">
                    {money(line.unitPrice * line.quantity, line.currency)}
                  </p>
                </li>
              ))}
            </ul>

            {hidden > 0 ? (
              <p className="text-ink-muted pt-1 text-xs">{t('moreLines', { count: hidden })}</p>
            ) : null}

            {currency ? (
              <div className="border-line mt-3 flex items-center justify-between border-t pt-3 text-sm">
                <span className="text-ink-muted">{t('subtotal')}</span>
                <span className="font-medium">{money(subtotal, currency)}</span>
              </div>
            ) : null}
          </>
        )}

        <ButtonLink href="/cart" fullWidth className="mt-4">
          {t('viewCart')}
        </ButtonLink>
      </section>
    </div>
  );
}
