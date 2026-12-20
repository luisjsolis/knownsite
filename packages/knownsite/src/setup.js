// `knownsite init` setup: detect the framework from package.json, pick its output folder, and (with
// --wire) add `knownsite build` to the build script, so one command leaves a project ready. Written for
// people and for coding agents alike: everything it changes is printed.

/** Frameworks we know, first match wins. `spa`: the output is an empty shell until JavaScript runs. */
export const FRAMEWORKS = [
  { name: 'Next.js', dep: 'next', outDir: 'out', note: 'Static export writes out/; without it, knownsite build reads .next (server mode).' },
  { name: 'Astro', dep: 'astro', outDir: 'dist' },
  { name: 'Nuxt', dep: 'nuxt', outDir: '.output/public', note: 'Use `nuxt generate` for static output.' },
  { name: 'SvelteKit', dep: '@sveltejs/kit', outDir: 'build', note: 'Needs @sveltejs/adapter-static (prerendered pages).' },
  { name: 'Gatsby', dep: 'gatsby', outDir: 'public' },
  { name: 'Eleventy', dep: '@11ty/eleventy', outDir: '_site' },
  { name: 'Docusaurus', dep: '@docusaurus/core', outDir: 'build' },
  { name: 'VitePress', dep: 'vitepress', outDir: '.vitepress/dist' },
  { name: 'Create React App', dep: 'react-scripts', outDir: 'build', spa: true },
  { name: 'Vite', dep: 'vite', outDir: 'dist', spa: true },
];

/** The framework a package.json uses, or null. */
export function detectFramework(pkg = {}) {
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  return FRAMEWORKS.find((f) => deps[f.dep]) ?? null;
}

/** What knownsite adds after the framework build, for this project. */
export function buildSteps(fw, pkg = {}) {
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  // Prerendering an SPA needs Playwright; without it we still wire `build` and say what's missing.
  return fw?.spa && (deps.playwright || deps['@playwright/test']) ? 'knownsite prerender && knownsite build' : 'knownsite build';
}

/**
 * package.json with knownsite wired in: the build script runs it after the framework, and knownsite is a
 * devDependency so the script works in CI and on the host. Returns { pkg, changes }; changes is empty
 * when it was already wired.
 */
export function wirePackage(pkg, { fw, version }) {
  const next = structuredClone(pkg);
  const changes = [];
  next.scripts ??= {};
  const build = next.scripts.build;
  if (!build) {
    changes.push({ skipped: 'package.json has no "build" script: add `&& knownsite build` after your framework build yourself' });
  } else if (!/\bknownsite (build|prerender)\b/.test(build)) {
    next.scripts.build = `${build} && ${buildSteps(fw, pkg)}`;
    changes.push({ script: 'build', from: build, to: next.scripts.build });
  }
  const has = next.dependencies?.knownsite || next.devDependencies?.knownsite;
  if (!has && version) {
    next.devDependencies = { ...next.devDependencies, knownsite: `^${version}` };
    changes.push({ devDependency: `knownsite@^${version}` });
  }
  return { pkg: next, changes };
}
