import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '@imix/types';
import { Link } from '@/i18n/navigation';
import { LEGAL_ENTITY, isLegalEntityComplete, legalDetailsVisible } from '@/lib/legal-entity';
import { MAIN_CONTENT_ID } from '@/lib/main-content';
import { PRIVATE_PAGE } from '@/lib/seo';

/**
 * What the sign-up checkbox agrees to. A page of its own rather than a section
 * of the policy: consent has to be separate from other documents.
 */

const ITEMS = ['data', 'purpose', 'actions', 'term', 'withdraw'] as const;

type ConsentPageProps = {
  params: Promise<{ locale: Locale }>;
};

export async function generateMetadata({ params }: ConsentPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'consent' });

  return { ...PRIVATE_PAGE, title: t('title') };
}

export default async function ConsentPage({ params }: ConsentPageProps) {
  if (!legalDetailsVisible) {
    notFound();
  }

  const { locale } = await params;
  const [t, tLegal] = await Promise.all([
    getTranslations({ locale, namespace: 'consent' }),
    getTranslations({ locale, namespace: 'legal' }),
  ]);
  const { name, inn, ogrn, address, privacyEmail } = LEGAL_ENTITY;

  return (
    <main id={MAIN_CONTENT_ID} className="px-page-gutter py-section mx-auto max-w-3xl">
      <h1 className="text-headline font-semibold">{t('title')}</h1>

      {isLegalEntityComplete(LEGAL_ENTITY) ? null : (
        <p role="note" className="border-line bg-surface-alt rounded-card mt-8 border p-6 text-sm">
          {tLegal('draft')}
        </p>
      )}

      <p className="mt-8">
        {t('intro', {
          name: name?.[locale] ?? tLegal('missingName'),
          inn: inn ?? tLegal('missingInn'),
          ogrn: ogrn ?? tLegal('missingOgrn'),
          address: address?.[locale] ?? tLegal('missingAddress'),
        })}
      </p>

      <dl className="mt-8 space-y-6">
        {ITEMS.map((item) => (
          <div key={item}>
            <dt className="font-semibold">{t(`${item}Title`)}</dt>
            <dd className="mt-2 break-words">
              {t(item, { email: privacyEmail ?? tLegal('missingEmail') })}
            </dd>
          </div>
        ))}
      </dl>

      <Link href="/privacy" className="text-brand mt-12 inline-block hover:underline">
        {tLegal('privacyLink')}
      </Link>
    </main>
  );
}
