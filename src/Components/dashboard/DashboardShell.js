'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  LayoutDashboard, FileText, PenSquare, FileClock, CalendarClock,
  BarChart3, MessageSquare, Bookmark, UserRound, Settings, ExternalLink, LogOut, Menu, X, Globe, Eye, Shield, Bell, Mail
} from 'lucide-react';
import { isLoggedIn, logout, getCurrentUser } from '@/utils/auth';

const navGroups = [
  {
    label: 'Workspace',
    items: [
      { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
      { href: '/dashboard/posts', label: 'My Posts', icon: FileText },
      { href: '/dashboard/posts/new', label: 'Write a Story', icon: PenSquare },
      { href: '/dashboard/drafts', label: 'Drafts', icon: FileClock },
      { href: '/dashboard/scheduled', label: 'Scheduled Posts', icon: CalendarClock },
    ],
  },
  {
    label: 'Growth',
    items: [
      { href: '/dashboard/analytics', label: 'My Analytics', icon: BarChart3 },
      { href: '/dashboard/comments', label: 'My Comments', icon: MessageSquare },
      { href: '/dashboard/bookmarks', label: 'Saved Articles', icon: Bookmark },
      { href: '/dashboard/history', label: 'Reading History', icon: Eye },
      { href: '/dashboard/notifications', label: 'Notifications', icon: Bell },
      { href: '/dashboard/chat', label: 'Messages', icon: Mail },
    ],
  },
  {
    label: 'Account',
    items: [
      { href: '/dashboard/profile', label: 'My Profile', icon: UserRound },
      { href: '/dashboard/settings', label: 'Account Settings', icon: Settings },
      { href: '/__public_profile__', label: 'View My Public Profile', icon: Globe, publicProfile: true },
    ],
  },
];

const adminGroup = {
  label: 'Admin',
  items: [
    { href: '/admin', label: 'Admin Overview', icon: Shield },
    { href: '/admin/users', label: 'Users', icon: UserRound },
    { href: '/admin/posts', label: 'All Posts', icon: FileText },
    { href: '/admin/comments', label: 'All Comments', icon: MessageSquare },
  ],
};

export default function DashboardShell({ children, title, subtitle, actions }) {
  const pathname = usePathname();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const sync = () => {
      const ok = isLoggedIn();
      if (!ok) {
        setReady(false);
        router.replace('/Login');
        return;
      }
      setUser(getCurrentUser());
      setReady(true);
    };

    sync();
    window.addEventListener('auth-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('auth-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, [router, pathname]);

  const handleLogout = () => {
    logout();
    setReady(false);
    router.replace('/Login');
    router.refresh();
  };

  if (!ready) {
    return <div className="mx-auto max-w-7xl px-5 py-16 text-stone-500">Loading dashboard...</div>;
  }

  const visibleGroups = user?.role === 'admin' ? [...navGroups, adminGroup] : navGroups;

  const Nav = ({ mobile = false }) => (
    <div className="flex h-full flex-col">
      <div className="px-4 py-5 border-b border-stone-200/80">
        <Link href="/" className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl text-white font-bold" style={{background:'linear-gradient(145deg,#fb923c,#ea580c 60%,#c2410c)', boxShadow:'0 10px 20px -10px rgba(234,88,12,0.7)'}}>B</span>
          <div>
            <p className="text-lg font-bold tracking-tight text-ink">Blog<span className="text-accent">.</span></p>
            <p className="text-[11px] uppercase tracking-[0.18em] text-stone-500">Personal workspace</p>
          </div>
        </Link>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {visibleGroups.map((group) => (
          <div key={group.label}>
            <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-400">{group.label}</p>
            <div className="space-y-1">
              {group.items.map(({ href, label, icon: Icon, publicProfile }) => {
                const resolvedHref = publicProfile ? `/author/${encodeURIComponent(user?.username || '')}` : href;
                const active = pathname === resolvedHref;
                return (
                  <Link
                    key={label}
                    href={resolvedHref}
                    onClick={() => mobile && setOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                      active
                        ? 'bg-orange-50 text-accent border border-orange-100'
                        : 'text-stone-600 hover:bg-stone-50 hover:text-ink'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="border-t border-stone-200/80 p-3 space-y-1">
        <Link href="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-stone-600 hover:bg-stone-50 hover:text-ink">
          <ExternalLink className="h-4 w-4" /> View blog
        </Link>
        <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50">
          <LogOut className="h-4 w-4" /> Log out
        </button>
        <div className="mt-2 rounded-xl bg-stone-50 px-3 py-3 border border-stone-200/70">
          <p className="text-sm font-semibold text-ink truncate">{user?.username || 'User'}</p>
          <p className="text-xs text-stone-500 truncate">{user?.email || 'Personal account'}</p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1600px] px-3 sm:px-5 pb-8">
      <div className="flex gap-6">
        <aside className="hidden lg:block w-72 shrink-0">
          <div className="sticky top-24 h-[calc(100vh-7rem)] rounded-[2rem] border border-white/70 bg-white/80 backdrop-blur-xl overflow-hidden" style={{boxShadow:'0 20px 45px -20px rgba(28,25,23,0.18), inset 0 1px 0 rgba(255,255,255,0.9)'}}>
            <Nav />
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-4 flex items-center justify-between gap-3 lg:hidden">
            <button onClick={() => setOpen(true)} className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white/80 px-4 py-2.5 text-sm font-semibold text-ink">
              <Menu className="h-4 w-4" /> Menu
            </button>
            <span className="text-sm font-semibold text-stone-500">Dashboard</span>
          </div>

          {open && (
            <div className="fixed inset-0 z-[60] lg:hidden">
              <div className="absolute inset-0 bg-stone-900/30" onClick={() => setOpen(false)} />
              <div className="absolute left-0 top-0 h-full w-[min(20rem,85vw)] bg-white shadow-2xl">
                <button onClick={() => setOpen(false)} className="absolute right-3 top-3 p-2 rounded-lg hover:bg-stone-100"><X className="h-5 w-5" /></button>
                <Nav mobile />
              </div>
            </div>
          )}

          <div className="rounded-[2rem] border border-white/70 bg-white/75 backdrop-blur-xl p-5 sm:p-7 md:p-8" style={{boxShadow:'0 24px 50px -24px rgba(28,25,23,0.18), inset 0 1px 0 rgba(255,255,255,0.9)'}}>
            {(title || actions) && (
              <div className="mb-7 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <div>
                  {title && <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-ink">{title}</h1>}
                  {subtitle && <p className="mt-2 text-stone-600 max-w-2xl">{subtitle}</p>}
                </div>
                {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
              </div>
            )}
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
