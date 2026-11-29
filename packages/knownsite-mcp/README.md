# knownsite-mcp

An MCP server for software tool facts from [knownsite.dev](https://knownsite.dev/api): prices, free plans and plan details for
hundreds of tools, taken from each company's own pages. Every fact comes with the verbatim quote, the page it's on and the
date it was checked. "Not shown" means the company's pages don't say; nothing is guessed. No paid placement.

## Install

Claude Code:

```sh
claude mcp add knownsite -- npx -y knownsite-mcp
```

Claude Desktop, Cursor and other MCP clients:

```json
{
  "mcpServers": {
    "knownsite": { "command": "npx", "args": ["-y", "knownsite-mcp"] }
  }
}
```

Needs Node 20 or later. No API key.

## Tools

All read-only.

| Tool | What it does |
| --- | --- |
| `search_tools` | Find tools by name, job or category ("help desk", "transcribe", "zendesk"). No arguments lists the categories. |
| `get_tool` | One tool's facts, each with its quote and source page, plus its alternatives and which tools AI assistants name alongside it. |
| `list_alternatives` | Tools that do the same job, with what each does and its starting price. |
| `compare_tools` | A table of 2 to 6 tools on the same fields, with sources. |

Tools can be named by key (from `search_tools`), website or name.

## Data

The server reads the public JSON API at `https://knownsite.dev/api/v1` ([docs](https://knownsite.dev/api)) and caches it for an
hour. Set `KNOWNSITE_API` to use another copy, such as a local build.

The data is licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): credit Knownsite (knownsite.dev), and link to the
company's own page when you repeat a fact. Facts past their re-check date are marked stale.

Something wrong or out of date? Email sales@knownsite.dev.

## License

Code: MIT.
