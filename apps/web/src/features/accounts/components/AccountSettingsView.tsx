'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { AccountDto } from '@gastos/shared';
import { Card } from '@/shared/ui/Card';
import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Input';
import { Select } from '@/shared/ui/Select';
import { SplitMode } from '@gastos/shared';

export function AccountSettingsView({ account }: { account: AccountDto }) {
  const router = useRouter();
  const [name, setName] = useState(account.name);
  const [splitMode, setSplitMode] = useState<SplitMode>(account.splitMode);
  const [inviteEmail, setInviteEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const res = await fetch(`/api/proxy/accounts/${account.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, splitMode }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.message || 'Error al actualizar');
        setLoading(false);
        return;
      }

      setMessage('Cuenta actualizada con éxito');
      setLoading(false);
      router.refresh();
    } catch {
      setError('Error al comunicar con el servidor');
      setLoading(false);
    }
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    try {
      const res = await fetch(`/api/proxy/accounts/${account.id}/invitations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: inviteEmail }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.message || 'Error al enviar invitación');
        return;
      }

      setMessage(`Invitación enviada a ${inviteEmail}`);
      setInviteEmail('');
      router.refresh();
    } catch {
      setError('Error al comunicar con el servidor');
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Ajustes del grupo: {account.name}
        </h1>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg font-medium">
          {error}
        </div>
      )}

      {message && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-lg font-medium">
          {message}
        </div>
      )}

      <Card title="Datos de la cuenta">
        <form onSubmit={handleUpdate} className="space-y-4">
          <Input
            id="accountName"
            label="Nombre"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          {account.kind === 'SHARED' && (
            <Select
              id="splitMode"
              label="Modo de división de gastos"
              value={splitMode}
              onChange={(e) => setSplitMode(e.target.value as SplitMode)}
              options={[
                {
                  value: SplitMode.NONE,
                  label: 'Sin división (registro compartido)',
                },
                {
                  value: SplitMode.EQUAL,
                  label: 'En partes iguales (50/50)',
                },
                {
                  value: SplitMode.CUSTOM,
                  label: 'Porcentajes personalizados',
                },
              ]}
            />
          )}

          <div className="flex justify-end pt-2">
            <Button type="submit" disabled={loading}>
              {loading ? 'Guardando...' : 'Guardar cambios'}
            </Button>
          </div>
        </form>
      </Card>

      {account.kind === 'SHARED' && (
        <>
          <Card title="Miembros del grupo">
            <div className="divide-y divide-slate-100 mb-6">
              {account.members.map((m) => (
                <div key={m.userId} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-slate-800">{m.name}</span>{' '}
                    <span className="text-slate-400">({m.email})</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium text-[10px]">
                    {m.role}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-100 pt-4">
              <h4 className="text-xs font-semibold text-slate-700 mb-2">
                Invitar a otra persona
              </h4>
              <form onSubmit={handleInvite} className="flex gap-2">
                <Input
                  id="inviteEmail"
                  type="email"
                  required
                  placeholder="email-registrado@gastos.local"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="flex-1"
                />
                <Button type="submit">Enviar invitación</Button>
              </form>
              <p className="text-[11px] text-slate-400 mt-1">
                La invitación le aparecerá dentro de la app en su sección de Invitaciones.
              </p>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
