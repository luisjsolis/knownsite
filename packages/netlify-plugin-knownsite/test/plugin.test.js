import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { outDirFor, siteFor, summarize } from '../src/index.js';

const CLI = fileURLToPath(new URL('../../knownsite/src/cli.js', import.meta.url));
process.env.KNOWNSITE_CLI = CLI;
const plugin = await import('../src/index.js');

test('outDirFor: the publish dir wins over the config; .next and no publish dir use the config', () => {
  assert.equal(outDirFor({ outDir: 'dist' }, '/repo/out', '/repo'), 'out');
  assert.equal(outDirFor({ outDir: 'dist' }, undefined, '/repo'), null);
  assert.equal(outDirFor({}, '/repo/.next', '/repo'), null);
  assert.equal(outDirFor({}, '/repo/public', '/repo'), 'public');
  assert.equal(outDirFor({}, '/repo', '/repo'), '.');
});

test('siteFor: input > KNOWNSITE_SITE > config > Netlify URL', () => {
  assert.equal(siteFor({ site: 'https://a.com' }, { site: 'https://c.com' }, { KNOWNSITE_SITE: 'https://b.com' }), 'https://a.com');
  assert.equal(siteFor({}, { site: 'https://c.com' }, { KNOWNSITE_SITE: 'https://b.com' }), 'https://b.com');
  assert.equal(siteFor({}, { site: 'https://c.com' }, { URL: 'https://d.com' }), 'https://c.com');
  assert.equal(siteFor({}, {}, { URL: 'https://d.com' }), 'https://d.com');
});

test('summarize: changes line, or the nothing-sent note', () => {
  assert.equal(summarize('knownsite notify: x\n  changes: 2 added, 0 updated, 0 removed\n'), 'Notified search engines: 2 added, 0 updated, 0 removed.');
  assert.equal(summarize('  changes: 0 added\n  No content changes in this deploy; nothing sent.'), 'No content changes in this deploy; nothing sent.');
});

function mockUtils() {
  const calls = { failPlugin: [], status: [] };
  return { calls, utils: { build: { failPlugin: (m) => calls.failPlugin.push(m) }, status: { show: (s) => calls.status.push(s) } } };
}

async function withSite(fn) {
  const dir = await mkdtemp(path.join(tmpdir(), 'ks-netlify-'));
  const publish = path.join(dir, 'public');
  await mkdir(path.join(publish, 'about'), { recursive: true });
  await writeFile(path.join(publish, 'index.html'), '<!doctype html><html><head><title>Home</title></head><body><h1>Home</h1><a href="/about/">About</a></body></html>');
  await writeFile(path.join(publish, 'about', 'index.html'), '<!doctype html><html><head><title>About</title></head><body><h1>About</h1></body></html>');
  const server = createServer(async (req, res) => {
    const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const file = path.join(publish, p.endsWith('/') ? `${p}index.html` : p);
    try { res.end(await readFile(file)); } catch { res.statusCode = 404; res.end(); }
  });
  await new Promise((r) => server.listen(0, r));
  const site = `http://localhost:${server.address().port}`;
  const cwd = process.cwd();
  process.chdir(dir);
  try {
    await fn({ dir, publish, site });
  } finally {
    process.chdir(cwd);
    server.close();
    await rm(dir, { recursive: true, force: true });
  }
}

const run = promisify(execFile);

test('without knownsite.config.json: the plugin reports it and does not fail the build', async () => {
  await withSite(async ({ publish }) => {
    const { calls, utils } = mockUtils();
    await plugin.onPreBuild();
    await plugin.onPostBuild({ inputs: { build: true }, constants: { PUBLISH_DIR: publish }, utils });
    assert.match(calls.failPlugin[0], /knownsite init/);
  });
});

test('build on the publish dir, then notify (dry run) for production only', async () => {
  await withSite(async ({ dir, publish, site }) => {
    await run(process.execPath, [CLI, 'init', '--site', site], { cwd: dir });
    const { calls, utils } = mockUtils();
    await plugin.onPreBuild();
    await plugin.onPostBuild({ inputs: { build: true }, constants: { PUBLISH_DIR: publish }, utils });
    assert.deepEqual(calls.failPlugin, []);
    const last = JSON.parse(await readFile(path.join(publish, '.well-known/discovery/last-deploy.json'), 'utf8'));
    assert.equal(last.site, site);

    process.env.CONTEXT = 'deploy-preview';
    await plugin.onSuccess({ inputs: { notify: true, wait: 5, 'dry-run': true }, constants: { PUBLISH_DIR: publish }, utils });
    assert.equal(calls.status.length, 0, 'previews are never announced');

    process.env.CONTEXT = 'production';
    await plugin.onSuccess({ inputs: { notify: true, wait: 5, 'dry-run': true }, constants: { PUBLISH_DIR: publish }, utils });
    delete process.env.CONTEXT;
    assert.equal(calls.status.length, 1);
    assert.equal(calls.status[0].title, 'Knownsite', JSON.stringify(calls.status[0]));
    assert.match(calls.status[0].summary, /2 added/);
    assert.match(calls.status[0].text, /dry run/);
  });
});

test('skips its own build when the build command already ran knownsite build', async () => {
  await withSite(async ({ dir, publish, site }) => {
    await run(process.execPath, [CLI, 'init', '--site', site, '--out-dir', 'public'], { cwd: dir });
    await plugin.onPreBuild();
    await run(process.execPath, [CLI, 'build'], { cwd: dir });   // as if package.json's build ran it
    const before = await readFile(path.join(publish, '.well-known/discovery/last-deploy.json'), 'utf8');
    const { calls, utils } = mockUtils();
    await plugin.onPostBuild({ inputs: { build: true }, constants: { PUBLISH_DIR: publish }, utils });
    assert.deepEqual(calls.failPlugin, []);
    assert.equal(await readFile(path.join(publish, '.well-known/discovery/last-deploy.json'), 'utf8'), before);
  });
});
