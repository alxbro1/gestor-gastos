export interface DecodedCursor {
  occurredAt: string;
  createdAt: string;
  id: string;
}

export function encodeCursor(item: {
  occurredAt: string | Date;
  createdAt: string | Date;
  id: string;
}): string {
  const dateStr =
    item.occurredAt instanceof Date
      ? item.occurredAt.toISOString().slice(0, 10)
      : item.occurredAt;
  const createdAtIso =
    item.createdAt instanceof Date
      ? item.createdAt.toISOString()
      : new Date(item.createdAt).toISOString();
  const raw = `${dateStr}|${createdAtIso}|${item.id}`;
  return Buffer.from(raw, 'utf8').toString('base64url');
}

export function decodeCursor(cursor: string): DecodedCursor {
  const raw = Buffer.from(cursor, 'base64url').toString('utf8');
  const [occurredAt, createdAt, id] = raw.split('|');
  if (!occurredAt || !createdAt || !id || Number.isNaN(Date.parse(createdAt))) {
    throw new Error('Invalid cursor format');
  }
  return { occurredAt, createdAt, id };
}
