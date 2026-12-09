import type * as XlsxModule from 'xlsx';
import {
  Currency,
  TransactionType,
  transactionSchema,
  type AccountDto,
  type AccountMemberDto,
  type CategoryDto,
  type TransactionInput,
} from '@gastos/shared';

export const MAX_BULK_ROWS = 500;

export const BULK_CSV_HEADERS = [
  'fecha',
  'descripcion',
  'monto',
  'moneda',
  'categoria',
  'cotizacion',
  'tipo',
  'pagado_por',
] as const;

export interface BulkPreviewRow {
  id: string;
  rowNumber: number;
  occurredAt: string;
  description: string;
  amountRaw: string;
  currencyRaw: string;
  categoryLabel: string;
  type: TransactionType;
  payload: TransactionInput | null;
  error: string | null;
}

const TYPE_LABELS: Record<TransactionType, string> = {
  [TransactionType.EXPENSE]: 'Gasto puntual',
  [TransactionType.RECURRING_EXPENSE]: 'Gasto recurrente',
  [TransactionType.INCOME]: 'Ingreso real',
  [TransactionType.PROJECTED_INCOME]: 'Ingreso programado',
  [TransactionType.DEBT_PAYABLE]: 'Deuda a pagar',
};

function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function normalizeDate(raw: string): string | null {
  const trimmed = raw.trim();
  let year: number;
  let month: number;
  let day: number;

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  const latamMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);

  if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else if (latamMatch) {
    day = Number(latamMatch[1]);
    month = Number(latamMatch[2]);
    year = Number(latamMatch[3]);
  } else {
    return null;
  }

  const candidate = new Date(Date.UTC(year, month - 1, day));
  if (
    candidate.getUTCFullYear() !== year ||
    candidate.getUTCMonth() !== month - 1 ||
    candidate.getUTCDate() !== day
  ) {
    return null;
  }

  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parsePositiveDecimal(raw: string): number | null {
  const cleaned = raw.trim().replace(/\s+/g, '');
  if (!cleaned) return null;

  let normalized = cleaned;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    normalized =
      cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')
        ? cleaned.replace(/\./g, '').replace(',', '.')
        : cleaned.replace(/,/g, '');
  } else if (cleaned.includes(',')) {
    normalized = cleaned.replace(',', '.');
  }

  if (!/^\d+(\.\d+)?$/.test(normalized)) return null;
  const num = Number(normalized);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function detectDelimiter(firstLine: string): ',' | ';' {
  let commas = 0;
  let semicolons = 0;
  let inQuotes = false;

  for (const ch of firstLine) {
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes && ch === ',') commas += 1;
    else if (!inQuotes && ch === ';') semicolons += 1;
  }

  return semicolons > commas ? ';' : ',';
}

function splitCsvRecords(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  const firstLineEnd = text.search(/\r?\n/);
  const firstLine = firstLineEnd === -1 ? text : text.slice(0, firstLineEnd);
  const delimiter = detectDelimiter(firstLine);

  const records: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field);
      field = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && next === '\n') i += 1;
      row.push(field);
      if (row.some((cell) => cell.trim() !== '')) records.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  row.push(field);
  if (row.some((cell) => cell.trim() !== '')) records.push(row);
  return records;
}

export function buildBulkWorkbook(
  XLSX: typeof XlsxModule,
  account: AccountDto,
  categories: CategoryDto[],
) {
  const wb = XLSX.utils.book_new();

  const mainSheet = XLSX.utils.aoa_to_sheet([[...BULK_CSV_HEADERS]]);
  mainSheet['!cols'] = [
    { wch: 14 },
    { wch: 36 },
    { wch: 14 },
    { wch: 10 },
    { wch: 22 },
    { wch: 14 },
    { wch: 20 },
    { wch: 26 },
  ];
  XLSX.utils.book_append_sheet(wb, mainSheet, 'Carga_Masiva');

  const sortedCategories = [...categories].sort(
    (a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name),
  );
  const categoryRows: string[][] = [
    ['categoria', 'tipo', 'etiqueta_tipo', 'alcance'],
    ...sortedCategories.map((c) => [
      c.name,
      c.type,
      TYPE_LABELS[c.type] ?? c.type,
      c.accountId ? 'Cuenta' : 'Global',
    ]),
  ];

  if (account.members.length > 1) {
    categoryRows.push([]);
    categoryRows.push(['miembro_pagado_por_email', 'nombre']);
    for (const member of account.members) {
      categoryRows.push([member.email, member.name]);
    }
  }

  const categoriesSheet = XLSX.utils.aoa_to_sheet(categoryRows);
  categoriesSheet['!cols'] = [{ wch: 28 }, { wch: 22 }, { wch: 22 }, { wch: 12 }];
  XLSX.utils.book_append_sheet(wb, categoriesSheet, 'Categorias');

  const groupedCategories = Object.values(TransactionType)
    .map((type) => {
      const names = sortedCategories
        .filter((c) => c.type === type)
        .map((c) => c.name);
      return names.length > 0 ? `- ${type}: ${names.join(', ')}` : '';
    })
    .filter(Boolean)
    .join('\n');

  const membersLine =
    account.members.length > 1
      ? `Miembros válidos para pagado_por: ${account.members.map((m) => `${m.name} (${m.email})`).join(', ')}`
      : 'Cuenta personal: dejar pagado_por vacío.';

  const llmPrompt = [
    `Convierte los movimientos del resumen/texto adjunto en un archivo CSV UTF-8 listo para importar en la cuenta "${account.name}".`,
    'Reglas estrictas de formato:',
    `1. Primera línea exacta (separador coma ","): ${BULK_CSV_HEADERS.join(',')}`,
    '2. fecha: formato estricto YYYY-MM-DD.',
    '3. descripcion: texto breve (máximo 160 caracteres) sin saltos de línea; si contiene comas, encerrar entre comillas dobles.',
    '4. monto: número decimal positivo usando punto "." sin símbolo "$", sin separador de miles y sin signo negativo (ej: 12500.50).',
    '5. moneda: exactamente ARS o USD.',
    '6. categoria: nombre exacto de la hoja Categorias que corresponda al tipo de movimiento; si no estás seguro, dejar vacío (nunca inventar categorías nuevas).',
    '7. cotizacion: opcional. Solo número positivo con "." para USD si conocés el tipo de cambio; si va vacío se usa Dólar Blue automático.',
    '8. tipo: opcional (EXPENSE por defecto). Valores válidos: EXPENSE, RECURRING_EXPENSE, INCOME, PROJECTED_INCOME, DEBT_PAYABLE.',
    '9. pagado_por: opcional (email o nombre exacto del miembro; vacío = usuario actual).',
    '10. Devuelve únicamente el contenido CSV sin bloques explicativos adicionales ni filas de totales.',
    '',
    'Categorías válidas en esta cuenta por tipo:',
    groupedCategories,
    membersLine,
  ].join('\n');

  const sampleCategory =
    sortedCategories.find((c) => c.type === TransactionType.EXPENSE)?.name ?? '';

  const instructionsRows: string[][] = [
    ['Guía rápida de uso (Carga Masiva)'],
    ['1. Uso manual en Excel: completa la hoja "Carga_Masiva" debajo de los encabezados (sin borrar la fila 1) y guárdala como "CSV UTF-8 (delimitado por comas)".'],
    ['2. Uso con LLM (ChatGPT, Claude, Gemini): adjunta este Excel junto con el PDF, captura o texto de tu resumen bancario/tarjeta y copia el prompt de abajo.'],
    ['3. Importación: vuelve al modal "Carga masiva", sube el archivo .csv y revisa la previsualización antes de confirmar.'],
    [],
    ['Prompt listo para copiar y pegar en un LLM:'],
    [llmPrompt],
    [],
    ['Ejemplo de filas CSV válidas:'],
    [BULK_CSV_HEADERS.join(',')],
    [`2026-11-28,"Supermercado Coto, suc. centro",45200.50,ARS,${sampleCategory},,EXPENSE,`],
    ['2026-11-29,Suscripción nube,20.00,USD,,1250.00,RECURRING_EXPENSE,'],
  ];

  const instructionsSheet = XLSX.utils.aoa_to_sheet(instructionsRows);
  instructionsSheet['!cols'] = [{ wch: 110 }];
  XLSX.utils.book_append_sheet(wb, instructionsSheet, 'Instrucciones_LLM');

  return wb;
}

export async function downloadBulkTemplate(
  account: AccountDto,
  categories: CategoryDto[],
): Promise<void> {
  const XLSX = await import('xlsx');
  const wb = buildBulkWorkbook(XLSX, account, categories);
  const buffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  const slug =
    normalizeText(account.name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') ||
    'cuenta';

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `plantilla-gastos-${slug}.xlsx`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function parseBulkCsv(
  rawText: string,
  categories: CategoryDto[],
  members: AccountMemberDto[],
): { rows: BulkPreviewRow[]; fileError: string | null } {
  const records = splitCsvRecords(rawText);
  const headerRow = records[0];
  if (!headerRow) {
    return { rows: [], fileError: 'El archivo CSV está vacío.' };
  }

  const headerIndex = new Map<string, number>();
  headerRow.forEach((header, idx) => {
    headerIndex.set(normalizeText(header), idx);
  });

  const requiredHeaders = ['fecha', 'descripcion', 'monto', 'moneda'];
  const missingHeaders = requiredHeaders.filter((h) => !headerIndex.has(h));
  if (missingHeaders.length > 0) {
    return {
      rows: [],
      fileError: `Faltan columnas obligatorias en el encabezado: ${missingHeaders.join(', ')}.`,
    };
  }

  const dataRecords = records.slice(1);
  if (dataRecords.length === 0) {
    return { rows: [], fileError: 'El CSV no contiene filas de movimientos.' };
  }
  if (dataRecords.length > MAX_BULK_ROWS) {
    return {
      rows: [],
      fileError: `El máximo permitido por carga es de ${MAX_BULK_ROWS} filas (encontradas: ${dataRecords.length}).`,
    };
  }

  const readCell = (record: string[], key: string): string => {
    const idx = headerIndex.get(key);
    return idx === undefined ? '' : (record[idx] ?? '').trim();
  };

  const validTypes = new Set<string>(Object.values(TransactionType));

  const rows: BulkPreviewRow[] = dataRecords.map((record, index) => {
    const rowNumber = index + 2;
    const rawDate = readCell(record, 'fecha');
    const description = readCell(record, 'descripcion');
    const amountRaw = readCell(record, 'monto');
    const currencyRaw = readCell(record, 'moneda').toUpperCase();
    const categoryRaw = readCell(record, 'categoria');
    const rateRaw = readCell(record, 'cotizacion');
    const typeRaw = readCell(record, 'tipo').toUpperCase();
    const paidByRaw = readCell(record, 'pagado_por');

    const errors: string[] = [];

    const occurredAt = normalizeDate(rawDate);
    if (!occurredAt) errors.push('Fecha inválida (usar YYYY-MM-DD)');

    if (!description) errors.push('Descripción vacía');

    const amount = parsePositiveDecimal(amountRaw);
    if (amount === null) errors.push('Monto inválido');

    if (currencyRaw !== Currency.ARS && currencyRaw !== Currency.USD) {
      errors.push('Moneda debe ser ARS o USD');
    }

    const type = typeRaw
      ? validTypes.has(typeRaw)
        ? (typeRaw as TransactionType)
        : null
      : TransactionType.EXPENSE;

    if (!type) errors.push(`Tipo inválido (${typeRaw})`);

    let exchangeRate: number | undefined;
    if (rateRaw) {
      const parsedRate = parsePositiveDecimal(rateRaw);
      if (parsedRate === null) errors.push('Cotización inválida');
      else exchangeRate = parsedRate;
    }

    let categoryId: string | null = null;
    let categoryLabel = 'Sin categoría';
    if (categoryRaw && type) {
      const match = categories.find(
        (c) =>
          (c.type === type ||
            (type === TransactionType.RECURRING_EXPENSE &&
              c.type === TransactionType.EXPENSE)) &&
          normalizeText(c.name) === normalizeText(categoryRaw),
      );
      if (!match) {
        errors.push(`Categoría "${categoryRaw}" inexistente para ${type}`);
        categoryLabel = categoryRaw;
      } else {
        categoryId = match.id;
        categoryLabel = match.name;
      }
    }

    let paidById: string | undefined;
    if (paidByRaw) {
      const normalizedPayer = normalizeText(paidByRaw);
      const memberMatch = members.find(
        (m) =>
          normalizeText(m.email) === normalizedPayer ||
          normalizeText(m.name) === normalizedPayer,
      );
      if (!memberMatch) {
        errors.push(`Miembro "${paidByRaw}" no pertenece a la cuenta`);
      } else {
        paidById = memberMatch.userId;
      }
    }

    let payload: TransactionInput | null = null;
    if (errors.length === 0 && occurredAt && amount !== null && type) {
      const parsed = transactionSchema.safeParse({
        type,
        description,
        amount,
        currency: currencyRaw as Currency,
        exchangeRate: currencyRaw === Currency.USD ? exchangeRate : undefined,
        categoryId,
        paidById,
        occurredAt,
      });
      if (!parsed.success) {
        errors.push(parsed.error.issues[0]?.message ?? 'Datos inválidos');
      } else {
        payload = parsed.data;
      }
    }

    return {
      id: `${rowNumber}-${index}`,
      rowNumber,
      occurredAt: occurredAt ?? rawDate,
      description,
      amountRaw,
      currencyRaw,
      categoryLabel,
      type: type ?? TransactionType.EXPENSE,
      payload,
      error: errors.length > 0 ? errors.join(' · ') : null,
    };
  });

  return { rows, fileError: null };
}
