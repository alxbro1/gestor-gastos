import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import {
  AccountKind,
  Currency,
  MemberRole,
  SplitMode,
  TransactionType,
  type AccountDto,
  type CategoryDto,
} from '@gastos/shared';
import {
  BULK_CSV_HEADERS,
  buildBulkWorkbook,
  parseBulkCsv,
} from './bulk-csv';

const account: AccountDto = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Hogar Compartido',
  kind: AccountKind.SHARED,
  splitMode: SplitMode.EQUAL,
  ownerId: '22222222-2222-4222-8222-222222222222',
  members: [
    {
      userId: '22222222-2222-4222-8222-222222222222',
      name: 'Alex',
      email: 'alex@example.com',
      role: MemberRole.OWNER,
      sharePercent: null,
    },
    {
      userId: '33333333-3333-4333-8333-333333333333',
      name: 'Sofía',
      email: 'sofia@example.com',
      role: MemberRole.MEMBER,
      sharePercent: null,
    },
  ],
};

const categories: CategoryDto[] = [
  {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    name: 'Supermercado',
    type: TransactionType.EXPENSE,
    color: '#10b981',
    accountId: null,
  },
  {
    id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    name: 'Educación',
    type: TransactionType.EXPENSE,
    color: '#3b82f6',
    accountId: account.id,
  },
  {
    id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    name: 'Sueldo',
    type: TransactionType.INCOME,
    color: '#22c55e',
    accountId: null,
  },
];

describe('bulk-csv', () => {
  it('builds a 3-sheet workbook with main sheet, categories and LLM instructions', () => {
    const wb = buildBulkWorkbook(XLSX, account, categories);

    expect(wb.SheetNames).toEqual([
      'Carga_Masiva',
      'Categorias',
      'Instrucciones_LLM',
    ]);

    const mainSheet = wb.Sheets['Carga_Masiva'];
    const categoriesSheet = wb.Sheets['Categorias'];
    const instructionsSheet = wb.Sheets['Instrucciones_LLM'];
    if (!mainSheet || !categoriesSheet || !instructionsSheet) {
      throw new Error('Expected all 3 sheets to be defined');
    }

    const mainRows = XLSX.utils.sheet_to_json<string[]>(mainSheet, {
      header: 1,
    });
    expect(mainRows).toEqual([[...BULK_CSV_HEADERS]]);

    const categoryRows = XLSX.utils.sheet_to_json<string[]>(categoriesSheet, {
      header: 1,
    });
    expect(categoryRows.some((r) => r[0] === 'Supermercado')).toBe(true);
    expect(categoryRows.some((r) => r[0] === 'sofia@example.com')).toBe(true);

    const instructionsText = XLSX.utils
      .sheet_to_json<string[]>(instructionsSheet, { header: 1 })
      .flat()
      .join('\n');
    expect(instructionsText).toContain('Educación');
    expect(instructionsText).toContain('YYYY-MM-DD');
  });

  it('parses comma/semicolon CSVs, BOM, quoted commas, DD/MM/YYYY and accents', () => {
    const csv = [
      '\uFEFFfecha;descripcion;monto;moneda;categoria;cotizacion;tipo;pagado_por',
      '28/11/2026;"Compra, mercado";"1.250,50";ARS;educacion;;EXPENSE;sofia@example.com',
      '2026-11-29;Bono;20.00;USD;;1200;INCOME;',
    ].join('\n');

    const result = parseBulkCsv(csv, categories, account.members);

    expect(result.fileError).toBeNull();
    expect(result.rows).toHaveLength(2);
    const [firstRow, secondRow] = result.rows;
    if (!firstRow || !secondRow) {
      throw new Error('Expected 2 parsed rows');
    }
    expect(firstRow.error).toBeNull();
    expect(firstRow.payload).toEqual({
      type: TransactionType.EXPENSE,
      description: 'Compra, mercado',
      amount: 1250.5,
      currency: Currency.ARS,
      exchangeRate: undefined,
      categoryId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
      paidById: '33333333-3333-4333-8333-333333333333',
      occurredAt: '2026-11-28',
    });
    expect(secondRow.error).toBeNull();
    expect(secondRow.payload?.exchangeRate).toBe(1200);
  });

  it('flags unknown categories and invalid dates in preview rows', () => {
    const csv = [
      'fecha,descripcion,monto,moneda,categoria',
      '2026-02-30,Cena,500,ARS,Inventada',
    ].join('\n');

    const result = parseBulkCsv(csv, categories, account.members);

    expect(result.fileError).toBeNull();
    const [firstRow] = result.rows;
    if (!firstRow) {
      throw new Error('Expected 1 parsed row');
    }
    expect(firstRow.payload).toBeNull();
    expect(firstRow.error).toContain('Fecha inválida');
    expect(firstRow.error).toContain('Categoría "Inventada"');
  });

  it('matches EXPENSE categories for RECURRING_EXPENSE rows', () => {
    const csv = [
      'fecha,descripcion,monto,moneda,categoria,cotizacion,tipo,pagado_por',
      '2026-11-30,Curso mensual,15000,ARS,educacion,,RECURRING_EXPENSE,',
    ].join('\n');

    const result = parseBulkCsv(csv, categories, account.members);

    expect(result.fileError).toBeNull();
    const [row] = result.rows;
    expect(row?.error).toBeNull();
    expect(row?.payload?.type).toBe(TransactionType.RECURRING_EXPENSE);
    expect(row?.payload?.categoryId).toBe('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');
  });
});
