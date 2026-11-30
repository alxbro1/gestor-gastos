'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { BalancesDto, AccountDto } from '@gastos/shared';
import { formatMoney } from '@/shared/lib/money';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { Modal } from '@/shared/ui/Modal';
import { Input } from '@/shared/ui/Input';
import { Select } from '@/shared/ui/Select';

export function BalancesView({
  account,
  balances,
}: {
  account: AccountDto;
  balances: BalancesDto;
}) {
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [fromUserId, setFromUserId] = useState('');
  const [toUserId, setToUserId] = useState('');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSettle(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    await fetch(`/api/proxy/accounts/${account.id}/settlements`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fromUserId,
        toUserId,
        amount: Number(amount),
      }),
    });

    setLoading(false);
    setIsModalOpen(false);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Saldos y deudas: {account.name}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Modo de división: {account.splitMode}
          </p>
        </div>
        <Button onClick={() => setIsModalOpen(true)}>Registrar pago / saldar</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card title="Estado de cada miembro">
          <div className="divide-y divide-slate-100">
            {balances.members.map((m) => (
              <div key={m.userId} className="py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-800">{m.name}</p>
                  <p className="text-xs text-slate-400">
                    Pagó {formatMoney(m.paidArsMinor)} · Debe {formatMoney(m.owedArsMinor)}
                  </p>
                </div>
                <div
                  className={`text-sm font-bold ${
                    m.balanceArsMinor > 0
                      ? 'text-emerald-600'
                      : m.balanceArsMinor < 0
                      ? 'text-rose-600'
                      : 'text-slate-500'
                  }`}
                >
                  {m.balanceArsMinor > 0 && '+'}
                  {formatMoney(m.balanceArsMinor)}
                  <span className="block text-[10px] text-right font-normal text-slate-400">
                    {m.balanceArsMinor > 0
                      ? 'a favor'
                      : m.balanceArsMinor < 0
                      ? 'en contra'
                      : 'al día'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Transferencias sugeridas para saldar">
          {balances.suggestedTransfers.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              🎉 Todas las deudas están saldadas en este grupo.
            </p>
          ) : (
            <div className="space-y-3">
              {balances.suggestedTransfers.map((t, idx) => {
                const from = account.members.find((m) => m.userId === t.fromUserId);
                const to = account.members.find((m) => m.userId === t.toUserId);
                return (
                  <div
                    key={idx}
                    className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-semibold text-slate-800">
                        {from?.name || 'Usuario'}
                      </span>{' '}
                      le debe pagar a{' '}
                      <span className="font-semibold text-slate-800">
                        {to?.name || 'Usuario'}
                      </span>
                    </div>
                    <span className="font-bold text-slate-900 bg-white px-2.5 py-1 rounded-md border border-slate-200">
                      {formatMoney(t.amountArsMinor)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Registrar pago entre miembros"
      >
        <form onSubmit={handleSettle} className="space-y-4">
          <Select
            id="fromUser"
            label="Quién pagó"
            required
            value={fromUserId}
            onChange={(e) => setFromUserId(e.target.value)}
            options={[
              { value: '', label: 'Seleccionar miembro...' },
              ...account.members.map((m) => ({ value: m.userId, label: m.name })),
            ]}
          />

          <Select
            id="toUser"
            label="Quién recibió el dinero"
            required
            value={toUserId}
            onChange={(e) => setToUserId(e.target.value)}
            options={[
              { value: '', label: 'Seleccionar miembro...' },
              ...account.members.map((m) => ({ value: m.userId, label: m.name })),
            ]}
          />

          <Input
            id="settleAmount"
            label="Monto en ARS ($)"
            type="number"
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" type="button" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Registrando...' : 'Registrar'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
