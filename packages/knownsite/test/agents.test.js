import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseIp, parseCidr, ipInRanges, verifyBotIp, BOTS } from '../src/agents.js';

test('IP ranges: IPv4 and IPv6 (compressed, full, embedded IPv4) without node:net', () => {
  const r = ['20.171.206.0/24', '2a03:2880:f000::/36', '10.0.0.1'].map(parseCidr);
  const has = (ip) => ipInRanges(parseIp(ip), r);
  assert.equal(has('20.171.206.7'), true);
  assert.equal(has('20.171.207.7'), false);
  assert.equal(has('10.0.0.1'), true);
  assert.equal(has('10.0.0.2'), false);
  assert.equal(has('2a03:2880:f0ff:1::5'), true);
  assert.equal(has('2a03:2880:e000::5'), false);
  assert.equal(has('2a03:2880:f000:0000:0000:0000:0000:0001'), true);
  assert.equal(parseIp('::ffff:1.2.3.4').n, (0xffffn << 32n) | 0x01020304n);
  assert.equal(parseIp('::').n, 0n);
  for (const bad of ['1.2.3.256', '1.2.3', 'nope', '1::2::3', '12345::', '']) assert.equal(parseIp(bad), null, bad);
  assert.equal(parseCidr('1.2.3.0/33'), null);
  assert.equal(ipInRanges(parseIp('20.171.206.7'), [parseCidr('0.0.0.0/0')]), true);
  assert.equal(ipInRanges(parseIp('::1'), [parseCidr('0.0.0.0/0')]), false);
});

test('verifyBotIp: published ranges decide; no list or a failed fetch means "can\'t tell"', async () => {
  const bot = { ...BOTS.find((b) => b.name === 'GPTBot'), ips: 'https://ranges.test/gptbot.json' };
  const fetchImpl = async () => new Response(JSON.stringify({ prefixes: [{ ipv4Prefix: '20.171.206.0/24' }, { ipv6Prefix: '2600:1f28::/32' }] }));
  assert.equal(await verifyBotIp(bot, '20.171.206.9', fetchImpl), true);
  assert.equal(await verifyBotIp(bot, '2600:1f28::9', fetchImpl), true);
  assert.equal(await verifyBotIp(bot, '8.8.8.8', fetchImpl), false);
  assert.equal(await verifyBotIp(BOTS.find((b) => b.name === 'ClaudeBot'), '8.8.8.8', fetchImpl), null);
  const down = { ...bot, ips: 'https://ranges.test/down.json' };
  assert.equal(await verifyBotIp(down, '20.171.206.9', async () => new Response('', { status: 500 })), null);
});
