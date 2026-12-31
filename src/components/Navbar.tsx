'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV = [
  { href: '/', label: 'Home' },
  { href: '/about/', label: 'About' },
  { href: '/course-reviews/', label: 'Course reviews' },
];

function toggleTheme() {
  const dark = document.documentElement.classList.toggle('dark');
  try {
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  } catch {}
}

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="container-wide flex flex-wrap items-center justify-between gap-x-6 gap-y-1 pt-5 font-hand text-xl">
      <Link href="/" className="text-3xl">Meow :3</Link>
      <nav className="flex items-center gap-5">
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={pathname === item.href ? 'page' : undefined}
            className="nav-link"
          >
            {item.label}
          </Link>
        ))}
        <button type="button" onClick={toggleTheme} aria-label="Switch between day and night" title="Day / night" className="p-1">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path className="dark:hidden" d="M19.6 14.4c-1.5.8-3.300.9-5 .3-3.700-1.300-5.500-5.400-4.200-9.100.3-.9.7-1.600 1.300-2.300C7.600 3.600 4.300 7.200 4.200 11.500c-.1 4.800 3.700 8.700 8.400 8.800 3.200.1 5.700-2.200 7-5.900Z" />
            <path className="hidden dark:block" d="M12.200 7.600c2.500-.1 4.400 2 4.300 4.500-.1 2.400-2.100 4.300-4.600 4.200-2.400-.1-4.300-2-4.200-4.500.1-2.300 2-4.100 4.500-4.200ZM12 2.300l.2 2.300M12.100 19.500l-.2 2.300M2.300 12.200l2.400-.2M19.500 12l2.300.2M5 5.200l1.700 1.600M17.400 17.300l1.600 1.700M4.900 18.900l1.800-1.600M17.300 6.700 19 5" />
          </svg>
        </button>
      </nav>
    </header>
  );
}
