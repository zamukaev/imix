import { getProductOrNull, type PriceContext } from '@/lib/api';
import { variantLabelWithColor } from '@/lib/product-colors';
import { refreshLines, type CartLine, type FreshVariant } from '@/lib/cart';

/**
 * Re-fetches everything in the cart and restates it in the requested language
 * and currency.
 *
 * One request per distinct *product*, not per line — a cart is typically one or
 * two products in a few configurations, and the detail endpoint already returns
 * every variant of a product in the requested language and currency.
 */
export async function refreshCart(
  lines: readonly CartLine[],
  context: PriceContext,
): Promise<CartLine[]> {
  if (lines.length === 0) {
    return [];
  }

  const slugs = [...new Set(lines.map((line) => line.productSlug))];
  // A product withdrawn from the shop answers 404. That drops its lines, below;
  // it must not stop the rest of the cart from being refreshed.
  const found = await Promise.all(
    slugs.map((slug) => getProductOrNull(slug, context)),
  );
  const products = found.filter((product) => product !== null);

  const fresh = new Map<string, FreshVariant>(
    products.flatMap((product) =>
      product.variants.map((variant) => [
        variant.id,
        {
          unitPrice: variant.price,
          stock: variant.stock,
          productName: product.name,
          variantLabel: variantLabelWithColor(
            variant.label,
            product.colors.find((color) => color.id === variant.colorId),
          ),
        },
      ]),
    ),
  );

  return refreshLines(lines, fresh, context.locale, context.currency);
}
