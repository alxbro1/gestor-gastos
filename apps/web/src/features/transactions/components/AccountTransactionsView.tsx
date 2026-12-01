'use client';

import { useState } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import {
  Currency,
  TransactionType,
  type AccountDto,
  type CategoryDto,
  type CursorPage,
  type TransactionDto,
} from '@gastos/shared';
import { formatMoney } from '@/shared/lib/money';
import { formatDay } from '@/shared/lib/dates';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { EmptyState } from '@/shared/ui/EmptyState';
import { BulkUploadTransactionsModal } from '@/features/transactions/components/BulkUploadTransactionsModal';
import { CreateTransactionModal } from '@/features/transactions/components/CreateTransactionModal';

interface AccountTransactionsViewProps {
  account: AccountDto;
  categories: CategoryDto[];
  initialPage: CursorPage<TransactionDto>;
}

export function AccountTransactionsView({
  account,
  categories,
  initialPage,
}: AccountTransactionsViewProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, refetch } =
    useInfiniteQuery({
      queryKey: ['transactions', account.id],
      queryFn: async ({ pageParam }) => {
        const url = `/api/proxy/accounts/${account.id}/transactions?limit=20${
          pageParam ? `&cursor=${pageParam}` : ''
        }`;
        const res = await fetch(url);
        return (await res.json()) as CursorPage<TransactionDto>;
      },
      initialPageParam: null as string | null,
      getNextPageParam: (lastPage) => lastPage.nextCursor,
      initialData: {
        pages: [initialPage],
        pageParams: [null],
      },
    });

  const allTransactions = data.pages.flatMap((page) => page.items);

  async function handleDelete(txId: string) {
    if (!confirm('¿Seguro que querés eliminar este movimiento?')) return;
    await fetch(`/api/proxy/accounts/${account.id}/transactions/${txId}`, {
      method: 'DELETE',
    });
    refetch();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {account.name}
            </h1>
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold border border-slate-200">
              {account.kind === 'PERSONAL' ? 'Personal' : `Grupo (${account.splitMode})`}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {account.members.length} {account.members.length === 1 ? 'miembro' : 'miembros'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {account.splitMode !== 'NONE' && (
            <a
              href={`/accounts/${account.id}/balances`}
              className="inline-flex items-center justify-center font-medium rounded-lg text-sm px-4 py-2 gap-2 bg-slate-100 text-slate-800 hover:bg-slate-200 transition-colors"
            >
              ⚖️ Saldos y Deudas
            </a>
          )}
          <a
            href={`/accounts/${account.id}/settings`}
            className="inline-flex items-center justify-center font-medium rounded-lg text-sm px-4 py-2 gap-2 bg-slate-100 text-slate-800 hover:bg-slate-200 transition-colors"
          >
            ⚙️ Ajustes
          </a>
          <Button variant="secondary" onClick={() => setIsBulkModalOpen(true)}>
            📥 Carga masiva
          </Button>
          <Button onClick={() => setIsModalOpen(true)}>+ Nuevo movimiento</Button>
        </div>
      </div>

      <Card>
        {allTransactions.length === 0 ? (
          <EmptyState
            title="No hay movimientos cargados"
            description="Comenzá registrando el primer gasto o ingreso para esta cuenta."
            action={
              <Button onClick={() => setIsModalOpen(true)}>Cargar movimiento</Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="pb-3 px-2">Fecha</th>
                  <th className="pb-3 px-2">Descripción</th>
                  <th className="pb-3 px-2">Categoría</th>
                  <th className="pb-3 px-2">Pagado por</th>
                  <th className="pb-3 px-2 text-right">Monto</th>
                  <th className="pb-3 px-2 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-2 text-slate-500 whitespace-nowrap">
                      {formatDay(tx.occurredAt)}
                    </td>
                    <td className="py-3 px-2 font-medium text-slate-800">
                      <div className="flex items-center gap-1.5">
                        <span>{tx.description}</span>
                        {tx.type === TransactionType.RECURRING_EXPENSE && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-orange-50 text-orange-700 font-semibold border border-orange-200">
                            Recurrente
                          </span>
                        )}
                        {tx.type === TransactionType.PROJECTED_INCOME && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold border border-blue-200">
                            Proyectado
                          </span>
                        )}
                        {tx.type === TransactionType.DEBT_PAYABLE && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-purple-50 text-purple-700 font-semibold border border-purple-200">
                            Pasivo / Deuda
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-2">
                      {tx.category ? (
                        <span
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium"
                          style={{
                            backgroundColor: `${tx.category.color}15`,
                            color: tx.category.color,
                          }}
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: tx.category.color }}
                          />
                          {tx.category.name}
                        </span>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="py-3 px-2 text-slate-600">
                      {tx.paidBy.name || 'Usuario'}
                    </td>
                    <td className="py-3 px-2 text-right whitespace-nowrap">
                      <div
                        className={`font-semibold ${
                          tx.type === TransactionType.INCOME
                            ? 'text-emerald-600'
                            : tx.type === TransactionType.PROJECTED_INCOME
                            ? 'text-blue-600'
                            : tx.type === TransactionType.DEBT_PAYABLE
                            ? 'text-purple-600'
                            : 'text-slate-900'
                        }`}
                      >
                        {tx.type === TransactionType.INCOME ||
                        tx.type === TransactionType.PROJECTED_INCOME
                          ? '+'
                          : '-'}
                        {formatMoney(tx.amountArsMinor)}
                      </div>
                      {tx.type === TransactionType.DEBT_PAYABLE && (
                        <div className="text-[10px] text-purple-600 font-medium">
                          No resta liquidez
                        </div>
                      )}
                      {tx.currency === Currency.USD && (
                        <div className="text-[10px] text-slate-400">
                          u$s {(tx.amountMinor / 100).toFixed(2)} (@ {tx.exchangeRate})
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-2 text-right">
                      <button
                        onClick={() => handleDelete(tx.id)}
                        className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                        title="Eliminar"
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {hasNextPage && (
          <div className="pt-4 text-center border-t border-slate-100 mt-4">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => fetchNextPage()}
              disabled={isFetchingNextPage}
            >
              {isFetchingNextPage ? 'Cargando más...' : 'Cargar más movimientos'}
            </Button>
          </div>
        )}
      </Card>

      <CreateTransactionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        accountId={account.id}
        categories={categories}
        members={account.members}
        onSuccess={() => refetch()}
      />

      <BulkUploadTransactionsModal
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        account={account}
        categories={categories}
        onSuccess={() => refetch()}
      />
    </div>
  );
}
