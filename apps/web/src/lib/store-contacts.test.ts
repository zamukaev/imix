import { describe, expect, it } from 'vitest';
import {
  STORE_CONTACTS,
  inlineJson,
  storeStructuredData,
  telHref,
  yandexMapEmbedUrl,
  yandexMapsUrl,
  yandexRouteUrl,
} from './store-contacts';

const geo = { lat: 43.321652, lon: 45.6816 };

function params(url: string): URLSearchParams {
  return new URL(url).searchParams;
}

describe('store contacts', () => {
  it('dials the number without the spaces and dashes it is shown with', () => {
    expect(telHref(STORE_CONTACTS.phone.e164)).toBe('tel:+79280005383');
    expect(STORE_CONTACTS.phone.display.replace(/[^\d+]/g, '')).toBe(
      STORE_CONTACTS.phone.e164,
    );
  });

  it('pins the map longitude first, the way Yandex reads a point', () => {
    expect(params(yandexMapsUrl(geo)).get('pt')).toBe('45.6816,43.321652');
    expect(params(yandexMapEmbedUrl(geo, 'ru')).get('pt')).toBe('45.6816,43.321652,pm2rdm');
  });

  it('routes from the visitor to the shop, latitude first', () => {
    expect(params(yandexRouteUrl(geo)).get('rtext')).toBe('~43.321652,45.6816');
  });

  it('shows the embedded map in the language of the page', () => {
    expect(params(yandexMapEmbedUrl(geo, 'ru')).get('lang')).toBe('ru_RU');
    expect(params(yandexMapEmbedUrl(geo, 'en')).get('lang')).toBe('en_US');
  });

  it('publishes an email only once there is one', () => {
    const address = { street: 'ул. Хамзата У. Орзамиева, 5А', city: 'Грозный', region: 'ЧР' };
    const url = 'https://imix.example/contacts';

    expect(storeStructuredData(STORE_CONTACTS, address, url)).not.toHaveProperty('email');
    expect(
      storeStructuredData({ ...STORE_CONTACTS, email: 'shop@imix.example' }, address, url),
    ).toHaveProperty('email', 'shop@imix.example');
  });

  it('publishes the same opening hours for all seven days', () => {
    const address = { street: 'ул. Хамзата У. Орзамиева, 5А', city: 'Грозный', region: 'ЧР' };
    const { openingHoursSpecification: hours } = storeStructuredData(
      STORE_CONTACTS,
      address,
      'https://imix.example/contacts',
    );

    expect(hours).toMatchObject({ opens: '10:00', closes: '21:00' });
    expect(hours).toHaveProperty('dayOfWeek.length', 7);
  });

  it('cannot close the script tag it is inlined into', () => {
    const json = inlineJson({ name: '</script><script>alert(1)</script>' });

    expect(json).not.toContain('</script>');
    expect(JSON.parse(json)).toEqual({ name: '</script><script>alert(1)</script>' });
  });
});

describe('Yandex links', () => {
  it('keep the commas in a point unencoded, which the map widget needs to place the pin', () => {
    expect(yandexMapEmbedUrl(geo, 'ru')).toContain('pt=45.6816,43.321652,pm2rdm');
    expect(yandexMapsUrl(geo)).toContain('ll=45.6816,43.321652');
    expect(yandexRouteUrl(geo)).toContain('rtext=~43.321652,45.6816');
  });
});
