'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { uploadAsset } from '@/lib/admin-api';
import { toUserMessage } from '@/lib/api';
import { isServedAsStored } from '@/lib/image-source';

type ImageUploaderProps = {
  images: string[];
  onChange: (images: string[]) => void;
  disabled?: boolean;
  /** A home tile has exactly one image; a product has a gallery. */
  max?: number;
  /**
   * Told when an upload starts and ends, so the form can hold its Save until
   * the photo is in the list — saving mid-upload would store the list without it.
   */
  onBusyChange?: (busy: boolean) => void;
};

/**
 * Picks files, uploads them one at a time, and keeps the resulting list of URLs.
 *
 * The list is ordered and the order matters: the first image is the one the
 * catalogue grid and the cart show, so the UI says so rather than leaving an
 * admin to discover it. Reordering is a move to the front — enough for a gallery
 * of three or four, and it needs no drag-and-drop library to be usable on a
 * phone.
 */
export function ImageUploader({
  images,
  onChange,
  disabled,
  max,
  onBusyChange,
}: ImageUploaderProps) {
  const t = useTranslations('admin');
  const tErrors = useTranslations('errors');
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  // The list as it is now, for an upload that finishes after the props moved on:
  // merging into the list from when the file was picked would drop any photo
  // removed or added meanwhile.
  const latestImages = useRef(images);

  useEffect(() => {
    latestImages.current = images;
  }, [images]);
  const [error, setError] = useState<string | null>(null);
  // The photo waiting for "yes". One at a time: a second ✕ moves the question.
  const [confirming, setConfirming] = useState<string | null>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) {
      return;
    }

    setBusy(true);
    onBusyChange?.(true);
    setError(null);

    try {
      // Sequential rather than parallel: the failure of one upload should leave
      // the ones before it in place, and an admin adding four photographs is not
      // waiting on throughput.
      const added: string[] = [];

      for (const file of Array.from(files)) {
        const { url } = await uploadAsset(file);
        added.push(url);
      }

      // Duplicates collapse on their own: the API names a file after its
      // contents, so the same photograph twice is the same URL twice.
      const merged = [...new Set([...latestImages.current, ...added])];

      // Past the cap, the newest wins — picking a file when one slot is full
      // reads as "replace it", not "that did nothing".
      onChange(max === undefined ? merged : merged.slice(-max));
    } catch (uploadError) {
      setError(toUserMessage(uploadError, tErrors('fallback')));
    } finally {
      setBusy(false);
      onBusyChange?.(false);

      if (input.current) {
        // Cleared so choosing the same file again still fires a change event.
        input.current.value = '';
      }
    }
  };

  return (
    <div className="space-y-3">
      {images.length > 0 ? (
        <ul className="flex flex-wrap gap-3">
          {images.map((url, index) => (
            <li
              key={url}
              className="border-line bg-surface-alt relative w-24 overflow-hidden rounded-xl border"
            >
              {/*
                Asked on the photo itself rather than in a browser dialog. The ✕
                is small and sits beside ↑, and removing the main photograph is
                what leaves a catalogue card empty — one stray click should not
                be enough. The removal still only reaches the database on Save.
              */}
              {confirming === url ? (
                <div
                  role="group"
                  aria-label={t('confirmRemoveImage')}
                  className="bg-surface/95 absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 p-1.5 text-center"
                >
                  <p className="text-xs leading-tight font-medium">{t('confirmRemoveImage')}</p>
                  <div className="flex w-full flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setConfirming(null);
                        onChange(images.filter((other) => other !== url));
                      }}
                      className="bg-danger text-surface rounded-pill px-2 py-0.5 text-xs"
                    >
                      {t('confirmRemoveImageYes')}
                    </button>
                    <button
                      type="button"
                      // Focus lands here first: the safe answer is the default.
                      autoFocus
                      onClick={() => setConfirming(null)}
                      className="border-line rounded-pill border px-2 py-0.5 text-xs"
                    >
                      {t('cancel')}
                    </button>
                  </div>
                </div>
              ) : null}
              <Image
                src={url}
                unoptimized={isServedAsStored(url)}
                alt=""
                width={192}
                height={192}
                sizes="96px"
                className="h-24 w-24 object-cover"
              />
              <div className="flex items-center justify-between gap-1 px-1.5 py-1">
                <span className="text-ink-muted text-[0.625rem] leading-tight">
                  {max === 1 ? '' : index === 0 ? t('mainImage') : index + 1}
                </span>
                <div className="flex gap-1">
                  {index > 0 ? (
                    <button
                      type="button"
                      disabled={disabled || busy}
                      onClick={() =>
                        onChange([url, ...images.filter((other) => other !== url)])
                      }
                      className="text-ink-muted hover:text-ink text-[0.625rem]"
                      title={t('makeMainImage')}
                    >
                      ↑
                    </button>
                  ) : null}
                  <button
                    type="button"
                    disabled={disabled || busy}
                    onClick={() => setConfirming(url)}
                    className="text-danger text-[0.625rem]"
                    aria-label={t('removeImage')}
                  >
                    ✕
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-ink-muted text-sm">{t('noImages')}</p>
      )}

      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        multiple
        hidden
        onChange={(event) => void handleFiles(event.target.files)}
      />

      <Button
        type="button"
        variant="ghost"
        disabled={disabled || busy}
        onClick={() => input.current?.click()}
      >
        {busy ? t('uploading') : t('uploadImage')}
      </Button>

      {error ? (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      ) : null}
    </div>
  );
}
