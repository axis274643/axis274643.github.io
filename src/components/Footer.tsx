import { Meadow } from './Meadow';

const LINKS = [
  { href: 'https://github.com/axis274643', label: 'GitHub' },
  { href: 'https://www.instagram.com/auioeyesir_katotemesaelp', label: 'Instagram' },
  { href: 'mailto:audreyxu2015@gmail.com', label: 'Email' },
];

export function Footer() {
  return (
    <footer>
      <Meadow />
      <div className="ground">
        <div className="container-wide flex gap-6 font-hand text-xl">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="hover:underline underline-offset-4">{l.label}</a>
          ))}
        </div>
      </div>
    </footer>
  );
}
