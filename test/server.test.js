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

test('Spracheingabe: Sprachmodell wird gefunden, Aufnahme kommt an, Fehler sind verständlich', async () => {
  const http = require('node:http');
  let models = ['Qwen4', 'whisper-1'], seen = null;
  const ai = http.createServer((req, res) => {
    if (req.url === '/v1/models') return res.end(JSON.stringify({ data: models.map(id => ({ id })) }));
    const parts = []; req.on('data', c => parts.push(c));
    req.on('end', async () => {
      const f = await new Response(Buffer.concat(parts), { headers: { 'content-type': req.headers['content-type'] } }).formData();
      seen = { url: req.url, auth: req.headers.authorization, model: f.get('model'), lang: f.get('language'), prompt: f.get('prompt'), name: f.get('file').name, bytes: Buffer.from(await f.get('file').arrayBuffer()).toString() };
      res.end(JSON.stringify({ text: ' Ich öffne die Tür. ' }));
    });
  });
  await new Promise(r => ai.listen(0, '127.0.0.1', r));
  const u = await user('sprecher');
  const setup = llm => u.call('PUT', '/api/settings', { llm: Object.assign({ mode: 'own', baseUrl: `http://127.0.0.1:${ai.address().port}/v1`, model: 'Qwen4' }, llm) });
  const say = async (type, body, q) => { const r = await fetch(base + '/api/llm/transcribe?' + (q || ''), { method: 'POST', headers: { cookie: u.cookie, 'X-Splitterwelten': '1', 'Content-Type': type }, body }); return { status: r.status, body: await r.json() }; };
  // interne Adressen sind normalen Nutzern verboten, auch für Ton
  await setup({ apiKey: 'k1' });
  assert.equal((await say('audio/webm', 'ton')).body.error, 'private_host');
  const DB = new (require('node:sqlite').DatabaseSync)(path.join(dir, 'splitterwelten.db'));
  DB.prepare('UPDATE users SET is_admin = 1 WHERE id = ?').run(u.id); DB.close();

  assert.deepEqual((await say('audio/webm;codecs=opus', 'ton', 'lang=de&names=Hammerklau')).body, { text: 'Ich öffne die Tür.' });
  assert.deepEqual(seen, { url: '/v1/audio/transcriptions', auth: 'Bearer k1', model: 'whisper-1', lang: 'de', prompt: 'Hammerklau', name: 'aufnahme.webm', bytes: 'ton' });
  await setup({ roles: { speech: 'eigenes-stt' } });
  await say('audio/wav', 'ton'); assert.equal(seen.model, 'eigenes-stt');
  assert.equal((await say('text/html', 'x')).body.error, 'bad_audio');
  assert.equal((await say('audio/wav', '')).body.error, 'bad_audio');
  models = ['Qwen4']; await setup({ apiKey: 'k2', roles: {} });
  assert.equal((await say('audio/wav', 'ton')).body.error, 'no_speech_model');
  ai.closeAllConnections(); ai.close();
});

test('HTTP und HTTPS auf demselben Port: Anmeldung, große Daten und Live-Verbindung', async () => {
  const https = require('node:https');
  const ca = fs.readFileSync(path.join(dir, 'tls', 'cert.pem')), port = server.address().port;
  const tls = (method, url, headers, body, live) => new Promise((ok, bad) => {
    const r = https.request({ host: '127.0.0.1', port, ca, method, path: url, headers: Object.assign({ 'X-Splitterwelten': '1' }, headers) }, res => {
      if (live) return res.once('data', d => { ok({ status: res.statusCode, text: String(d) }); r.destroy(); });
      let text = ''; res.setEncoding('utf8'); res.on('data', d => (text += d)); res.on('end', () => ok({ status: res.statusCode, headers: res.headers, text }));
    });
    r.on('error', bad); r.end(body);
  });
  assert.equal((await (await fetch(base + '/api/config')).json()).https, true);
  const u = await user('sicher');
  const login = await tls('POST', '/api/auth/login', { 'Content-Type': 'application/json' }, JSON.stringify({ username: 'sicher', password: 'geheim123' }));
  assert.equal(login.status, 200);
  // http:// und https:// teilen sich das Cookie, hinter einem HTTPS-Proxy bleibt es Secure
  assert.doesNotMatch(login.headers['set-cookie'][0], /Secure/);
  const proxied = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'X-Splitterwelten': '1', 'Content-Type': 'application/json', 'X-Forwarded-Proto': 'https' }, body: JSON.stringify({ username: 'sicher', password: 'geheim123' }) });
  assert.match(proxied.headers.get('set-cookie'), /Secure/);

  const cookie = login.headers['set-cookie'][0].split(';')[0], big = 'ä'.repeat(1500000);
  const made = await tls('POST', '/api/campaigns', { cookie, 'Content-Type': 'application/json' }, JSON.stringify({ title: 'T', system: 'coc', data: { character: { name: 'X' }, big } }));
  const id = JSON.parse(made.text).id;
  assert.ok((await tls('GET', '/api/campaigns/' + id, { cookie })).text.includes(big));
  const viaHttp = await u.call('POST', '/api/campaigns', { title: 'H', system: 'coc', data: { character: { name: 'Y' }, big } });
  assert.equal(viaHttp.status, made.status);
  assert.equal((await tls('GET', `/api/campaigns/${id}/events`, { cookie }, undefined, true)).status, 200);
});
