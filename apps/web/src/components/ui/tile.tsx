import type { ReactNode } from 'react';
import Image from 'next/image';
import { isServedAsStored } from '@/lib/image-source';

/**
 * The marketing surface, as described in ARCHITECTURE.md §5.1.
 *
 * A tile is a full-bleed unit carrying one idea: a headline, at most one
 * supporting line, at most two actions, and a product image *below* the text —
 * never behind it. The shape of these props is the design rule: there is no way
 * to pass a third action or a second paragraph.
 *
 * Server Component. Nothing here is interactive, so the marketing surface costs
 * no client JavaScript.
 */

export type TileSurface = 'light' | 'white' | 'dark';

/**
 * Sets the `--surface-*` contract that `Button` and muted text read from.
 * Exported for the admin preview, which has to paint the same ground.
 */
export const TILE_SURFACE_CLASS: Record<TileSurface, string> = {
  light: 'bg-surface-alt',
  white: 'bg-surface',
  dark: 'surface-dark bg-surface-dark',
};

type TileSize = 'full' | 'half';

/**
 * The `tile-cover` variant's media query, for the image's `sizes` — a string
 * there cannot reference CSS. Kept in step with `globals.css`.
 */
const TILE_COVER_MEDIA = '(min-width: 77rem) and (min-aspect-ratio: 141 / 100)';

/**
 * A half tile keeps the full tile's proportions one step down the scale, rather
 * than shrinking the same type — which is what stops a pair from looking like a
 * squeezed hero.
 */
const SIZES: Record<
  TileSize,
  {
    section: string;
    /** Outside `tile-cover` a tile with artwork is as tall as copy plus band. */
    sectionWithMedia: string;
    /**
     * What the artwork is drawn at. Covering, the tile's own width; as a band,
     * the 8:5 window holds up to ~2.7 tile widths of a hero, so ask for that.
     */
    mediaSizes: string;
    headline: string;
    subhead: string;
    pad: string;
  }
> = {
  full: {
    section: 'min-h-tile',
    sectionWithMedia: 'tile-cover:min-h-tile',
    mediaSizes: `${TILE_COVER_MEDIA} 100vw, 270vw`,
    // Display type only from `lg` up. Not a wrapping concern — it is the copy
    // *block* height: at 72px the headline, subhead and pills together outgrow
    // the top ~39% of the tile that the artwork reserves for them, and the
    // buttons land on the device. Measured across 375/768/1024/1280 at viewport
    // heights 640–900.
    headline: 'text-headline lg:text-display',
    subhead: 'text-lg lg:text-subhead',
    pad: 'px-6 pt-16 sm:pt-24',
  },
  half: {
    section: 'min-h-tile-half',
    sectionWithMedia: 'tile-cover:min-h-tile-half',
    // Side by side from `sm`, so a band is half the screen there.
    mediaSizes: `${TILE_COVER_MEDIA} 50vw, (min-width: 40rem) 135vw, 270vw`,
    headline: 'text-subhead lg:text-headline',
    subhead: 'text-base lg:text-lg',
    pad: 'px-6 pt-12 sm:pt-16',
  },
};

export type TileMedia = {
  src: string;
  /**
   * Empty for a device shot the headline already names — the common case.
   * Spell it out only when the image says something the text does not.
   */
  alt: string;
  /** Set on the first tile of a page so its image is not lazy-loaded. */
  priority?: boolean;
};

export type TileProps = {
  headline: ReactNode;
  subhead?: ReactNode;
  surface?: TileSurface;
  /**
   * One action, or two in the order primary then ghost. A tuple rather than an
   * array so a third CTA does not type-check.
   */
  actions?: readonly [ReactNode] | readonly [ReactNode, ReactNode];
  media?: TileMedia;
  /** `h1` on the first tile of a page, `h2` everywhere else. */
  as?: 'h1' | 'h2';
};

type InternalTileProps = TileProps & { size?: TileSize };

export function Tile({
  headline,
  subhead,
  surface = 'light',
  actions,
  media,
  as: Heading = 'h2',
  size = 'full',
}: InternalTileProps) {
  const scale = SIZES[size];

  return (
    <section
      className={[
        'relative flex flex-col items-center overflow-hidden text-center',
        TILE_SURFACE_CLASS[surface],
        media ? scale.sectionWithMedia : scale.section,
      ].join(' ')}
    >
      {media ? (
        // The artwork *is* the tile, not a band inside it: one surface, with the
        // copy set on the empty upper third the shot reserves for it. A separate
        // media strip below the text leaves a seam wherever the tile's own
        // colour and the artwork's background differ.
        //
        // `object-cover` on artwork far wider than any tile always fits the
        // height exactly and trims the sides, so the device keeps the vertical
        // placement the photographer framed — low in the frame, clear of the
        // copy. `surface` still decides the text colour, and shows through as
        // the ground on a tile that has no image yet.
        // `fill` rather than a width and a height: the artwork is far wider than
        // any tile and its intrinsic size is not the point — the tile's own box
        // is.
        //
        // That needs a tile wide for its height (`tile-cover`, defined in
        // `globals.css`); on a phone, a tablet or a 1024 laptop, covering with a
        // 4:1 banner keeps only a middle slice and the device is cut off at
        // both sides. There the artwork becomes a band in the flow, under the
        // actions (`order-last`, so the DOM order that keeps the copy painted
        // above the artwork when covering stays), and the tile is only as tall
        // as copy plus band. `mt-auto` pins the band to the foot of the tile,
        // so two halves side by side end level even when one has more copy.
        //
        // The band is sized by the tile's *width*: the artwork is covered into
        // a `tile-art-sm` window and only the lower `tile-media-sm` of it is
        // shown, trimming the headroom the banners keep for desktop copy. See
        // the tokens for the numbers.
        <div className="relative order-last mt-auto aspect-tile-media-sm w-full overflow-hidden tile-cover:absolute tile-cover:inset-0 tile-cover:order-none tile-cover:aspect-auto">
          <div className="absolute inset-x-0 bottom-0 aspect-tile-art-sm tile-cover:inset-0 tile-cover:aspect-auto">
            <Image
              src={media.src}
              unoptimized={isServedAsStored(media.src)}
              alt={media.alt}
              fill
              sizes={scale.mediaSizes}
              priority={media.priority}
              className="object-cover object-bottom tile-cover:object-center"
            />
          </div>
        </div>
      ) : null}

      <div
        className={[
          'relative flex flex-col items-center',
          scale.pad,
          // The air between the actions and a band under them.
          media ? 'pb-tile-media-gap-sm tile-cover:pb-0' : '',
        ].join(' ')}
      >
        <Heading
          className={[
            'max-w-headline font-semibold text-balance text-(--surface-ink)',
            scale.headline,
          ].join(' ')}
        >
          {headline}
        </Heading>

        {subhead ? (
          <p
            className={[
              'mt-3 max-w-prose text-(--surface-ink-muted)',
              scale.subhead,
            ].join(' ')}
          >
            {subhead}
          </p>
        ) : null}

        {actions ? (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {actions}
          </div>
        ) : null}
      </div>

    </section>
  );
}

export type TilePairProps = {
  left: TileProps;
  right: TileProps;
};

/**
 * Two half tiles in a row, stacked on a phone.
 *
 * Takes its tiles as props rather than children so the pair — not the caller —
 * decides they are halves. "Half tiles come in pairs" is then structural: there
 * is no way to leave one at full size or to put three in a row.
 */
export function TilePair({ left, right }: TilePairProps) {
  return (
    <div className="grid gap-gutter sm:grid-cols-2">
      <Tile {...left} size="half" />
      <Tile {...right} size="half" />
    </div>
  );
}

/**
 * The stack itself. Tiles are separated by a hairline of page background, which
 * is what removes the need for a border between two adjacent surfaces.
 */
export function TileStack({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-gutter">{children}</div>;
}
