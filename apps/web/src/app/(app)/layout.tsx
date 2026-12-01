import type { ReactNode } from 'react';
import { cookies } from 'next/headers';
import { SESSION_COOKIE } from '@/shared/lib/session';
import { serverGet } from '@/shared/api/server-api';
import { AppNavigation } from '@/shared/ui/AppNavigation';
import type { AccountDto, InvitationDto, UserDto } from '@gastos/shared';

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
      <AppNavigation
        accounts={accounts}
        user={user}
        pendingInvitationsCount={pendingInvitationsCount}
      />

      <main className="flex-1 p-5 md:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
        {children}
      </main>
    </div>
  );
}
