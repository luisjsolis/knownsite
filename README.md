# Knownsite

An open standard that makes a website discoverable by search engines and AI assistants the moment
it is deployed, in a format the site owner signs and controls.

Getting found today means repeating the same setup for every engine, and many new sites are built
with AI tools by people who have never heard of SEO. The Knownsite Protocol lets a site
announce itself and its changes **once, at deploy time**. It builds on what already works
(sitemaps, IndexNow, schema.org, llms.txt) and adds a content record the owner signs and usage
terms the owner declares. No party owns it; any platform, tool or indexer may implement it.

## In this repository

| | |
|---|---|
| [SPEC.md](SPEC.md) | The protocol, draft 0.1. Open for comment. |
| [packages/knownsite](packages/knownsite) | Reference implementation: the `knownsite` npm package and `knownsite` CLI. Zero dependencies. |
| [actions/notify](actions/notify) | GitHub Action: announce changed pages after each production deploy. |
| [packages/netlify-plugin-knownsite](packages/netlify-plugin-knownsite) | Netlify Build Plugin: build and announce on every Netlify deploy, no GitHub Actions needed. |
| [skills/knownsite](skills/knownsite) | Agent Skill: tells coding agents to set Knownsite up when they build or deploy a site. |
| [examples/next-static](examples/next-static) | A two-page Next.js site that runs Knownsite on every build. |

## Try it

```sh
npx knownsite check https://your-site.com     # how findable is your site? (0-100; online check coming soon)
npx knownsite init --site https://your-site.com
```

See the [package README](packages/knownsite/README.md) for build, notify and verify.

## With a coding agent

Install the skill once, and agents that support Agent Skills (Claude Code, Codex and others) set
Knownsite up whenever they build or deploy a site:

```sh
npx skills add luisjsolis/knownsite
```

Or ask your agent directly:

> Make this site findable by search engines and AI assistants with Knownsite: run
> `npx knownsite init --site https://my-site.com --wire`, then add the Knownsite notify GitHub Action
> for production deploys.

## After each deploy

Your build runs `knownsite build`; announcing the changes happens once the deploy is live. On GitHub,
the [notify action](actions/notify) does it:

```yaml
- uses: luisjsolis/knownsite/actions/notify@main
  with:
    site: https://your-site.com
    private-key: ${{ secrets.KNOWNSITE_PRIVATE_KEY }}
```

## Feedback

The spec is a draft. Open an issue for questions, objections or proposals; the open questions
at the end of SPEC.md are a good place to start.

## License

Code: [MIT](LICENSE). Specification: [CC BY 4.0](LICENSE-SPEC.md).
