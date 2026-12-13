import { getTranslations } from 'next-intl/server';
import { AccountLink } from '@/components/account-link';
import { CartLink } from '@/components/cart-link';
import { CategoryNav } from '@/components/category-nav';
import { LanguageSwitcher } from '@/components/language-switcher';
import { Logo } from '@/components/ui/logo';
import { Link } from '@/i18n/navigation';
import { getCategories, getProducts } from '@/lib/api';
import { buildMenuColumns, type CategoryMenu } from '@/lib/category-menu';
import { getRequestContext } from '@/lib/request-context';

/**
 * As many products as a category page asks for, so the flyout and the page
 * list the same models — and share one cached response for the same URL.
 */
const MENU_PRODUCTS_PAGE_SIZE = 24;

/**
 * Storefront chrome. Server Component — the category nav comes straight from
 * the API in the active language, so adding a category in the admin (Phase 3)
 * surfaces it here with no code change.
 *
 * The `<nav>` is deliberately *not* `relative`: the sticky `<header>` is the
 * positioned ancestor, so the mobile panel and the desktop flyout both drop
 * below the whole bar and span the full width of the viewport rather than the
 * content column. `CartLink` positions its own preview and is unaffected.
 *
 * Below `lg` the category toggle moves to the far right, after the cart, so
 * the bar reads logo — controls — menu, the way a phone thumb expects it.
 *
 * A failed product request empties that category's flyout rather than the
 * header: the link still works, it just opens nothing on hover.
 */
export async function SiteHeader() {
  const [context, t] = await Promise.all([getRequestContext(), getTranslations('nav')]);
  const { locale } = context;
  const categories = await getCategories({ locale }).catch(() => []);
  const menus: CategoryMenu[] = await Promise.all(
    categories.map(async (category) => {
      const products = await getProducts(context, {
        category: category.slug,
        pageSize: MENU_PRODUCTS_PAGE_SIZE,
      })
        .then((page) => page.items)
        .catch(() => []);

      return {
        slug: category.slug,
        name: category.name,
        columns: buildMenuColumns(category, products),
      };
    }),
  );

  return (
    <header className="border-line bg-surface/80 sticky top-0 z-10 border-b backdrop-blur">
      <nav
        aria-label={t('primary')}
        className="mx-auto flex max-w-6xl items-center gap-5 px-6 py-3 sm:gap-8"
      >
        <Link href="/" aria-label={t('home')} className="shrink-0">
          <Logo priority className="h-5 w-auto sm:h-6" />
        </Link>

        <CategoryNav menus={menus} />

        {/* Icons rather than words: "Корзина" and "Аккаунт" next to a language
            switcher overflowed a 375px screen. Each carries its name for a
            screen reader, and the tooltip for a mouse. */}
        <div className="ml-auto flex items-center gap-5 sm:gap-6">
          <LanguageSwitcher current={locale} />
          <AccountLink />
          <CartLink />
        </div>
      </nav>
    </header>
  );
}
