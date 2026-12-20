import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { localLastDeploy, notify } from '../src/notify.js';

const site = 'https://a.test';
const deployFile = (id, added) => ({ site, deploy: { id, at: new Date().toISOString() }, changes: { added, updated: [], removed: [] } });

test('notify waits past a stale last-deploy.json and announces this deploy, not the previous one', async () => {
  const served = [deployFile('old', [`${site}/old-page`]), deployFile('old', [`${site}/old-page`]), deployFile('new', [`${site}/new-page`])];
  const sent = [];
  const seen = [];
  const fetchImpl = async (url, opts = {}) => {
    if (opts.method === 'POST') { sent.push(...JSON.parse(opts.body).urlList); return new Response('', { status: 200 }); }
    seen.push(url);
    return Response.json(served.length > 1 ? served.shift() : served[0]);
  };
  const config = { site, indexnow: { key: 'k' }, receivers: [], keys: [] };
  const r = await notify({ config, privateKey: null, expectDeploy: 'new', waitSeconds: 5, pollMs: 5, fetchImpl });
  assert.equal(r.deploy.id, 'new');
  assert.deepEqual(sent, [`${site}/new-page`]);
  assert.equal(new Set(seen).size, seen.length, 'each poll uses a fresh URL so a CDN cache cannot answer it');
});

test('notify sends nothing when the live site never serves the expected deploy', async () => {
  const sent = [];
  const fetchImpl = async (url, opts = {}) => {
    if (opts.method === 'POST') { sent.push(url); return new Response('', { status: 200 }); }
    return Response.json(deployFile('old', [`${site}/old-page`]));
  };
  const config = { site, indexnow: { key: 'k' }, receivers: [], keys: [] };
  await assert.rejects(notify({ config, privateKey: null, expectDeploy: 'new', waitSeconds: 0.05, pollMs: 5, fetchImpl }), /still serves deploy old, not new/);
  assert.equal(sent.length, 0);
});

test('localLastDeploy finds this site\'s recent build in outDir or public/, and ignores stale or other-site builds', async () => {
  const cwd = await mkdtemp(path.join(tmpdir(), 'ks-local-'));
  const put = async (dir, info) => {
    await mkdir(path.join(cwd, dir, '.well-known/discovery'), { recursive: true });
    await writeFile(path.join(cwd, dir, '.well-known/discovery/last-deploy.json'), JSON.stringify(info));
  };
  assert.equal(await localLastDeploy(cwd, { site, outDir: 'out' }), null, 'no build output');
  await put('out', deployFile('d1', []));
  assert.equal((await localLastDeploy(cwd, { site, outDir: 'out' })).deploy.id, 'd1');
  assert.equal(await localLastDeploy(cwd, { site: 'https://other.test', outDir: 'out' }), null, 'built for another address');
  const old = deployFile('d0', []); old.deploy.at = new Date(Date.now() - 48 * 3600_000).toISOString();
  await put('out', old);
  assert.equal(await localLastDeploy(cwd, { site, outDir: 'out' }), null, 'a build from two days ago is not this deploy');
  await put('public', deployFile('d2', []));
  assert.equal((await localLastDeploy(cwd, { site, outDir: 'out' })).deploy.id, 'd2', 'Next.js server mode writes to public/');
});
