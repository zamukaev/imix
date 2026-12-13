import { describe, expect, it } from 'vitest';
import type { ProductGroupDto, ProductListItemDto } from '@imix/types';
import { MAX_MENU_MODELS_PER_COLUMN, buildMenuColumns } from './category-menu';

const LAPTOPS: ProductGroupDto = { slug: 'laptops', name: 'Ноутбуки' };
const DESKTOPS: ProductGroupDto = { slug: 'desktops', name: 'Настольные' };

function product(slug: string, group: ProductGroupDto | null = null): ProductListItemDto {
  return {
    id: slug,
    slug,
    name: slug.toUpperCase(),
    brand: 'Apple',
    tagline: null,
    basePrice: 100_00,
    currency: 'RUB',
    images: [],
    navImage: null,
    featured: false,
    category: { slug: 'mac', name: 'Mac' },
    group,
  };
}

describe('buildMenuColumns', () => {
  it('returns no columns for an empty category, so no flyout opens', () => {
    expect(buildMenuColumns({ groups: [LAPTOPS, DESKTOPS] }, [])).toEqual([]);
  });

  it('puts everything in one unlabelled column when the category has no tabs', () => {
    const columns = buildMenuColumns({ groups: [] }, [product('a'), product('b')]);

    expect(columns).toHaveLength(1);
    expect(columns[0]).toMatchObject({ heading: null });
    expect(columns[0]?.models.map((model) => model.slug)).toEqual(['a', 'b']);
  });

  it('treats a single group like no groups — one tab is not a choice', () => {
    const columns = buildMenuColumns({ groups: [LAPTOPS] }, [product('a', LAPTOPS)]);

    expect(columns).toEqual([
      { key: expect.any(String), heading: null, models: [{ slug: 'a', name: 'A' }] },
    ]);
  });

  it('makes a column per group in group order and drops empty groups', () => {
    const columns = buildMenuColumns({ groups: [DESKTOPS, LAPTOPS, { slug: 'x', name: 'X' }] }, [
      product('air', LAPTOPS),
      product('imac', DESKTOPS),
      product('pro', LAPTOPS),
    ]);

    expect(columns.map((column) => column.heading)).toEqual(['Настольные', 'Ноутбуки']);
    expect(columns[1]?.models.map((model) => model.slug)).toEqual(['air', 'pro']);
  });

  it('collects ungrouped products in a trailing unlabelled column', () => {
    const columns = buildMenuColumns({ groups: [LAPTOPS, DESKTOPS] }, [
      product('loose'),
      product('air', LAPTOPS),
    ]);

    expect(columns.map((column) => column.heading)).toEqual(['Ноутбуки', null]);
    expect(columns[1]?.models.map((model) => model.slug)).toEqual(['loose']);
  });

  it('caps a column so the flyout never outgrows the screen', () => {
    const many = Array.from({ length: MAX_MENU_MODELS_PER_COLUMN + 3 }, (_, index) =>
      product(`m${index}`),
    );

    expect(buildMenuColumns({ groups: [] }, many)[0]?.models).toHaveLength(
      MAX_MENU_MODELS_PER_COLUMN,
    );
  });
});
