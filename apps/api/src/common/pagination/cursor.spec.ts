import { encodeCursor, decodeCursor } from './cursor';

describe('Cursor pagination utils', () => {
  it('encodes and decodes cursor properly', () => {
    const id = '123e4567-e89b-12d3-a456-426614174000';
    const date = '2026-11-30';
    const createdAt = new Date('2026-11-30T14:22:10.123Z');
    const cursor = encodeCursor({ occurredAt: date, createdAt, id });
    expect(typeof cursor).toBe('string');
    const decoded = decodeCursor(cursor);
    expect(decoded.occurredAt).toBe(date);
    expect(decoded.createdAt).toBe(createdAt.toISOString());
    expect(decoded.id).toBe(id);
  });

  it('throws on invalid cursor format', () => {
    const legacy = Buffer.from('2026-11-30|some-id', 'utf8').toString('base64url');
    expect(() => decodeCursor(legacy)).toThrow('Invalid cursor format');
  });
});
