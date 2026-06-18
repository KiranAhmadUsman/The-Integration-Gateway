import { sha256, stableJson } from './hash';

describe('stableJson', () => {
  it('normalizes object key order for idempotency hashing', () => {
    const first = stableJson({ b: 2, a: { d: 4, c: 3 } });
    const second = stableJson({ a: { c: 3, d: 4 }, b: 2 });

    expect(first).toBe(second);
    expect(sha256(first)).toBe(sha256(second));
  });
});
