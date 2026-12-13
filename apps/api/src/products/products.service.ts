import { Injectable, NotFoundException } from '@nestjs/common';
import {
  DEFAULT_CURRENCY,
  DEFAULT_LOCALE,
  type Currency,
  type Locale,
  type Paginated,
  type ProductColorDto,
  type ProductDetailDto,
  type ProductListItemDto,
  type ProductVariantDto,
} from '@imix/types';
import { Prisma } from '@prisma/client';
import { amount, optionalText, priceColumn, text } from '../common/localisation';
import { PrismaService } from '../prisma/prisma.service';
import {
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  FindProductsQueryDto,
} from './dto/find-products-query.dto';

/**
 * Columns a catalogue grid needs — deliberately not the descriptions.
 *
 * Both translations and both prices are selected and one of each is chosen in
 * the mappers below. The alternative, building the column list per request,
 * would trade a few bytes on the wire for a `Prisma.ProductSelect` that no
 * longer type-checks.
 */
const listSelect = {
  id: true,
  slug: true,
  nameRu: true,
  nameEn: true,
  taglineRu: true,
  taglineEn: true,
  brand: true,
  basePriceRub: true,
  basePriceUsd: true,
  images: true,
  navImageUrl: true,
  featured: true,
  category: { select: { slug: true, nameRu: true, nameEn: true } },
  group: { select: { slug: true, nameRu: true, nameEn: true } },
  // Only for the cover: a product sold by finish may keep its photographs on
  // its colours and none on itself. See `coverImages`.
  colors: {
    select: { images: true },
    orderBy: [{ position: 'asc' }, { slug: 'asc' }],
  },
} satisfies Prisma.ProductSelect;

const variantSelect = {
  id: true,
  sku: true,
  labelRu: true,
  labelEn: true,
  colorId: true,
  config: true,
  priceRub: true,
  priceUsd: true,
  stock: true,
} satisfies Prisma.ProductVariantSelect;

const colorSelect = {
  id: true,
  slug: true,
  nameRu: true,
  nameEn: true,
  hex: true,
  images: true,
} satisfies Prisma.ProductColorSelect;

type ProductListRow = Prisma.ProductGetPayload<{ select: typeof listSelect }>;
type ProductVariantRow = Prisma.ProductVariantGetPayload<{
  select: typeof variantSelect;
}>;
type ProductColorRow = Prisma.ProductColorGetPayload<{
  select: typeof colorSelect;
}>;

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findMany(
    query: FindProductsQueryDto,
  ): Promise<Paginated<ProductListItemDto>> {
    const page = query.page ?? DEFAULT_PAGE;
    const pageSize = query.pageSize ?? DEFAULT_PAGE_SIZE;
    const locale = query.locale ?? DEFAULT_LOCALE;
    const currency = query.currency ?? DEFAULT_CURRENCY;

    const where: Prisma.ProductWhereInput = {
      ...(query.category ? { category: { slug: query.category } } : {}),
      ...(query.featured === undefined ? {} : { featured: query.featured }),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        select: listSelect,
        orderBy: [{ featured: 'desc' }, { createdAt: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      items: items.map((item) => toListItem(item, locale, currency)),
      page,
      pageSize,
      total,
    };
  }

  async findBySlug(
    slug: string,
    locale: Locale = DEFAULT_LOCALE,
    currency: Currency = DEFAULT_CURRENCY,
  ): Promise<ProductDetailDto> {
    const product = await this.prisma.product.findUnique({
      where: { slug },
      select: {
        ...listSelect,
        descriptionRu: true,
        descriptionEn: true,
        model3dUrl: true,
        colors: {
          select: colorSelect,
          // The swatch row is an ordered thing an admin arranges; `position` is
          // that arrangement, and the slug breaks ties so the order is stable
          // rather than whatever the database felt like returning.
          orderBy: [{ position: 'asc' }, { slug: 'asc' }],
        },
        variants: {
          select: variantSelect,
          // Cheapest first *in the currency being shown* — the two price lists
          // are set by hand and need not rank variants identically.
          orderBy: { [priceColumn(currency)]: 'asc' },
        },
      },
    });

    if (!product) {
      throw new NotFoundException(`No product with slug "${slug}"`);
    }

    return {
      ...toListItem(product, locale, currency),
      description: text(locale, {
        ru: product.descriptionRu,
        en: product.descriptionEn,
      }),
      model3dUrl: product.model3dUrl,
      // The gallery's own fallback for a colour without photographs. Borrowing
      // another finish's photo here would show a shopper the wrong colour.
      images: product.images,
      colors: product.colors.map((color) => toColor(color, locale)),
      variants: product.variants.map((variant) =>
        toVariant(variant, locale, currency),
      ),
    };
  }
}

/** Maps a Prisma row onto the public DTO so DB columns never leak by accident. */
function toListItem(
  product: ProductListRow,
  locale: Locale,
  currency: Currency,
): ProductListItemDto {
  return {
    id: product.id,
    slug: product.slug,
    name: text(locale, { ru: product.nameRu, en: product.nameEn }),
    tagline: optionalText(locale, {
      ru: product.taglineRu,
      en: product.taglineEn,
    }),
    brand: product.brand,
    basePrice: amount(currency, {
      RUB: product.basePriceRub,
      USD: product.basePriceUsd,
    }),
    currency,
    images: coverImages(product),
    navImage: product.navImageUrl,
    featured: product.featured,
    category: {
      slug: product.category.slug,
      name: text(locale, {
        ru: product.category.nameRu,
        en: product.category.nameEn,
      }),
    },
    group: product.group
      ? {
          slug: product.group.slug,
          name: text(locale, {
            ru: product.group.nameRu,
            en: product.group.nameEn,
          }),
        }
      : null,
  };
}

/**
 * The photographs a card shows for a product.
 *
 * A product sold by finish often has its photographs on its colours and none of
 * its own — the detail page is fine with that, since its gallery follows the
 * chosen colour, but a catalogue card would be an empty white square. Such a
 * product is shown by its first photographed finish instead.
 */
function coverImages(product: Pick<ProductListRow, 'images' | 'colors'>): string[] {
  if (product.images.length > 0) {
    return product.images;
  }

  return product.colors.find((color) => color.images.length > 0)?.images ?? [];
}

function toVariant(
  variant: ProductVariantRow,
  locale: Locale,
  currency: Currency,
): ProductVariantDto {
  return {
    id: variant.id,
    sku: variant.sku,
    label: text(locale, { ru: variant.labelRu, en: variant.labelEn }),
    colorId: variant.colorId,
    config: variant.config,
    price: amount(currency, { RUB: variant.priceRub, USD: variant.priceUsd }),
    stock: variant.stock,
  };
}

function toColor(color: ProductColorRow, locale: Locale): ProductColorDto {
  return {
    id: color.id,
    slug: color.slug,
    name: text(locale, { ru: color.nameRu, en: color.nameEn }),
    hex: color.hex,
    images: color.images,
  };
}
