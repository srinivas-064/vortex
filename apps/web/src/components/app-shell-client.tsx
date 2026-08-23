'use client';

import Link from 'next/link';
import { useState, useCallback } from 'react';
import { ThemeToggle } from './theme-toggle';

const NAV_ITEMS = [
  { slug: 'campus-feed', name: 'Campus Feed', icon: '🏠' },
  { slug: 'confessions', name: 'Confessions', icon: '🎭' },
  { slug: 'questions', name: 'Questions', icon: '❓' },
  { slug: 'discussions', name: 'Discussions', icon: '💬' },
  { slug: 'resources', name: 'Resources', icon: '📚' },
  { slug: 'events', name: 'Events', icon: '📅' },
  { slug: 'society-clubs', name: 'Clubs', icon: '🏛️' },
];

function LeftSidebarContent() {
  return (
    <div className="space-y-0.5">
      <Link
        href="/home"
        className="group/nav flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-all hover:bg-primary-muted hover:text-primary"
      >
        <span className="text-base transition-transform duration-200 group-hover/nav:scale-110">🏠</span>
        Home
      </Link>

      <Link
        href="/messages"
        className="group/nav flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-all hover:bg-primary-muted hover:text-primary"
      >
        <span className="text-base transition-transform duration-200 group-hover/nav:scale-110">✉️</span>
        Messages
      </Link>

      <Link
        href="/random-chat"
        className="group/nav flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-all hover:bg-primary-muted hover:text-primary"
      >
        <span className="text-base transition-transform duration-200 group-hover/nav:scale-110">🎲</span>
        Random Chat
      </Link>

      <div className="my-3 border-t" />

      <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
        Sections
      </p>

      {NAV_ITEMS.map((item) => (
        <Link
          key={item.slug}
          href={`/section/${item.slug}`}
          className="group/nav flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-all hover:bg-primary-muted hover:text-primary"
        >
          <span className="text-base transition-transform duration-200 group-hover/nav:scale-110" aria-hidden="true">
            {item.icon}
          </span>
          {item.name}
        </Link>
      ))}
    </div>
  );
}

function RightSidebarContent({ pseudonym }: { pseudonym: string }) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Your Identity</h3>
        <div className="mt-3 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
            {pseudonym.charAt(0)}
          </div>
          <div>
            <p className="text-sm font-semibold">{pseudonym}</p>
            <p className="text-[11px] text-muted-foreground">Anonymous</p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border bg-card p-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">About</h3>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          The anonymous, campus-verified community for IIT Kharagpur students.
        </p>
      </div>
    </div>
  );
}

export function AppShellClient({
  pseudonym,
  children,
  signOutButton,
}: {
  pseudonym: string;
  children: React.ReactNode;
  signOutButton: React.ReactNode;
}) {
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [leftMobileOpen, setLeftMobileOpen] = useState(false);
  const [rightMobileOpen, setRightMobileOpen] = useState(false);

  const toggleLeft = useCallback(() => {
    // On lg+ toggle the inline sidebar; below lg toggle the mobile drawer
    if (window.innerWidth >= 1024) {
      setLeftOpen((v) => !v);
    } else {
      setLeftMobileOpen((v) => !v);
    }
  }, []);

  const toggleRight = useCallback(() => {
    if (window.innerWidth >= 1280) {
      setRightOpen((v) => !v);
    } else {
      setRightMobileOpen((v) => !v);
    }
  }, []);

  const closeLeftMobile = useCallback(() => setLeftMobileOpen(false), []);
  const closeRightMobile = useCallback(() => setRightMobileOpen(false), []);

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2">
            {/* Hamburger button */}
            <button
              onClick={toggleLeft}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-all hover:bg-muted hover:text-foreground"
              aria-label="Toggle navigation sidebar"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              </svg>
            </button>

            <Link href="/home" className="flex items-center gap-2 group">
              <span className="text-xl transition-transform duration-300 group-hover:scale-110" aria-hidden="true">🏛️</span>
              <span className="text-base font-bold transition-colors group-hover:text-primary">Campus Commons</span>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/messages"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-all hover:bg-muted hover:text-foreground"
              title="Messages"
            >
              <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
              </svg>
            </Link>

            <ThemeToggle />

            <Link
              href="/profile"
              className="flex items-center gap-2 rounded-full border px-3 py-1 transition-all hover:border-primary/30 hover:shadow-sm"
            >
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
                {pseudonym.charAt(0)}
              </div>
              <span className="hidden text-sm font-medium sm:inline">{pseudonym}</span>
            </Link>

            {signOutButton}

            {/* Right sidebar toggle */}
            <button
              onClick={toggleRight}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-all hover:bg-muted hover:text-foreground"
              aria-label="Toggle info sidebar"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5M12 17.25h8.25" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile left sidebar drawer */}
      {leftMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
          onClick={closeLeftMobile}
          aria-hidden="true"
        />
      )}
      <nav
        className={[
          'fixed top-14 left-0 z-40 h-[calc(100vh-3.5rem)] w-56 overflow-y-auto border-r bg-background p-4 transition-transform duration-300 ease-in-out lg:hidden',
          leftMobileOpen ? 'translate-x-0' : '-translate-x-full',
        ].join(' ')}
        aria-label="Sections"
      >
        <LeftSidebarContent />
      </nav>

      {/* Mobile right sidebar drawer */}
      {rightMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm xl:hidden"
          onClick={closeRightMobile}
          aria-hidden="true"
        />
      )}
      <aside
        className={[
          'fixed top-14 right-0 z-40 h-[calc(100vh-3.5rem)] w-60 overflow-y-auto border-l bg-background p-4 transition-transform duration-300 ease-in-out xl:hidden',
          rightMobileOpen ? 'translate-x-0' : 'translate-x-full',
        ].join(' ')}
      >
        <RightSidebarContent pseudonym={pseudonym} />
      </aside>

      {/* Main layout */}
      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
        <div className="flex gap-6">
          {/* Desktop left sidebar */}
          <nav
            className={[
              'hidden lg:block shrink-0 transition-all duration-300 ease-in-out overflow-hidden',
              leftOpen ? 'w-56 opacity-100' : 'w-0 opacity-0',
            ].join(' ')}
            aria-label="Sections"
          >
            <div className="sticky top-[72px] w-56">
              <LeftSidebarContent />
            </div>
          </nav>

          {/* Main */}
          <main className="min-w-0 flex-1">{children}</main>

          {/* Desktop right sidebar */}
          <aside
            className={[
              'hidden xl:block shrink-0 transition-all duration-300 ease-in-out overflow-hidden',
              rightOpen ? 'w-60 opacity-100' : 'w-0 opacity-0',
            ].join(' ')}
          >
            <div className="sticky top-[72px] w-60">
              <RightSidebarContent pseudonym={pseudonym} />
            </div>
          </aside>
        </div>
      </div>

      {/* Mobile bottom nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background/95 backdrop-blur-md lg:hidden">
        <div className="flex items-center justify-around py-1.5">
          <Link href="/home" className="flex flex-col items-center gap-0.5 px-2 py-1 text-muted-foreground transition-colors hover:text-primary active:scale-95">
            <span className="text-lg">🏠</span>
            <span className="text-[9px]">Home</span>
          </Link>
          <Link href="/messages" className="flex flex-col items-center gap-0.5 px-2 py-1 text-muted-foreground transition-colors hover:text-primary active:scale-95">
            <span className="text-lg">✉️</span>
            <span className="text-[9px]">Messages</span>
          </Link>
          {NAV_ITEMS.slice(0, 3).map((item) => (
            <Link
              key={item.slug}
              href={`/section/${item.slug}`}
              className="flex flex-col items-center gap-0.5 px-2 py-1 text-muted-foreground transition-colors hover:text-primary active:scale-95"
            >
              <span className="text-lg">{item.icon}</span>
              <span className="text-[9px]">{item.name.split(' ')[0]}</span>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
