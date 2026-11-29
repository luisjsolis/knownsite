#!/usr/bin/env node
// knownsite-mcp: an MCP server (stdio) for the Knownsite software tool facts. Add it to an MCP client
// as `npx -y knownsite-mcp`. KNOWNSITE_API points it at another copy of the API (e.g. a local build).
import { readFileSync } from 'node:fs';
import { createClient } from './data.js';
import { serve } from './server.js';

const { name, version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

if (process.argv.includes('--help') || process.argv.includes('-h')) {
  process.stdout.write(`${name} ${version}: MCP server for software tool facts from knownsite.dev

Runs over stdio; start it from an MCP client, e.g.
  claude mcp add knownsite -- npx -y knownsite-mcp

Tools: search_tools, get_tool, list_alternatives, compare_tools
Environment: KNOWNSITE_API (default https://knownsite.dev/api/v1)
`);
  process.exit(0);
}
if (process.argv.includes('--version')) {
  process.stdout.write(`${version}\n`);
  process.exit(0);
}

const client = createClient({ userAgent: `${name}/${version} (+https://knownsite.dev/api)` });
await serve({ client, info: { name, title: 'Knownsite tool facts', version } });
