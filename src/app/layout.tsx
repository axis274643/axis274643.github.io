import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import './globals.css';

const newsreader = localFont({
  src: [
    { path: './fonts/newsreader-latin.woff2', weight: '200 800', style: 'normal' },
    { path: './fonts/newsreader-latin-italic.woff2', weight: '200 800', style: 'italic' },
  ],
  variable: '--font-newsreader',
});
const fraunces = localFont({ src: './fonts/fraunces-latin.woff2', weight: '100 900', variable: '--font-fraunces' });
const mono = localFont({ src: './fonts/jetbrains-mono-latin.woff2', weight: '400 800', variable: '--font-jetbrains-mono' });

export const metadata: Metadata = {
  title: { default: 'Meow :3', template: '%s — Meow :3' },
};

const themeInit = `try{var t=localStorage.getItem('theme');document.documentElement.classList.toggle('dark',t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches)}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${newsreader.variable} ${fraunces.variable} ${mono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 pt-8 pb-16">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
