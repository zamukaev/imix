import type { Locale } from '@imix/types';

/**
 * Who legally runs the shop: the footer's seller details and the operator named
 * in the privacy policy.
 *
 * `null` means "not supplied yet". Fill every field in here and both appear in
 * production; until then they show, with visible placeholders, only in
 * development. A policy naming nobody is worse on a live site than none.
 */
export type LegalEntity = {
  /** ИП «Фамилия Имя Отчество» or ООО «…», in full, per language. */
  readonly name: Readonly<Record<Locale, string>> | null;
  readonly inn: string | null;
  /** ОГРНИП for a sole trader (15 digits), ОГРН for a company (13). */
  readonly ogrn: string | null;
  readonly address: Readonly<Record<Locale, string>> | null;
  /** Where requests about personal data go. Published, so not a private one. */
  readonly privacyEmail: string | null;
  /** The day the policy took effect, `YYYY-MM-DD`. */
  readonly policyDate: string | null;
};

export const LEGAL_ENTITY: LegalEntity = {
  name: null,
  inn: null,
  ogrn: null,
  address: null,
  privacyEmail: null,
  policyDate: null,
};

export function isLegalEntityComplete(entity: LegalEntity): boolean {
  return Object.values(entity).every((value) => value !== null);
}

export function areLegalDetailsVisible(
  entity: LegalEntity,
  nodeEnv: string | undefined,
): boolean {
  return isLegalEntityComplete(entity) || nodeEnv !== 'production';
}

export const legalDetailsVisible = areLegalDetailsVisible(LEGAL_ENTITY, process.env.NODE_ENV);
