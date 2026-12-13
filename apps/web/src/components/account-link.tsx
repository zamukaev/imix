import { getTranslations } from 'next-intl/server';
import { ICON_CONTROL_CLASS, PersonIcon } from '@/components/ui/icons';
import { Link } from '@/i18n/navigation';
import { getSession } from '@/lib/session';

/**
 * The way in to the account: one icon, at every width.
 *
 * Signed out it leads to sign-in, signed in to the account page — which is
 * also where signing out lives, so the bar never has to find room for a
 * second control or for an email address that a phone cannot fit. The
 * accessible name says which of the two it is, and for a signed-in visitor
 * the tooltip says who.
 *
 * A Server Component, so the link is right on first paint. What it shows comes
 * from the session cookie, which is a hint and not a permission — every page
 * and endpoint behind it is guarded on its own.
 */
export async function AccountLink() {
  const [session, t] = await Promise.all([getSession(), getTranslations('nav')]);

  return session ? (
    <Link
      href="/account"
      aria-label={t('account')}
      title={session.email}
      className={ICON_CONTROL_CLASS}
    >
      <PersonIcon />
    </Link>
  ) : (
    <Link href="/login" aria-label={t('signIn')} title={t('signIn')} className={ICON_CONTROL_CLASS}>
      <PersonIcon />
    </Link>
  );
}
