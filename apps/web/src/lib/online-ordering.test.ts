import { describe, expect, it } from 'vitest';
import { isOnlineOrderingEnabled } from './online-ordering';

describe('isOnlineOrderingEnabled', () => {
  it('stays closed when the variable is unset', () => {
    expect(isOnlineOrderingEnabled(undefined)).toBe(false);
    expect(isOnlineOrderingEnabled('')).toBe(false);
  });

  it('opens only on an explicit "on"', () => {
    expect(isOnlineOrderingEnabled('on')).toBe(true);
    expect(isOnlineOrderingEnabled(' ON ')).toBe(true);
  });

  it('does not treat other truthy-looking values as consent', () => {
    expect(isOnlineOrderingEnabled('true')).toBe(false);
    expect(isOnlineOrderingEnabled('1')).toBe(false);
    expect(isOnlineOrderingEnabled('off')).toBe(false);
  });
});
