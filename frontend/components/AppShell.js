'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  Activity,
  LayoutGrid,
  Menu,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { useRole } from '@/hooks/useRole';

function SidebarContent({ navItems, role, setRole, isAdmin, onNavigate }) {
  return (
    <div className="flex h-full flex-col justify-between bg-ink-950 text-ivory-100">
      <div>
        <div className="border-b border-white/10 px-5 py-5">
          <Link href="/" onClick={onNavigate} className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded border border-signal-coral/60 bg-signal-coral/15 font-mono text-xs font-bold tracking-wider text-signal-coral">
              GP
            </div>
            <div>
              <p className="font-serif text-lg font-semibold leading-none tracking-tight text-ivory-50">
                GoPratle
              </p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-ivory-300/70">
                Operations Desk
              </p>
            </div>
          </Link>
        </div>

        <nav className="px-3 py-5" aria-label="Primary Navigation">
          <p className="mb-2.5 px-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-ivory-300/50">
            Command Modules
          </p>
          <ul className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    className={`flex items-center justify-between rounded-md px-3 py-2.5 text-sm transition-colors ${
                      item.active
                        ? 'border border-white/15 bg-ink-800 text-ivory-50'
                        : 'border border-transparent text-ivory-300/75 hover:bg-white/5 hover:text-ivory-50'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-signal-coral" />
                      <span className="font-medium">{item.label}</span>
                    </span>
                    <span className="font-mono text-[11px] text-ivory-300/50">
                      {item.code}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="mx-3 rounded-md border border-white/10 bg-ink-900 p-3.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-ivory-300/60">
              Active Clearance
            </span>
            <span
              className={`rounded px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                isAdmin
                  ? 'bg-signal-emerald/20 text-emerald-300'
                  : 'bg-signal-amber/20 text-amber-300'
              }`}
            >
              x-role: {role}
            </span>
          </div>

          <div
            className="mt-3 grid grid-cols-2 gap-1.5 rounded bg-ink-950 p-1"
            role="group"
            aria-label="Simulated role switcher"
          >
            <button
              type="button"
              onClick={() => setRole('admin')}
              className={`flex items-center justify-center gap-1.5 rounded px-2 py-1.5 text-xs font-medium transition-colors ${
                isAdmin
                  ? 'bg-signal-coral text-white'
                  : 'text-ivory-300/70 hover:text-ivory-50'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin
            </button>
            <button
              type="button"
              onClick={() => setRole('client')}
              className={`flex items-center justify-center gap-1.5 rounded px-2 py-1.5 text-xs font-medium transition-colors ${
                !isAdmin
                  ? 'bg-ivory-100 text-ink-950'
                  : 'text-ivory-300/70 hover:text-ivory-50'
              }`}
            >
              <UserCheck className="h-3.5 w-3.5" />
              Client
            </button>
          </div>

          <p className="mt-2.5 text-[11px] leading-relaxed text-ivory-300/65">
            {isAdmin
              ? 'Full ops privileges: execute cancellations, reassign active bids, and inspect audit trails.'
              : 'Host view: inspect bids & request cancellation. Direct cancellation & reassignment are blocked by backend RBAC (403).'}
          </p>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-4">
        <p className="mb-2 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-ivory-300/60">
          <ShieldAlert className="h-3.5 w-3.5 text-signal-coral" />
          Enforced Guardrails
        </p>
        <ul className="space-y-1.5 font-mono text-[11px] text-ivory-300/75">
          <li className="flex justify-between">
            <span>Max reassignments</span>
            <span className="text-ivory-50">2 / req</span>
          </li>
          <li className="flex justify-between">
            <span>Cutoff window</span>
            <span className="text-ivory-50">24h prior</span>
          </li>
          <li className="flex justify-between">
            <span>Eligible pool</span>
            <span className="text-ivory-50">ACTIVE only</span>
          </li>
          <li className="flex justify-between">
            <span>Booking history</span>
            <span className="text-ivory-50">Immutable</span>
          </li>
        </ul>
      </div>
    </div>
  );
}

export function AppShell({ children }) {
  const pathname = usePathname();
  const { role, setRole, isAdmin } = useRole();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    {
      href: '/',
      code: '01',
      label: 'Dispatch Board',
      icon: LayoutGrid,
      active: pathname === '/' || pathname.startsWith('/requirements'),
    },
    {
      href: '/audit',
      code: '02',
      label: 'Audit Ledger',
      icon: Activity,
      active: pathname.startsWith('/audit'),
    },
  ];

  return (
    <div className="min-h-screen bg-ivory-100 text-ink-900 lg:flex">
      <aside className="hidden w-64 shrink-0 border-r border-ink-800 lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent
            navItems={navItems}
            role={role}
            setRole={setRole}
            isAdmin={isAdmin}
            onNavigate={() => setMobileMenuOpen(false)}
          />
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-ink-800 bg-ink-950 px-4 py-3 text-ivory-50 lg:hidden">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded border border-signal-coral/60 bg-signal-coral/15 font-mono text-[11px] font-bold text-signal-coral">
            GP
          </span>
          <span className="font-serif text-base font-semibold">GoPratle Ops</span>
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRole(isAdmin ? 'client' : 'admin')}
            className="rounded border border-white/15 bg-ink-800 px-2.5 py-1 font-mono text-[11px] uppercase text-ivory-100"
          >
            Role: {role}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label="Toggle navigation"
            className="rounded border border-white/15 p-1.5 text-ivory-100"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-ink-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative h-full w-64 max-w-[80vw]">
            <SidebarContent
              navItems={navItems}
              role={role}
              setRole={setRole}
              isAdmin={isAdmin}
              onNavigate={() => setMobileMenuOpen(false)}
            />
          </div>
        </div>
      )}

      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
