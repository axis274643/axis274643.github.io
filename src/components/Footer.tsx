const LINKS = [
  { href: 'https://github.com/axis274643', label: 'GitHub' },
  { href: 'https://www.instagram.com/auioeyesir_katotemesaelp', label: 'Instagram' },
  { href: 'mailto:audreyxu2015@gmail.com', label: 'Email' },
];

export function Footer() {
  return (
    <footer className="container-wide">
      <div className="flex gap-5 border-t border-[var(--line)] py-6 font-display text-[15px]">
        {LINKS.map((l) => (
          <a key={l.href} href={l.href}>{l.label}</a>
        ))}
      </div>
    </footer>
  );
}
