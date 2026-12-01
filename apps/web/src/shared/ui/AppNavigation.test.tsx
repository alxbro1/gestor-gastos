import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { AccountKind, MemberRole, RateSource, SplitMode } from '@gastos/shared';
import type { AccountDto, UserDto } from '@gastos/shared';
import {
  AppNavigationView,
  isAccountRouteActive,
  isRouteActive,
  transitionMobileMenuState,
} from './AppNavigation';

const sampleUser: UserDto = {
  id: 'user-1',
  name: 'Ana García',
  email: 'ana@example.com',
  preferredRateSource: RateSource.BLUE,
};

const sampleAccounts: AccountDto[] = [
  {
    id: 'acc-personal',
    name: 'Cuenta Personal',
    kind: AccountKind.PERSONAL,
    splitMode: SplitMode.NONE,
    ownerId: 'user-1',
    members: [
      {
        userId: 'user-1',
        name: 'Ana García',
        email: 'ana@example.com',
        role: MemberRole.OWNER,
        sharePercent: null,
      },
    ],
  },
  {
    id: 'acc-shared',
    name: 'Hogar Compartido',
    kind: AccountKind.SHARED,
    splitMode: SplitMode.EQUAL,
    ownerId: 'user-1',
    members: [
      {
        userId: 'user-1',
        name: 'Ana García',
        email: 'ana@example.com',
        role: MemberRole.OWNER,
        sharePercent: null,
      },
    ],
  },
];

describe('AppNavigation state transitions and route helpers', () => {
  it('opens, toggles, and closes mobile menu state', () => {
    expect(transitionMobileMenuState(false, { type: 'open' })).toBe(true);
    expect(transitionMobileMenuState(false, { type: 'toggle' })).toBe(true);
    expect(transitionMobileMenuState(true, { type: 'toggle' })).toBe(false);
    expect(transitionMobileMenuState(true, { type: 'close' })).toBe(false);
  });

  it('closes on Escape key and ignores other keys', () => {
    expect(transitionMobileMenuState(true, { type: 'escape-key', key: 'Escape' })).toBe(false);
    expect(transitionMobileMenuState(true, { type: 'escape-key', key: 'Enter' })).toBe(true);
    expect(transitionMobileMenuState(true, { type: 'escape-key', key: 'Tab' })).toBe(true);
    expect(transitionMobileMenuState(false, { type: 'escape-key', key: 'Escape' })).toBe(false);
  });

  it('closes when pathname changes and preserves state when pathname stays identical', () => {
    expect(
      transitionMobileMenuState(true, {
        type: 'pathname-change',
        previousPathname: '/dashboard',
        currentPathname: '/invitations',
      }),
    ).toBe(false);

    expect(
      transitionMobileMenuState(true, {
        type: 'pathname-change',
        previousPathname: '/dashboard',
        currentPathname: '/dashboard',
      }),
    ).toBe(true);
  });

  it('closes when desktop media query matches', () => {
    expect(transitionMobileMenuState(true, { type: 'desktop-breakpoint', matches: true })).toBe(
      false,
    );
    expect(transitionMobileMenuState(true, { type: 'desktop-breakpoint', matches: false })).toBe(
      true,
    );
  });

  it('matches active routes accurately across sections and account subroutes', () => {
    expect(isRouteActive('/dashboard', '/dashboard')).toBe(true);
    expect(isRouteActive('/invitations', '/invitations')).toBe(true);
    expect(isRouteActive('/settings', '/settings')).toBe(true);
    expect(isRouteActive('/settings', '/dashboard')).toBe(false);
    expect(isRouteActive(null, '/dashboard')).toBe(false);

    expect(isAccountRouteActive('/accounts/acc-shared', 'acc-shared')).toBe(true);
    expect(isAccountRouteActive('/accounts/acc-shared/balances', 'acc-shared')).toBe(true);
    expect(isAccountRouteActive('/accounts/acc-shared/settings', 'acc-shared')).toBe(true);
    expect(isAccountRouteActive('/accounts/acc-shared-extra', 'acc-shared')).toBe(false);
    expect(isAccountRouteActive('/accounts/new', 'acc-shared')).toBe(false);
    expect(isAccountRouteActive('/accounts/new', 'new')).toBe(false);
    expect(isRouteActive('/accounts/new', '/accounts/new', { exact: true })).toBe(true);
    expect(isRouteActive('/accounts/acc-shared', '/accounts/new', { exact: true })).toBe(false);
  });
});

function findOpenAnchorTagsByHref(html: string, href: string): string[] {
  const anchorTags = html.match(/<a\b[^>]*>/g) ?? [];
  return anchorTags.filter((tag) => tag.includes(`href="${href}"`));
}

describe('AppNavigationView rendered markup', () => {
  it('renders mobile closed state without mobile panel or backdrop while preserving desktop sidebar', () => {
    const htmlWithInvitations = renderToStaticMarkup(
      <AppNavigationView
        accounts={sampleAccounts}
        user={sampleUser}
        pendingInvitationsCount={3}
        pathname="/dashboard"
        isMobileMenuOpen={false}
        onToggleMobileMenu={vi.fn()}
        onCloseMobileMenu={vi.fn()}
      />,
    );

    expect(htmlWithInvitations).toContain('aria-expanded="false"');
    expect(htmlWithInvitations).toContain('aria-controls="mobile-navigation-panel"');
    expect(htmlWithInvitations).toContain('aria-label="Abrir menú de navegación"');
    expect(htmlWithInvitations).not.toContain('id="mobile-navigation-panel"');
    expect(htmlWithInvitations).not.toContain('fixed inset-0 z-30 bg-slate-900/40');
    expect(htmlWithInvitations).toContain('aria-label="3 invitaciones pendientes"');
    expect(htmlWithInvitations).toContain('hidden md:flex md:w-64');
    expect(htmlWithInvitations).toContain('Principal');
    expect(htmlWithInvitations).toContain('Dashboard');
    expect(htmlWithInvitations).toContain('Cuentas');
    expect(htmlWithInvitations).toContain('+ Crear');
    expect(htmlWithInvitations).toContain('Cuenta Personal');
    expect(htmlWithInvitations).toContain('Hogar Compartido');
    expect(htmlWithInvitations).toContain('EQUAL');
    expect(htmlWithInvitations).toContain('Comunidad');
    expect(htmlWithInvitations).toContain('Invitaciones');
    expect(htmlWithInvitations).toContain('Ajustes');
    expect(htmlWithInvitations).toContain('Ana García');
    expect(htmlWithInvitations).toContain('ana@example.com');

    const htmlWithoutInvitations = renderToStaticMarkup(
      <AppNavigationView
        accounts={sampleAccounts}
        user={sampleUser}
        pendingInvitationsCount={0}
        pathname="/dashboard"
        isMobileMenuOpen={false}
        onToggleMobileMenu={vi.fn()}
        onCloseMobileMenu={vi.fn()}
      />,
    );

    expect(htmlWithoutInvitations).not.toContain('invitaciones pendientes');
  });

  it('renders mobile open state with panel, backdrop, sections, badges, and logout form', () => {
    const html = renderToStaticMarkup(
      <AppNavigationView
        accounts={sampleAccounts}
        user={sampleUser}
        pendingInvitationsCount={2}
        pathname="/invitations"
        isMobileMenuOpen={true}
        onToggleMobileMenu={vi.fn()}
        onCloseMobileMenu={vi.fn()}
      />,
    );

    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('aria-controls="mobile-navigation-panel"');
    expect(html).toContain('aria-label="Cerrar menú de navegación"');
    expect(html).toContain('id="mobile-navigation-panel"');
    expect(html).toContain('fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-sm md:hidden');
    expect(html.match(/Principal/g)?.length).toBe(2);
    expect(html.match(/Hogar Compartido/g)?.length).toBe(2);
    expect(html.match(/EQUAL/g)?.length).toBe(2);
    expect(html).not.toContain('NONE');
    expect(html).toContain('action="/api/auth/logout"');
    expect(html).toContain('method="POST"');
    expect(html).toContain('Salir');
  });

  it('highlights active route links for account subroutes and keeps non-matching links inactive', () => {
    const subrouteHtml = renderToStaticMarkup(
      <AppNavigationView
        accounts={sampleAccounts}
        user={sampleUser}
        pendingInvitationsCount={0}
        pathname="/accounts/acc-shared/balances"
        isMobileMenuOpen={false}
        onToggleMobileMenu={vi.fn()}
        onCloseMobileMenu={vi.fn()}
      />,
    );

    const sharedAccountLinks = findOpenAnchorTagsByHref(subrouteHtml, '/accounts/acc-shared');
    expect(sharedAccountLinks).toHaveLength(1);
    expect(sharedAccountLinks[0]).toContain('aria-current="page"');
    expect(sharedAccountLinks[0]).toContain('bg-emerald-50 text-emerald-700 font-semibold');

    for (const dashboardLink of findOpenAnchorTagsByHref(subrouteHtml, '/dashboard')) {
      expect(dashboardLink).not.toContain('aria-current="page"');
    }

    const personalAccountLinks = findOpenAnchorTagsByHref(subrouteHtml, '/accounts/acc-personal');
    expect(personalAccountLinks).toHaveLength(1);
    expect(personalAccountLinks[0]).not.toContain('aria-current="page"');

    const newAccountHtml = renderToStaticMarkup(
      <AppNavigationView
        accounts={sampleAccounts}
        user={sampleUser}
        pendingInvitationsCount={0}
        pathname="/accounts/new"
        isMobileMenuOpen={false}
        onToggleMobileMenu={vi.fn()}
        onCloseMobileMenu={vi.fn()}
      />,
    );

    const createAccountLinks = findOpenAnchorTagsByHref(newAccountHtml, '/accounts/new');
    expect(createAccountLinks).toHaveLength(1);
    expect(createAccountLinks[0]).toContain('aria-current="page"');
    expect(createAccountLinks[0]).toContain('bg-emerald-50 text-emerald-700 font-semibold');

    for (const accountHref of ['/accounts/acc-shared', '/accounts/acc-personal']) {
      const links = findOpenAnchorTagsByHref(newAccountHtml, accountHref);
      expect(links).toHaveLength(1);
      expect(links[0]).not.toContain('aria-current="page"');
    }
  });
});
