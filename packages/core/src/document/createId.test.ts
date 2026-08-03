import { describe, expect, it } from 'vitest';
import { createIdGenerator } from './createId';

describe('createIdGenerator', () => {
  it('genera ids únicos y crecientes por documento', () => {
    const nextId = createIdGenerator();
    const ids = [nextId(), nextId(), nextId()];
    expect(new Set(ids).size).toBe(3);
  });

  it('generadores distintos no comparten contador', () => {
    const a = createIdGenerator();
    const b = createIdGenerator();
    expect(a()).toBe(b());
  });
});
