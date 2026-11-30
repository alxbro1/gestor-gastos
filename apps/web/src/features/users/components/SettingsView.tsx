'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { UserDto } from '@gastos/shared';
import { RateSource } from '@gastos/shared';
import { Card } from '@/shared/ui/Card';
import { Button } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Input';
import { Select } from '@/shared/ui/Select';

export function SettingsView({ user }: { user: UserDto }) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [preferredRateSource, setPreferredRateSource] = useState<RateSource>(
    user.preferredRateSource,
  );
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    await fetch('/api/proxy/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, preferredRateSource }),
    });

    setLoading(false);
    setMessage('Perfil actualizado');
    router.refresh();
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Ajustes de Perfil
        </h1>
      </div>

      {message && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-lg font-medium">
          {message}
        </div>
      )}

      <Card title="Tus datos y preferencias">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            id="name"
            label="Nombre"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <Input id="email" label="Email" disabled value={user.email} />

          <Select
            id="preferredRate"
            label="Cotización de Dólar por defecto (DolarApi)"
            value={preferredRateSource}
            onChange={(e) => setPreferredRateSource(e.target.value as RateSource)}
            options={[
              { value: RateSource.BLUE, label: 'Dólar Blue (recomendado)' },
              { value: RateSource.OFICIAL, label: 'Dólar Oficial' },
              { value: RateSource.BOLSA, label: 'Dólar MEP / Bolsa' },
              { value: RateSource.TARJETA, label: 'Dólar Tarjeta' },
            ]}
          />

          <div className="flex justify-end pt-2">
            <Button type="submit" disabled={loading}>
              {loading ? 'Guardando...' : 'Guardar ajustes'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
