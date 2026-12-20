// Netlify Build Plugin for Knownsite.
//   onPreBuild:  note the start time, so a `knownsite build` already in the build command is detected.
//   onPostBuild: run `knownsite build` on the publish directory (unless the build command already did).
//   onSuccess:   Netlify runs it once the deploy is live; for production deploys, run `knownsite notify`.
// Failures are reported on the deploy summary and never fail the deploy.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile, stat, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const run = promisify(execFile);
const CONFIG_FILE = 'knownsite.config.json';
const LAST_DEPLOY = path.join('.well-known', 'discovery', 'last-deploy.json');

/** Path to the knownsite CLI from the installed package. Overridable for tests. */
export function cliPath() {
  return process.env.KNOWNSITE_CLI ?? path.join(path.dirname(fileURLToPath(import.meta.resolve('knownsite'))), 'cli.js');
}

const exists = (p) => access(p).then(() => true, () => false);

async function readConfig(cwd) {
  try {
    return JSON.parse(await readFile(path.join(cwd, CONFIG_FILE), 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw new Error(`Could not read ${CONFIG_FILE}: ${err.message}`);
  }
}

/**
 * Where knownsite should read and write: Netlify's publish directory, since that is what gets deployed
 * (it overrides the config's outDir). A `.next` publish directory means a Next.js server build, which
 * knownsite finds itself from the config; null means "use the config".
 */
export function outDirFor(config, publishDir, cwd) {
  if (!publishDir || path.basename(publishDir) === '.next') return null;
  return path.relative(cwd, path.resolve(cwd, publishDir)) || '.';
}

/** Site URL: plugin input > KNOWNSITE_SITE > config > Netlify's main URL (process.env.URL). */
export function siteFor(inputs, config, env = process.env) {
  return inputs.site || env.KNOWNSITE_SITE || config?.site || env.URL || undefined;
}

async function cli(args, { cwd }) {
  const { stdout, stderr } = await run(process.execPath, [cliPath(), ...args], { cwd, env: process.env, maxBuffer: 16 * 1024 * 1024 });
  return `${stdout}${stderr}`.trim();
}

const state = { startedAt: Date.now() };

export async function onPreBuild() {
  state.startedAt = Date.now();
}

export async function onPostBuild({ inputs, constants, utils }) {
  const cwd = process.cwd();
  const config = await readConfig(cwd);
  if (!config) {
    return utils.build.failPlugin(`No ${CONFIG_FILE} found. Run \`npx knownsite init --site https://your-site.com\` in your project and commit the config.`);
  }
  if (inputs.build === false) return;
  const outDir = outDirFor(config, constants.PUBLISH_DIR, cwd);
  // Already built by the build command (npx knownsite init --wire adds it to package.json)?
  const marker = path.resolve(cwd, outDir ?? config.outDir ?? 'out', LAST_DEPLOY);
  const built = await stat(marker).then((s) => s.mtimeMs >= state.startedAt, () => false);
  if (built) return console.log('knownsite: your build command already ran `knownsite build`; skipping.');
  const site = siteFor(inputs, config);
  const args = ['build', ...(site ? ['--site', site] : []), ...(outDir ? ['--out-dir', outDir] : [])];
  try {
    console.log(await cli(args, { cwd }));
  } catch (err) {
    utils.build.failPlugin(`knownsite build failed: ${(err.stderr || err.message).trim()}`, { error: err });
  }
}

export async function onSuccess({ inputs, constants, utils }) {
  if (inputs.notify === false) return;
  const context = process.env.CONTEXT;
  if (context && context !== 'production') {
    return console.log(`knownsite: ${context} deploy; search engines are only notified for production.`);
  }
  const cwd = process.cwd();
  const config = await readConfig(cwd);
  if (!config) return;
  const site = siteFor(inputs, config);
  // The deploy this build made: notify waits until the live site serves exactly this one.
  const outDir = outDirFor(config, constants.PUBLISH_DIR, cwd);
  const deploy = await readFile(path.resolve(cwd, outDir ?? config.outDir ?? 'out', LAST_DEPLOY), 'utf8')
    .then((t) => JSON.parse(t).deploy?.id, () => undefined);
  const args = ['notify', '--wait', String(inputs.wait ?? 120), ...(site ? ['--site', site] : []), ...(deploy ? ['--deploy', deploy] : []),
    ...(inputs['dry-run'] ? ['--dry-run'] : [])];
  try {
    const out = await cli(args, { cwd });
    console.log(out);
    utils.status.show({ title: 'Knownsite', summary: summarize(out), text: out });
  } catch (err) {
    const text = (err.stdout || '') + (err.stderr || err.message);
    utils.status.show({ title: 'Knownsite: notify failed', summary: text.trim().split('\n').pop(), text });
  }
}

/** One line for the deploy summary, from notify's output. */
export function summarize(out) {
  const changes = out.match(/changes: (.+)/)?.[1];
  const note = out.split('\n').find((l) => /nothing sent/i.test(l))?.trim();
  return note ?? (changes ? `Notified search engines: ${changes}.` : 'Notify ran; see details.');
}
