import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { createClient, normalize } from '../src/data.js';
import { handle, serve } from '../src/server.js';

const API = 'https://api.test/v1';
const fact = (field, value, quote, source) => (value == null ? { field, value: null, status: 'not_shown' } : { field, value, quote, source });
const toolDoc = (key, name, facts, extra = {}) => ({
  key, name, url: `https://${key.split('#')[0]}/`, category: { slug: 'help-desk', name: 'Help desk software' },
  does: `${name} does support.`, checked: '2026-11-28', recheckBy: '2027-01-12', stale: false,
  facts, sources: [`https://${key}/pricing`], alternatives: [], namedTogetherByAI: null, ...extra,
});
const DOCS = {
  '/index.json': {
    categories: [{ slug: 'help-desk', name: 'Help desk software' }, { slug: 'crm', name: 'CRM' }],
    tools: [
      { key: 'helpscout.com', name: 'Help Scout', category: 'help-desk', checked: '2026-11-28', does: 'Shared inbox for support teams.' },
      { key: 'zendesk.com', name: 'Zendesk', category: 'help-desk', checked: '2026-11-28', does: 'Customer service software.' },
      { key: 'zoho.com#help-desk', name: 'Zoho Desk', category: 'help-desk', checked: '2026-11-28' },
      { key: 'zoho.com#crm', name: 'Zoho CRM', category: 'crm', checked: '2026-11-28' },
    ],
  },
  '/tools/helpscout.com.json': toolDoc('helpscout.com', 'Help Scout', [
    fact('Free plan', 'Yes: 5 users', 'The Free plan includes 5 users', 'https://www.helpscout.com/pricing/'),
    fact('Paid from', '$25 per user/mo', 'Standard $ 25 per user/mo', 'https://www.helpscout.com/pricing/'),
    fact('Notes', null),
  ], { alternatives: [{ key: 'zendesk.com', name: 'Zendesk' }], namedTogetherByAI: { engines: ['claude', 'chatgpt'], date: '2026-11-20', timesNamed: { 'zendesk.com': 5 } } }),
  '/tools/zendesk.com.json': toolDoc('zendesk.com', 'Zendesk', [
    fact('Free plan', 'No | trial only', 'Free trial', 'https://zendesk.com/pricing'),
    fact('Paid from', '$19 per agent/mo', 'Support Team $19', 'https://zendesk.com/pricing'),
    fact('Notes', null),
  ], { stale: true, recheckBy: '2026-11-01' }),
};

function fakeFetch() {
  const calls = [];
  const impl = async (url) => {
    calls.push(url);
    const doc = DOCS[url.slice(API.length)];
    return { ok: Boolean(doc), status: doc ? 200 : 404, json: async () => doc };
  };
  return { impl, calls };
}
const setup = () => {
  const f = fakeFetch();
  return { client: createClient({ api: API, fetchImpl: f.impl }), calls: f.calls };
};
const call = async (client, name, args) => (await handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }, { client })).result;

test('normalize turns URLs and names into lookup keys', () => {
  assert.equal(normalize('https://www.HelpScout.com/pricing/'), 'helpscout.com');
  assert.equal(normalize(' Help Scout '), 'help scout');
});

test('resolve: by key, host, URL or name; ambiguous hosts list the candidates', async () => {
  const { client } = setup();
  assert.equal((await client.resolve('https://www.helpscout.com/')).tool.key, 'helpscout.com');
  assert.equal((await client.resolve('help scout')).tool.key, 'helpscout.com');
  assert.equal((await client.resolve('zendesk')).tool.key, 'zendesk.com');
  assert.deepEqual((await client.resolve('zoho.com')).candidates.map((c) => c.key), ['zoho.com#help-desk', 'zoho.com#crm']);
  assert.deepEqual((await client.resolve('nothing')).candidates, []);
});

test('responses are cached', async () => {
  const { client, calls } = setup();
  await client.index();
  await client.index();
  assert.equal(calls.length, 1);
});

test('search_tools: categories with no arguments, ranked matches with a query', async () => {
  const { client } = setup();
  assert.match((await call(client, 'search_tools', {})).content[0].text, /help-desk: Help desk software \(3 tools\)/);
  const text = (await call(client, 'search_tools', { query: 'support' })).content[0].text;
  assert.match(text, /helpscout\.com: Help Scout/);
  assert.doesNotMatch(text, /zoho/);
  assert.match((await call(client, 'search_tools', { query: 'zoho', category: 'crm' })).content[0].text, /^1 tool in CRM/);
  const bad = await call(client, 'search_tools', { category: 'nope' });
  assert.equal(bad.isError, true);
});

test('get_tool: every fact with its quote and page; not shown stays not shown', async () => {
  const { client } = setup();
  const text = (await call(client, 'get_tool', { tool: 'helpscout.com' })).content[0].text;
  assert.match(text, /- Paid from: \$25 per user\/mo\n {2}Quote: "Standard \$ 25 per user\/mo" \(https:\/\/www\.helpscout\.com\/pricing\/\)/);
  assert.match(text, /- Notes: not shown on the company's pages/);
  assert.match(text, /Named alongside it in AI answers \(claude, chatgpt, 2026-11-20\): zendesk\.com 5/);
  assert.match(text, /JSON: https:\/\/api\.test\/v1\/tools\/helpscout\.com\.json/);
  assert.match(text, /CC BY 4\.0/);
});

test('get_tool: unknown and ambiguous tools are tool errors the assistant can fix', async () => {
  const { client } = setup();
  const unknown = await call(client, 'get_tool', { tool: 'nothing' });
  assert.equal(unknown.isError, true);
  assert.match(unknown.content[0].text, /search_tools/);
  assert.match((await call(client, 'get_tool', { tool: 'zoho.com' })).content[0].text, /zoho\.com#help-desk \(Zoho Desk, help-desk\)/);
});

test('list_alternatives: price and staleness for each', async () => {
  const { client } = setup();
  const text = (await call(client, 'list_alternatives', { tool: 'Help Scout' })).content[0].text;
  assert.match(text, /- Zendesk \(zendesk\.com\): Zendesk does support\. Paid from: \$19 per agent\/mo\. Checked 2026-11-28\. STALE/);
});

test('compare_tools: one table, pipes escaped, sources listed', async () => {
  const { client } = setup();
  const text = (await call(client, 'compare_tools', { tools: ['helpscout.com', 'zendesk'] })).content[0].text;
  assert.match(text, /^\| Tool \| Free plan \| Paid from \| Notes \| Checked \|/);
  assert.match(text, /\| Zendesk \| No \/ trial only \| \$19 per agent\/mo \| Not shown \| 2026-11-28 \(stale\) \|/);
  assert.match(text, /- Help Scout: https:\/\/helpscout\.com\/pricing/);
  assert.equal((await call(client, 'compare_tools', { tools: ['helpscout.com'] })).isError, true);
});

test('protocol: initialize, list, unknown method, notifications', async () => {
  const { client } = setup();
  const opts = { client, info: { name: 'knownsite-mcp', version: '0' } };
  const init = await handle({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } }, opts);
  assert.equal(init.result.protocolVersion, '2025-06-18');
  assert.deepEqual(init.result.capabilities, { tools: {} });
  const future = await handle({ jsonrpc: '2.0', id: 2, method: 'initialize', params: { protocolVersion: '2099-01-01' } }, opts);
  assert.equal(future.result.protocolVersion, '2025-11-25');
  const list = await handle({ jsonrpc: '2.0', id: 3, method: 'tools/list' }, opts);
  assert.deepEqual(list.result.tools.map((t) => t.name), ['search_tools', 'get_tool', 'list_alternatives', 'compare_tools']);
  assert.ok(list.result.tools.every((t) => !('run' in t) && t.annotations.readOnlyHint));
  assert.equal((await handle({ jsonrpc: '2.0', id: 4, method: 'resources/list' }, opts)).error.code, -32601);
  assert.equal((await handle({ jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'nope' } }, opts)).error.code, -32602);
  assert.equal(await handle({ jsonrpc: '2.0', method: 'notifications/initialized' }, opts), null);
});

test('serve: newline-delimited JSON over streams, parse errors answered', async () => {
  const { client } = setup();
  const input = new PassThrough();
  const output = new PassThrough();
  const done = serve({ input, output, client, info: { name: 'x', version: '0' }, log: () => {} });
  input.write('{"jsonrpc":"2.0","id":1,"method":"ping"}\n');
  input.write('not json\n');
  input.write('{"jsonrpc":"2.0","method":"notifications/initialized"}\n');
  input.end();
  await done;
  // Replies may come in any order (JSON-RPC matches them by id).
  const replies = output.read().toString().trim().split('\n').map((l) => JSON.parse(l)).sort((a, b) => (b.id ?? 0) - (a.id ?? 0));
  assert.deepEqual(replies, [
    { jsonrpc: '2.0', id: 1, result: {} },
    { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } },
  ]);
});
