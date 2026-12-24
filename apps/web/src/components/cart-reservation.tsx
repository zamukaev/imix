'use client';

import { useTranslations } from 'next-intl';
import { useMoney } from '@/components/currency-provider';
import { ButtonAnchor } from '@/components/ui/button';
import type { CartLine } from '@/lib/cart';
import { STORE_CONTACTS, telHref } from '@/lib/store-contacts';
import { reservationMessage, whatsappUrl } from '@/lib/whatsapp';

type CartReservationProps = {
  lines: readonly CartLine[];
};

/**
 * What stands in for checkout while online ordering is off. Calling is offered
 * beside WhatsApp, not instead of it: not everyone has it, or can reach it.
 */
export function CartReservation({ lines }: CartReservationProps) {
  const t = useTranslations('reservation');
  const money = useMoney();
  const { phone, whatsapp } = STORE_CONTACTS;

  const message = reservationMessage(lines, {
    greeting: t('messageGreeting'),
    line: ({ productName, variantLabel, quantity, unitPrice, currency }) =>
      t('messageLine', {
        product: productName,
        variant: variantLabel,
        count: quantity,
        price: money(unitPrice * quantity, currency),
      }),
    total: (total, currency) => t('messageTotal', { total: money(total, currency) }),
    question: t('messageQuestion'),
  });

  return (
    <div className="mt-8 flex flex-col gap-3">
      <ButtonAnchor
        href={whatsappUrl(whatsapp, message)}
        target="_blank"
        rel="noopener noreferrer"
        fullWidth
      >
        {t('reserve')}
        <span className="sr-only"> {t('newTab')}</span>
      </ButtonAnchor>
      <ButtonAnchor href={telHref(phone.e164)} variant="ghost" fullWidth>
        {t('call', { phone: phone.display })}
      </ButtonAnchor>
      <p className="text-ink-muted mt-2 text-center text-sm">{t('note')}</p>
    </div>
  );
}
