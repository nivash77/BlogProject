'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Box,
  ChevronDown,
  House,
  Info,
  LogIn,
  LogOut,
  Menu,
  UserRound,
  X,
  PenLine,
  LayoutDashboard,
  Bell,
} from 'lucide-react';
import { isLoggedIn, logout } from '../utils/auth';
import { getToken } from '../utils/api';

const sanitizeAvatarUrl = (value) => {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const parsed = new URL(value, window.location.origin);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
  } catch {
    return '';
  }
  return '';
};

export const Navbar = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [username, setUsername] = useState('');
  const [avatar, setAvatar] = useState('');
  const [loggedIn, setLoggedIn] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const router = useRouter();
  const pathname = usePathname();
  const dropdownRef = useRef(null);
  const headerRef = useRef(null);

  const syncAuth = useCallback(() => {
    const active = isLoggedIn();
    setLoggedIn(active);
    setUsername(active ? localStorage.getItem('username') || '' : '');
    if (active) {
      try {
        const u = JSON.parse(localStorage.getItem('user') || 'null');
        setAvatar(sanitizeAvatarUrl(u?.avatar));
      } catch { setAvatar(''); }
    } else {
      setAvatar('');
    }
  }, []);

  useEffect(() => {
    setMounted(true);
    syncAuth();
    setIsDropdownOpen(false);
    setIsMobileMenuOpen(false);
  }, [pathname, syncAuth]);

  useEffect(() => {
    const handleAuthChange = () => syncAuth();
    window.addEventListener('storage', handleAuthChange);
    window.addEventListener('auth-change', handleAuthChange);
    window.addEventListener('focus', handleAuthChange);
    return () => {
      window.removeEventListener('storage', handleAuthChange);
      window.removeEventListener('auth-change', handleAuthChange);
      window.removeEventListener('focus', handleAuthChange);
    };
  }, [syncAuth]);

  useEffect(() => {
    const loadUnread = async () => {
      const token = getToken();
      if (!token) { setUnreadCount(0); return; }
      try {
        const base = process.env.NEXT_PUBLIC_API_URL || '/api';
        const res = await fetch(`${base}/users/me/notifications`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        setUnreadCount(Number(data.unreadCount || 0));
      } catch {}
    };
    if (mounted && loggedIn) loadUnread();
    else setUnreadCount(0);
    const onFocus = () => { if (isLoggedIn()) loadUnread(); };
    window.addEventListener('focus', onFocus);
    const t = setInterval(() => { if (isLoggedIn()) loadUnread(); }, 30000);
    return () => { window.removeEventListener('focus', onFocus); clearInterval(t); };
  }, [mounted, loggedIn, pathname]);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
      if (headerRef.current && !headerRef.current.contains(event.target)) {
        setIsMobileMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsDropdownOpen(false);
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLogout = () => {
    logout();
    setLoggedIn(false);
    setUsername('');
    setAvatar('');
    setUnreadCount(0);
    setIsDropdownOpen(false);
    setIsMobileMenuOpen(false);
    router.replace('/Login');
    router.refresh();
  };

  const navLinks = [
    { title: 'Home', path: '/', Icon: House },
    { title: 'About', path: '/about', Icon: Info },
  ];

  const isActive = (path) => pathname === path;
  const initial = (username || '?').charAt(0).toUpperCase();

  const linkClass = (path) =>
    `group relative flex items-center gap-2.5 rounded-full px-4 py-2.5 text-sm font-semibold transition-all duration-300 ${
      isActive(path)
        ? 'text-white'
        : 'text-stone-600 hover:text-ink hover:bg-white/70'
    }`;

  return (
    <header ref={headerRef} className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
      <div className="mx-auto max-w-6xl">
        <div
          className="relative flex h-[72px] items-center justify-between gap-3 rounded-[22px] border border-white/70 bg-white/72 px-3 backdrop-blur-xl sm:px-5"
          style={{
            boxShadow:
              '0 1px 0 rgba(255,255,255,0.95) inset, 0 -1px 0 rgba(28,25,23,0.04) inset, 0 18px 40px -20px rgba(28,25,23,0.35), 0 8px 16px -12px rgba(28,25,23,0.2)',
          }}
        >
          <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent" />

          <Link
            href="/"
            className="group flex shrink-0 items-center gap-3"
            aria-label="Blog home"
            onClick={() => {
              setIsMobileMenuOpen(false);
              setIsDropdownOpen(false);
            }}
          >
            <span
              className="relative flex h-11 w-11 items-center justify-center rounded-2xl text-white transition-transform duration-300 group-hover:-translate-y-0.5"
              style={{
                background: 'linear-gradient(145deg, #f97316 0%, #ea580c 45%, #c2410c 100%)',
                boxShadow:
                  '0 14px 24px -10px rgba(234,88,12,0.75), 0 4px 8px -4px rgba(28,25,23,0.25), inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -2px 0 rgba(0,0,0,0.08)',
              }}
            >
              <span className="pointer-events-none absolute inset-[1px] rounded-[15px] bg-gradient-to-b from-white/28 to-transparent" />
              <Box className="relative h-5 w-5" strokeWidth={2.2} />
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-[1.35rem] font-bold tracking-tight text-ink">
                Blog<span className="text-accent">.</span>
              </span>
              <span className="mt-1 hidden text-[10px] font-semibold uppercase tracking-[0.22em] text-stone-500 sm:block">
                Stories &amp; ideas
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1.5 md:flex" aria-label="Main navigation">
            {navLinks.map(({ title, path, Icon }) => {
              const active = isActive(path);
              return (
                <Link
                  key={path}
                  href={path}
                  className={linkClass(path)}
                  aria-current={active ? 'page' : undefined}
                  style={
                    active
                      ? {
                          background: 'linear-gradient(135deg, #ea580c, #f97316 55%, #f59e0b)',
                          boxShadow:
                            '0 10px 20px -10px rgba(234,88,12,0.7), inset 0 1px 0 rgba(255,255,255,0.35)',
                        }
                      : undefined
                  }
                >
                  <Icon className={`h-4 w-4 transition-transform duration-300 ${active ? '' : 'group-hover:-translate-y-0.5'}`} />
                  <span>{title}</span>
                </Link>
              );
            })}

            {mounted && loggedIn && (
              <>
                <Link
                  href="/dashboard"
                  className="ml-1 inline-flex items-center gap-2 rounded-full border border-stone-200/80 bg-white/70 px-4 py-2.5 text-sm font-semibold text-stone-700 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-white hover:text-ink hover:shadow-md"
                >
                  <LayoutDashboard className="h-4 w-4 text-accent" />
                  <span>Dashboard</span>
                </Link>
                <Link
                  href="/dashboard/posts/new"
                  className="inline-flex items-center gap-2 rounded-full border border-stone-200/80 bg-white/70 px-4 py-2.5 text-sm font-semibold text-stone-700 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-white hover:text-ink hover:shadow-md"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-orange-100 text-accent">
                    <PenLine className="h-3.5 w-3.5" />
                  </span>
                  <span>Write</span>
                </Link>
                <Link
                  href="/dashboard/notifications"
                  className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-stone-200/80 bg-white/70 text-stone-700 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-white hover:text-ink"
                  aria-label="Notifications"
                  title="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Link>
              </>
            )}

            {!mounted ? (
              <div className="ml-2 h-11 w-28 rounded-full bg-stone-200/70 animate-pulse" aria-hidden="true" />
            ) : loggedIn ? (
              <div className="relative ml-2" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setIsDropdownOpen((v) => !v)}
                  className="group flex items-center gap-2 rounded-full border border-stone-200/80 bg-white/75 py-1.5 pl-1.5 pr-3 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-white hover:shadow-md"
                  aria-label="Open account menu"
                  aria-haspopup="menu"
                  aria-expanded={isDropdownOpen}
                >
                  {avatar ? (
                    <img src={avatar} alt={username || 'User'} className="h-8 w-8 rounded-full object-cover border border-orange-200" />
                  ) : (
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold text-white"
                      style={{
                        background: 'linear-gradient(145deg, #fb923c, #ea580c 60%, #c2410c)',
                        boxShadow: '0 8px 14px -8px rgba(234,88,12,0.75), inset 0 1px 0 rgba(255,255,255,0.4)',
                      }}
                    >
                      {initial}
                    </span>
                  )}
                  <span className="max-w-24 truncate text-sm font-semibold text-ink">{username}</span>
                  <ChevronDown className={`h-4 w-4 text-stone-500 transition-transform duration-300 ${isDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                <div
                  className={`absolute right-0 z-50 mt-3 w-72 origin-top-right rounded-2xl border border-white/80 p-2 transition-all duration-200 ${
                    isDropdownOpen
                      ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
                      : 'pointer-events-none -translate-y-2 scale-95 opacity-0'
                  }`}
                  style={{
                    background: 'rgba(255,255,255,0.94)',
                    backdropFilter: 'blur(20px)',
                    WebkitBackdropFilter: 'blur(20px)',
                    boxShadow:
                      '0 28px 55px -20px rgba(28,25,23,0.32), 0 10px 24px -12px rgba(28,25,23,0.18), inset 0 1px 0 rgba(255,255,255,0.95)',
                  }}
                  role="menu"
                  aria-label="Account menu"
                  aria-hidden={!isDropdownOpen}
                >
                  <div className="mb-1 rounded-xl border border-orange-100/80 bg-gradient-to-br from-orange-50/90 to-amber-50/70 px-3 py-3">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-500">Signed in as</p>
                    <div className="mt-2 flex items-center gap-3">
                      {avatar ? (
                        <img src={avatar} alt={username || 'User'} className="h-10 w-10 shrink-0 rounded-full object-cover border border-orange-200" />
                      ) : (
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                          style={{
                            background: 'linear-gradient(145deg, #fb923c, #ea580c 60%, #c2410c)',
                            boxShadow: '0 10px 18px -10px rgba(234,88,12,0.75), inset 0 1px 0 rgba(255,255,255,0.4)',
                          }}
                        >
                          {initial}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-ink">{username}</p>
                        <p className="text-xs text-stone-500">Ready to write</p>
                      </div>
                    </div>
                  </div>

                  <Link
                    href="/dashboard"
                    onClick={() => setIsDropdownOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 hover:text-ink"
                    role="menuitem"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-accent">
                      <LayoutDashboard className="h-4 w-4" />
                    </span>
                    Dashboard
                  </Link>
                  <Link
                    href="/dashboard/profile"
                    onClick={() => setIsDropdownOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 hover:text-ink"
                    role="menuitem"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-100 text-stone-600">
                      <UserRound className="h-4 w-4" />
                    </span>
                    Profile
                  </Link>
                  <div className="my-1.5 h-px bg-stone-900/10" />

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50"
                    role="menuitem"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-500">
                      <LogOut className="h-4 w-4" />
                    </span>
                    Log out
                  </button>
                </div>
              </div>
            ) : (
              <Link
                href="/Login"
                className="ml-2 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 active:scale-95"
                style={{
                  background: 'linear-gradient(135deg, #ea580c, #f97316 55%, #f59e0b)',
                  boxShadow:
                    '0 14px 24px -10px rgba(234,88,12,0.72), 0 4px 10px -6px rgba(28,25,23,0.2), inset 0 1px 0 rgba(255,255,255,0.35)',
                }}
              >
                <LogIn className="h-4 w-4" />
                <span>Log in</span>
              </Link>
            )}
          </nav>

          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-stone-200/80 bg-white/70 text-stone-800 shadow-sm transition-all duration-300 hover:bg-white active:scale-95 md:hidden"
            onClick={() => setIsMobileMenuOpen((v) => !v)}
            aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-nav"
          >
            {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        <div
          id="mobile-nav"
          className={`overflow-hidden transition-all duration-300 ease-out md:hidden ${
            isMobileMenuOpen
              ? 'mt-2 max-h-[32rem] opacity-100'
              : 'pointer-events-none mt-0 max-h-0 opacity-0'
          }`}
          aria-hidden={!isMobileMenuOpen}
        >
          <nav
            className="flex flex-col gap-1.5 rounded-2xl border border-white/70 bg-white/82 p-3 backdrop-blur-xl"
            aria-label="Mobile navigation"
            style={{ boxShadow: '0 20px 40px -18px rgba(28,25,23,0.24), inset 0 1px 0 rgba(255,255,255,0.9)' }}
          >
            {navLinks.map(({ title, path, Icon }) => {
              const active = isActive(path);
              return (
                <Link
                  key={path}
                  href={path}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={linkClass(path)}
                  aria-current={active ? 'page' : undefined}
                  style={
                    active
                      ? {
                          background: 'linear-gradient(135deg, #ea580c, #f97316 55%, #f59e0b)',
                          boxShadow: '0 10px 20px -10px rgba(234,88,12,0.7), inset 0 1px 0 rgba(255,255,255,0.35)',
                        }
                      : undefined
                  }
                >
                  <Icon className="h-4 w-4" />
                  {title}
                </Link>
              );
            })}

            {mounted && loggedIn ? (
              <>
                <div className="my-1 h-px bg-stone-900/10" />
                <div className="flex items-center gap-3 px-3 py-2">
                  {avatar ? (
                    <img src={avatar} alt={username || 'User'} className="h-9 w-9 shrink-0 rounded-full object-cover border border-orange-200" />
                  ) : (
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                      style={{
                        background: 'linear-gradient(145deg, #fb923c, #ea580c 60%, #c2410c)',
                        boxShadow: '0 8px 14px -8px rgba(234,88,12,0.75), inset 0 1px 0 rgba(255,255,255,0.4)',
                      }}
                    >
                      {initial}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink">{username}</p>
                    <p className="text-xs text-stone-500">Signed in</p>
                  </div>
                </div>
                <Link
                  href="/dashboard"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-stone-700 transition-colors hover:bg-white/80 hover:text-ink"
                >
                  <LayoutDashboard className="h-4 w-4 text-accent" />
                  Dashboard
                </Link>
                <Link
                  href="/dashboard/notifications"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-stone-700 transition-colors hover:bg-white/80 hover:text-ink"
                >
                  <Bell className="h-4 w-4 text-accent" />
                  Notifications
                  {unreadCount > 0 && <span className="ml-auto min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">{unreadCount > 9 ? '9+' : unreadCount}</span>}
                </Link>
                <Link
                  href="/dashboard/profile"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-stone-700 transition-colors hover:bg-white/80 hover:text-ink"
                >
                  <UserRound className="h-4 w-4 text-accent" />
                  Profile
                </Link>
                <Link
                  href="/dashboard/posts/new"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-stone-700 transition-colors hover:bg-white/80 hover:text-ink"
                >
                  <PenLine className="h-4 w-4 text-accent" />
                  Write a post
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2 rounded-full px-4 py-2.5 text-left text-sm font-semibold text-red-600 transition-colors hover:bg-red-50/80"
                >
                  <LogOut className="h-4 w-4" />
                  Log out
                </button>
              </>
            ) : (
              <Link
                href="/Login"
                onClick={() => setIsMobileMenuOpen(false)}
                className="mt-1 inline-flex items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-semibold text-white"
                style={{
                  background: 'linear-gradient(135deg, #ea580c, #f97316 55%, #f59e0b)',
                  boxShadow: '0 14px 24px -10px rgba(234,88,12,0.72), inset 0 1px 0 rgba(255,255,255,0.35)',
                }}
              >
                <LogIn className="h-4 w-4" />
                Log in
              </Link>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
};
