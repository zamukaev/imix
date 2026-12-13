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

      <div className="flex flex-1 flex-col justify-between">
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

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm">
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
            className="text-ink-muted hover:text-ink text-sm hover:underline"
          >
            {t('remove')}
          </button>
        </div>
      </div>

      <p className="text-sm font-medium whitespace-nowrap">
        {money(line.unitPrice * line.quantity)}
      </p>
    </li>
  );
}
