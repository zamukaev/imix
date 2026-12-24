import type { Locale } from '@imix/types';

/**
 * How to reach the shop: one place, read by the footer, the contacts page and
 * the page's structured data, so the three can never disagree.
 *
 * Only language-neutral facts live here. The address is words, so it is in
 * the message catalogues (`contacts.street`, `contacts.city`) in both
 * languages, like every other shopper-facing string.
 */

type GeoPoint = {
  readonly lat: number;
  readonly lon: number;
};

export type StoreContacts = {
  readonly phone: {
    /** What `tel:` dials and structured data publishes. */
    readonly e164: string;
    /** What a person reads: grouped the way a Russian number is said aloud. */
    readonly display: string;
  };
  /** The WhatsApp account reservations and questions go to, in E.164. */
  readonly whatsapp: string;
  /**
   * Not set up yet. Every surface renders it only when present, so filling it
   * in here is the whole change.
   */
  readonly email: string | null;
  /** The building, as Yandex Maps places it — not the street's centre. */
  readonly geo: GeoPoint;
  /** Local time, 24-hour, the same every day of the week. */
  readonly hours: { readonly opens: string; readonly closes: string };
};

export const STORE_CONTACTS: StoreContacts = {
  phone: { e164: '+79280005383', display: '+7 928 000-53-83' },
  whatsapp: '+79280005383',
  email: null,
  geo: { lat: 43.321652, lon: 45.6816 },
  hours: { opens: '10:00', closes: '21:00' },
};

const EVERY_DAY = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

/** A street-level view: close enough to see the building and its block. */
const MAP_ZOOM = 17;

const YANDEX_MAPS_ORIGIN = 'https://yandex.ru';

/** Yandex's own interface languages for the embedded widget. */
const YANDEX_LANG: Record<Locale, string> = {
  ru: 'ru_RU',
  en: 'en_US',
};

/**
 * Yandex writes a point longitude first (`ll=lon,lat`) — the reverse of how
 * people and most APIs say it, and the one mistake here that would still render
 * a map, just of somewhere in Iran.
 */
function lonLat({ lat, lon }: GeoPoint): string {
  return `${lon},${lat}`;
}

/**
 * A query string Yandex can read. `URLSearchParams` writes the commas inside a
 * point as `%2C`, and the map widget takes that as no point at all: the pin
 * disappears and the map centres somewhere near. Commas and the route's `~`
 * separator are left as they are; everything else is still encoded.
 */
function yandexQuery(params: Record<string, string>): string {
  return Object.entries(params)
    .map(([key, value]) => {
      const encoded = encodeURIComponent(value).replace(/%2C/g, ',').replace(/%7E/g, '~');
      return `${key}=${encoded}`;
    })
    .join('&');
}

export function telHref(e164: string): string {
  return `tel:${e164}`;
}

export function mailtoHref(email: string): string {
  return `mailto:${email}`;
}

/** The shop in Yandex Maps, with a pin: the app on a phone, the site elsewhere. */
export function yandexMapsUrl(geo: GeoPoint): string {
  const query = yandexQuery({
    ll: lonLat(geo),
    pt: lonLat(geo),
    z: String(MAP_ZOOM),
  });

  return `${YANDEX_MAPS_ORIGIN}/maps/?${query}`;
}

/**
 * A route *to* the shop from wherever the visitor is. `rtext` is `from~to`
 * with each end latitude first — unlike `ll` — and an empty `from` means
 * "my location".
 */
export function yandexRouteUrl(geo: GeoPoint): string {
  const query = yandexQuery({
    rtext: `~${geo.lat},${geo.lon}`,
    rtt: 'auto',
  });

  return `${YANDEX_MAPS_ORIGIN}/maps/?${query}`;
}

/**
 * The map widget for an `<iframe>`. No API key and no script on our side: the
 * frame is Yandex's page, and costs nothing until it scrolls into view.
 */
export function yandexMapEmbedUrl(geo: GeoPoint, locale: Locale): string {
  const query = yandexQuery({
    ll: lonLat(geo),
    pt: `${lonLat(geo)},pm2rdm`,
    z: String(MAP_ZOOM),
    lang: YANDEX_LANG[locale],
  });

  return `${YANDEX_MAPS_ORIGIN}/map-widget/v1/?${query}`;
}

type StoreAddressText = {
  readonly street: string;
  readonly city: string;
  readonly region: string;
};

/**
 * Schema.org `Store` for the contacts page — what lets a search engine show
 * the shop's address, phone and pin in a local result instead of guessing them
 * from the page text.
 */
export function storeStructuredData(
  contacts: StoreContacts,
  address: StoreAddressText,
  pageUrl: string,
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Store',
    name: 'iMIX',
    url: pageUrl,
    telephone: contacts.phone.e164,
    ...(contacts.email ? { email: contacts.email } : {}),
    address: {
      '@type': 'PostalAddress',
      streetAddress: address.street,
      addressLocality: address.city,
      addressRegion: address.region,
      addressCountry: 'RU',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: contacts.geo.lat,
      longitude: contacts.geo.lon,
    },
    hasMap: yandexMapsUrl(contacts.geo),
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: EVERY_DAY,
      opens: contacts.hours.opens,
      closes: contacts.hours.closes,
    },
  };
}

/**
 * JSON for an inline `<script>`. `JSON.stringify` leaves `<` alone, so a value
 * containing `</script>` would end the tag early; escaping it keeps the JSON
 * identical and the HTML closed.
 */
export function inlineJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}
