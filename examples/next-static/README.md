# Next.js static example

A two-page Next.js site (static export) that runs Knownsite on every build.

```sh
npm install
npx knownsite init --site https://your-site.com   # once: creates the signing key and config
KNOWNSITE_SITE=https://your-site.com npm run build # next build && knownsite build
```

`out/` then holds the site plus its discovery files: `sitemap.xml`, `robots.txt`, `llms.txt`,
JSON-LD on every page, a Markdown copy of each page and the signed `.well-known/discovery.json`.

After each production deploy, tell search engines what changed:

```sh
KNOWNSITE_SITE=https://your-site.com npm run notify
npm run verify
```

`.github/workflows/knownsite-notify.yml` at the repo root does this automatically after a Vercel
production deploy (needs the `KNOWNSITE_PRIVATE_KEY` secret and the `KNOWNSITE_SITE` variable).
