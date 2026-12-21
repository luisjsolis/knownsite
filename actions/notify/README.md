# Knownsite notify (GitHub Action)

After a production deploy is live, tells search engines and AI assistants which pages changed, then
checks the live site the way a receiver would. It runs `knownsite notify` and `knownsite verify` from the
[knownsite](../../packages/knownsite) package.

The site's build must already run `knownsite build` (set it up with
`npx knownsite init --site https://your-site.com --wire`). This action covers the step a build script
can't: announcing the changes once the new version is serving.

## Vercel

Vercel reports each deploy to GitHub, so the workflow runs on `deployment_status`:

```yaml
# .github/workflows/knownsite.yml
name: Knownsite notify
on: deployment_status

jobs:
  notify:
    if: github.event.deployment_status.state == 'success' && github.event.deployment.environment == 'Production'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: luisjsolis/knownsite/actions/notify@main
        with:
          site: ${{ vars.KNOWNSITE_SITE }}
          private-key: ${{ secrets.KNOWNSITE_PRIVATE_KEY }}
```

## Deploying from GitHub Actions (Netlify CLI, Cloudflare Pages, Firebase, GitHub Pages)

Add the action as the step after your deploy step:

```yaml
      - run: npm ci && npm run build          # the build script runs knownsite build
      - run: npx netlify deploy --prod --dir out
        env:
          NETLIFY_AUTH_TOKEN: ${{ secrets.NETLIFY_AUTH_TOKEN }}
          NETLIFY_SITE_ID: ${{ vars.NETLIFY_SITE_ID }}
      - uses: luisjsolis/knownsite/actions/notify@main
        with:
          site: https://your-site.com
          private-key: ${{ secrets.KNOWNSITE_PRIVATE_KEY }}
```

When the build output is in the same job, `notify` finds the deploy it just built and waits for the live
site to serve that one before sending anything.

## Secrets and variables

| Name | Kind | Value |
| --- | --- | --- |
| `KNOWNSITE_PRIVATE_KEY` | Repository secret | Contents of `.knownsite/private.key` (`gh secret set KNOWNSITE_PRIVATE_KEY < .knownsite/private.key`) |
| `KNOWNSITE_SITE` | Repository variable (optional) | The production URL, if it isn't in `knownsite.config.json` |

Without the key, notifications still go out, unsigned (Level 1).

## Inputs

| Input | Default | What it does |
| --- | --- | --- |
| `site` | `KNOWNSITE_SITE`, then the config | The production URL (https) |
| `private-key` | `KNOWNSITE_PRIVATE_KEY` | Signing key; pass it from a secret |
| `working-directory` | `.` | Folder with `knownsite.config.json` (for monorepos) |
| `deploy-id` | none | Wait until the live site serves this deploy ID |
| `wait` | `60` | Seconds to wait for the deploy to be live |
| `verify` | `true` | Run `knownsite verify` afterwards |
| `strict` | `false` | Fail if any engine rejects the notification |
| `dry-run` | `false` | Send nothing; show what would be sent |
| `upload-report` | `true` | Upload the report and history as the `knownsite-report` artifact |
| `version` | `^0.3.3` | knownsite version to run |
| `cli-path` | none | Run a local `cli.js` instead (testing unreleased code) |
| `node-version` | `22` | Node.js version (20 or later) |

Output: `report`, the path to the JSON report.

## Notes

- Run it only for production deploys of a site you own, never previews.
- `notify` appends to `knownsite.history.jsonl`, which `knownsite report` reads. A CI machine loses
  it after the job; the action uploads it as an artifact. To keep a full history, commit it from the job
  or connect a collector (`knownsite connect`).
- Google has no push API for general sites: submit your sitemap once in Google Search Console.
