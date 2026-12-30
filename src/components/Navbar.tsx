'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV = [
  { href: '/', label: 'Home' },
  { href: '/about/', label: 'About' },
  { href: '/course-reviews/', label: 'Course reviews' },
];

export function Navbar() {
  const pathname = usePathname();

  function toggleTheme() {
    const dark = document.documentElement.classList.toggle('dark');
    try {
      localStorage.setItem('theme', dark ? 'dark' : 'light');
    } catch {}
  }

  return (
    <header className="container-wide pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-2">
        <Link href="/" className="font-display text-[17px] font-semibold">Meow :3</Link>
        <nav className="flex items-center gap-4 font-display text-[15px]">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={pathname === item.href ? 'underline underline-offset-4' : 'text-[var(--fg-muted)]'}
            >
              {item.label}
            </Link>
          ))}
          <button type="button" onClick={toggleTheme} aria-label="Toggle theme">◐</button>
        </nav>
      </div>
    </header>
  );
}
