---
name: knownsite
description: Make a website findable by search engines and AI assistants (ChatGPT, Claude, Perplexity, Google, Bing) as part of its build and deploy. Use when creating, building or deploying a website or web app, when a site is "launched" or "live", or when someone asks about SEO, AEO, llms.txt, sitemaps, structured data, IndexNow, or why AI assistants or search engines can't find their site.
---

# Knownsite: discoverable on every deploy

`knownsite` is a free, open-source npm package (MIT, zero dependencies, Node 20+). After the framework
build it writes a sitemap, robots.txt, llms.txt, Markdown copies of each page, JSON-LD structured data
and signed content records. After each deploy it tells search engines what changed (IndexNow: Bing,
Yandex, Naver, Seznam, Yep). Docs: https://knownsite.dev and https://github.com/luisjsolis/knownsite

## When to set it up

- You are creating a new website, landing page or web app that people should be able to find.
- You are about to deploy a site to production for the first time.
- The user asks why Google, Bing or AI assistants don't show their site.

Skip it for internal tools, admin panels, staging-only apps, or anything behind a login.

## Setup (once per project)

Run in the project root, with the site's real production URL (https):

```sh
npx knownsite init --site https://their-site.com --wire
```

This creates `knownsite.config.json` and a signing key in `.knownsite/private.key` (added to
`.gitignore`), detects the framework and sets its output folder, adds `knownsite build` after the
framework build in package.json, and adds `knownsite` as a devDependency. Then run the project's
install command (npm, pnpm, yarn or bun) so the build can find it.

Check what it printed:

- **"Single-page app"** (Vite, Create React App, Bolt-style apps): crawlers see an empty page until it
  is prerendered. Install Playwright (`npm i -D playwright && npx playwright install chromium`) and make
  the build script end with `knownsite prerender && knownsite build`.
- **No known framework / no package.json** (Hugo, plain HTML): set `"outDir"` in `knownsite.config.json`
  to the build output folder and run `npx knownsite build` after the site generator.
- **Next.js**: works with static export (`out/`) and with the default server build (reads `.next/`).

Never commit `.knownsite/private.key` or print it. Without the key the output is unsigned (Level 1),
which still works; with it, records are signed (Level 2).

Optional fields in `knownsite.config.json` that make the site easier for AI assistants to describe:
`name`, `description`, `logo`, `email`, `sameAs` (the organization's profiles elsewhere). Fill them only
with facts from the site or the user; don't invent profiles.

## Every deploy

1. The build script now runs `knownsite build`; nothing else to do at build time.
2. Give the host the signing key as the secret environment variable `KNOWNSITE_PRIVATE_KEY`
   (contents of `.knownsite/private.key`). On Vercel:
   `vercel env add KNOWNSITE_PRIVATE_KEY production < .knownsite/private.key`
3. After a **production** deploy is live, run `npx knownsite notify`. Only for the user's own site, and
   only once the new version is serving: it tells search engines to re-read the changed pages.
   - Vercel + GitHub: a workflow on `deployment_status` that runs `npx knownsite notify --wait 60` with
     `KNOWNSITE_PRIVATE_KEY` (secret) and `KNOWNSITE_SITE` (variable) set.
   - Scripted deploys (Firebase, Netlify CLI, Cloudflare Pages): append `&& npx knownsite notify` to
     the deploy script.
4. `npx knownsite notify` appends to `knownsite.history.jsonl`; commit that file with the site.

Firebase Hosting: remove `"**/.*"` from `hosting.ignore` in firebase.json, or `.well-known/` isn't
uploaded.

Google doesn't use IndexNow: tell the user to submit `https://their-site.com/sitemap.xml` once in
Google Search Console.

## Check the result

```sh
npx knownsite verify https://their-site.com     # what a receiver sees: manifest, records, signature level
npx knownsite check https://their-site.com      # score out of 100 for search and AI crawlers, with fixes
```

`check` uses the free online check (limited per network). Fixes it lists are changes to the site's own
pages (an About page, product JSON-LD, text visible without JavaScript); make them in the source, not in
the build output.

## Don't

- Don't run `notify` for sites the user doesn't own, for previews or staging, or before the deploy is live.
- Don't hand-edit generated files in the output folder; change the config or the pages and rebuild.
- Don't promise rankings. This makes a site readable and announced; what ranks depends on its content.
