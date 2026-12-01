'use client';

import { useCallback, useEffect, useReducer, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AccountKind } from '@gastos/shared';
import type { AccountDto, UserDto } from '@gastos/shared';

export const MOBILE_NAVIGATION_PANEL_ID = 'mobile-navigation-panel';
const DESKTOP_MEDIA_QUERY = '(min-width: 768px)';

const hamburgerIcon = (
  <svg
    className="w-5 h-5"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
    aria-hidden="true"
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
  </svg>
);

const closeIcon = (
  <svg
    className="w-5 h-5"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
    aria-hidden="true"
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const brandBadge = (
  <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center text-sm font-black shadow-sm">
    $
  </span>
);

export interface AppNavigationProps {
  accounts: AccountDto[];
  user: UserDto | null;
  pendingInvitationsCount: number;
}

export interface AppNavigationViewProps extends AppNavigationProps {
  pathname: string | null;
  isMobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
  onCloseMobileMenu: () => void;
}

export type MobileMenuTransition =
  | { type: 'open' }
  | { type: 'close' }
  | { type: 'toggle' }
  | { type: 'escape-key'; key: string }
  | { type: 'pathname-change'; previousPathname: string | null; currentPathname: string | null }
  | { type: 'desktop-breakpoint'; matches: boolean };

export function transitionMobileMenuState(
  isOpen: boolean,
  transition: MobileMenuTransition,
): boolean {
  switch (transition.type) {
    case 'open':
      return true;
    case 'close':
      return false;
    case 'toggle':
      return !isOpen;
    case 'escape-key':
      return transition.key === 'Escape' ? false : isOpen;
    case 'pathname-change':
      return transition.previousPathname !== transition.currentPathname ? false : isOpen;
    case 'desktop-breakpoint':
      return transition.matches ? false : isOpen;
  }
}

export function isRouteActive(
  pathname: string | null,
  targetHref: string,
  options?: { exact?: boolean },
): boolean {
  if (!pathname) {
    return false;
  }

  if (options?.exact) {
    return pathname === targetHref;
  }

  return pathname === targetHref || pathname.startsWith(`${targetHref}/`);
}

export function isAccountRouteActive(pathname: string | null, accountId: string): boolean {
  if (!pathname || pathname === '/accounts/new') {
    return false;
  }

  return isRouteActive(pathname, `/accounts/${accountId}`);
}

interface NavigationSectionsProps {
  accounts: AccountDto[];
  pendingInvitationsCount: number;
  pathname: string | null;
  onNavigate?: () => void;
}

function NavigationSections({
  accounts,
  pendingInvitationsCount,
  pathname,
  onNavigate,
}: NavigationSectionsProps) {
  const isDashboardActive = isRouteActive(pathname, '/dashboard');
  const isNewAccountActive = isRouteActive(pathname, '/accounts/new', { exact: true });
  const isInvitationsActive = isRouteActive(pathname, '/invitations');
  const isSettingsActive = isRouteActive(pathname, '/settings');

  return (
    <nav className="flex-1 p-3 space-y-6 overflow-y-auto">
      <div>
        <div className="px-3 mb-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
          Principal
        </div>
        <Link
          href="/dashboard"
          onClick={onNavigate}
          aria-current={isDashboardActive ? 'page' : undefined}
          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
            isDashboardActive
              ? 'bg-emerald-50 text-emerald-700 font-semibold'
              : 'font-medium text-slate-700 hover:bg-slate-100'
          }`}
        >
          <span>📊</span>
          <span>Dashboard</span>
        </Link>
      </div>

      <div>
        <div className="px-3 mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Cuentas
          </span>
          <Link
            href="/accounts/new"
            onClick={onNavigate}
            aria-current={isNewAccountActive ? 'page' : undefined}
            className={
              isNewAccountActive
                ? 'text-xs px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold transition-colors'
                : 'text-xs text-emerald-600 hover:text-emerald-700 font-medium transition-colors'
            }
          >
            + Crear
          </Link>
        </div>
        <div className="space-y-1">
          {accounts.map((acc) => {
            const isAccountActive = isAccountRouteActive(pathname, acc.id);

            return (
              <Link
                key={acc.id}
                href={`/accounts/${acc.id}`}
                onClick={onNavigate}
                aria-current={isAccountActive ? 'page' : undefined}
                className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors ${
                  isAccountActive
                    ? 'bg-emerald-50 text-emerald-700 font-semibold'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="truncate">
                  {acc.kind === AccountKind.PERSONAL ? '👤' : '👥'} {acc.name}
                </span>
                {acc.kind === AccountKind.SHARED ? (
                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500">
                    {acc.splitMode}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </div>

      <div>
        <div className="px-3 mb-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
          Comunidad
        </div>
        <Link
          href="/invitations"
          onClick={onNavigate}
          aria-current={isInvitationsActive ? 'page' : undefined}
          className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors ${
            isInvitationsActive
              ? 'bg-emerald-50 text-emerald-700 font-semibold'
              : 'font-medium text-slate-700 hover:bg-slate-100'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <span>✉️</span>
            <span>Invitaciones</span>
          </div>
          {pendingInvitationsCount > 0 ? (
            <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-emerald-100 text-emerald-700">
              {pendingInvitationsCount}
            </span>
          ) : null}
        </Link>
        <Link
          href="/settings"
          onClick={onNavigate}
          aria-current={isSettingsActive ? 'page' : undefined}
          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
            isSettingsActive
              ? 'bg-emerald-50 text-emerald-700 font-semibold'
              : 'font-medium text-slate-700 hover:bg-slate-100'
          }`}
        >
          <span>⚙️</span>
          <span>Ajustes</span>
        </Link>
      </div>
    </nav>
  );
}

function UserFooter({ user }: { user: UserDto | null }) {
  if (!user) {
    return null;
  }

  return (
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
  );
}

export function AppNavigationView({
  accounts,
  user,
  pendingInvitationsCount,
  pathname,
  isMobileMenuOpen,
  onToggleMobileMenu,
  onCloseMobileMenu,
}: AppNavigationViewProps) {
  return (
    <>
      {isMobileMenuOpen ? (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-sm md:hidden"
          onClick={onCloseMobileMenu}
          aria-hidden="true"
        />
      ) : null}

      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200 md:hidden">
        <div className="px-4 py-3 flex items-center justify-between gap-3">
          <Link
            href="/dashboard"
            onClick={onCloseMobileMenu}
            className="flex items-center gap-2.5 font-bold text-slate-900 tracking-tight"
          >
            {brandBadge}
            <span>Gestor Gastos</span>
          </Link>

          <div className="flex items-center gap-2">
            {pendingInvitationsCount > 0 ? (
              <Link
                href="/invitations"
                onClick={onCloseMobileMenu}
                aria-label={`${pendingInvitationsCount} invitaciones pendientes`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold hover:bg-emerald-200/70 transition-colors"
              >
                <span aria-hidden="true">✉️</span>
                <span>{pendingInvitationsCount}</span>
              </Link>
            ) : null}

            <button
              type="button"
              onClick={onToggleMobileMenu}
              aria-expanded={isMobileMenuOpen}
              aria-controls={MOBILE_NAVIGATION_PANEL_ID}
              aria-label={
                isMobileMenuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'
              }
              className="w-10 h-10 rounded-lg inline-flex items-center justify-center text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition-colors cursor-pointer"
            >
              {isMobileMenuOpen ? closeIcon : hamburgerIcon}
            </button>
          </div>
        </div>

        {isMobileMenuOpen ? (
          <div
            id={MOBILE_NAVIGATION_PANEL_ID}
            className="absolute inset-x-0 top-full bg-white border-b border-slate-200 shadow-xl max-h-[calc(100dvh-4rem)] overflow-y-auto flex flex-col"
          >
            <NavigationSections
              accounts={accounts}
              pendingInvitationsCount={pendingInvitationsCount}
              pathname={pathname}
              onNavigate={onCloseMobileMenu}
            />
            <UserFooter user={user} />
          </div>
        ) : null}
      </header>

      <aside className="hidden md:flex md:w-64 bg-white border-r border-slate-200 flex-col shrink-0">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 font-bold text-slate-900 tracking-tight"
          >
            {brandBadge}
            <span>Gestor Gastos</span>
          </Link>
        </div>

        <NavigationSections
          accounts={accounts}
          pendingInvitationsCount={pendingInvitationsCount}
          pathname={pathname}
        />

        <UserFooter user={user} />
      </aside>
    </>
  );
}

export function AppNavigation({
  accounts,
  user,
  pendingInvitationsCount,
}: AppNavigationProps) {
  const pathname = usePathname();
  const [isMobileMenuOpen, dispatchMobileMenu] = useReducer(transitionMobileMenuState, false);
  const previousPathnameRef = useRef<string | null>(pathname);

  const closeMobileMenu = useCallback(() => {
    dispatchMobileMenu({ type: 'close' });
  }, []);

  const toggleMobileMenu = useCallback(() => {
    dispatchMobileMenu({ type: 'toggle' });
  }, []);

  useEffect(() => {
    if (previousPathnameRef.current !== pathname) {
      dispatchMobileMenu({
        type: 'pathname-change',
        previousPathname: previousPathnameRef.current,
        currentPathname: pathname,
      });
      previousPathnameRef.current = pathname;
    }
  }, [pathname]);

  useEffect(() => {
    if (!isMobileMenuOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      dispatchMobileMenu({ type: 'escape-key', key: event.key });
    };

    const mediaQueryList = window.matchMedia(DESKTOP_MEDIA_QUERY);
    const handleMediaQueryChange = (event: MediaQueryListEvent) => {
      dispatchMobileMenu({ type: 'desktop-breakpoint', matches: event.matches });
    };

    window.addEventListener('keydown', handleKeyDown);
    mediaQueryList.addEventListener('change', handleMediaQueryChange);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      mediaQueryList.removeEventListener('change', handleMediaQueryChange);
    };
  }, [isMobileMenuOpen]);

  return (
    <AppNavigationView
      accounts={accounts}
      user={user}
      pendingInvitationsCount={pendingInvitationsCount}
      pathname={pathname}
      isMobileMenuOpen={isMobileMenuOpen}
      onToggleMobileMenu={toggleMobileMenu}
      onCloseMobileMenu={closeMobileMenu}
    />
  );
}
