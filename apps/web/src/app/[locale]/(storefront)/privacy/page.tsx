import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import type { Locale } from '@imix/types';
import { formatDate } from '@/lib/format';
import { LEGAL_ENTITY, isLegalEntityComplete, legalDetailsVisible } from '@/lib/legal-entity';
import { MAIN_CONTENT_ID } from '@/lib/main-content';
import { alternatesFor } from '@/lib/seo';
import { STORE_CONTACTS } from '@/lib/store-contacts';

/**
 * What the shop does with personal data.
 *
 * The text states what this codebase actually does — which cookies it sets,
 * what nginx logs, whose map is embedded. Changing any of those, adding
 * analytics or opening online ordering means changing this page as well.
 */

const PRIVACY_PATH = '/privacy';

const SECTIONS = [
  { title: 'dataTitle', items: ['dataAccount', 'dataCookies', 'dataCart', 'dataLogs', 'dataContact'] },
  { title: 'purposeTitle', items: ['purposeAnswer', 'purposeAccount', 'purposeSecurity'] },
  { title: 'basisTitle', items: ['basisConsent', 'basisContract', 'basisInterest'] },
  { title: 'sharingTitle', items: ['sharingHosting', 'sharingMap', 'sharingWhatsapp', 'sharingLaw'] },
  { title: 'retentionTitle', items: ['retentionAccount', 'retentionCookies', 'retentionLogs', 'retentionChat'] },
  { title: 'securityTitle', items: ['securityTransport', 'securityPasswords', 'securityAccess'] },
  { title: 'rightsTitle', items: ['rightsAccess', 'rightsCorrect', 'rightsWithdraw', 'rightsComplain'] },
] as const;

type PrivacyPageProps = {
  params: Promise<{ locale: Locale }>;
};

export async function generateMetadata({ params }: PrivacyPageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'privacy' });

  return {
    title: t('title'),
    description: t('metaDescription'),
    alternates: alternatesFor(PRIVACY_PATH, locale),
  };
}

export default async function PrivacyPage({ params }: PrivacyPageProps) {
  if (!legalDetailsVisible) {
    notFound();
  }

  const { locale } = await params;
  const [t, tLegal] = await Promise.all([
    getTranslations({ locale, namespace: 'privacy' }),
    getTranslations({ locale, namespace: 'legal' }),
  ]);
  const { name, inn, ogrn, address, privacyEmail, policyDate } = LEGAL_ENTITY;
  const email = privacyEmail ?? tLegal('missingEmail');

  return (
    <main id={MAIN_CONTENT_ID} className="px-page-gutter py-section mx-auto max-w-3xl">
      <h1 className="text-headline font-semibold">{t('title')}</h1>
      <p className="text-ink-muted mt-4">
        {t('effective', {
          date: policyDate ? formatDate(policyDate, locale) : tLegal('missingDate'),
        })}
      </p>

      {isLegalEntityComplete(LEGAL_ENTITY) ? null : (
        <p role="note" className="border-line bg-surface-alt rounded-card mt-8 border p-6 text-sm">
          {tLegal('draft')}
        </p>
      )}

      <section className="mt-12">
        <h2 className="text-2xl font-semibold tracking-tight">{t('operatorTitle')}</h2>
        <p className="mt-4">
          {t('operator', {
            name: name?.[locale] ?? tLegal('missingName'),
            inn: inn ?? tLegal('missingInn'),
            ogrn: ogrn ?? tLegal('missingOgrn'),
            address: address?.[locale] ?? tLegal('missingAddress'),
          })}
        </p>
      </section>

      {SECTIONS.map(({ title, items }) => (
        <section key={title} className="mt-12">
          <h2 className="text-2xl font-semibold tracking-tight">{t(title)}</h2>
          <ul className="marker:text-ink-muted mt-4 list-disc space-y-3 pl-5">
            {items.map((item) => (
              <li key={item}>{t(item)}</li>
            ))}
          </ul>
        </section>
      ))}

      <section className="mt-12">
        <h2 className="text-2xl font-semibold tracking-tight">{t('requestTitle')}</h2>
        <p className="mt-4 break-words">
          {t('request', { email, phone: STORE_CONTACTS.phone.display })}
        </p>
      </section>

      <section className="mt-12">
        <h2 className="text-2xl font-semibold tracking-tight">{t('changesTitle')}</h2>
        <p className="mt-4">{t('changes')}</p>
      </section>
    </main>
  );
}
