import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { detectFramework, wirePackage, buildSteps } from '../src/setup.js';

const run = promisify(execFile);
const CLI = new URL('../src/cli.js', import.meta.url).pathname;

test('detectFramework: meta-frameworks before Vite; nothing known is null', () => {
  assert.equal(detectFramework({ dependencies: { next: '16', react: '19' } }).outDir, 'out');
  assert.equal(detectFramework({ devDependencies: { astro: '5', vite: '7' } }).name, 'Astro');
  assert.equal(detectFramework({ devDependencies: { vite: '7' } }).spa, true);
  assert.equal(detectFramework({ dependencies: { express: '5' } }), null);
});

test('wirePackage: appends after the framework build once, adds the devDependency, prerender only with Playwright', () => {
  const next = { scripts: { build: 'next build' }, dependencies: { next: '16' } };
  const a = wirePackage(next, { fw: detectFramework(next), version: '0.3.3' });
  assert.equal(a.pkg.scripts.build, 'next build && knownsite build');
  assert.equal(a.pkg.devDependencies.knownsite, '^0.3.3');
  assert.equal(next.scripts.build, 'next build', 'input untouched');
  assert.deepEqual(wirePackage(a.pkg, { fw: detectFramework(a.pkg), version: '0.3.3' }).changes, [], 'idempotent');
  const vite = { scripts: { build: 'vite build' }, devDependencies: { vite: '7', playwright: '1' } };
  assert.equal(wirePackage(vite, { fw: detectFramework(vite), version: '1' }).pkg.scripts.build, 'vite build && knownsite prerender && knownsite build');
  assert.equal(buildSteps(detectFramework({ devDependencies: { vite: '7' } }), { devDependencies: { vite: '7' } }), 'knownsite build');
  assert.match(wirePackage({ dependencies: { next: '1' } }, { fw: null, version: '1' }).changes[0].skipped, /no "build" script/);
});

test('init --wire in a project: config gets the framework output folder, package.json is wired; --wire again changes nothing and keeps the key', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'ks-setup-'));
  await writeFile(path.join(dir, 'package.json'), JSON.stringify({ name: 'x', scripts: { build: 'astro build' }, devDependencies: { astro: '5' } }, null, 2));
  const { stdout } = await run('node', [CLI, 'init', '--site', 'https://x.example', '--wire'], { cwd: dir });
  assert.match(stdout, /Detected Astro: output folder dist\//);
  assert.match(stdout, /Your build script now runs knownsite build/);
  const cfg = JSON.parse(await readFile(path.join(dir, 'knownsite.config.json'), 'utf8'));
  assert.equal(cfg.outDir, 'dist');
  const pkg = JSON.parse(await readFile(path.join(dir, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts.build, 'astro build && knownsite build');
  assert.match(pkg.devDependencies.knownsite, /^\^\d+\.\d+\.\d+$/);
  const key = await readFile(path.join(dir, '.knownsite', 'private.key'), 'utf8');
  const again = await run('node', [CLI, 'init', '--wire'], { cwd: dir });
  assert.match(again.stdout, /already runs knownsite/);
  assert.equal(await readFile(path.join(dir, '.knownsite', 'private.key'), 'utf8'), key, 'key not rotated');
});
