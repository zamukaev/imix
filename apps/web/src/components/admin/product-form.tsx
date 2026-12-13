'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import type { AdminCategoryDto, AdminProductDto } from '@imix/types';
import { ColorFields, type ColorFieldErrors } from '@/components/admin/color-fields';
import { ImageUploader } from '@/components/admin/image-uploader';
import {
  VariantFields,
  type VariantFieldErrors,
} from '@/components/admin/variant-fields';
import { Button, ButtonLink } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { FIELD_CLASS, Field, LEGEND_CLASS } from '@/components/ui/form-field';
import { Select } from '@/components/ui/select';
import { useRouter } from '@/i18n/navigation';
import {
  addAdminVariant,
  createAdminProduct,
  deleteAdminProduct,
  deleteAdminVariant,
  updateAdminProduct,
  updateAdminVariant,
} from '@/lib/admin-api';
import {
  colorProblems,
  emptyColorDraft,
  emptyProductDraft,
  emptyVariantDraft,
  needsColorSave,
  productDraftFrom,
  restateSavedVariant,
  toCreateProductRequest,
  toProductRequest,
  toVariantRequest,
  variantDraftFrom,
  withSavedColorState,
  type ColorDraft,
  type DraftProblem,
  type ProductDraft,
  type ProductField,
  type VariantDraft,
} from '@/lib/admin-product-form';
import { toUserMessage } from '@/lib/api';

type ProductFormProps = {
  /** The whole DTO rather than the ref: the tab picker reads `groups` off it. */
  categories: AdminCategoryDto[];
  /** Absent when creating. Its presence is what switches the form's behaviour. */
  product?: AdminProductDto;
};

type ProductFieldErrors = Partial<Record<ProductField, DraftProblem>>;

/** What the open "are you sure?" is about — one question at a time. */
type PendingRemoval =
  | { kind: 'product' }
  | { kind: 'variant'; index: number }
  | { kind: 'color'; key: string };

/**
 * Create and edit, in one component — they differ by how variants are saved,
 * and by nothing else worth a second file.
 *
 * **Creating** sends the product and its variants as one request: a product's
 * "from" prices are derived from its variants, so one saved without any would
 * appear in the catalogue at zero.
 *
 * **Editing** saves the product fields on their own, and each variant on its own,
 * because that is how the API models them — and because every variant change
 * moves the product's derived prices, so each answer brings the whole product
 * back and the form restates itself from it. Nothing here diffs two arrays and
 * hopes.
 */
export function ProductForm({ categories, product }: ProductFormProps) {
  const t = useTranslations('admin');
  const tValidation = useTranslations('validation');
  const tErrors = useTranslations('errors');
  const router = useRouter();

  const [draft, setDraft] = useState<ProductDraft>(() =>
    product
      ? productDraftFrom(product)
      : emptyProductDraft(categories[0]?.id ?? ''),
  );
  const [variants, setVariants] = useState<VariantDraft[]>(() =>
    product
      ? product.variants.map((variant) => variantDraftFrom(variant, product.colors))
      : [emptyVariantDraft()],
  );

  // Tabs belong to one category, so the picker follows the category select.
  const groups =
    categories.find((category) => category.id === draft.categoryId)?.groups ?? [];
  const [productErrors, setProductErrors] = useState<ProductFieldErrors>({});
  const [variantErrors, setVariantErrors] = useState<Record<number, VariantFieldErrors>>(
    {},
  );
  const [colorErrors, setColorErrors] = useState<Record<number, ColorFieldErrors>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [removal, setRemoval] = useState<PendingRemoval | null>(null);
  // Photos still on their way up, across every uploader on the page. Saving
  // while one is would store the list without it.
  const [uploads, setUploads] = useState(0);
  const trackUpload = (busy: boolean) =>
    setUploads((count) => Math.max(0, count + (busy ? 1 : -1)));
  const saveBlocked = pending || uploads > 0;

  // The colour slugs the API stores for this product — what a variant may
  // already point at without the colours being saved first.
  const [savedColorSlugs, setSavedColorSlugs] = useState<string[]>(() =>
    (product?.colors ?? []).map((color) => color.slug),
  );

  const isEditing = product !== undefined;

  const patchDraft = (patch: Partial<ProductDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
    setNotice(null);
  };

  // Built from the latest state, not from `draft` as this render saw it: an
  // upload answers seconds later, and by then another colour may have changed —
  // mapping over the old list would quietly put that colour back as it was.
  const patchColor = (key: string, patch: Partial<ColorDraft>) => {
    setDraft((current) => ({
      ...current,
      colors: current.colors.map((color) =>
        color.key === key ? { ...color, ...patch } : color,
      ),
    }));
    setNotice(null);
  };

  const removeColor = (key: string) => {
    setDraft((current) => ({
      ...current,
      colors: current.colors.filter((color) => color.key !== key),
    }));
    setNotice(null);
  };

  const patchVariant = (index: number, patch: Partial<VariantDraft>) => {
    setVariants((current) =>
      current.map((variant, at) => (at === index ? { ...variant, ...patch } : variant)),
    );
    setNotice(null);
  };

  /**
   * Takes in an answer without losing what the admin has typed elsewhere.
   *
   * Every write answers with the whole product, but each one only changes what
   * it wrote. Restating the rest from the answer would throw away unsaved edits
   * — a colour just picked on another variant, a name half retyped above — so
   * each caller says which part of the form the answer replaces, and everything
   * else stays as typed. The colours always learn their ids and `inUse` from the
   * answer, since only the server knows those.
   */
  const adopt = (
    updated: AdminProductDto,
    message: string,
    restate:
      | { product: true }
      | { variants: (current: VariantDraft[]) => VariantDraft[] },
  ) => {
    if ('product' in restate) {
      setDraft(productDraftFrom(updated));
    } else {
      setDraft((current) => ({
        ...current,
        colors: withSavedColorState(current.colors, updated),
      }));
      setVariants(restate.variants);
    }

    setSavedColorSlugs(updated.colors.map((color) => color.slug));
    setProductErrors({});
    setVariantErrors({});
    setColorErrors({});
    setFormError(null);
    setNotice(message);
  };

  const run = async (action: () => Promise<void>) => {
    setPending(true);
    setFormError(null);

    try {
      await action();
    } catch (error) {
      setFormError(toUserMessage(error, tErrors('fallback')));
    } finally {
      setPending(false);
    }
  };

  /**
   * Checks the colours and the product fields, pointing at whatever is wrong.
   *
   * Colours go first because a colour is what a variant points at: submitting a
   * half-typed swatch would either fail at the API or, worse, save a finish
   * nobody can name.
   */
  const colorsAreValid = (): boolean => {
    const badColors = colorProblems(draft.colors);

    setColorErrors(Object.fromEntries(badColors));

    return badColors.size === 0;
  };

  /** Saves the product fields and colours of a product being edited. */
  const saveProductFields = async (
    id: string,
  ): Promise<AdminProductDto | undefined> => {
    if (!colorsAreValid()) {
      return undefined;
    }

    const parsed = toProductRequest(draft);

    if (!parsed.ok) {
      setProductErrors(parsed.fields);

      return undefined;
    }

    return updateAdminProduct(id, parsed.value);
  };

  const submit = () =>
    run(async () => {
      if (isEditing) {
        const updated = await saveProductFields(product.id);

        if (updated) {
          adopt(updated, t('savedProduct'), { product: true });
        }

        return;
      }

      if (!colorsAreValid()) {
        return;
      }

      const parsed = toCreateProductRequest(draft, variants);

      if (!parsed.ok) {
        setProductErrors(parsed.fields);
        setVariantErrors(parsed.variants);

        return;
      }

      const created = await createAdminProduct(parsed.value);

      // Straight to the list: the new product is at the top of it, which is the
      // reassurance an admin is looking for after pressing Create.
      router.push('/admin/products');
      router.refresh();
      setNotice(t('createdProduct', { name: created.nameRu }));
    });

  const saveVariant = (index: number) =>
    run(async () => {
      const target = variants[index];

      if (!target) {
        return;
      }

      const parsed = toVariantRequest(target);

      if (!parsed.ok) {
        setVariantErrors({ [index]: parsed.fields });

        return;
      }

      const productId = product?.id ?? '';

      // A colour added above and picked here at once is not in the database
      // yet, and the API would refuse the variant as naming an unknown finish.
      // Saving the product first makes the one button do what the admin meant.
      if (needsColorSave(target, savedColorSlugs)) {
        const saved = await saveProductFields(productId);

        if (!saved) {
          return;
        }

        setSavedColorSlugs(saved.colors.map((color) => color.slug));
      }

      const updated = target.id
        ? await updateAdminVariant(target.id, parsed.value)
        : await addAdminVariant(productId, parsed.value);

      adopt(updated, t('savedVariant'), {
        variants: (current) =>
          restateSavedVariant(current, index, parsed.value.sku, updated),
      });
      router.refresh();
    });

  const removeVariant = (index: number) =>
    run(async () => {
      const target = variants[index];

      if (!target) {
        return;
      }

      // Not in the database yet — dropping the row is the whole operation.
      if (!target.id) {
        setVariants((current) => current.filter((_variant, at) => at !== index));

        return;
      }

      adopt(await deleteAdminVariant(target.id), t('deletedVariant'), {
        variants: (current) => current.filter((_variant, at) => at !== index),
      });
      router.refresh();
    });

  const removeProduct = () =>
    run(async () => {
      await deleteAdminProduct(product?.id ?? '');
      router.push('/admin/products');
      router.refresh();
    });

  const removalCopy = (): { title: string; description: string; confirmLabel: string } => {
    const confirmLabel = t('confirmDeleteYes');

    switch (removal?.kind) {
      case 'color': {
        const color = draft.colors.find((other) => other.key === removal.key);

        return {
          title: t('confirmRemoveColor', { name: color?.nameRu ?? '' }),
          description: t('confirmRemoveColorHint'),
          confirmLabel,
        };
      }
      case 'variant':
        return {
          title: t('confirmRemoveVariant'),
          // A row never saved is only dropped from the form; one in the
          // database is deleted there and then.
          description: variants[removal.index]?.id ? t('confirmIrreversible') : '',
          confirmLabel,
        };
      default:
        return {
          title: t('confirmDeleteProduct', { name: product?.nameRu ?? '' }),
          description: t('confirmIrreversible'),
          confirmLabel,
        };
    }
  };

  const confirmRemoval = () => {
    if (removal === null) {
      return;
    }

    // Closed whatever the answer: a refusal is shown on the page, which the
    // open dialog would keep out of reach.
    const done = () => setRemoval(null);

    switch (removal.kind) {
      case 'color':
        removeColor(removal.key);
        done();

        return;
      case 'variant':
        void removeVariant(removal.index).then(done);

        return;
      case 'product':
        void removeProduct().then(done);
    }
  };

  const productMessage = (field: ProductField): string | undefined =>
    productErrors[field] === undefined ? undefined : tValidation('required');

  const textField = (
    field:
      | 'slug'
      | 'nameRu'
      | 'nameEn'
      | 'brand'
      | 'taglineRu'
      | 'taglineEn'
      | 'navImageUrl'
      | 'model3dUrl',
    label: string,
    hint?: string,
  ) => (
    <Field name={field} label={label} hint={hint} error={productMessage(field)}>
      {(props) => (
        <input
          {...props}
          type="text"
          disabled={pending}
          value={draft[field]}
          onChange={(event) => patchDraft({ [field]: event.target.value })}
          className={FIELD_CLASS}
        />
      )}
    </Field>
  );

  const textArea = (field: 'descriptionRu' | 'descriptionEn', label: string) => (
    <Field name={field} label={label} error={productMessage(field)}>
      {(props) => (
        <textarea
          {...props}
          rows={5}
          disabled={pending}
          value={draft[field]}
          onChange={(event) => patchDraft({ [field]: event.target.value })}
          className={FIELD_CLASS}
        />
      )}
    </Field>
  );

  return (
    <div className="space-y-12">
      <section>
        <h2 className={LEGEND_CLASS}>{t('productLegend')}</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          {textField('nameRu', t('nameRu'))}
          {textField('nameEn', t('nameEn'))}
          {textField('slug', t('slug'), t('slugHint'))}
          {textField('brand', t('brand'), t('brandHint'))}

          <Field
            name="categoryId"
            label={t('category')}
            error={productMessage('categoryId')}
          >
            {(props) => (
              <Select
                {...props}
                disabled={pending}
                value={draft.categoryId}
                options={categories.map((category) => ({
                  value: category.id,
                  label: `${category.nameRu} · ${category.nameEn}`,
                }))}
                // Moving a product resets its tab: groups belong to one
                // category, and keeping the old id would be a 400 on save.
                onChange={(categoryId) => patchDraft({ categoryId, groupId: '' })}
              />
            )}
          </Field>

          {/* Only where the category has tabs — most do not. */}
          {groups.length > 0 ? (
            <Field
              name="groupId"
              label={t('group')}
              hint={t('groupHint')}
              error={productMessage('groupId')}
            >
              {(props) => (
                <Select
                  {...props}
                  disabled={pending}
                  value={draft.groupId}
                  options={[
                    { value: '', label: t('groupNone') },
                    ...groups.map((group) => ({
                      value: group.id,
                      label: `${group.nameRu} · ${group.nameEn}`,
                    })),
                  ]}
                  onChange={(groupId) => patchDraft({ groupId })}
                />
              )}
            </Field>
          ) : null}

          <div className="flex items-end">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                disabled={pending}
                checked={draft.featured}
                onChange={(event) => patchDraft({ featured: event.target.checked })}
                className="border-line size-4 rounded"
              />
              {t('featured')}
            </label>
          </div>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {textArea('descriptionRu', t('descriptionRu'))}
          {textArea('descriptionEn', t('descriptionEn'))}
        </div>

        {/* Optional in both languages. Left empty, the model card simply shows
            one line fewer — see `ModelCard`. */}
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {textField('taglineRu', t('taglineRu'), t('taglineHint'))}
          {textField('taglineEn', t('taglineEn'), t('taglineHint'))}
        </div>
      </section>

      <section>
        <h2 className={LEGEND_CLASS}>{t('imagesLegend')}</h2>
        <ImageUploader
          images={draft.images}
          disabled={pending}
          onChange={(images) => patchDraft({ images })}
          onBusyChange={trackUpload}
        />
        <div className="mt-4 grid max-w-3xl gap-4 sm:grid-cols-2">
          {textField('navImageUrl', t('navImageUrl'), t('navImageHint'))}
          {textField('model3dUrl', t('model3dUrl'), t('model3dHint'))}
        </div>
      </section>

      <section>
        <h2 className={LEGEND_CLASS}>{t('colorsLegend')}</h2>
        <p className="text-ink-muted mb-4 text-sm">{t('colorsNote')}</p>

        {draft.colors.length > 0 ? (
          <ul className="space-y-4">
            {draft.colors.map((color, index) => (
              <li key={color.key}>
                <ColorFields
                  draft={color}
                  errors={colorErrors[index] ?? {}}
                  disabled={pending}
                  idPrefix={`color-${index}`}
                  onChange={(patch) => patchColor(color.key, patch)}
                  onRemove={() => setRemoval({ kind: 'color', key: color.key })}
                  onUploadingChange={trackUpload}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-ink-muted text-sm">{t('noColors')}</p>
        )}

        <div className="mt-4">
          <Button
            type="button"
            variant="ghost"
            disabled={pending}
            onClick={() =>
              setDraft((current) => ({
                ...current,
                colors: [...current.colors, emptyColorDraft()],
              }))
            }
          >
            {t('addColor')}
          </Button>
        </div>
      </section>

      <section>
        <h2 className={LEGEND_CLASS}>{t('variantsLegend')}</h2>
        <p className="text-ink-muted mb-4 text-sm">{t('variantsNote')}</p>

        <ul className="space-y-6">
          {variants.map((variant, index) => (
            <li
              key={variant.id ?? `draft-${index}`}
              className="border-line bg-surface rounded-card border p-5"
            >
              <VariantFields
                draft={variant}
                errors={variantErrors[index] ?? {}}
                disabled={pending}
                idPrefix={variant.id ?? `new-${index}`}
                colors={draft.colors}
                onChange={(patch) => patchVariant(index, patch)}
              />

              <div className="mt-4 flex flex-wrap items-center gap-3">
                {isEditing ? (
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={saveBlocked}
                    onClick={() => void saveVariant(index)}
                  >
                    {variant.id ? t('saveVariant') : t('addVariantSave')}
                  </Button>
                ) : null}

                {variant.sold ? (
                  <span className="text-ink-muted text-xs">{t('variantSold')}</span>
                ) : (
                  <button
                    type="button"
                    disabled={pending || (!isEditing && variants.length === 1)}
                    onClick={() => setRemoval({ kind: 'variant', index })}
                    className="text-danger text-xs hover:underline disabled:opacity-40"
                  >
                    {t('removeVariant')}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>

        <Button
          type="button"
          variant="ghost"
          disabled={pending}
          onClick={() => setVariants((current) => [...current, emptyVariantDraft()])}
          className="mt-4"
        >
          {t('addVariant')}
        </Button>
      </section>

      {formError ? (
        <p role="alert" className="text-danger text-sm">
          {formError}
        </p>
      ) : null}

      {notice ? (
        <p role="status" className="text-success text-sm">
          {notice}
        </p>
      ) : null}

      <div className="border-line flex flex-wrap items-center gap-4 border-t pt-6">
        <Button type="button" disabled={saveBlocked} onClick={() => void submit()}>
          {pending
            ? t('saving')
            : uploads > 0
              ? t('uploading')
              : isEditing
                ? t('saveProduct')
                : t('createProduct')}
        </Button>

        <ButtonLink
          href="/admin/products"
          variant="ghost"
        >
          {t('cancel')}
        </ButtonLink>

        {isEditing ? (
          <button
            type="button"
            disabled={pending}
            onClick={() => setRemoval({ kind: 'product' })}
            className="text-danger ml-auto text-sm hover:underline"
          >
            {t('deleteProduct')}
          </button>
        ) : null}
      </div>

      <ConfirmDialog
        open={removal !== null}
        {...removalCopy()}
        pending={pending}
        onCancel={() => setRemoval(null)}
        onConfirm={confirmRemoval}
      />
    </div>
  );
}
