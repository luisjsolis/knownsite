# netlify-plugin-knownsite

A Netlify Build Plugin that makes your site findable by search engines and AI assistants on every
deploy, with [Knownsite](https://github.com/luisjsolis/knownsite):

- **After your build**, it runs `knownsite build` on your publish directory: sitemap, robots.txt,
  llms.txt, JSON-LD, Markdown copies of each page and signed content records.
- **Once a production deploy is live**, it runs `knownsite notify`: IndexNow (Bing, Yandex, Naver,
  Seznam, Yep) and any Knownsite receivers get the pages that changed. Deploy previews and branch
  deploys are never announced.

Nothing it does can fail your deploy; problems show on the deploy summary.

## Setup

1. Once, in your project:

   ```sh
   npx knownsite init --site https://your-site.com
   npm i -D netlify-plugin-knownsite
   ```

   Commit `knownsite.config.json`. Never commit `.knownsite/private.key`.

2. Add the plugin to `netlify.toml`:

   ```toml
   [[plugins]]
   package = "netlify-plugin-knownsite"
   ```

3. In Netlify, add the environment variable `KNOWNSITE_PRIVATE_KEY` with the contents of
   `.knownsite/private.key` (Site configuration > Environment variables, or
   `netlify env:set KNOWNSITE_PRIVATE_KEY "$(cat .knownsite/private.key)"`). Without it, everything
   still works, unsigned (Level 1).

Google has no push API for general sites: submit `https://your-site.com/sitemap.xml` once in Google
Search Console.

## Inputs

```toml
[[plugins]]
package = "netlify-plugin-knownsite"
  [plugins.inputs]
  site = "https://your-site.com"   # default: KNOWNSITE_SITE, then the config, then Netlify's URL
  build = true                     # run knownsite build (skipped if your build command already does)
  notify = true                    # announce production deploys
  wait = 120                       # seconds to wait for the deploy to be served
  dry-run = false                  # show what notify would send, send nothing
```

## Notes

- The plugin builds into Netlify's publish directory, whatever `outDir` the config says. For a
  Next.js server build (publish directory `.next`), knownsite reads `.next` as it does elsewhere.
- If your build command already runs `knownsite build` (`knownsite init --wire` adds it), the plugin
  sees that and doesn't build twice.
- `notify` appends to `knownsite.history.jsonl`, which Netlify's build machine doesn't keep. For a full
  history across deploys, connect a collector (`knownsite connect`).
