import type { CategoryDto, ProductListItemDto } from '@imix/types';

/**
 * The header's category flyout, reduced to what it renders. Built on the
 * server so the client island receives a few names and slugs per category
 * instead of whole product list items with prices and gallery URLs.
 */

/**
 * Past this a column is taller than a laptop screen under the header, and the
 * category page — one click away — is the better place to browse the rest.
 */
export const MAX_MENU_MODELS_PER_COLUMN = 8;

export type MenuModel = {
  slug: string;
  name: string;
};

export type MenuColumn = {
  /** Stable React key: the group's slug, or a fixed key for the ungrouped column. */
  key: string;
  /** Null for the ungrouped column; the flyout supplies its generic label. */
  heading: string | null;
  models: MenuModel[];
};

export type CategoryMenu = {
  slug: string;
  name: string;
  columns: MenuColumn[];
};

const UNGROUPED_KEY = '__ungrouped';

function toModel(product: ProductListItemDto): MenuModel {
  return { slug: product.slug, name: product.name };
}

function cap(models: MenuModel[]): MenuModel[] {
  return models.slice(0, MAX_MENU_MODELS_PER_COLUMN);
}

/**
 * One column per group, in the category's own group order — the same tabs the
 * category page shows, so the menu and the page agree. A category with fewer
 * than two groups has no tabs on its page, and gets a single column here for
 * the same reason. Products filed under no group go last, in a column of their
 * own; empty groups are dropped rather than shown as a bare heading.
 */
export function buildMenuColumns(
  category: Pick<CategoryDto, 'groups'>,
  products: readonly ProductListItemDto[],
): MenuColumn[] {
  if (products.length === 0) {
    return [];
  }

  if (category.groups.length < 2) {
    return [{ key: UNGROUPED_KEY, heading: null, models: cap(products.map(toModel)) }];
  }

  const grouped = category.groups
    .map((group) => ({
      key: group.slug,
      heading: group.name,
      models: cap(
        products.filter((product) => product.group?.slug === group.slug).map(toModel),
      ),
    }))
    .filter((column) => column.models.length > 0);

  const known = new Set(category.groups.map((group) => group.slug));
  const ungrouped = products.filter(
    (product) => product.group === null || !known.has(product.group.slug),
  );

  return ungrouped.length > 0
    ? [...grouped, { key: UNGROUPED_KEY, heading: null, models: cap(ungrouped.map(toModel)) }]
    : grouped;
}
