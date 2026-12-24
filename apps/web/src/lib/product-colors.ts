import type { ProductColorDto, ProductVariantDto } from '@imix/types';

/**
 * The rules tying a chosen finish to what the detail page shows.
 *
 * Kept out of the components because two of them read it — the gallery on the
 * left and the variant list on the right — and they must not each decide for
 * themselves what "Lavender is selected" means.
 */

/**
 * Which swatch is ringed when the page opens.
 *
 * The first colour that can actually be bought, so a product whose lead finish
 * is sold out does not open on a picker with nothing under it. If every colour
 * is out of stock the first one still wins: the page has to show something, and
 * "sold out" is the honest thing for it to be showing.
 */
export function initialColorId(
  colors: readonly ProductColorDto[],
  variants: readonly ProductVariantDto[],
): string | null {
  const firstInStock = colors.find((color) =>
    variants.some((variant) => variant.colorId === color.id && variant.stock > 0),
  );

  return firstInStock?.id ?? colors[0]?.id ?? null;
}

/**
 * The photographs to show for a finish.
 *
 * A colour with no images of its own falls back to the product's. That is the
 * common case in a catalogue that has one photograph per product, and it is why
 * the swatch row is safe to turn on before every finish has been shot.
 *
 * A product sold by finish may have no photographs of its own at all, only on
 * its colours. Then the last resort is the first finish that has been shot: a
 * photograph of the same device in another colour beats an empty frame.
 */
export function imagesForColor(
  color: ProductColorDto | undefined,
  productImages: readonly string[],
  colors: readonly ProductColorDto[] = [],
): string[] {
  if (color && color.images.length > 0) {
    return [...color.images];
  }

  return coverImages(productImages, colors);
}

/**
 * What stands for the product as a whole — a share preview, a line in the cart.
 * Its own photographs, or else those of its first photographed finish.
 */
export function coverImages(
  productImages: readonly string[],
  colors: readonly Pick<ProductColorDto, 'images'>[],
): string[] {
  if (productImages.length > 0) {
    return [...productImages];
  }

  return [...(colors.find((color) => color.images.length > 0)?.images ?? [])];
}

/**
 * The variants a shopper may pick once a finish is chosen.
 *
 * A product with no colours keeps its whole list — the picker is not shown, so
 * filtering by it would silently empty the page.
 */
export function variantsForColor(
  variants: readonly ProductVariantDto[],
  colorId: string | null,
): ProductVariantDto[] {
  if (colorId === null) {
    return [...variants];
  }

  const matching = variants.filter((variant) => variant.colorId === colorId);

  // A colour no variant claims should not blank the picker. It means the data is
  // inconsistent, and showing everything is the failure a shopper can still act
  // on.
  return matching.length > 0 ? matching : [...variants];
}

/**
 * A variant's label with its finish spelled out. Away from the swatches — in
 * the cart, in a message to the shop — "256 GB" alone does not say which device
 * is meant. Labels that already name the finish are left as they are.
 */
export function variantLabelWithColor(
  label: string,
  color: Pick<ProductColorDto, 'name'> | undefined,
): string {
  if (!color || label.toLowerCase().includes(color.name.toLowerCase())) {
    return label;
  }

  return `${label} · ${color.name}`;
}

/** True when the swatch row is a real choice rather than a single chip. */
export function shouldShowColorPicker(colors: readonly ProductColorDto[]): boolean {
  return colors.length > 1;
}
