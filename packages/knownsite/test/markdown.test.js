import { test } from 'node:test';
import assert from 'node:assert/strict';
import { htmlToMarkdown, markdownFile } from '../src/index.js';

const URL_ = 'https://acme.test/pricing';

test('main content becomes Markdown: headings, paragraphs, lists, links, emphasis, code', () => {
  const html = `<html><head><title>Pricing</title><style>p{}</style></head><body>
<header><a href="/">Acme</a></header><nav><a href="/docs">Docs</a></nav>
<main><h1>Pricing</h1>
<p>Simple plans for <strong>every</strong> team. See <a href="/faq">the FAQ</a> or <a href="#top">top</a>.</p>
<h2>Pro</h2><ul><li>20 headshots</li><li>Full resolution<ul><li>JPG &amp; PNG</li></ul></li></ul>
<ol><li>Upload</li><li>Pick a style</li></ol>
<p>Run <code>npx acme</code>:</p><pre><code>npx acme init
npx acme build</code></pre>
<blockquote><p>Best value we found.</p></blockquote>
<img src="/og.png" alt="Plans compared"><img src="/x.png" alt="">
<svg aria-hidden="true"><path d=""/></svg><span aria-hidden="true">★</span>
<button>Copy</button><script>var x = 1</script>
</main><footer>© Acme</footer></body></html>`;
  const md = htmlToMarkdown(html, URL_, 'Pricing');
  assert.equal(md, `# Pricing

Simple plans for **every** team. See [the FAQ](https://acme.test/faq) or top.

## Pro

- 20 headshots
- Full resolution
  - JPG & PNG

1. Upload
2. Pick a style

Run \`npx acme\`:

\`\`\`
npx acme init
npx acme build
\`\`\`

> Best value we found.

![Plans compared](https://acme.test/og.png)
`);
});

test('tables keep their rows; the page title is added when the page has no <h1>', () => {
  const html = `<body><main><table><thead><tr><th>Plan</th><th>Price</th></tr></thead>
<tbody><tr><td>Pro</td><td>$19 | month</td></tr><tr><td>Team</td><td>$49</td></tr></tbody></table></main></body>`;
  assert.equal(htmlToMarkdown(html, URL_, 'Plans'), `# Plans

| Plan | Price |
| --- | --- |
| Pro | $19 \\| month |
| Team | $49 |
`);
});

test('responsive "hidden" classes keep their content; Markdown characters in text are escaped', () => {
  const md = htmlToMarkdown('<main><h1>A</h1><p class="hidden md:block">snake_case and *stars*</p></main>', URL_);
  assert.match(md, /snake\\_case and \\\*stars\\\*/);
});

test('words in side-by-side spans stay apart; React text-node comments leave no gap', () => {
  const html = '<main><h1>A</h1><p><span>Googlebot ✓</span><span>Bingbot ✓</span></p><p>About Canva<!-- -->?</p><p><span>9:02</span>, then</p></main>';
  assert.equal(htmlToMarkdown(html, URL_), '# A\n\nGooglebot ✓ Bingbot ✓\n\nAbout Canva?\n\n9:02, then\n');
});

test('a caption span right after a link stays apart from it; plain text after a link does not', () => {
  const html = '<main><h1>A</h1><p><a href="/start">Get started</a><span>From $5</span></p><p><a href="/a">Canva</a>\'s editor</p></main>';
  assert.equal(htmlToMarkdown(html, URL_), '# A\n\n[Get started](https://acme.test/start) From $5\n\n[Canva](https://acme.test/a)\'s editor\n');
});

test('Markdown file paths mirror the page URL', () => {
  assert.equal(markdownFile('/'), 'index.md');
  assert.equal(markdownFile('/pricing'), 'pricing.md');
  assert.equal(markdownFile('/blog/a'), 'blog/a.md');
});
