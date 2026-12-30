import type { Metadata } from 'next';
import { Reviews } from './Reviews';

export const metadata: Metadata = { title: 'Course reviews', robots: { index: false } };

export default function Page() {
  return <Reviews />;
}
