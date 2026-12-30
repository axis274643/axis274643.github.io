import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'About' };

export default function About() {
  return (
    <article className="container-page space-y-4">
      <h1>About</h1>
      <p>My name is Audrey. I like cats!</p>
      <p>I&apos;m currently a freshman at CMU. I&apos;ll use this page to write a bit about my life at the end of each semester since I think it&apos;s important to keep track and reflect on things. I also like rating things :D</p>
    </article>
  );
}
