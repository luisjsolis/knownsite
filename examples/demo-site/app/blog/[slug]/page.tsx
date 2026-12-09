import { pageMeta, SITE } from '../../meta';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { posts } from '../posts';
import { Chart } from '../charts';

/** Paragraphs may link to our own pages with [text](/path); everything else is plain text. */
function withLinks(para: string) {
  return para.split(/(\[[^\]]+\]\(\/[^)\s]*\))/).map((part, i) => {
    const m = /^\[([^\]]+)\]\((\/[^)\s]*)\)$/.exec(part);
    return m ? <a key={i} href={m[2]}>{m[1]}</a> : part;
  });
}

export const dynamicParams = false;

export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = posts.find((p) => p.slug === slug);
  return post ? pageMeta(`/blog/${post.slug}`, post.title, post.summary) : {};
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = posts.find((p) => p.slug === slug);
  if (!post) notFound();
  const url = `${SITE}/blog/${post.slug}`;
  const ld: object[] = [{ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: post.summary,
    datePublished: post.date, url, publisher: { '@type': 'Organization', name: 'Knownsite', url: SITE } }];
  if (post.faq) ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: post.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
  return (
    <article>
      <p className="eyebrow">Blog</p>
      <h1>{post.title}</h1>
      <p className="muted">{post.date}</p>
      {post.body.map((para, i) => <p key={i} className={i === 0 && post.sections ? 'lede' : undefined}>{para}</p>)}
      {post.figures?.map((f, i) => <Chart key={i} f={f} />)}
      {post.sections && (
        <>
          <nav className="card" aria-label="On this page">
            <strong>On this page</strong>
            <ul>{post.sections.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.heading}</a></li>)}</ul>
          </nav>
          {post.sections.map((s) => (
            <section key={s.id}>
              <h2 id={s.id}>{s.heading}</h2>
              {s.paras.map((para, i) => (
                <div key={i}>
                  <p>{withLinks(para)}</p>
                  {i === 0 && s.figures?.map((f, j) => <Chart key={j} f={f} />)}
                </div>
              ))}
            </section>
          ))}
        </>
      )}
      {post.faq && (
        <>
          <h2 id="faq">Questions</h2>
          {post.faq.map((f) => <div key={f.q}><h3>{f.q}</h3><p>{f.a}</p></div>)}
          <div className="card">
            <strong>See where you stand.</strong>
            <p>Check what search and AI crawlers get from your site, free, or see what weekly tracking includes.</p>
            <a className="button" href="/check">Check your site</a>{' '}<a href="/pricing">See pricing</a>
          </div>
        </>
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
    </article>
  );
}
