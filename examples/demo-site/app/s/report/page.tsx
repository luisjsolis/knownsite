import type { Metadata } from 'next';
import Report from './report';

// Private report for one customer, opened from a link with a secret token in the URL fragment (the
// same token as their questions page). noindex keeps it out of search and out of `knownsite build`.
export const metadata: Metadata = {
  title: 'Your AI report | Knownsite',
  robots: { index: false, follow: false },
};

export default function ReportPage() {
  return <Report api={process.env.NEXT_PUBLIC_CHECK_API ?? ''} />;
}
