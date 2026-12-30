import Link from 'next/link';

export default function Moved() {
  return (
    <p className="container-page">
      This page moved to <Link className="link" href="/course-reviews/">Course reviews</Link>.
    </p>
  );
}
