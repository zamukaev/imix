'use client';

import { useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { LOCALES, type Locale } from '@imix/types';
import { GlobeIcon } from '@/components/ui/icons';
import { Select } from '@/components/ui/select';
import { useCartRefresh } from '@/components/use-cart-refresh';
import { usePathname, useRouter } from '@/i18n/navigation';
import { currencyForLocale } from '@/lib/currency';

/**
 * What each option says: the language as it calls itself, never translated
 * into the other one, and the currency that comes with it — so the shopper sees
 * before choosing that English also means dollars.
 */
const OPTION_LABELS: Record<Locale, string> = {
  ru: 'Русский · ₽',
  en: 'English · $',
};

/**
 * What the closed control shows: the code alone, beside a globe. The bar sits
 * among icons and has room for two letters, not for "Русский · ₽" — the full
 * pair is one tap away in the list.
 */
const TRIGGER_LABELS: Record<Locale, string> = {
  ru: 'RU',
  en: 'EN',
};

/**
 * Switches language — and with it currency — while staying on the same page.
 *
 * The cart carries denormalised product names, variant labels and prices, so it
 * is re-fetched in the new pair first, and the page only moves once that worked:
 * a Russian page over a cart still priced in dollars is worse than staying put.
 */
export function LanguageSwitcher({ current }: { current: Locale }) {
  const t = useTranslations('nav');
  const router = useRouter();
  const pathname = usePathname();
  const { refresh, error } = useCartRefresh();
  const [isPending, startTransition] = useTransition();

  async function switchTo(value: string) {
    const locale = LOCALES.find((option) => option === value);

    if (!locale || locale === current || isPending) {
      return;
    }

    if (!(await refresh(locale, currencyForLocale(locale)))) {
      return;
    }

    // `usePathname` here returns the path with the locale prefix already
    // stripped and dynamic segments already filled in, so re-pushing it under a
    // different locale lands on the same page in the other language.
    startTransition(() => router.replace(pathname, { locale }));
  }

  return (
    <div className="relative">
      <Select
        size="bare"
        display={
          <>
            <GlobeIcon />
            {TRIGGER_LABELS[current]}
          </>
        }
        value={current}
        disabled={isPending}
        options={LOCALES.map((locale) => ({ value: locale, label: OPTION_LABELS[locale] }))}
        onChange={(value) => void switchTo(value)}
        aria-label={t('language')}
      />

      {error ? (
        // Out of the flow, so a failed switch does not push the bar taller.
        <p
          role="alert"
          className="text-danger bg-surface border-line absolute top-full right-0 mt-2 w-max max-w-60 rounded-lg border px-3 py-2 text-xs shadow-lg"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
