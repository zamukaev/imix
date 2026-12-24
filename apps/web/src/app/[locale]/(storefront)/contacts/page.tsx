import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '@imix/types';
import { ButtonAnchor } from '@/components/ui/button';
import { getPathname } from '@/i18n/navigation';
import { MAIN_CONTENT_ID } from '@/lib/main-content';
import { alternatesFor, siteUrl } from '@/lib/seo';
import {
  STORE_CONTACTS,
  inlineJson,
  mailtoHref,
  storeStructuredData,
  telHref,
  yandexMapEmbedUrl,
  yandexMapsUrl,
  yandexRouteUrl,
} from '@/lib/store-contacts';

/**
 * Where the shop is and how to reach it.
 *
 * A page rather than only a footer line, for two reasons: a map needs room the
 * footer does not have, and "iMIX Грозный" is a search people make — this is
 * the page that answers it, with the address as structured data.
 *
 * Not a tile (ARCHITECTURE.md §5): it sells nothing, so it takes headline type
 * and the content column, like the other pages a visitor uses rather than
 * browses. The map is Yandex's own widget in a lazy `<iframe>` — no key, no
 * script of ours, and nothing loaded until it nears the screen. Everything it
 * shows is also in the text beside it, so a blocked frame loses nothing.
 */

const CONTACTS_PATH = '/contacts';

type ContactsPageProps = {
  params: Promise<{ locale: Locale }>;
};

export async function generateMetadata({ params }: ContactsPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'contacts' });

  return {
    title: t('title'),
    description: t('metaDescription'),
    alternates: alternatesFor(CONTACTS_PATH, locale),
  };
}

/** Labels above each fact: small, spaced, quiet — the fact is the type. */
const LABEL_CLASS = 'text-ink-muted text-caption uppercase';

const TEXT_LINK_CLASS =
  'rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-(--surface-ink)/20';

export default async function ContactsPage({ params }: ContactsPageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'contacts' });
  const { phone, email, geo, hours } = STORE_CONTACTS;

  const structuredData = storeStructuredData(
    STORE_CONTACTS,
    { street: t('street'), city: t('city'), region: t('region') },
    new URL(getPathname({ href: CONTACTS_PATH, locale }), siteUrl).toString(),
  );

  return (
    <main id={MAIN_CONTENT_ID} className="max-w-page px-page-gutter py-section mx-auto">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: inlineJson(structuredData) }}
      />

      <h1 className="text-headline font-semibold">{t('title')}</h1>
      <p className="text-ink-muted mt-4 max-w-xl text-lg">{t('lead')}</p>

      <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
        <div className="flex flex-col gap-10">
          <dl className="flex flex-col gap-8">
            <div>
              <dt className={LABEL_CLASS}>{t('addressLabel')}</dt>
              <dd className="text-subhead mt-2">
                {t('street')}
                <span className="text-ink-muted block">{t('city')}</span>
              </dd>
            </div>

            <div>
              <dt className={LABEL_CLASS}>{t('phoneLabel')}</dt>
              <dd className="text-subhead mt-2">
                <a href={telHref(phone.e164)} className={TEXT_LINK_CLASS}>
                  {phone.display}
                </a>
              </dd>
            </div>

            <div>
              <dt className={LABEL_CLASS}>{t('hoursLabel')}</dt>
              <dd className="text-subhead mt-2">{t('hours', hours)}</dd>
            </div>

            {email ? (
              <div>
                <dt className={LABEL_CLASS}>{t('emailLabel')}</dt>
                <dd className="text-subhead mt-2 break-all">
                  <a href={mailtoHref(email)} className={TEXT_LINK_CLASS}>
                    {email}
                  </a>
                </dd>
              </div>
            ) : null}
          </dl>

          {/* Primary is the reason most people open this page: getting here. */}
          <div className="flex flex-wrap gap-3">
            <ButtonAnchor href={yandexRouteUrl(geo)} target="_blank" rel="noopener noreferrer">
              {t('route')}
              <span className="sr-only"> {t('newTab')}</span>
            </ButtonAnchor>
            <ButtonAnchor variant="ghost" href={telHref(phone.e164)}>
              {t('call')}
            </ButtonAnchor>
          </div>
        </div>

        <figure>
          <div className="bg-surface-alt rounded-card aspect-4/3 overflow-hidden">
            <iframe
              src={yandexMapEmbedUrl(geo, locale)}
              title={t('mapTitle')}
              loading="lazy"
              allowFullScreen
              className="size-full border-0"
            />
          </div>
          <figcaption className="text-ink-muted mt-3 text-sm">
            <a
              href={yandexMapsUrl(geo)}
              target="_blank"
              rel="noopener noreferrer"
              className={TEXT_LINK_CLASS}
            >
              {t('openMap')}
              <span aria-hidden="true"> ↗</span>
              <span className="sr-only"> {t('newTab')}</span>
            </a>
          </figcaption>
        </figure>
      </div>
    </main>
  );
}
