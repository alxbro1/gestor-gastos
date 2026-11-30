import type { ReactNode } from 'react';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { SESSION_COOKIE } from '@/shared/lib/session';
import { serverGet } from '@/shared/api/server-api';
import type { AccountDto, InvitationDto, UserDto } from '@gastos/shared';
import { AccountKind } from '@gastos/shared';

export default async function AppLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;

  let accounts: AccountDto[] = [];
  let user: UserDto | null = null;
  let pendingInvitationsCount = 0;

  if (token) {
    try {
      const [accs, me, invs] = await Promise.all([
        serverGet<AccountDto[]>('/accounts'),
        serverGet<UserDto>('/me'),
        serverGet<InvitationDto[]>('/invitations?box=received'),
      ]);
      accounts = accs;
      user = me;
      pendingInvitationsCount = invs.length;
    } catch {
      accounts = [];
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row text-slate-900 font-sans antialiased">
      <aside className="w-full md:w-64 bg-white border-r border-slate-200 flex flex-col shrink-0">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2.5 font-bold text-slate-900 tracking-tight">
            <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center text-sm font-black shadow-xs">
              $
            </span>
            <span>Gestor Gastos</span>
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-6 overflow-y-auto">
          <div>
            <div className="px-3 mb-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Principal
            </div>
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <span>📊</span>
              <span>Dashboard</span>
            </Link>
          </div>

          <div>
            <div className="px-3 mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Cuentas</span>
              <Link
                href="/accounts/new"
                className="text-xs text-emerald-600 hover:text-emerald-700 font-medium"
              >
                + Crear
              </Link>
            </div>
            <div className="space-y-1">
              {accounts.map((acc) => (
                <Link
                  key={acc.id}
                  href={`/accounts/${acc.id}`}
                  className="flex items-center justify-between px-3 py-2 rounded-lg text-sm text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  <span className="truncate">
                    {acc.kind === AccountKind.PERSONAL ? '👤' : '👥'} {acc.name}
                  </span>
                  {acc.kind === AccountKind.SHARED && (
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500">
                      {acc.splitMode}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <div className="px-3 mb-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Comunidad
            </div>
            <Link
              href="/invitations"
              className="flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <span>✉️</span>
                <span>Invitaciones</span>
              </div>
              {pendingInvitationsCount > 0 && (
                <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-emerald-100 text-emerald-700">
                  {pendingInvitationsCount}
                </span>
              )}
            </Link>
            <Link
              href="/settings"
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <span>⚙️</span>
              <span>Ajustes</span>
            </Link>
          </div>
        </nav>

        {user && (
          <div className="p-4 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div className="min-w-0 pr-2">
              <p className="text-xs font-semibold text-slate-900 truncate">{user.name}</p>
              <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
            </div>
            <form action="/api/auth/logout" method="POST">
              <button
                type="submit"
                className="text-xs text-rose-600 hover:text-rose-700 font-medium px-2 py-1 rounded hover:bg-rose-50 cursor-pointer"
              >
                Salir
              </button>
            </form>
          </div>
        )}
      </aside>

      <main className="flex-1 p-5 md:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
        {children}
      </main>
    </div>
  );
}
