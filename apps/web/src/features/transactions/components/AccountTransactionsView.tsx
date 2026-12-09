'use client';

import { useEffect, useRef, useState } from 'react';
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

function getAmountColorClass(type: TransactionType): string {
  if (type === TransactionType.INCOME) return 'text-emerald-600';
  if (type === TransactionType.PROJECTED_INCOME) return 'text-blue-600';
  if (type === TransactionType.DEBT_PAYABLE) return 'text-purple-600';
  return 'text-slate-900';
}

function getAmountPrefix(type: TransactionType): string {
  return type === TransactionType.INCOME ||
    type === TransactionType.PROJECTED_INCOME
    ? '+'
    : '-';
}

function TransactionTypeBadge({ type }: { type: TransactionType }) {
  if (type === TransactionType.RECURRING_EXPENSE) {
    return (
      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-orange-50 text-orange-700 font-semibold border border-orange-200 whitespace-nowrap">
        Recurrente
      </span>
    );
  }
  if (type === TransactionType.PROJECTED_INCOME) {
    return (
      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold border border-blue-200 whitespace-nowrap">
        Proyectado
      </span>
    );
  }
  if (type === TransactionType.DEBT_PAYABLE) {
    return (
      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-purple-50 text-purple-700 font-semibold border border-purple-200 whitespace-nowrap">
        Pasivo / Deuda
      </span>
    );
  }
  return null;
}

function CategoryPill({ category }: { category: TransactionDto['category'] }) {
  if (!category) {
    return <span className="text-slate-400">-</span>;
  }
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium"
      style={{
        backgroundColor: `${category.color}15`,
        color: category.color,
      }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full"
        style={{ backgroundColor: category.color }}
      />
      {category.name}
    </span>
  );
}

export function AccountTransactionsView({
  account,
  categories,
  initialPage,
}: AccountTransactionsViewProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] =
    useState<TransactionDto | null>(null);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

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

  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target || !hasNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const firstEntry = entries[0];
        if (firstEntry?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { rootMargin: '200px' },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  const allTransactions = data.pages.flatMap((page) => page.items);

  function openCreateModal() {
    setEditingTransaction(null);
    setIsModalOpen(true);
  }

  function openEditModal(tx: TransactionDto) {
    setEditingTransaction(tx);
    setIsModalOpen(true);
  }

  function closeTransactionModal() {
    setIsModalOpen(false);
    setEditingTransaction(null);
  }

  async function handleDelete(e: React.MouseEvent, txId: string) {
    e.stopPropagation();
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
          <Button onClick={openCreateModal}>+ Nuevo movimiento</Button>
        </div>
      </div>

      <Card>
        {allTransactions.length === 0 ? (
          <EmptyState
            title="No hay movimientos cargados"
            description="Comenzá registrando el primer gasto o ingreso para esta cuenta."
            action={
              <Button onClick={openCreateModal}>Cargar movimiento</Button>
            }
          />
        ) : (
          <>
            <div className="md:hidden space-y-3">
              {allTransactions.map((tx) => (
                <div
                  key={tx.id}
                  onClick={() => openEditModal(tx)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openEditModal(tx);
                    }
                  }}
                  className="rounded-xl border border-slate-200 bg-white p-3.5 active:bg-slate-50 transition-colors cursor-pointer space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-semibold text-slate-900 break-words">
                          {tx.description}
                        </span>
                        <TransactionTypeBadge type={tx.type} />
                      </div>
                      <div className="text-xs text-slate-500">
                        {formatDay(tx.occurredAt)} · {tx.paidBy.name || 'Usuario'}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className={`text-sm font-bold ${getAmountColorClass(tx.type)}`}>
                        {getAmountPrefix(tx.type)}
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
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <div>{tx.category ? <CategoryPill category={tx.category} /> : <span className="text-[11px] text-slate-400">Sin categoría</span>}</div>
                    <button
                      type="button"
                      onClick={(e) => handleDelete(e, tx.id)}
                      className="text-slate-400 hover:text-rose-600 transition-colors p-2 -mr-1.5 rounded-lg"
                      title="Eliminar"
                      aria-label={`Eliminar ${tx.description}`}
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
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
                    <tr
                      key={tx.id}
                      onClick={() => openEditModal(tx)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-2 text-slate-500 whitespace-nowrap">
                        {formatDay(tx.occurredAt)}
                      </td>
                      <td className="py-3 px-2 font-medium text-slate-800">
                        <div className="flex items-center gap-1.5">
                          <span>{tx.description}</span>
                          <TransactionTypeBadge type={tx.type} />
                        </div>
                      </td>
                      <td className="py-3 px-2">
                        <CategoryPill category={tx.category} />
                      </td>
                      <td className="py-3 px-2 text-slate-600">
                        {tx.paidBy.name || 'Usuario'}
                      </td>
                      <td className="py-3 px-2 text-right whitespace-nowrap">
                        <div className={`font-semibold ${getAmountColorClass(tx.type)}`}>
                          {getAmountPrefix(tx.type)}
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
                          type="button"
                          onClick={(e) => handleDelete(e, tx.id)}
                          className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                          title="Eliminar"
                          aria-label={`Eliminar ${tx.description}`}
                        >
                          🗑️
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {hasNextPage && (
          <div
            ref={loadMoreRef}
            className="pt-4 text-center border-t border-slate-100 mt-4"
          >
            <span className="text-xs text-slate-500">
              {isFetchingNextPage
                ? 'Cargando más movimientos...'
                : 'Deslizá para cargar más movimientos'}
            </span>
          </div>
        )}
      </Card>

      <CreateTransactionModal
        isOpen={isModalOpen}
        onClose={closeTransactionModal}
        accountId={account.id}
        categories={categories}
        members={account.members}
        transaction={editingTransaction}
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
