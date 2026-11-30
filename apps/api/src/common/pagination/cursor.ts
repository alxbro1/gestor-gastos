export interface DecodedCursor {
  occurredAt: string;
  id: string;
}

export function encodeCursor(item: { occurredAt: string | Date; id: string }): string {
  const dateStr = item.occurredAt instanceof Date ? item.occurredAt.toISOString().slice(0, 10) : item.occurredAt;
  const raw = `${dateStr}|${item.id}`;
  return Buffer.from(raw, 'utf8').toString('base64url');
}

export function decodeCursor(cursor: string): DecodedCursor {
  const raw = Buffer.from(cursor, 'base64url').toString('utf8');
  const [occurredAt, id] = raw.split('|');
  if (!occurredAt || !id) {
    throw new Error('Invalid cursor format');
  }
  return { occurredAt, id };
}
