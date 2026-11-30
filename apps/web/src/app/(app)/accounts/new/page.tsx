'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { Input } from '@/shared/ui/Input';
import { Select } from '@/shared/ui/Select';
import { SplitMode } from '@gastos/shared';

export default function NewAccountPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [splitMode, setSplitMode] = useState<SplitMode>(SplitMode.NONE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/proxy/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, splitMode }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.message || 'Error al crear la cuenta');
        setLoading(false);
        return;
      }

      const created = await res.json();
      router.push(`/accounts/${created.id}`);
      router.refresh();
    } catch {
      setError('Error al comunicar con el servidor');
      setLoading(false);
    }
  }

  return (
    <div className="max-w-lg mx-auto py-8">
      <Card title="Crear grupo de gastos compartido">
        {error && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            id="name"
            label="Nombre del grupo"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej. Hogar, Vacaciones, Salidas"
          />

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

          <div className="flex justify-end gap-2 pt-4">
            <Button
              variant="ghost"
              type="button"
              onClick={() => router.back()}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Creando...' : 'Crear'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
