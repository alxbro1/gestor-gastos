'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Input';
import { Select } from '@/shared/ui/Select';
import { Modal } from '@/shared/ui/Modal';
import {
  Currency,
  TransactionType,
  type CategoryDto,
  type AccountMemberDto,
  type TransactionDto,
} from '@gastos/shared';
import { todayIsoDate, toDateInputValue } from '@/shared/lib/dates';

interface CreateTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  accountId: string;
  categories: CategoryDto[];
  members: AccountMemberDto[];
  transaction?: TransactionDto | null;
  onSuccess: () => void;
}

function getCategoriesForType(
  categories: CategoryDto[],
  type: TransactionType,
): CategoryDto[] {
  if (type === TransactionType.RECURRING_EXPENSE) {
    return categories.filter(
      (c) =>
        c.type === TransactionType.EXPENSE ||
        c.type === TransactionType.RECURRING_EXPENSE,
    );
  }
  return categories.filter((c) => c.type === type);
}

export function CreateTransactionModal({
  isOpen,
  onClose,
  accountId,
  categories,
  members,
  transaction = null,
  onSuccess,
}: CreateTransactionModalProps) {
  const isEditing = Boolean(transaction);
  const [type, setType] = useState<TransactionType>(TransactionType.EXPENSE);
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>(Currency.ARS);
  const [exchangeRate, setExchangeRate] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [paidById, setPaidById] = useState('');
  const [occurredAt, setOccurredAt] = useState(todayIsoDate());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setLoading(false);
    if (transaction) {
      setType(transaction.type);
      setDescription(transaction.description);
      setAmount((transaction.amountMinor / 100).toString());
      setCurrency(transaction.currency);
      setExchangeRate(
        transaction.currency === Currency.USD
          ? transaction.exchangeRate.toString()
          : '',
      );
      setCategoryId(transaction.category?.id ?? '');
      setPaidById(transaction.paidBy.id);
      setOccurredAt(toDateInputValue(transaction.occurredAt));
      return;
    }
    setType(TransactionType.EXPENSE);
    setDescription('');
    setAmount('');
    setCurrency(Currency.ARS);
    setExchangeRate('');
    setCategoryId('');
    setPaidById('');
    setOccurredAt(todayIsoDate());
  }, [isOpen, transaction]);

  const filteredCategories = useMemo(
    () => getCategoriesForType(categories, type),
    [categories, type],
  );

  function handleTypeChange(nextType: TransactionType) {
    setType(nextType);
    if (categoryId) {
      const nextCategories = getCategoriesForType(categories, nextType);
      const stillValid = nextCategories.some((c) => c.id === categoryId);
      if (!stillValid) {
        setCategoryId('');
      }
    }
  }

  async function handleCurrencyChange(newCurrency: Currency) {
    setCurrency(newCurrency);
    if (newCurrency === Currency.USD && !exchangeRate) {
      try {
        const res = await fetch('/api/proxy/exchange-rates/current?source=blue');
        if (res.ok) {
          const rateData = await res.json();
          setExchangeRate(rateData.sell.toString());
        }
      } catch {
        setExchangeRate('');
      }
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const payload: {
      type: TransactionType;
      description: string;
      amount: number;
      currency: Currency;
      occurredAt: string;
      categoryId: string | null;
      paidById?: string;
      exchangeRate?: number;
    } = {
      type,
      description,
      amount: Number(amount),
      currency,
      occurredAt,
      categoryId: categoryId || null,
      paidById: paidById || undefined,
    };

    if (currency === Currency.USD && exchangeRate) {
      payload.exchangeRate = Number(exchangeRate);
    }

    try {
      const endpoint = transaction
        ? `/api/proxy/accounts/${accountId}/transactions/${transaction.id}`
        : `/api/proxy/accounts/${accountId}/transactions`;
      const res = await fetch(endpoint, {
        method: transaction ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.message || 'Error al guardar el movimiento');
        setLoading(false);
        return;
      }

      onSuccess();
      onClose();
    } catch {
      setError('Error al comunicar con el servidor');
      setLoading(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Editar movimiento' : 'Nuevo movimiento'}
    >
      {error && (
        <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg font-medium">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          <button
            type="button"
            className={`py-2 px-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              type === TransactionType.EXPENSE
                ? 'bg-rose-50 text-rose-700 border-rose-300'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
            onClick={() => handleTypeChange(TransactionType.EXPENSE)}
          >
            💸 Gasto puntual
          </button>
          <button
            type="button"
            className={`py-2 px-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              type === TransactionType.RECURRING_EXPENSE
                ? 'bg-orange-50 text-orange-700 border-orange-300'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
            onClick={() => handleTypeChange(TransactionType.RECURRING_EXPENSE)}
          >
            🔄 Gasto recurrente
          </button>
          <button
            type="button"
            className={`py-2 px-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              type === TransactionType.INCOME
                ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
            onClick={() => handleTypeChange(TransactionType.INCOME)}
          >
            💰 Ingreso real
          </button>
          <button
            type="button"
            className={`py-2 px-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              type === TransactionType.PROJECTED_INCOME
                ? 'bg-blue-50 text-blue-700 border-blue-300'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
            onClick={() => handleTypeChange(TransactionType.PROJECTED_INCOME)}
          >
            📈 Ingreso programado
          </button>
          <button
            type="button"
            className={`py-2 px-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer col-span-2 sm:col-span-1 ${
              type === TransactionType.DEBT_PAYABLE
                ? 'bg-purple-50 text-purple-700 border-purple-300'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
            onClick={() => handleTypeChange(TransactionType.DEBT_PAYABLE)}
          >
            📋 Deuda a pagar (pasivo)
          </button>
        </div>

        <Input
          id="description"
          label="Descripción"
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Ej. Supermercado, Alquiler, Sueldo"
        />

        <div className="grid grid-cols-2 gap-3">
          <Input
            id="amount"
            label="Monto"
            type="number"
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
          />

          <Select
            id="currency"
            label="Moneda"
            value={currency}
            onChange={(e) => handleCurrencyChange(e.target.value as Currency)}
            options={[
              { value: Currency.ARS, label: 'ARS ($)' },
              { value: Currency.USD, label: 'USD (u$s)' },
            ]}
          />
        </div>

        {currency === Currency.USD && (
          <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-xs space-y-2">
            <Input
              id="exchangeRate"
              label="Cotización Blue (ARS/USD)"
              type="number"
              step="0.01"
              value={exchangeRate}
              onChange={(e) => setExchangeRate(e.target.value)}
              placeholder="Ej. 1250"
            />
            {amount && exchangeRate && (
              <p className="text-amber-800 font-medium">
                Equivalente:{' '}
                {(Number(amount) * Number(exchangeRate)).toLocaleString('es-AR', {
                  style: 'currency',
                  currency: 'ARS',
                })}
              </p>
            )}
          </div>
        )}

        <Select
          id="category"
          label="Categoría"
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          options={[
            { value: '', label: 'Sin categoría' },
            ...filteredCategories.map((c) => ({ value: c.id, label: c.name })),
          ]}
        />

        {members.length > 1 && (
          <Select
            id="paidBy"
            label="Pagado por"
            value={paidById}
            onChange={(e) => setPaidById(e.target.value)}
            options={[
              { value: '', label: 'Yo' },
              ...members.map((m) => ({ value: m.userId, label: m.name })),
            ]}
          />
        )}

        <Input
          id="occurredAt"
          label="Fecha"
          type="date"
          required
          value={occurredAt}
          onChange={(e) => setOccurredAt(e.target.value)}
        />

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" type="button" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? 'Guardando...' : 'Guardar movimiento'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
