'use strict';
/* Server: Robustheit gegen kaputte Anfragen, Gruppen (Rauswurf, Sperre je Gerät, Chat) */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const net = require('node:net');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sw-test-'));
Object.assign(process.env, { DATA_DIR: dir, PORT: '0', HOST: '127.0.0.1', UPDATE_CHECK: 'false', REGISTRATION: 'open' });
const server = require('../server/server.js');
let base;
test.before(async () => { if (!server.listening) await new Promise(r => server.once('listening', r)); base = 'http://127.0.0.1:' + server.address().port; });
test.after(() => { server.closeAllConnections(); server.close(); setTimeout(() => process.exit(), 200).unref(); });

const raw = (line, extra) => new Promise((ok, bad) => {
  const s = net.connect(server.address().port, '127.0.0.1', () => s.write(`${line} HTTP/1.1\r\nHost: x\r\nConnection: close\r\n${extra || ''}\r\n`));
  let b = ''; s.on('data', d => (b += d)); s.on('end', () => ok(+b.split(' ')[1])); s.on('error', bad);
});
async function user(name) {
  const r = await fetch(base + '/api/auth/register', { method: 'POST', headers: { 'X-Splitterwelten': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ username: name, password: 'geheim123' }) });
  const cookie = r.headers.get('set-cookie').split(';')[0]; const id = (await r.json()).user.id;
  const call = async (method, url, body) => { const x = await fetch(base + url, { method, headers: { cookie, 'X-Splitterwelten': '1', 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); return { status: x.status, body: await x.json() }; };
  return { id, cookie, call };
}

test('Kaputte Adressen und Cookies beenden den Server nicht', async () => {
  assert.equal(await raw('GET /%'), 400);
  assert.equal(await raw('GET //'), 400);
  assert.equal(await raw('GET /%00.js'), 400);
  assert.equal(await raw('GET /api/campaigns/%'), 400);
  assert.equal(await raw('GET /api/campaigns', 'Cookie: fremd=%\r\n'), 401);
  assert.equal((await fetch(base + '/api/config')).status, 200);
});

test('Gruppe: Sperre je Gerät, Rauswurf trennt die Verbindung, Chat bleibt je Kampagne erhalten', async () => {
  const a = await user('leitung'), b = await user('gast');
  const mk = async () => (await a.call('POST', '/api/campaigns', { title: 'T', system: 'coc', data: { character: { name: 'X' } } })).body.id;
  const id = await mk(), other = await mk();
  const tok = (await a.call('POST', `/api/campaigns/${id}/invite`, {})).body.token;
  assert.equal((await b.call('POST', '/api/join/' + tok, {})).status, 200);

  const lock = (u, body) => u.call('POST', `/api/campaigns/${id}/lock`, body).then(r => r.body.ok);
  assert.equal(await lock(a, { device: 'eins' }), true);
  assert.equal(await lock(a, { device: 'eins' }), true);
  assert.equal(await lock(a, { device: 'zwei' }), false);
  assert.equal(await lock(b, { device: 'drei' }), false);
  await lock(a, { device: 'eins', release: true });
  assert.equal(await lock(b, { device: 'drei' }), true);

  await a.call('POST', `/api/campaigns/${other}/chat`, { text: 'alt' });
  const DB = new (require('node:sqlite').DatabaseSync)(path.join(dir, 'splitterwelten.db'));
  DB.prepare("UPDATE sqlite_sequence SET seq = seq + 1000 WHERE name = 'campaign_chat'").run(); DB.close();
  await a.call('POST', `/api/campaigns/${other}/chat`, { text: 'neu' });
  assert.deepEqual((await a.call('GET', `/api/campaigns/${other}/chat`)).body.messages.map(m => m.text), ['alt', 'neu']);

  const ev = await fetch(`${base}/api/campaigns/${id}/events`, { headers: { cookie: b.cookie } });
  const text = ev.text(); // endet erst, wenn der Server die Verbindung schließt
  assert.equal((await a.call('DELETE', `/api/campaigns/${id}/members/${b.id}`, {})).status, 200);
  assert.match(await text, /event: removed/);
  assert.equal(await lock(a, { device: 'eins' }), true); // Sperre des Entfernten ist frei
  assert.equal((await b.call('GET', `/api/campaigns/${id}`)).status, 404);
});
