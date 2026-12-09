import type { Metadata } from 'next';
import Questions from './questions';

// Private page for one customer, opened from a link with a secret token in the URL fragment.
// noindex keeps it out of search engines and out of `knownsite build`'s sitemap and llms.txt.
export const metadata: Metadata = {
  title: 'Your tracked questions | Knownsite',
  robots: { index: false, follow: false },
};

export default function QuestionsPage() {
  return <Questions api={process.env.NEXT_PUBLIC_CHECK_API ?? ''} />;
}
