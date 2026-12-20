import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'About | Example Bakery',
  description: 'Who runs Example Bakery and how we bake.',
};

export default function About() {
  return (
    <>
      <h1>About us</h1>
      <p>
        Example Bakery is a fictional bakery used to show how Knownsite works on a Next.js static site.
        Run <code>npm run build</code> and look in <code>out/</code> for the sitemap, llms.txt, structured
        data, Markdown copies and the signed <code>.well-known/discovery.json</code> record.
      </p>
    </>
  );
}
