import {
  TILE_STATIC_HREFS,
  type AdminCategoryDto,
  type AdminProductListItemDto,
  type Locale,
  type TileStaticHref,
} from '@imix/types';
import type { SelectOption } from '@/components/ui/select';

/** What the catalogue contributes to the picker: a name and a slug. */
export type TileLinkTargets = {
  categories: readonly Pick<AdminCategoryDto, 'slug' | 'nameRu' | 'nameEn'>[];
  products: readonly Pick<AdminProductListItemDto, 'slug' | 'nameRu' | 'nameEn'>[];
};

export type TileLinkLabels = {
  none: string;
  pages: string;
  categories: string;
  products: string;
  static: Record<TileStaticHref, string>;
};

/**
 * Every page a home tile's button can lead to, as options for a dropdown.
 *
 * The value of an option *is* the href, built here from the slug, so nobody has
 * to know what a path looks like, and one that does not exist cannot be picked.
 * The API still resolves the href on save: a product may be deleted while the
 * form is open.
 */
export function tileLinkOptions(
  { categories, products }: TileLinkTargets,
  locale: Locale,
  labels: TileLinkLabels,
): SelectOption[] {
  const nameOf = (row: { nameRu: string; nameEn: string }) =>
    locale === 'en' ? row.nameEn : row.nameRu;

  return [
    { value: '', label: labels.none },
    ...categories.map((category) => ({
      value: `/${category.slug}`,
      label: nameOf(category),
      group: labels.categories,
    })),
    ...products.map((product) => ({
      value: `/product/${product.slug}`,
      label: nameOf(product),
      group: labels.products,
    })),
    ...TILE_STATIC_HREFS.map((href) => ({
      value: href,
      label: labels.static[href],
      group: labels.pages,
    })),
  ];
}

/**
 * True for a stored link whose page is gone, e.g. a product renamed since. The
 * form has to say so: silently showing "no link" would hide what is wrong.
 */
export function isBrokenTileLink(href: string, options: readonly SelectOption[]): boolean {
  return !options.some((option) => option.value === href);
}
