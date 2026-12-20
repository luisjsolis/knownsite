// The four MCP tools. Each returns plain text an assistant can quote from: every fact keeps the page it
// came from, "not shown" stays "not shown", and stale facts say so.

const CREDIT = 'Source: Knownsite (knownsite.dev), CC BY 4.0. Link to each company\'s own page when you repeat a fact.';
const PRICE_FIELD = /price|paid|cheapest|from|cost/i;
const MAX_COMPARE = 6;
const MAX_ALTERNATIVES = 10;
const MAX_RESULTS = 15;

/** Thrown for a bad request the assistant can fix (unknown tool, ambiguous name): shown as a tool error. */
export class UserError extends Error {}

const one = (s, n = 140) => (s && s.length > n ? `${s.slice(0, n - 1)}…` : s ?? '');
const factText = (f) => (f.value == null ? 'not shown on the company\'s pages' : f.value);
const staleNote = (t) => (t.stale ? ` STALE: past its re-check date (${t.recheckBy}); confirm on the source page before repeating.` : '');

async function resolveOrThrow(client, query) {
  const { tool, candidates } = await client.resolve(query);
  if (tool) return tool;
  if (!candidates.length) throw new UserError(`No tool matches "${query}". Use search_tools to find its key.`);
  throw new UserError(`"${query}" matches several tools; pass one of these keys: ${candidates.slice(0, 10).map((c) => `${c.key} (${c.name}, ${c.category})`).join('; ')}`);
}

// ---------- search_tools ----------

function score(t, words, catName) {
  const name = t.name.toLowerCase();
  const hay = { name, key: t.key, cat: `${t.category} ${catName}`.toLowerCase().replace(/-/g, ' '), does: (t.does ?? '').toLowerCase() };
  let s = 0;
  for (const w of words) {
    const hit = (hay.name.includes(w) && 4) + (hay.key.includes(w) && 2) + (hay.cat.includes(w) && 2) + (hay.does.includes(w) && 1);
    if (!hit) return 0;
    s += hit;
  }
  return s;
}

async function searchTools(client, { query = '', category = '' } = {}) {
  const idx = await client.index();
  const cats = new Map(idx.categories.map((c) => [c.slug, c.name]));
  const cat = category && idx.categories.find((c) => c.slug === category.toLowerCase() || c.name.toLowerCase() === category.toLowerCase());
  if (category && !cat) throw new UserError(`Unknown category "${category}". Categories: ${idx.categories.map((c) => c.slug).join(', ')}`);

  if (!query.trim() && !cat) {
    const count = (slug) => idx.tools.filter((t) => t.category === slug).length;
    return `${idx.categories.length} categories, ${idx.tools.length} tools. Pass a query or a category slug:\n`
      + idx.categories.map((c) => `- ${c.slug}: ${c.name} (${count(c.slug)} tools)`).join('\n');
  }
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const pool = idx.tools.filter((t) => !cat || t.category === cat.slug);
  const hits = (words.length ? pool.map((t) => ({ t, s: score(t, words, cats.get(t.category) ?? '') })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s) : pool.map((t) => ({ t })))
    .slice(0, MAX_RESULTS).map(({ t }) => t);
  if (!hits.length) return `No tools match "${query}"${cat ? ` in ${cat.name}` : ''}. Call search_tools with no arguments to list the categories.`;
  return `${hits.length} tool${hits.length > 1 ? 's' : ''}${cat ? ` in ${cat.name}` : ''}. Pass a key to get_tool for its facts:\n`
    + hits.map((t) => `- ${t.key}: ${t.name} (${cats.get(t.category) ?? t.category}, checked ${t.checked})${t.does ? ` ${one(t.does)}` : ''}`).join('\n');
}

// ---------- get_tool ----------

async function getTool(client, { tool: query }) {
  const t = await client.tool((await resolveOrThrow(client, query)).key);
  const lines = [
    `${t.name} (${t.url}), ${t.category.name}`,
    ...(t.does ? [t.does] : []),
    `Checked ${t.checked} on the company's own pages.${staleNote(t)}`,
    '',
    ...t.facts.flatMap((f) => [
      `- ${f.field}: ${factText(f)}`,
      ...(f.quote ? [`  Quote: "${f.quote}" (${f.source})`] : []),
    ]),
  ];
  if (t.alternatives?.length) lines.push('', `Alternatives: ${t.alternatives.map((a) => `${a.name} (${a.key})`).join(', ')}`);
  const ai = t.namedTogetherByAI;
  if (ai) {
    const named = Object.entries(ai.timesNamed).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ');
    lines.push(`Named alongside it in AI answers (${ai.engines.join(', ')}, ${ai.date}): ${named}`);
  }
  lines.push('', `JSON: ${client.toolUrl(t.key)}`, CREDIT);
  return lines.join('\n');
}

// ---------- list_alternatives ----------

async function listAlternatives(client, { tool: query }) {
  const t = await client.tool((await resolveOrThrow(client, query)).key);
  if (!t.alternatives?.length) return `No checked alternatives to ${t.name} yet.`;
  const alts = await Promise.all(t.alternatives.slice(0, MAX_ALTERNATIVES).map((a) => client.tool(a.key)));
  const price = (x) => x.facts.find((f) => PRICE_FIELD.test(f.field));
  return [
    `Alternatives to ${t.name} (${t.category.name}), compared on each company's own pages:`,
    ...alts.map((a) => {
      const p = price(a);
      return `- ${a.name} (${a.key}): ${one(a.does)}${p ? ` ${p.field}: ${factText(p)}.` : ''} Checked ${a.checked}.${staleNote(a)}`;
    }),
    '',
    'Use compare_tools for all fields side by side, or get_tool for quotes.',
    CREDIT,
  ].join('\n');
}

// ---------- compare_tools ----------

const cell = (s) => String(s).replace(/\|/g, '/').replace(/\s+/g, ' ');

async function compareTools(client, { tools: queries }) {
  if (!Array.isArray(queries) || queries.length < 2) throw new UserError('Pass at least 2 tools to compare.');
  if (queries.length > MAX_COMPARE) throw new UserError(`Compare at most ${MAX_COMPARE} tools at a time.`);
  const keys = [];
  for (const q of queries) keys.push((await resolveOrThrow(client, q)).key);
  const ts = await Promise.all([...new Set(keys)].map((k) => client.tool(k)));
  const fields = [...new Set(ts.flatMap((t) => t.facts.map((f) => f.field)))];
  const value = (t, field) => {
    const f = t.facts.find((x) => x.field === field);
    return f ? (f.value ?? 'Not shown') : 'n/a';
  };
  const mixed = new Set(ts.map((t) => t.category.slug)).size > 1;
  return [
    `| Tool | ${fields.map(cell).join(' | ')} | Checked |`,
    `|${' --- |'.repeat(fields.length + 2)}`,
    ...ts.map((t) => `| ${cell(t.name)} | ${fields.map((f) => cell(value(t, f))).join(' | ')} | ${t.checked}${t.stale ? ' (stale)' : ''} |`),
    '',
    '"Not shown" means the company\'s pages don\'t say.' + (mixed ? ' "n/a" means the field isn\'t tracked for that tool\'s category.' : ''),
    'Sources:',
    ...ts.map((t) => `- ${t.name}: ${t.sources.join(', ')}`),
    'Use get_tool for the exact quote behind each fact.',
    CREDIT,
  ].join('\n');
}

// ---------- definitions ----------

const TOOL_ARG = { type: 'string', description: 'A tool key from search_tools (e.g. "helpscout.com"), its website, or its name.' };
const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true };

export const TOOLS = [
  {
    name: 'search_tools',
    title: 'Search software tools',
    description: 'Find software tools in the Knownsite index by name, job or category (e.g. "help desk", "transcribe", "zendesk"). '
      + 'With no arguments, lists the categories. Returns tool keys for the other tools.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Words to match against tool names, categories and what each tool does.' },
        category: { type: 'string', description: 'Optional category slug or name to search within, e.g. "help-desk".' },
      },
      additionalProperties: false,
    },
    annotations: READ_ONLY,
    run: searchTools,
  },
  {
    name: 'get_tool',
    title: 'Get a tool\'s facts',
    description: 'Pricing, free plan and plan facts for one software tool, each with the verbatim quote and the company page it came from, '
      + 'the date checked, its alternatives, and which tools AI assistants name alongside it.',
    inputSchema: { type: 'object', properties: { tool: TOOL_ARG }, required: ['tool'], additionalProperties: false },
    annotations: READ_ONLY,
    run: getTool,
  },
  {
    name: 'list_alternatives',
    title: 'List alternatives',
    description: 'Tools that do the same job as a given tool, each with what it does and its starting price from its own pages.',
    inputSchema: { type: 'object', properties: { tool: TOOL_ARG }, required: ['tool'], additionalProperties: false },
    annotations: READ_ONLY,
    run: listAlternatives,
  },
  {
    name: 'compare_tools',
    title: 'Compare tools',
    description: `Side-by-side table of 2 to ${MAX_COMPARE} tools on the same fields (free plan, price, billing and more), with sources.`,
    inputSchema: {
      type: 'object',
      properties: { tools: { type: 'array', items: TOOL_ARG, minItems: 2, maxItems: MAX_COMPARE, description: `2 to ${MAX_COMPARE} tools.` } },
      required: ['tools'],
      additionalProperties: false,
    },
    annotations: READ_ONLY,
    run: compareTools,
  },
];
