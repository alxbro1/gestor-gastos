'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { InvitationDto } from '@gastos/shared';
import { Card } from '@/shared/ui/Card';
import { Button } from '@/shared/ui/Button';
import { EmptyState } from '@/shared/ui/EmptyState';
import { formatDay } from '@/shared/lib/dates';

export function InvitationsView({
  received,
  sent,
}: {
  received: InvitationDto[];
  sent: InvitationDto[];
}) {
  const router = useRouter();
  const [loadingId, setLoadingId] = useState<string | null>(null);

  async function handleAction(id: string, action: 'accept' | 'reject' | 'cancel') {
    setLoadingId(id);
    await fetch(`/api/proxy/invitations/${id}/${action}`, {
      method: 'POST',
    });
    setLoadingId(null);
    router.refresh();
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Bandeja de Invitaciones
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Aceptá o rechazá invitaciones para compartir gastos en grupo
        </p>
      </div>

      <div className="space-y-6">
        <Card title={`Invitaciones recibidas (${received.length})`}>
          {received.length === 0 ? (
            <EmptyState
              title="No tenés invitaciones pendientes"
              description="Cuando alguien te invite a un grupo de gastos compartido, te va a aparecer acá."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {received.map((inv) => (
                <div
                  key={inv.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">
                      {inv.account.name}
                    </p>
                    <p className="text-slate-500 mt-0.5">
                      Invitado por <span className="font-medium text-slate-700">{inv.inviter.name}</span> ({inv.inviter.email}) · {formatDay(inv.createdAt)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleAction(inv.id, 'accept')}
                      disabled={loadingId === inv.id}
                    >
                      Aceptar
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleAction(inv.id, 'reject')}
                      disabled={loadingId === inv.id}
                    >
                      Rechazar
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title={`Invitaciones enviadas pendientes (${sent.length})`}>
          {sent.length === 0 ? (
            <p className="text-xs text-slate-400 py-3 text-center">
              No enviaste ninguna invitación pendiente.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {sent.map((inv) => (
                <div
                  key={inv.id}
                  className="py-3 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-800">
                      Para: {inv.invitee.name} ({inv.invitee.email})
                    </p>
                    <p className="text-slate-400 text-[11px]">
                      Grupo: {inv.account.name} · Enviada el {formatDay(inv.createdAt)}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleAction(inv.id, 'cancel')}
                    disabled={loadingId === inv.id}
                  >
                    Cancelar
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
