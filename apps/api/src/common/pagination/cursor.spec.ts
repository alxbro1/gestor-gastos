import { encodeCursor, decodeCursor } from './cursor';

describe('Cursor pagination utils', () => {
  it('encodes and decodes cursor properly', () => {
    const id = '123e4567-e89b-12d3-a456-426614174000';
    const date = '2026-11-30';
    const cursor = encodeCursor({ occurredAt: date, id });
    expect(typeof cursor).toBe('string');
    const decoded = decodeCursor(cursor);
    expect(decoded.occurredAt).toBe(date);
    expect(decoded.id).toBe(id);
  });
});
