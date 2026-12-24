'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  HOME_TILE_SURFACES,
  HOME_TILE_WIDTHS,
  type AdminHomeTileDto,
  type HomeTileSurface,
} from '@imix/types';
import { HomeTilePreview } from '@/components/admin/home-tile-preview';
import { ImageUploader } from '@/components/admin/image-uploader';
import { Button, ButtonLink } from '@/components/ui/button';
import { FIELD_CLASS, Field, LEGEND_CLASS } from '@/components/ui/form-field';
import { Select } from '@/components/ui/select';
import { useRouter } from '@/i18n/navigation';
import { createAdminHomeTile, updateAdminHomeTile } from '@/lib/admin-api';
import {
  emptyHomeTileDraft,
  homeTileDraftFrom,
  toHomeTileRequest,
  type HomeTileDraft,
  type HomeTileField,
  type HomeTileFieldErrors,
} from '@/lib/admin-home-tile-form';
import { toUserMessage } from '@/lib/api';
import {
  isBrokenTileLink,
  tileLinkOptions,
  type TileLinkTargets,
} from '@/lib/tile-link-options';

/** Each option says what it does to the text — the colour that goes wrong. */
const SURFACE_LABELS = {
  LIGHT: 'surfaceLight',
  WHITE: 'surfaceWhite',
  DARK: 'surfaceDark',
} as const satisfies Record<HomeTileSurface, string>;

type LocalizedField = 'headline' | 'subhead' | 'primaryLabel' | 'secondaryLabel';

type HomeTileFormProps = {
  /** Absent when creating. */
  tile?: AdminHomeTileDto;
  /** The catalogue the buttons can lead to. */
  linkTargets: TileLinkTargets;
};

/**
 * One tile of the home page, edited whole.
 *
 * Both languages sit side by side rather than behind tabs — a shop window with a
 * headline in one of them is the failure this arrangement is meant to make
 * obvious while typing.
 *
 * A link is picked from the catalogue, never typed. The API still resolves it on
 * save, because a product can be deleted while this form is open.
 */
export function HomeTileForm({ tile, linkTargets }: HomeTileFormProps) {
  const t = useTranslations('admin');
  const tValidation = useTranslations('validation');
  const tErrors = useTranslations('errors');
  const router = useRouter();
  const locale = useLocale();

  const [draft, setDraft] = useState<HomeTileDraft>(() =>
    tile ? homeTileDraftFrom(tile) : emptyHomeTileDraft(),
  );
  const [fields, setFields] = useState<HomeTileFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  // Saving while the photo is still uploading would store the tile without it.
  const [uploading, setUploading] = useState(false);

  const patch = (change: Partial<HomeTileDraft>) => {
    setDraft((current) => ({ ...current, ...change }));
    setNotice(null);
  };

  const submit = async () => {
    const parsed = toHomeTileRequest(draft);

    if (!parsed.ok) {
      setFields(parsed.fields);
      setFormError(null);

      return;
    }

    setPending(true);
    setFields({});
    setFormError(null);

    try {
      if (tile) {
        setDraft(homeTileDraftFrom(await updateAdminHomeTile(tile.id, parsed.value)));
        setNotice(t('savedTile'));
        router.refresh();
      } else {
        await createAdminHomeTile(parsed.value);
        router.push('/admin/home-tiles');
        router.refresh();
      }
    } catch (error) {
      setFormError(toUserMessage(error, tErrors('fallback')));
    } finally {
      setPending(false);
    }
  };

  const message = (field: HomeTileField): string | undefined =>
    fields[field] === undefined ? undefined : tValidation('required');

  const localized = (field: LocalizedField): string =>
    draft[locale === 'en' ? (`${field}En` as const) : (`${field}Ru` as const)];

  const text = (field: HomeTileField, label: string, hint?: string) => (
    <Field name={field} label={label} hint={hint} error={message(field)}>
      {(props) => (
        <input
          {...props}
          type="text"
          disabled={pending}
          value={draft[field]}
          onChange={(event) => patch({ [field]: event.target.value })}
          className={FIELD_CLASS}
        />
      )}
    </Field>
  );

  const linkOptions = tileLinkOptions(linkTargets, locale, {
    none: t('linkNone'),
    pages: t('linkPages'),
    categories: t('categories'),
    products: t('products'),
    static: {
      '/': t('linkHome'),
      '/cart': t('linkCart'),
      '/login': t('linkLogin'),
      '/register': t('linkRegister'),
    },
  });

  const link = (field: 'primaryHref' | 'secondaryHref') => {
    const href = draft[field];
    const broken = isBrokenTileLink(href, linkOptions);

    return (
      <Field
        name={field}
        label={t('href')}
        hint={href ? t('hrefPath', { href }) : t('hrefHint')}
        error={message(field) ?? (broken ? t('hrefBroken') : undefined)}
      >
        {(props) => (
          <Select
            {...props}
            disabled={pending}
            value={href}
            options={linkOptions}
            // A dead link is no option, so the control shows the path itself.
            display={broken ? href : undefined}
            onChange={(value) => patch({ [field]: value })}
          />
        )}
      </Field>
    );
  };

  return (
    <div className="space-y-12">
      <section>
        <h2 className={LEGEND_CLASS}>{t('tileLegend')}</h2>

        <div className="grid gap-4 sm:grid-cols-2">
          {text('headlineRu', t('headlineRu'))}
          {text('headlineEn', t('headlineEn'))}
          {text('subheadRu', t('subheadRu'), t('optional'))}
          {text('subheadEn', t('subheadEn'), t('optional'))}
          {text('key', t('tileKey'), t('tileKeyHint'))}

          <div className="grid grid-cols-2 gap-4">
            <Field name="width" label={t('width')} error={undefined}>
              {(props) => (
                <Select
                  {...props}
                  disabled={pending}
                  value={draft.width}
                  options={HOME_TILE_WIDTHS.map((value) => ({
                    value,
                    label: t(value === 'FULL' ? 'widthFull' : 'widthHalf'),
                  }))}
                  onChange={(value) => {
                    const width = HOME_TILE_WIDTHS.find((option) => option === value);

                    if (width) {
                      patch({ width });
                    }
                  }}
                />
              )}
            </Field>
          </div>
        </div>

        <label className="mt-4 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            disabled={pending}
            checked={draft.published}
            onChange={(event) => patch({ published: event.target.checked })}
            className="border-line size-4 rounded"
          />
          {t('published')}
        </label>
      </section>

      <section>
        <h2 className={LEGEND_CLASS}>{t('imagesLegend')}</h2>
        <p className="text-ink-muted mb-4 text-sm">{t('tileImageNote')}</p>

        <ImageUploader
          images={draft.imageUrl ? [draft.imageUrl] : []}
          max={1}
          disabled={pending}
          onChange={(images) => patch({ imageUrl: images[0] ?? '' })}
          onBusyChange={setUploading}
        />
        {message('imageUrl') ? (
          <p className="text-danger mt-2 text-xs">{message('imageUrl')}</p>
        ) : null}

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {text('imageAltRu', t('imageAltRu'), t('altHint'))}
          {text('imageAltEn', t('imageAltEn'), t('altHint'))}
        </div>
      </section>

      <section>
        <h2 className={LEGEND_CLASS}>{t('actionsLegend')}</h2>
        <p className="text-ink-muted mb-4 text-sm">{t('actionsNote')}</p>

        <div className="grid gap-4 sm:grid-cols-3">
          {text('primaryLabelRu', t('primaryLabelRu'))}
          {text('primaryLabelEn', t('primaryLabelEn'))}
          {link('primaryHref')}
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {text('secondaryLabelRu', t('secondaryLabelRu'))}
          {text('secondaryLabelEn', t('secondaryLabelEn'))}
          {link('secondaryHref')}
        </div>
      </section>

      <section>
        <h2 className={LEGEND_CLASS}>{t('previewLegend')}</h2>

        <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <Field name="surface" label={t('surface')} hint={t('surfaceHint')} error={undefined}>
            {(props) => (
              <Select
                {...props}
                disabled={pending}
                value={draft.surface}
                options={HOME_TILE_SURFACES.map((value) => ({
                  value,
                  label: t(SURFACE_LABELS[value]),
                }))}
                onChange={(value) => {
                  const surface = HOME_TILE_SURFACES.find((option) => option === value);

                  if (surface) {
                    patch({ surface });
                  }
                }}
              />
            )}
          </Field>

          <HomeTilePreview
            surface={draft.surface}
            imageUrl={draft.imageUrl}
            headline={localized('headline')}
            subhead={localized('subhead')}
            primaryLabel={localized('primaryLabel')}
            secondaryLabel={localized('secondaryLabel')}
          />
        </div>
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
        <Button type="button" disabled={pending || uploading} onClick={() => void submit()}>
          {pending
            ? t('saving')
            : uploading
              ? t('uploading')
              : tile
                ? t('saveTile')
                : t('createTile')}
        </Button>

        {/* Leaves without saving: nothing typed here reaches the database. */}
        <ButtonLink href="/admin/home-tiles" variant="ghost">
          {t('cancel')}
        </ButtonLink>
      </div>
    </div>
  );
}
