import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const CLI = fileURLToPath(new URL('../src/cli.js', import.meta.url));

const REPORT = { url: 'https://example.com/', score: 72, band: 'partly-visible', critical: [], notes: [],
  crawlers: [{ token: 'Googlebot', who: 'Google Search', status: 'pass', message: 'allowed' }],
  training: [{ token: 'GPTBot', allowed: false }],
  checks: [{ group: 'sitemap', status: 'fail', message: 'No sitemap' }, { group: 'offer', status: 'na', message: 'No prices; not scored' }],
  fixes: [{ fix: 'Publish /sitemap.xml' }] };
const SAMPLE = { ...REPORT, checks: [], fixes: [{ fix: 'Publish /sitemap.xml' }], access: 'sample',
  sample: { problems: [{ status: 'fail', message: 'No sitemap', fix: 'Publish /sitemap.xml' }], locked: 4, passed: 20, url: 'https://knownsite.dev/pricing#scan' } };

test('`knownsite check` asks the hosted check API and prints its report', async () => {
  let asked = null;
  const server = createServer((req, res) => {
    asked = req.url;
    res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(REPORT));
  }).listen(0);
  try {
    const api = `http://127.0.0.1:${server.address().port}`;
    const { stdout } = await run(process.execPath, [CLI, 'check', 'example.com'], { env: { ...process.env, KNOWNSITE_CHECK_API: api } });
    assert.equal(asked, '/api/check?url=example.com');
    assert.match(stdout, /72\/100/);
    assert.match(stdout, /1\. Publish \/sitemap\.xml/);
    assert.match(stdout, /blocks GPTBot/);
    assert.doesNotMatch(stdout, /undefined/);
  } finally {
    server.close();
  }
});

test('`knownsite check` explains an error from the API', async () => {
  const server = createServer((req, res) => res.writeHead(400, { 'content-type': 'application/json' })
    .end(JSON.stringify({ error: "nope.invalid doesn't exist" }))).listen(0);
  try {
    const api = `http://127.0.0.1:${server.address().port}`;
    await assert.rejects(run(process.execPath, [CLI, 'check', 'nope.invalid'], { env: { ...process.env, KNOWNSITE_CHECK_API: api } }),
      (err) => /doesn't exist/.test(err.stderr + err.stdout));
  } finally {
    server.close();
  }
});

test('`knownsite check` says it couldn\'t reach the check when the API doesn\'t answer', async () => {
  const server = createServer((req, res) => res.writeHead(404, { 'content-type': 'text/html' }).end('<h1>Not found</h1>')).listen(0);
  try {
    const api = `http://127.0.0.1:${server.address().port}`;
    const { stdout } = await run(process.execPath, [CLI, 'check', 'example.com'], { env: { ...process.env, KNOWNSITE_CHECK_API: api } });
    assert.match(stdout, /Couldn't reach the Knownsite check/);
  } finally {
    server.close();
  }
});

test('`knownsite check` shows the free sample and where to get the full scan', async () => {
  const server = createServer((req, res) => res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(SAMPLE))).listen(0);
  try {
    const api = `http://127.0.0.1:${server.address().port}`;
    const { stdout } = await run(process.execPath, [CLI, 'check', 'example.com'], { env: { ...process.env, KNOWNSITE_CHECK_API: api } });
    assert.match(stdout, /The biggest problems/);
    assert.match(stdout, /Fix: Publish \/sitemap\.xml/);
    assert.match(stdout, /4 more problems found\. Full scan: https:\/\/knownsite\.dev\/pricing#scan/);
  } finally {
    server.close();
  }
});
