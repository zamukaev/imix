'use client';

import type { Route } from 'next';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useMoney } from '@/components/currency-provider';
import { Select } from '@/components/ui/select';
import { Link } from '@/i18n/navigation';
import { lineLimit, type CartLine } from '@/lib/cart';
import { useCartStore } from '@/stores/cart-store';
import { isServedAsStored } from '@/lib/image-source';

type CartLineItemProps = {
  line: CartLine;
};

export function CartLineItem({ line }: CartLineItemProps) {
  const t = useTranslations('cart');
  const money = useMoney();
  const setQuantity = useCartStore((state) => state.setQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const limit = lineLimit(line);

  return (
    <li className="border-line flex gap-4 border-b py-6 first:pt-0 last:border-b-0">
      <Link
        href={`/product/${line.productSlug}` as Route}
        className="bg-surface-alt rounded-card size-24 shrink-0 overflow-hidden"
      >
        {line.image ? (
          <Image
            src={line.image}
            unoptimized={isServedAsStored(line.image)}
            alt=""
            width={192}
            height={192}
            sizes="96px"
            className="h-full w-full object-cover"
          />
        ) : null}
      </Link>

      {/* `min-w-0` lets a long name wrap inside the column instead of pushing
          the row past a phone's width. */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
        <div>
          <p className="text-ink-muted text-xs tracking-widest uppercase">{line.brand}</p>
          <Link
            href={`/product/${line.productSlug}` as Route}
            className="text-lg font-medium tracking-tight hover:underline"
          >
            {line.productName}
          </Link>
          <p className="text-ink-muted text-sm">{line.variantLabel}</p>
        </div>

        {/* The price shares the controls' row rather than a column of its own:
            beside the name it took a third of a 375px screen and squeezed the
            name onto three lines. It wraps under the controls when even this
            row runs out of room. */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <span aria-hidden="true" className="text-ink-muted">
                {t('quantity')}
              </span>
              <Select
                size="compact"
                value={String(line.quantity)}
                onChange={(quantity) => setQuantity(line.variantId, Number(quantity))}
                options={Array.from({ length: limit }, (_, index) => {
                  const quantity = String(index + 1);

                  return { value: quantity, label: quantity };
                })}
                aria-label={t('quantityLabel', {
                  product: line.productName,
                  variant: line.variantLabel,
                })}
              />
            </div>

            <button
              type="button"
              onClick={() => removeItem(line.variantId)}
              className="text-ink-muted hover:text-ink hover:underline"
            >
              {t('remove')}
            </button>
          </div>

          <p className="ml-auto font-medium whitespace-nowrap">
            {money(line.unitPrice * line.quantity, line.currency)}
          </p>
        </div>
      </div>
    </li>
  );
}
