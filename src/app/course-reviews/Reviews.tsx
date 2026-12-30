'use client';

import { useState, type FormEvent } from 'react';

type Vault = { iterations: number; salt: string; iv: string; data: string };
type Content = { html: string; toc: { id: string; text: string; level: number }[] };

const bytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

async function decrypt(vault: Vault, password: string): Promise<Content> {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: bytes(vault.salt), iterations: vault.iterations },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt'],
  );
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(vault.iv) }, key, bytes(vault.data));
  return JSON.parse(new TextDecoder().decode(plain));
}

export function Reviews() {
  const [password, setPassword] = useState('');
  const [content, setContent] = useState<Content | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/course-reviews.enc.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('load');
      setContent(await decrypt(await res.json(), password));
    } catch (err) {
      setError((err as Error).message === 'load' ? 'Could not load the reviews.' : 'Wrong password.');
    }
    setBusy(false);
  }

  if (!content) {
    return (
      <form onSubmit={submit} className="mx-auto max-w-xs px-6 pt-12 space-y-4 text-center">
        <h1>Course reviews</h1>
        <input
          type="password"
          aria-label="Password"
          placeholder="Password"
          autoFocus
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded border border-[var(--line)] bg-transparent px-3 py-2"
        />
        <button disabled={busy} className="w-full rounded border border-[var(--line)] px-3 py-2 font-display">
          {busy ? 'Checking…' : 'Enter'}
        </button>
        <p role="alert" className="text-sm text-[var(--fg-muted)]">{error}</p>
      </form>
    );
  }

  return (
    <div className="container-wide flex flex-col md:flex-row gap-10">
      <nav className="md:sticky md:top-4 md:max-h-[calc(100vh-2rem)] md:w-56 md:shrink-0 overflow-y-auto text-[13px] leading-snug">
        {content.toc.map((t) => (
          <a key={t.id} href={`#${t.id}`} className={`block py-1 ${t.level === 1 ? 'label-mono mt-3' : 'pl-2'}`}>
            {t.text}
          </a>
        ))}
      </nav>
      <article className="prose-reviews min-w-0 flex-1" dangerouslySetInnerHTML={{ __html: content.html }} />
    </div>
  );
}
