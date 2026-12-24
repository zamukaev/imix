import { describe, expect, it } from 'vitest';
import { isBrokenTileLink, tileLinkOptions, type TileLinkLabels } from './tile-link-options';

const LABELS: TileLinkLabels = {
  none: 'Без ссылки',
  pages: 'Страницы',
  categories: 'Разделы',
  products: 'Товары',
  static: { '/': 'Главная', '/cart': 'Корзина', '/login': 'Вход', '/register': 'Регистрация' },
};

const TARGETS = {
  categories: [{ slug: 'watch', nameRu: 'Часы', nameEn: 'Watch' }],
  products: [{ slug: 'iphone-18', nameRu: 'Айфон 18', nameEn: 'iPhone 18' }],
};

describe('tileLinkOptions', () => {
  it('builds the path from the slug, so nobody types it', () => {
    const options = tileLinkOptions(TARGETS, 'ru', LABELS);

    expect(options).toContainEqual({ value: '/watch', label: 'Часы', group: 'Разделы' });
    expect(options).toContainEqual({
      value: '/product/iphone-18',
      label: 'Айфон 18',
      group: 'Товары',
    });
  });

  it('names the pages in the language of the admin', () => {
    const labels = tileLinkOptions(TARGETS, 'en', LABELS).map((option) => option.label);

    expect(labels).toContain('Watch');
    expect(labels).toContain('iPhone 18');
  });

  it('starts with "no link", so a button can be cleared', () => {
    expect(tileLinkOptions(TARGETS, 'ru', LABELS)[0]).toEqual({
      value: '',
      label: 'Без ссылки',
    });
  });

  it('gives every option its own value', () => {
    const values = tileLinkOptions(TARGETS, 'ru', LABELS).map((option) => option.value);

    expect(new Set(values).size).toBe(values.length);
  });
});

describe('isBrokenTileLink', () => {
  const options = tileLinkOptions(TARGETS, 'ru', LABELS);

  it.each(['', '/', '/watch', '/product/iphone-18'])('accepts "%s"', (href) => {
    expect(isBrokenTileLink(href, options)).toBe(false);
  });

  it.each(['/phones', '/product/iphone-99', '/en/watch'])('flags "%s"', (href) => {
    expect(isBrokenTileLink(href, options)).toBe(true);
  });
});
