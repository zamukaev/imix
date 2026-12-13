'use client';

import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import type { Route } from 'next';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import type { CategoryMenu } from '@/lib/category-menu';

/**
 * How long the pointer must rest on a category before its flyout opens. Without
 * it, sweeping the mouse across the bar towards the cart flashes every flyout
 * on the way. Once one is open, moving to a neighbour switches at once.
 */
const OPEN_DELAY_MS = 120;
/**
 * Grace period after the pointer leaves. The link sits in the middle of the
 * bar and the flyout starts at its bottom edge, so the way down crosses a strip
 * of header that belongs to neither — this is what carries the pointer over it.
 */
const CLOSE_DELAY_MS = 200;
/** Gap between one flyout link fading in and the next. */
const STAGGER_MS = 25;

/**
 * The category list in the header.
 *
 * Six categories do not fit next to the switchers below `lg`. Measured, not
 * guessed: at 375 they overflowed the viewport by a full screen width, and at
 * 768 they still pushed the cart link 39px past the right edge — which is why
 * the breakpoint is `lg` rather than the `sm` this started at. Above it they
 * sit inline; below it they collapse behind a toggle and drop out of the header
 * as a panel.
 *
 * Above `lg` each category also has a flyout: hovering it drops a full-width
 * panel under the header with that category's models. Every flyout is a
 * shortcut to pages the category link already reaches, so nothing depends on
 * it — touch never sees it, and the keyboard reaches it through a small toggle
 * after each link that stays invisible until it is focused. That toggle is what
 * keeps a Tab through the bar to one stop per category instead of walking
 * through every model.
 *
 * Only the *categories* collapse. The currency and language switchers stay
 * visible at every width: they are two characters each, and burying the price
 * currency behind a menu on the screen where prices matter most would be a poor
 * trade.
 */
export function CategoryNav({ menus }: { menus: CategoryMenu[] }) {
  const t = useTranslations('nav');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const pathname = usePathname();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const clearTimer = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  const close = useCallback(() => {
    clearTimer();
    setActive(null);
  }, [clearTimer]);

  // Client-side navigation keeps the DOM, so a panel would otherwise stay open
  // behind the page the shopper just asked for.
  useEffect(() => {
    setMobileOpen(false);
    close();
  }, [pathname, close]);

  useEffect(() => clearTimer, [clearTimer]);

  useEffect(() => {
    if (active === null) {
      return;
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') {
        return;
      }

      // Hand focus back to the toggle if it was inside the flyout, so a
      // keyboard user is not left focused on something that just vanished.
      const toggle = rootRef.current?.querySelector<HTMLButtonElement>(
        `[data-flyout-toggle="${active}"]`,
      );

      if (toggle && rootRef.current?.contains(document.activeElement)) {
        toggle.focus();
      }

      close();
    }

    document.addEventListener('keydown', closeOnEscape);

    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [active, close]);

  function hoverCategory(event: PointerEvent, menu: CategoryMenu) {
    if (event.pointerType !== 'mouse') {
      return;
    }

    clearTimer();

    if (menu.columns.length === 0) {
      // Nothing to show — but leaving the previous flyout open under a
      // different category would be worse than closing it.
      setActive(null);
      return;
    }

    if (active !== null) {
      setActive(menu.slug);
      return;
    }

    timer.current = setTimeout(() => setActive(menu.slug), OPEN_DELAY_MS);
  }

  function leave(event: PointerEvent) {
    if (event.pointerType !== 'mouse') {
      return;
    }

    clearTimer();
    timer.current = setTimeout(() => setActive(null), CLOSE_DELAY_MS);
  }

  return (
    <div
      ref={rootRef}
      // Last in the bar below `lg`, where all that is left of it is the menu
      // toggle; in place between the logo and the controls above it.
      className="order-last flex items-center lg:order-none lg:flex-1"
      onPointerEnter={clearTimer}
      onPointerLeave={leave}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          close();
        }
      }}
    >
      <ul className="hidden items-center gap-6 text-sm lg:flex">
        {menus.map((menu) => {
          const isActive = active === menu.slug;
          const flyoutId = `category-flyout-${menu.slug}`;

          return (
            <li key={menu.slug} className="flex items-center">
              <Link
                href={`/${menu.slug}` as Route}
                onPointerEnter={(event) => hoverCategory(event, menu)}
                className={`${isActive ? 'text-ink' : 'text-ink-muted'} hover:text-ink transition-colors`}
              >
                {menu.name}
              </Link>

              {menu.columns.length > 0 ? (
                <>
                  <button
                    type="button"
                    data-flyout-toggle={menu.slug}
                    onClick={() => (isActive ? close() : setActive(menu.slug))}
                    aria-expanded={isActive}
                    aria-controls={flyoutId}
                    aria-label={t('categoryMenu', { category: menu.name })}
                    // Zero-width until focused: a pointer user has hover, so the
                    // chevron would only be clutter between the names.
                    className="text-ink-muted focus-visible:text-ink w-0 overflow-hidden rounded-full outline-none focus-visible:ml-1 focus-visible:w-4 focus-visible:ring-2 focus-visible:ring-(--surface-ink)/20"
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 16 16"
                      className={`size-4 motion-safe:transition-transform ${isActive ? 'rotate-180' : ''}`}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M4 6l4 4 4-4" />
                    </svg>
                  </button>

                  <CategoryFlyout id={flyoutId} menu={menu} open={isActive} />
                </>
              ) : null}
            </li>
          );
        })}
      </ul>

      {/* Dims the page under an open flyout, so the panel reads as a layer on
          top rather than as part of whatever tile happens to be below it. It
          takes no pointer events: moving onto the page is how the flyout is
          dismissed. */}
      <div
        aria-hidden="true"
        className={`bg-ink/20 pointer-events-none absolute inset-x-0 top-full -z-10 hidden h-screen motion-safe:transition-opacity motion-safe:duration-300 lg:block ${
          active === null ? 'opacity-0' : 'opacity-100'
        }`}
      />

      <button
        type="button"
        onClick={() => setMobileOpen((wasOpen) => !wasOpen)}
        aria-expanded={mobileOpen}
        aria-controls="category-menu"
        className="text-ink-muted hover:text-ink -m-2 rounded-full p-2 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-(--surface-ink)/20 lg:hidden"
      >
        <span className="sr-only">{t('menu')}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        >
          {mobileOpen ? (
            <>
              <path d="M5 5l10 10" />
              <path d="M15 5L5 15" />
            </>
          ) : (
            <>
              <path d="M3 6h14" />
              <path d="M3 10h14" />
              <path d="M3 14h14" />
            </>
          )}
        </svg>
      </button>

      {/* Positioned against the sticky header, so it drops below the whole bar
          rather than below the button. */}
      <ul
        id="category-menu"
        hidden={!mobileOpen}
        className="border-line bg-surface absolute inset-x-0 top-full border-b px-6 py-2 lg:hidden"
      >
        {menus.map((menu) => (
          <li key={menu.slug} className="border-line border-b last:border-b-0">
            <Link href={`/${menu.slug}` as Route} className="text-ink block py-3 text-sm">
              {menu.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

type CategoryFlyoutProps = {
  id: string;
  menu: CategoryMenu;
  open: boolean;
};

/**
 * One category's panel. Every flyout is rendered all the time and only toggled
 * with `invisible`: that lets the height and the links animate in both
 * directions, gives a crossfade when the pointer moves from one category to the
 * next, and keeps a closed panel out of the tab order and the accessibility
 * tree. Living inside its own `<li>` puts its links straight after the toggle
 * in the tab order.
 */
function CategoryFlyout({ id, menu, open }: CategoryFlyoutProps) {
  const t = useTranslations('nav');
  let index = 0;
  // A running count across every column, so the stagger flows left to right
  // instead of restarting at the top of each one.
  const stagger = () => ({ transitionDelay: open ? `${index++ * STAGGER_MS}ms` : '0ms' });
  const linkMotion = `motion-safe:transition-[opacity,translate] motion-safe:duration-300 ${
    open ? 'translate-y-0 opacity-100' : '-translate-y-1 opacity-0'
  }`;

  return (
    <div
      id={id}
      className={`border-line bg-surface absolute inset-x-0 top-full grid border-b motion-safe:transition-[grid-template-rows,visibility] motion-safe:duration-300 ${
        open ? 'visible grid-rows-[1fr]' : 'invisible grid-rows-[0fr]'
      }`}
    >
      <div className="overflow-hidden">
        <div className="mx-auto flex max-w-6xl gap-16 px-6 pt-10 pb-14">
          {menu.columns.map((column) => (
            <div key={column.key} className="min-w-40">
              <p style={stagger()} className={`text-ink-muted text-xs ${linkMotion}`}>
                {column.heading ?? t('models')}
              </p>
              <ul className="mt-4 space-y-2">
                {column.models.map((model) => (
                  <li key={model.slug} style={stagger()} className={linkMotion}>
                    <Link
                      href={`/product/${model.slug}` as Route}
                      className="text-ink/85 hover:text-ink text-2xl font-semibold tracking-tight transition-colors"
                    >
                      {model.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div style={stagger()} className={`ml-auto self-end ${linkMotion}`}>
            <Link
              href={`/${menu.slug}` as Route}
              className="text-ink-muted hover:text-ink text-sm font-medium transition-colors"
            >
              {t('shopAll', { category: menu.name })} →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
