import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canonicalize, generateKeys, signObject, verifyObject, publicKeyFor } from '../src/sign.js';
import { fileToPath, parseHtml, pageText, summarize, jsonLdTypes } from '../src/scan.js';
import { diffRecords, jsonLdToAdd } from '../src/build.js';

test('canonicalize sorts keys, drops undefined, matches RFC 8785 for simple values', () => {
  assert.equal(canonicalize({ b: 1, a: [true, null, 'x'], c: undefined }), '{"a":[true,null,"x"],"b":1}');
  assert.equal(canonicalize({ n: 1e21, f: 0.1 }), '{"f":0.1,"n":1e+21}');
  assert.equal(canonicalize({ 'é': 1, z: 2, Z: 3 }), '{"Z":3,"z":2,"é":1}');
});

test('sign and verify round trip; tampering and wrong key fail', () => {
  const { privateKey, publicKey } = generateKeys();
  assert.equal(publicKeyFor(privateKey), publicKey);
  const signed = signObject({ url: 'https://example.com/', hash: 'sha256-abc' }, privateKey, 'k1');
  assert.equal(signed.kid, 'k1');
  assert.ok(verifyObject(signed, publicKey));
  assert.ok(!verifyObject({ ...signed, hash: 'sha256-xyz' }, publicKey));
  assert.ok(!verifyObject(signed, generateKeys().publicKey));
  // key order must not matter
  const reordered = Object.fromEntries(Object.entries(signed).reverse());
  assert.ok(verifyObject(reordered, publicKey));
});

test('fileToPath maps static export files to URL paths', () => {
  assert.equal(fileToPath('index.html'), '/');
  assert.equal(fileToPath('about.html'), '/about');
  assert.equal(fileToPath('blog/index.html'), '/blog');
  assert.equal(fileToPath('blog/post-1.html'), '/blog/post-1');
});

test('parseHtml extracts metadata and canonical text', () => {
  const html = `<!doctype html><html lang="en"><head>
    <title>Pricing &amp; Plans</title>
    <meta content="Cheap plans." name="description">
    <meta name="robots" content="index, follow">
    <link rel="canonical" href="https://example.com/pricing">
    <script>var x = "<p>not text</p>"</script></head>
    <body><nav>Home About</nav><main><h1>Pricing</h1><p>From&nbsp;$10.</p></main><footer>©</footer></body></html>`;
  const m = parseHtml(html);
  assert.equal(m.title, 'Pricing & Plans');
  assert.equal(m.description, 'Cheap plans.');
  assert.equal(m.lang, 'en');
  assert.equal(m.canonical, 'https://example.com/pricing');
  assert.equal(m.noindex, false);
  assert.equal(m.hasJsonLd, false);
  assert.equal(m.text, 'Pricing From $10.');
});

test('pageText falls back to body without nav/header/footer; noindex detected', () => {
  const html = '<html><head><meta name="robots" content="noindex"></head><body><header>H</header><p>Hello</p><footer>F</footer></body></html>';
  assert.equal(pageText(html), 'Hello');
  assert.equal(parseHtml(html).noindex, true);
});

test('summarize prefers description and truncates on a word boundary', () => {
  assert.equal(summarize('desc', 'text'), 'desc');
  assert.equal(summarize('', 'one two three four', 9), 'one two…');
});

test('diffRecords classifies added, updated, removed', () => {
  const prev = [{ url: 'a', hash: '1' }, { url: 'b', hash: '1' }, { url: 'c', hash: '1' }];
  const next = [{ url: 'a', hash: '1' }, { url: 'b', hash: '2' }, { url: 'd', hash: '1' }];
  assert.deepEqual(diffRecords(prev, next), { added: ['d'], updated: ['b'], removed: ['c'] });
});

test('diffRecords counts a title or summary change as an update', () => {
  const prev = [{ url: 'a', hash: '1', title: 'Old' }, { url: 'b', hash: '1', summary: 'x' }, { url: 'c', hash: '1' }];
  const next = [{ url: 'a', hash: '1', title: 'New' }, { url: 'b', hash: '1', summary: 'y' }, { url: 'c', hash: '1', title: '' }];
  assert.deepEqual(diffRecords(prev, next), { added: [], updated: ['a', 'b'], removed: [] });
});

test('hostingWarnings flags a Firebase ignore rule that would drop /.well-known/', async () => {
  const { mkdtemp, writeFile } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const path = await import('node:path');
  const { hostingWarnings } = await import('../src/build.js');
  const dir = await mkdtemp(path.join(tmpdir(), 'ks-'));
  assert.deepEqual(await hostingWarnings(dir), []);
  await writeFile(path.join(dir, 'firebase.json'), JSON.stringify({ hosting: { public: 'out', ignore: ['firebase.json', '**/.*'] } }));
  assert.match((await hostingWarnings(dir))[0], /\.well-known/);
  await writeFile(path.join(dir, 'firebase.json'), JSON.stringify({ hosting: [{ site: 'a', ignore: ['**/node_modules/**'] }] }));
  assert.deepEqual(await hostingWarnings(dir), []);
});

test('build ignores previous records on another origin (domain move): nothing "removed" on the old host', async () => {
  const { mkdtemp, mkdir, writeFile } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const path = await import('node:path');
  const { build } = await import('../src/build.js');
  const { DEFAULTS } = await import('../src/config.js');
  const cwd = await mkdtemp(path.join(tmpdir(), 'ks-move-'));
  await mkdir(path.join(cwd, 'out'));
  await writeFile(path.join(cwd, 'out', 'index.html'), '<html><head><title>Home</title></head><body><main>Hello there</main></body></html>');
  const r = await build({ cwd, config: { ...DEFAULTS, site: 'https://new.test' }, privateKey: null,
    previousRecords: [{ url: 'https://old.test/', hash: 'x' }, { url: 'https://old.test/blog', hash: 'y' }] });
  assert.deepEqual(r.changes, { added: ['https://new.test/'], updated: [], removed: [] });
});

test('jsonLdTypes finds types at top level, in @graph and nested; ignores invalid JSON', () => {
  const html = `<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"WebSite"},
    {"@type":"SoftwareApplication","offers":[{"@type":"Offer"}]}]}</script>
    <script type='application/ld+json'>{"@type":["https://schema.org/LocalBusiness"]}</script>
    <script type="application/ld+json">{not json</script>`;
  assert.deepEqual(jsonLdTypes(html).sort(), ['LocalBusiness', 'Offer', 'SoftwareApplication', 'WebSite']);
  assert.deepEqual(jsonLdTypes('<p>none</p>'), []);
});

test('jsonLdToAdd: own JSON-LD wins except on the homepage, which still gets the WebSite/Organization it lacks', () => {
  const config = { site: 'https://example.com', name: 'Example', email: 'hi@example.com' };
  const page = (path, types, has = types.length > 0) => ({ path, url: `https://example.com${path}`, title: 'T', summary: 'S',
    meta: { hasJsonLd: has, jsonLdTypes: types } });
  const graphTypes = (tag) => JSON.parse(tag.replace(/^<script[^>]*>|<\/script>$/g, ''))['@graph'].map((n) => n['@type']);

  assert.deepEqual(graphTypes(jsonLdToAdd(config, page('/', []))), ['WebSite', 'Organization']);
  assert.match(jsonLdToAdd(config, page('/about', [])), /"WebPage"/);
  assert.equal(jsonLdToAdd(config, page('/pricing', ['Product'])), null);
  assert.deepEqual(graphTypes(jsonLdToAdd(config, page('/', ['SoftwareApplication', 'Offer']))), ['WebSite', 'Organization']);
  assert.deepEqual(graphTypes(jsonLdToAdd(config, page('/', ['WebSite', 'Product']))), ['Organization']);
  assert.deepEqual(graphTypes(jsonLdToAdd(config, page('/', ['LocalBusiness']))), ['WebSite']);
  assert.equal(jsonLdToAdd(config, page('/', ['WebSite', 'Organization'])), null);
  // invalid JSON-LD: types unknown, so the homepage gets both rather than nothing
  assert.deepEqual(graphTypes(jsonLdToAdd(config, page('/', [], true))), ['WebSite', 'Organization']);
});

test('Next.js static export on Vercel: Knownsite files also go to public/ (the site\'s own files there are kept)', async () => {
  const { mkdtemp, mkdir, writeFile, readFile, access } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const path = await import('node:path');
  const { build, onVercelNextExport } = await import('../src/build.js');
  const { DEFAULTS } = await import('../src/config.js');
  const site = async () => {
    const cwd = await mkdtemp(path.join(tmpdir(), 'ks-vercel-export-'));
    await mkdir(path.join(cwd, 'out'));
    await mkdir(path.join(cwd, '.next'));
    await mkdir(path.join(cwd, 'public'));
    await writeFile(path.join(cwd, '.next', 'export-marker.json'), '{}');
    await writeFile(path.join(cwd, 'public', 'robots.txt'), 'User-agent: *\nDisallow: /private\n'); // the site's own
    await writeFile(path.join(cwd, 'out', 'robots.txt'), 'User-agent: *\nDisallow: /private\n'); // next export copied it
    await writeFile(path.join(cwd, 'out', 'index.html'), '<html><head><title>Home</title></head><body><main>Fresh bread every morning</main></body></html>');
    return cwd;
  };
  const config = { ...DEFAULTS, site: 'https://bakery.test', indexnow: { key: 'k123' } };
  const exists = (f) => access(f).then(() => true, () => false);

  // Not on Vercel: public/ untouched (no build output in the source tree).
  const local = await site();
  assert.equal(await onVercelNextExport(local, config, {}), false);
  const saved = process.env.VERCEL;
  delete process.env.VERCEL;
  try {
    const r = await build({ cwd: local, config, privateKey: null, previousRecords: [] });
    assert.equal(r.mirroredTo, null);
    assert.equal(await exists(path.join(local, 'public', 'sitemap.xml')), false);
  } finally {
    if (saved !== undefined) process.env.VERCEL = saved;
  }

  // On Vercel.
  const cwd = await site();
  assert.equal(await onVercelNextExport(cwd, config, { VERCEL: '1' }), true);
  process.env.VERCEL = '1';
  try {
    const r = await build({ cwd, config, privateKey: null, previousRecords: [] });
    assert.ok(r.mirroredTo.files >= 6, JSON.stringify(r.mirroredTo));
    for (const f of ['sitemap.xml', 'llms.txt', '.well-known/discovery.json', '.well-known/discovery/last-deploy.json', 'k123.txt', 'index.md']) {
      assert.ok(await exists(path.join(cwd, 'public', f)), `public/${f}`);
    }
    assert.equal(await readFile(path.join(cwd, 'public', 'robots.txt'), 'utf8'), 'User-agent: *\nDisallow: /private\n', 'own robots.txt kept');
    // A second build replaces our own copies (the manifest has no marker but is always ours).
    await writeFile(path.join(cwd, 'out', 'index.html'), '<html><head><title>Home</title></head><body><main>Fresh bread and coffee</main></body></html>');
    await build({ cwd, config, privateKey: null, previousRecords: [] });
    assert.match(await readFile(path.join(cwd, 'public', 'index.md'), 'utf8'), /coffee/);
  } finally {
    if (saved === undefined) delete process.env.VERCEL; else process.env.VERCEL = saved;
  }
});

test('previous records: 404 is a first deploy, a failed read is unknown and announces nothing', async () => {
  const { mkdtemp, mkdir, writeFile } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const path = await import('node:path');
  const { build, fetchPreviousRecords } = await import('../src/build.js');
  const { DEFAULTS } = await import('../src/config.js');
  const opts = { tries: 3, timeoutMs: 1000, retryMs: 1 };
  const reply = (status, body = '') => async () => new Response(body, { status });
  assert.deepEqual(await fetchPreviousRecords('https://a.test', reply(404), opts), []);
  assert.equal(await fetchPreviousRecords('https://a.test', reply(503), opts), null);
  assert.equal(await fetchPreviousRecords('https://a.test', async () => { throw new Error('ECONNRESET'); }, opts), null);
  // A blip, then success: retried.
  let n = 0;
  const flaky = async () => (++n === 1 ? new Response('', { status: 502 }) : new Response('{"url":"https://a.test/","hash":"x"}\n', { status: 200 }));
  assert.equal((await fetchPreviousRecords('https://a.test', flaky, opts)).length, 1);

  const cwd = await mkdtemp(path.join(tmpdir(), 'ks-prev-'));
  await mkdir(path.join(cwd, 'out'));
  await writeFile(path.join(cwd, 'out', 'index.html'), '<html><head><title>Home</title></head><body><main>Hello there</main></body></html>');
  const config = { ...DEFAULTS, site: 'https://a.test' };
  const down = await build({ cwd, config, privateKey: null, fetchImpl: async () => { throw new Error('ETIMEDOUT'); } });
  assert.equal(down.previousUnknown, true);
  assert.deepEqual(down.changes, { added: [], updated: [], removed: [] });
  assert.equal(down.records.length, 1, 'still builds');
  const first = await build({ cwd, config, privateKey: null, fetchImpl: reply(404) });
  assert.equal(first.previousUnknown, false);
  assert.deepEqual(first.changes.added, ['https://a.test/']);
});
