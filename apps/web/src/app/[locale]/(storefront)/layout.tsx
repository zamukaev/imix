import type { ReactNode } from 'react';
import { getLocale, getTranslations } from 'next-intl/server';
import { CartHydrator } from '@/components/cart-hydrator';
import { SiteHeader } from '@/components/site-header';
import { Logo } from '@/components/ui/logo';
import { Link } from '@/i18n/navigation';
import { LEGAL_ENTITY, legalDetailsVisible } from '@/lib/legal-entity';
import { MAIN_CONTENT_ID } from '@/lib/main-content';
import { STORE_CONTACTS, mailtoHref, telHref } from '@/lib/store-contacts';

const FOOTER_LINK_CLASS =
  'self-start rounded-sm underline-offset-4 outline-none hover:text-ink hover:underline focus-visible:ring-2 focus-visible:ring-(--surface-ink)/20';

export default async function StorefrontLayout({ children }: { children: ReactNode }) {
  const [locale, t, tNav, tContacts, tLegal] = await Promise.all([
    getLocale(),
    getTranslations('footer'),
    getTranslations('nav'),
    getTranslations('contacts'),
    getTranslations('legal'),
  ]);
  const { phone, email, hours } = STORE_CONTACTS;

  return (
    <div className="flex min-h-screen flex-col">
      {/* Restores the persisted cart after mount; visible only if that fails. */}
      <CartHydrator />
      {/*
        Six categories, two switchers and a cart link sit above every page. A
        keyboard visitor should not have to walk past all of them on each one —
        so the first thing in the tab order is a way past them. Hidden until it
        is focused, which is the only time it is of any use.
      */}
      <a
        href={`#${MAIN_CONTENT_ID}`}
        className="bg-surface text-ink border-line rounded-pill focus:ring-ink/15 sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-20 focus:border focus:px-4 focus:py-2 focus:ring-4"
      >
        {tNav('skipToContent')}
      </a>

      <SiteHeader />
      <div className="flex-1">{children}</div>
      <footer className="border-line text-ink-muted mt-24 border-t px-6 py-10 text-sm">
        <div className="mx-auto flex max-w-6xl flex-col gap-10 sm:flex-row sm:justify-between">
          <div className="flex flex-col gap-4">
            {/*
              The full signature, where there is room for the second line.
              `self-start` because the column would otherwise stretch it wide.
            */}
            <Logo variant="lockup" className="h-12 w-auto self-start" />
            <p className="max-w-sm">{t('note')}</p>
            {legalDetailsVisible ? (
              <>
                <p className="max-w-sm">
                  {LEGAL_ENTITY.name?.[locale] ?? tLegal('missingName')}
                  <span className="block">
                    {tLegal('inn', { value: LEGAL_ENTITY.inn ?? tLegal('missingInn') })}
                  </span>
                  <span className="block">
                    {tLegal('ogrn', { value: LEGAL_ENTITY.ogrn ?? tLegal('missingOgrn') })}
                  </span>
                </p>
                <Link href="/privacy" className={`${FOOTER_LINK_CLASS} text-ink`}>
                  {tLegal('privacyLink')}
                </Link>
              </>
            ) : null}
          </div>

          {/*
            On every page, because "where are you and what is your number" is
            asked from any of them. The map and the route live on /contacts;
            this is the short form.
          */}
          <section aria-labelledby="footer-contacts" className="flex flex-col gap-3">
            <h2 id="footer-contacts" className="text-ink text-caption uppercase">
              {t('contactsHeading')}
            </h2>
            <address className="flex flex-col gap-1 not-italic">
              <span>
                {tContacts('city')}, {tContacts('street')}
              </span>
              <span>{tContacts('hours', hours)}</span>
              <a href={telHref(phone.e164)} className={FOOTER_LINK_CLASS}>
                {phone.display}
              </a>
              {email ? (
                <a href={mailtoHref(email)} className={FOOTER_LINK_CLASS}>
                  {email}
                </a>
              ) : null}
            </address>
            <Link href="/contacts" className={`${FOOTER_LINK_CLASS} text-ink`}>
              {t('howToGetThere')}
              <span aria-hidden="true"> →</span>
            </Link>
          </section>
        </div>
      </footer>
    </div>
  );
}
