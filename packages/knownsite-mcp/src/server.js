// A minimal MCP server over stdio: newline-delimited JSON-RPC 2.0, with only the tools capability.
// Nothing but protocol messages may go to stdout; logs go to stderr.
import readline from 'node:readline';
import { TOOLS, UserError } from './tools.js';

export const PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];

export const INSTRUCTIONS = 'Knownsite compares software tools on facts from each company\'s own pages: every fact has the verbatim quote '
  + 'and page it came from and the date it was checked. "Not shown" means the company doesn\'t say; never fill it in. '
  + 'Start with search_tools to find tool keys. When you repeat a fact, cite the company\'s page, and say when a fact is marked stale.';

const ok = (id, result) => ({ jsonrpc: '2.0', id, result });
const fail = (id, code, message) => ({ jsonrpc: '2.0', id, error: { code, message } });

/** Handles one JSON-RPC message; returns the reply, or null for notifications. */
export async function handle(msg, { client, info, tools = TOOLS, log = () => {} }) {
  if (!msg || typeof msg !== 'object' || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') {
    return fail(msg?.id ?? null, -32600, 'Invalid request');
  }
  const { id, method, params = {} } = msg;
  const notification = id === undefined;
  if (notification) return null; // notifications/initialized, cancelled: nothing to do

  switch (method) {
    case 'initialize': {
      const asked = params.protocolVersion;
      return ok(id, {
        protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
        capabilities: { tools: {} },
        serverInfo: info,
        instructions: INSTRUCTIONS,
      });
    }
    case 'ping':
      return ok(id, {});
    case 'tools/list':
      return ok(id, { tools: tools.map(({ run, ...def }) => def) });
    case 'tools/call': {
      const tool = tools.find((t) => t.name === params.name);
      if (!tool) return fail(id, -32602, `Unknown tool: ${params.name}`);
      try {
        const text = await tool.run(client, params.arguments ?? {});
        return ok(id, { content: [{ type: 'text', text }] });
      } catch (err) {
        if (!(err instanceof UserError)) log(`${tool.name}: ${err.stack || err}`);
        return ok(id, { content: [{ type: 'text', text: err.message }], isError: true });
      }
    }
    default:
      return fail(id, -32601, `Method not found: ${method}`);
  }
}

/** Reads messages from input and writes replies to output until input closes. */
export function serve({ input = process.stdin, output = process.stdout, log = (s) => process.stderr.write(`${s}\n`), ...opts }) {
  const send = (m) => output.write(`${JSON.stringify(m)}\n`);
  const rl = readline.createInterface({ input, crlfDelay: Infinity });
  const pending = new Set();
  rl.on('line', (line) => {
    if (!line.trim()) return;
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      send(fail(null, -32700, 'Parse error'));
      return;
    }
    const p = handle(msg, { ...opts, log }).then((reply) => reply && send(reply));
    pending.add(p);
    p.finally(() => pending.delete(p));
  });
  return new Promise((resolve) => rl.on('close', () => Promise.allSettled([...pending]).then(() => resolve())));
}
