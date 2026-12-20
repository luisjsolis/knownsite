import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderLlmsFiles, homeJsonLd } from '../src/index.js';

const SITE = 'https://example.com';
const config = { site: SITE, name: 'Acme', description: 'Anvils for everyone.' };
const rec = (p, summary = 'A page.') => ({ url: p === '/' ? `${SITE}/` : `${SITE}${p}`, title: `Title ${p}`, summary });

test('a small site gets one llms.txt, pages grouped by section', () => {
  const files = renderLlmsFiles(config, [rec('/'), rec('/pricing'), rec('/blog'), rec('/blog/a'), rec('/blog/b')]);
  assert.deepEqual(Object.keys(files), ['llms.txt']);
  const txt = files['llms.txt'];
  assert.match(txt, /^# Acme\n\n> Anvils for everyone\.\n\n## Pages\n\n- \[Title \/\]/);
  // /blog sits with its children; /pricing has none, so it stays under Pages.
  assert.match(txt, /## Pages\n\n.*\n- \[Title \/pricing\].*\n\n## Blog\n\n- \[Title \/blog\]/);
});

test('llmsIntro goes right after the summary, before the page index', () => {
  const files = renderLlmsFiles({ ...config, llmsIntro: '## When to use Acme\n\nFor anvils.' }, [rec('/')]);
  assert.match(files['llms.txt'], /> Anvils for everyone\.\n\n## When to use Acme\n\nFor anvils\.\n\n## Pages/);
});

test('a large site moves its biggest sections out until llms.txt fits', () => {
  const long = 'x'.repeat(200);
  const records = [rec('/'), rec('/about'), rec('/docs'), rec('/docs/a'),
    ...Array.from({ length: 60 }, (_, i) => rec(`/sites/s${i}`, long))];
  const files = renderLlmsFiles(config, records, 5000);
  const txt = files['llms.txt'];
  assert.ok(txt.length <= 5000, `llms.txt is ${txt.length} characters`);
  // Small sections stay inline; the big one is linked in parts, each under the limit.
  assert.match(txt, /## Docs\n\n- \[Title \/docs\]/);
  const parts = Object.keys(files).filter((f) => f.startsWith('llms/sites'));
  assert.ok(parts.length > 1);
  for (const f of parts) {
    assert.ok(files[f].length <= 10000, `${f} is ${files[f].length} characters`);
    assert.match(txt, new RegExp(`\\(${SITE}/${f}\\)`));
  }
  // Every page is listed exactly once across the files.
  const all = Object.values(files).join('\n');
  for (const r of records) assert.equal(all.split(`](${r.url})`).length - 1, 1, r.url);
});

test('the homepage names the organization, with sameAs and logo when configured', () => {
  const page = { url: `${SITE}/`, title: 'Acme home', summary: 'Anvils.' };
  const plain = homeJsonLd({ site: SITE }, page);
  const org = plain['@graph'].find((n) => n['@type'] === 'Organization');
  assert.equal(org.name, 'Acme home');
  assert.equal(org.sameAs, undefined);
  const full = homeJsonLd({ site: SITE, name: 'Acme', logo: '/logo.png', sameAs: ['https://github.com/acme'], email: 'hi@acme.test' }, page);
  const [site, org2] = full['@graph'];
  assert.equal(site.publisher['@id'], org2['@id']);
  assert.equal(org2.logo, `${SITE}/logo.png`);
  assert.equal(org2.description, 'Anvils.');
  assert.deepEqual(org2.contactPoint, { '@type': 'ContactPoint', email: 'hi@acme.test', contactType: 'customer support' });
  assert.deepEqual(org2.sameAs, ['https://github.com/acme']);
});
