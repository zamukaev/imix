import { describe, expect, it } from 'vitest';
import { areLegalDetailsVisible, type LegalEntity } from './legal-entity';

const complete: LegalEntity = {
  name: { ru: 'ИП Пример', en: 'Example, sole trader' },
  inn: '000000000000',
  ogrn: '000000000000000',
  address: { ru: 'Город', en: 'City' },
  privacyEmail: 'privacy@imix.example',
  policyDate: '2026-01-01',
};

describe('areLegalDetailsVisible', () => {
  it('never publishes a placeholder: one missing field keeps production hidden', () => {
    for (const field of Object.keys(complete)) {
      expect(areLegalDetailsVisible({ ...complete, [field]: null }, 'production')).toBe(false);
    }
  });

  it('publishes once everything is filled in', () => {
    expect(areLegalDetailsVisible(complete, 'production')).toBe(true);
  });

  it('shows the draft in development', () => {
    expect(areLegalDetailsVisible({ ...complete, inn: null }, 'development')).toBe(true);
  });
});
