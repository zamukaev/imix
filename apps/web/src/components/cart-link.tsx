'use client';

import { useEffect, useState, type PointerEvent } from 'react';
import { useTranslations } from 'next-intl';
import { CartPreview } from '@/components/cart-preview';
import { BagIcon, ICON_CONTROL_CLASS } from '@/components/ui/icons';
import { Link, usePathname } from '@/i18n/navigation';
import { useCartItemCount } from '@/stores/cart-store';

/**
 * Pages that already show the whole cart — a preview of it on top of itself is
 * noise.
 */
const PAGES_WITHOUT_PREVIEW: readonly string[] = ['/cart', '/checkout'];

/**
 * Client island for the header — the cart count only exists in the browser
 * (localStorage), so this can't be a Server Component like the rest of
 * `SiteHeader`. Reads 0 during SSR/hydration and updates once the persisted
 * cart loads, which is an acceptable flash for a count badge.
 *
 * Hovering with a mouse opens `CartPreview` underneath. It is a shortcut for
 * pointer users only: touch has no hover, so a tap still goes straight to
 * `/cart`, and keyboard focus does not open it either — the panel would add a
 * stop per line to every Tab through the header, for content `/cart` already
 * has one Enter away.
 */
export function CartLink() {
  const t = useTranslations('nav');
  const itemCount = useCartItemCount();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const previewAllowed = !PAGES_WITHOUT_PREVIEW.includes(pathname);

  // Following a link inside the panel changes the page, not the pointer's
  // position — without this the panel would still be open on arrival.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) {
      return;
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('keydown', closeOnEscape);

    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [open]);

  function openOnMouse(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse' && previewAllowed) {
      setOpen(true);
    }
  }

  return (
    <div className="relative" onPointerEnter={openOnMouse} onPointerLeave={() => setOpen(false)}>
      <Link href="/cart" aria-label={t('cart')} className={ICON_CONTROL_CLASS}>
        <BagIcon />
        {itemCount > 0 && (
          <span
            // Polite, not assertive: adding something to the cart should be
            // confirmed at the next pause, not by interrupting whatever is being
            // read. The number alone would announce as a bare digit, so the label
            // carries the sentence and the badge is hidden from the reader.
            role="status"
            aria-live="polite"
            // Pinned to the bag's corner rather than beside it, so a count
            // appearing does not shift the icons next to it.
            className="bg-ink text-surface absolute top-0.5 right-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-badge font-semibold tabular-nums"
          >
            <span className="sr-only">{t('cartItems', { count: itemCount })}</span>
            <span aria-hidden="true">{itemCount}</span>
          </span>
        )}
      </Link>

      {previewAllowed ? <CartPreview open={open} /> : null}
    </div>
  );
}
