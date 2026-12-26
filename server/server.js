'use strict';
/* Splitterwelten – Server
 * Konten & Sitzungen, Kampagnen-Speicher, KI-Proxy (OpenAI-kompatibel), statische Dateien.
 * Keine externen Abhängigkeiten: Node ≥ 22.13.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const dns = require('node:dns').promises;
const net = require('node:net');
const D = require('./db.js');
const Https = require('./https.js');
const APP_VERSION = require('../package.json').version;

const PORT = +(process.env.PORT || 8080);
const HOST = process.env.HOST || '0.0.0.0';
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data'));
const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');
const SESSION_DAYS = +(process.env.SESSION_DAYS || 60);
const INVITE_CODE = process.env.INVITE_CODE || '';
// open | invite | closed   (Standard: invite, wenn ein Code gesetzt ist, sonst open)
const REGISTRATION = (process.env.REGISTRATION || (INVITE_CODE ? 'invite' : 'open')).toLowerCase();
const COOKIE_SECURE = process.env.COOKIE_SECURE; // 'true' | 'false' | unset (automatisch)
const ALLOW_PRIVATE_HOSTS = process.env.ALLOW_PRIVATE_HOSTS === 'true';
const TRUST_PROXY = process.env.TRUST_PROXY !== 'false';
const MAX_BODY = 8 * 1024 * 1024;
const COOKIE = 'sw_sess';

const db = D.open(DATA_DIR);
const SECRET = D.loadSecret(DATA_DIR);

// ---------------------------------------------------------------- Hilfsfunktionen
const now = () => Date.now();
const sha256 = s => crypto.createHash('sha256').update(s).digest('hex');

function send(res, status, obj, headers) {
  const body = obj === undefined ? '' : JSON.stringify(obj);
  res.writeHead(status, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, headers || {}));
  res.end(body);
}
const fail = (res, status, code, extra) => send(res, status, Object.assign({ error: code }, extra || {}));

function readBody(req, raw) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > MAX_BODY) { reject(Object.assign(new Error('too_large'), { status: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => {
      if (raw) return resolve(Buffer.concat(chunks));
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(Object.assign(new Error('bad_json'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}

function parseCookies(req) {
  const out = {};
  for (const part of (req.headers.cookie || '').split(';')) {
    const i = part.indexOf('='); if (i < 0) continue;
    const v = part.slice(i + 1).trim();
    try { out[part.slice(0, i).trim()] = decodeURIComponent(v); } catch (e) { out[part.slice(0, i).trim()] = v; } // fremde Cookies dürfen kaputt sein
  }
  return out;
}

function clientIp(req) {
  if (TRUST_PROXY) {
    const cf = req.headers['cf-connecting-ip'];
    if (cf) return String(cf);
    const xf = req.headers['x-forwarded-for'];
    if (xf) return String(xf).split(',')[0].trim();
  }
  return req.socket.remoteAddress || '?';
}

function isHttps(req) {
  if (COOKIE_SECURE === 'true') return true;
  if (COOKIE_SECURE === 'false') return false;
  // Nur hinter einem HTTPS-Proxy: Beim eingebauten HTTPS teilen sich http:// und https:// dieselbe Adresse,
  // ein Secure-Cookie würde dort die Anmeldung über http:// blockieren.
  return TRUST_PROXY && String(req.headers['x-forwarded-proto'] || '').includes('https');
}

function sessionCookie(req, token, maxAge) {
  const parts = [`${COOKIE}=${token}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${maxAge}`];
  if (isHttps(req)) parts.push('Secure');
  return parts.join('; ');
}

// ---------------------------------------------------------------- Ratenbegrenzung (Login/Registrierung)
const attempts = new Map();
function limited(key, max, windowMs) {
  const t = now();
  const list = (attempts.get(key) || []).filter(x => t - x < windowMs);
  attempts.set(key, list);
  return list.length >= max;
}
function noteAttempt(key) { const l = attempts.get(key) || []; l.push(now()); attempts.set(key, l); }
setInterval(() => { const t = now(); for (const [k, l] of attempts) if (!l.some(x => t - x < 3600e3)) attempts.delete(k); }, 600e3).unref();

// ---------------------------------------------------------------- Sitzungen
// Zuletzt aktiv: bei jeder angemeldeten Anfrage (höchstens einmal pro Minute) – Sitzungen laufen lange, die reine Anmeldezeit sagt wenig
try { db.exec('ALTER TABLE users ADD COLUMN last_seen INTEGER'); } catch (e) { /* Spalte gibt es schon */ }
const qSeen = db.prepare('UPDATE users SET last_seen = ? WHERE id = ?');
const seenAt = new Map();
function noteSeen(id) { const t = now(); if (t - (seenAt.get(id) || 0) < 60e3) return; seenAt.set(id, t); try { qSeen.run(t, id); } catch (e) { /* egal */ } }
const qUserBySession = db.prepare(`SELECT u.id, u.username, u.is_admin, s.token_hash FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ?`);
function currentUser(req) {
  const tok = parseCookies(req)[COOKIE];
  if (!tok || tok.length < 20) return null;
  const row = qUserBySession.get(sha256(tok), now());
  if (row) noteSeen(row.id);
  return row ? { id: row.id, username: row.username, isAdmin: !!row.is_admin, tokenHash: row.token_hash } : null;
}
function createSession(req, res, userId) {
  const tok = crypto.randomBytes(32).toString('base64url');
  const maxAge = SESSION_DAYS * 86400;
  db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at, user_agent) VALUES (?,?,?,?,?)')
    .run(sha256(tok), userId, now(), now() + maxAge * 1000, String(req.headers['user-agent'] || '').slice(0, 200));
  res.setHeader('Set-Cookie', sessionCookie(req, tok, maxAge));
}
setInterval(() => db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now()), 3600e3).unref();

// ---------------------------------------------------------------- Einstellungen
function serverSetting(key) {
  const r = db.prepare('SELECT value FROM server_settings WHERE key = ?').get(key);
  return r ? JSON.parse(r.value) : null;
}
function setServerSetting(key, val) {
  db.prepare('INSERT INTO server_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, JSON.stringify(val));
}

/** Einmalige Umstellung bestehender Nutzer auf die neuen Standardwerte (Sven, 1.26.0) */
function migrateDefaults126() {
  if (serverSetting('mig_1_26')) return;
  for (const u of db.prepare('SELECT id, settings FROM users').all()) {
    let s = {}; try { s = JSON.parse(u.settings || '{}'); } catch (e) { s = {}; }
    s.ui = Object.assign({}, s.ui || {}, { wording: true, proofread: true });
    s.llm = Object.assign({}, s.llm || {}, { reasoning: '' });
    db.prepare('UPDATE users SET settings = ? WHERE id = ?').run(JSON.stringify(s), u.id);
  }
  setServerSetting('mig_1_26', true);
}
migrateDefaults126();
/** 1.26.5: max. Antwortlänge folgt der Server-Vorgabe; wer noch den alten Standard 1200 hat, wird auf "Standard" (0) gestellt */
function migrateMaxTokens1265() {
  if (serverSetting('mig_1_26_5')) return;
  for (const u of db.prepare('SELECT id, settings FROM users').all()) {
    let s = {}; try { s = JSON.parse(u.settings || '{}'); } catch (e) { s = {}; }
    if (!s.llm || s.llm.maxTokens === undefined || s.llm.maxTokens === 1200) {
      s.llm = Object.assign({}, s.llm || {}, { maxTokens: 0 });
      db.prepare('UPDATE users SET settings = ? WHERE id = ?').run(JSON.stringify(s), u.id);
    }
  }
  setServerSetting('mig_1_26_5', true);
}
migrateMaxTokens1265();
const MAXTOK_DEFAULT = 4000;
const clampTok = v => Math.max(100, Math.min(16000, v | 0));
/** KI-Rollen: Logik (Spielleitung, Regeln), Geschichte (Welt, Handlung, Chronik), Formulierung (Text neu schreiben), Korrekturlesen */
const LLM_ROLES = ['logic', 'story', 'wording', 'proof'];
/** Wählbare Modelle: dazu die Spracheingabe (kein Chat-Modell, leer = automatisch gesucht) */
const MODEL_KEYS = LLM_ROLES.concat('speech');
function cleanRoles(r) {
  const o = {};
  if (r && typeof r === 'object') for (const k of MODEL_KEYS) if (typeof r[k] === 'string' && r[k].trim()) o[k] = r[k].trim().slice(0, 200);
  return o;
}
/** Serverweite Standard-KI: in der Oberfläche gesetzt (Admin) oder über Umgebungsvariablen */
function serverLlm() {
  const s = serverSetting('llm') || {};
  const baseUrl = s.baseUrl || process.env.LLM_BASE_URL || '';
  const keyEnc = s.apiKeyEnc;
  const apiKey = keyEnc ? D.decrypt(SECRET, keyEnc) : (process.env.LLM_API_KEY || '');
  return {
    baseUrl,
    apiKey,
    model: s.model || process.env.LLM_MODEL || '',
    reasoning: ['', 'none', 'low', 'medium', 'high'].includes(s.reasoning) ? s.reasoning : (['none', 'low', 'medium', 'high'].includes(process.env.LLM_REASONING) ? process.env.LLM_REASONING : ''),
    maxTokens: s.maxTokens ? clampTok(s.maxTokens) : (+process.env.LLM_MAX_TOKENS ? clampTok(+process.env.LLM_MAX_TOKENS) : MAXTOK_DEFAULT),
    roles: Object.assign(cleanRoles({ logic: process.env.LLM_MODEL_LOGIC, story: process.env.LLM_MODEL_STORY, wording: process.env.LLM_MODEL_WORDING, proof: process.env.LLM_MODEL_PROOF, speech: process.env.LLM_MODEL_SPEECH }), cleanRoles(s.roles)),
    extraHeaders: s.extraHeaders || {},
    shared: s.shared !== undefined ? !!s.shared : process.env.LLM_SHARED !== 'false',
    hasKey: !!apiKey,
  };
}

const DEFAULT_SETTINGS = {
  llm: { mode: 'server', baseUrl: '', model: '', roles: {}, temperature: 0.85, maxTokens: 0, reasoning: '', stream: true, extraHeaders: {} },
  ui: { lang: 'de', narrLang: 'de', autoRoll: false, dice3d: true, wording: true, proofread: true, narrate: 'write', fontSize: 17 },
};
function userSettings(userId) {
  const r = db.prepare('SELECT settings, api_key_enc FROM users WHERE id = ?').get(userId);
  const s = JSON.parse(r.settings || '{}');
  return {
    llm: Object.assign({}, DEFAULT_SETTINGS.llm, s.llm || {}),
    ui: Object.assign({}, DEFAULT_SETTINGS.ui, s.ui || {}),
    _keyEnc: r.api_key_enc,
  };
}

/** Welche KI-Verbindung gilt für diesen Nutzer? */
function effectiveLlm(user, role) {
  const s = userSettings(user.id);
  const srv = serverLlm();
  const mine = (s.llm.roles || {})[role] || '';
  if (s.llm.mode === 'own') {
    const own = s.llm.maxTokens ? s.llm : Object.assign({}, s.llm, { maxTokens: MAXTOK_DEFAULT });
    return { source: 'own', baseUrl: s.llm.baseUrl, apiKey: D.decrypt(SECRET, s._keyEnc) || '', model: mine || s.llm.model, extraHeaders: s.llm.extraHeaders || {}, settings: own };
  }
  if (!srv.baseUrl || (!srv.shared && !user.isAdmin)) return { source: 'none', settings: s.llm };
  // eigene Rollenwahl > Server-Vorgabe für die Rolle > eigenes Hauptmodell > Server-Hauptmodell
  // Nachdenken: eigene Wahl, sonst ("Standard") die Vorgabe des Servers
  // Max. Antwortlänge: eigener Wert, sonst (0 = "Standard") die Vorgabe des Servers
  const settings = Object.assign({}, s.llm, { reasoning: s.llm.reasoning || srv.reasoning, maxTokens: s.llm.maxTokens ? clampTok(s.llm.maxTokens) : srv.maxTokens });
  return { source: 'server', baseUrl: srv.baseUrl, apiKey: srv.apiKey, model: mine || srv.roles[role] || s.llm.model || srv.model, extraHeaders: srv.extraHeaders, settings, trusted: true };
}

// ---------------------------------------------------------------- SSRF-Schutz für eigene KI-Adressen
function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
  }
  const l = ip.toLowerCase();
  if (l.startsWith('::ffff:')) return isPrivateIp(l.slice(7));
  return l === '::1' || l === '::' || l.startsWith('fc') || l.startsWith('fd') || l.startsWith('fe80');
}

async function checkTarget(baseUrl, user, trusted) {
  let u;
  try { u = new URL(baseUrl); } catch { return 'bad_url'; }
  if (!/^https?:$/.test(u.protocol)) return 'bad_url';
  if (trusted || user.isAdmin || ALLOW_PRIVATE_HOSTS) return null;
  try {
    const addrs = await dns.lookup(u.hostname, { all: true });
    if (addrs.some(a => isPrivateIp(a.address))) return 'private_host';
  } catch { return 'dns_failed'; }
  return null;
}

function llmUrl(base, p) { return base.replace(/\/+$/, '') + p; }

function llmHeaders(cfg) {
  const h = { 'Content-Type': 'application/json' };
  if (cfg.apiKey) h.Authorization = 'Bearer ' + cfg.apiKey;
  for (const [k, v] of Object.entries(cfg.extraHeaders || {})) {
    if (/^[A-Za-z0-9-]{1,64}$/.test(k) && typeof v === 'string' && !/[\r\n]/.test(v)) h[k] = v;
  }
  // OpenRouter freut sich über eine Kennung
  if (/openrouter\.ai/.test(cfg.baseUrl)) { h['X-Title'] = 'Splitterwelten'; }
  return h;
}

// ---------------------------------------------------------------- Routen
const routes = [];
function route(method, pattern, opts, handler) {
  const keys = [];
  const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '$');
  routes.push({ method, re, keys, auth: opts.auth !== false, admin: !!opts.admin, raw: !!opts.raw, handler });
}

const USERNAME_RE = /^[A-Za-z0-9_.-]{3,32}$/;

// Update-Hinweis: neueste Version aus den GitHub-Releases (alle 6 h, abschaltbar mit UPDATE_CHECK=false)
const UPDATE_REPO = process.env.UPDATE_REPO || 'Schnubbirunkel/Splitterwelten';
let latestCache = { t: 0, version: null };
async function latestVersion() {
  if (process.env.UPDATE_CHECK === 'false') return null;
  if (Date.now() - latestCache.t < 6 * 3600e3) return latestCache.version;
  latestCache.t = Date.now();
  try {
    const r = await fetch(`https://api.github.com/repos/${UPDATE_REPO}/releases/latest`, { headers: { 'User-Agent': 'Splitterwelten', Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(8000) });
    if (r.ok) { const j = await r.json(); latestCache.version = String(j.tag_name || '').replace(/^v/, '') || null; }
  } catch (e) { /* offline – kein Hinweis */ }
  return latestCache.version;
}
function newerThan(a, b) {
  const pa = String(a || '').split('.').map(n => +n || 0), pb = String(b || '').split('.').map(n => +n || 0);
  for (let i = 0; i < 3; i++) if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0);
  return false;
}

route('GET', '/api/version', {}, async (req, res) => {
  const latest = await latestVersion();
  send(res, 200, { version: APP_VERSION, latest, updateAvailable: !!latest && newerThan(latest, APP_VERSION), repo: UPDATE_REPO });
});

route('GET', '/api/config', { auth: false }, (req, res) => {
  const userCount = db.prepare('SELECT COUNT(*) n FROM users').get().n;
  send(res, 200, { registration: userCount === 0 ? 'open' : REGISTRATION, firstUser: userCount === 0, version: APP_VERSION, https: httpsOn });
});

route('POST', '/api/auth/register', { auth: false }, async (req, res, body) => {
  const ip = clientIp(req);
  if (limited('reg:' + ip, 5, 3600e3)) return fail(res, 429, 'rate_limited');
  const userCount = db.prepare('SELECT COUNT(*) n FROM users').get().n;
  const first = userCount === 0;
  if (!first) {
    if (REGISTRATION === 'closed') return fail(res, 403, 'registration_closed');
    if (REGISTRATION === 'invite') {
      const code = String(body.invite || '');
      // Ein gültiger Einladungslink zu einer Kampagne reicht ebenfalls zum Registrieren
      const campaignInvite = code.length >= 12 && !!db.prepare('SELECT 1 FROM campaign_invites WHERE token = ?').get(code);
      const ok = campaignInvite || (INVITE_CODE && crypto.timingSafeEqual(Buffer.from(sha256(code)), Buffer.from(sha256(INVITE_CODE))));
      if (!ok) { noteAttempt('reg:' + ip); return fail(res, 403, 'bad_invite'); }
    }
  }
  const username = String(body.username || '').trim();
  const password = String(body.password || '');
  if (!USERNAME_RE.test(username)) return fail(res, 400, 'bad_username');
  if (password.length < 8 || password.length > 200) return fail(res, 400, 'weak_password');
  if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) return fail(res, 409, 'username_taken');
  noteAttempt('reg:' + ip);
  const r = db.prepare('INSERT INTO users (username, pw_hash, is_admin, created_at) VALUES (?,?,?,?)').run(username, D.hashPassword(password), first ? 1 : 0, now());
  createSession(req, res, Number(r.lastInsertRowid));
  send(res, 201, { user: { id: Number(r.lastInsertRowid), username, isAdmin: first } });
});

route('POST', '/api/auth/login', { auth: false }, async (req, res, body) => {
  const ip = clientIp(req);
  const username = String(body.username || '').trim();
  const kIp = 'login:' + ip, kUser = 'login-u:' + username.toLowerCase();
  if (limited(kIp, 10, 15 * 60e3) || limited(kUser, 8, 15 * 60e3)) return fail(res, 429, 'rate_limited');
  const u = db.prepare('SELECT id, username, pw_hash, is_admin FROM users WHERE username = ?').get(username);
  // Auch bei unbekanntem Namen hashen, damit die Antwortzeit nichts verrät
  const ok = u ? D.verifyPassword(String(body.password || ''), u.pw_hash) : (D.verifyPassword('x', 'scrypt$16384$8$1$AAAA$AAAA'), false);
  if (!ok) { noteAttempt(kIp); noteAttempt(kUser); return fail(res, 401, 'bad_credentials'); }
  attempts.delete(kUser);
  createSession(req, res, u.id);
  send(res, 200, { user: { id: u.id, username: u.username, isAdmin: !!u.is_admin } });
});

route('POST', '/api/auth/logout', { auth: false }, (req, res) => {
  const u = currentUser(req);
  if (u) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(u.tokenHash);
  res.setHeader('Set-Cookie', sessionCookie(req, '', 0));
  send(res, 200, { ok: true });
});

route('POST', '/api/auth/logout-all', {}, (req, res, body, user) => {
  db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(user.id, user.tokenHash);
  send(res, 200, { ok: true });
});

route('GET', '/api/auth/me', { auth: false }, (req, res) => {
  const u = currentUser(req);
  if (!u) return send(res, 200, { user: null });
  const srv = serverLlm();
  send(res, 200, {
    user: { id: u.id, username: u.username, isAdmin: u.isAdmin },
    serverLlm: { available: !!srv.baseUrl && (srv.shared || u.isAdmin), model: srv.model, roles: srv.roles, reasoning: srv.reasoning, maxTokens: srv.maxTokens },
  });
});

route('POST', '/api/auth/password', {}, (req, res, body, user) => {
  const row = db.prepare('SELECT pw_hash FROM users WHERE id = ?').get(user.id);
  if (!D.verifyPassword(String(body.current || ''), row.pw_hash)) return fail(res, 401, 'bad_credentials');
  const pw = String(body.password || '');
  if (pw.length < 8 || pw.length > 200) return fail(res, 400, 'weak_password');
  db.prepare('UPDATE users SET pw_hash = ? WHERE id = ?').run(D.hashPassword(pw), user.id);
  db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(user.id, user.tokenHash);
  send(res, 200, { ok: true });
});

route('DELETE', '/api/auth/account', {}, (req, res, body, user) => {
  const row = db.prepare('SELECT pw_hash FROM users WHERE id = ?').get(user.id);
  if (!D.verifyPassword(String(body.password || ''), row.pw_hash)) return fail(res, 401, 'bad_credentials');
  if (user.isAdmin && db.prepare('SELECT COUNT(*) n FROM users WHERE is_admin = 1').get().n <= 1 &&
      db.prepare('SELECT COUNT(*) n FROM users').get().n > 1) return fail(res, 400, 'last_admin');
  const tell = beforeUserDelete(user.id);
  db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
  tell();
  res.setHeader('Set-Cookie', sessionCookie(req, '', 0));
  send(res, 200, { ok: true });
});

// ----- Einstellungen
route('GET', '/api/settings', {}, (req, res, body, user) => {
  const s = userSettings(user.id);
  const srv = serverLlm();
  const out = { llm: Object.assign({}, s.llm, { hasKey: !!s._keyEnc }), ui: s.ui };
  if (user.isAdmin) {
    const ss = serverSetting('llm') || {};
    out.server = { baseUrl: srv.baseUrl, model: srv.model, reasoning: srv.reasoning, maxTokens: srv.maxTokens, roles: cleanRoles((serverSetting('llm') || {}).roles), envRoles: cleanRoles({ logic: process.env.LLM_MODEL_LOGIC, story: process.env.LLM_MODEL_STORY, wording: process.env.LLM_MODEL_WORDING, proof: process.env.LLM_MODEL_PROOF, speech: process.env.LLM_MODEL_SPEECH }), hasKey: srv.hasKey, shared: srv.shared, extraHeaders: srv.extraHeaders, fromEnv: !ss.baseUrl && !!process.env.LLM_BASE_URL };
  }
  const snd = serverSetting('sound') || {};
  out.sound = { youtube: !!(snd.youtubeKeyEnc || process.env.YOUTUBE_API_KEY) };
  if (user.isAdmin) out.sound.youtubeKeyFromEnv = !!process.env.YOUTUBE_API_KEY;
  send(res, 200, out);
});

function cleanLlm(inp, base) {
  const o = Object.assign({}, base);
  if (inp.mode === 'own' || inp.mode === 'server') o.mode = inp.mode;
  if (typeof inp.baseUrl === 'string') o.baseUrl = inp.baseUrl.trim().slice(0, 300);
  if (typeof inp.model === 'string') o.model = inp.model.trim().slice(0, 200);
  if (inp.roles !== undefined) o.roles = cleanRoles(inp.roles);
  if (inp.temperature !== undefined) o.temperature = Math.max(0, Math.min(2, +inp.temperature || 0));
  if (inp.maxTokens !== undefined) o.maxTokens = (inp.maxTokens | 0) ? clampTok(inp.maxTokens) : 0;
  if (inp.stream !== undefined) o.stream = !!inp.stream;
  if (inp.reasoning !== undefined) o.reasoning = ['', 'none', 'low', 'medium', 'high'].includes(inp.reasoning) ? inp.reasoning : '';
  if (inp.extraHeaders && typeof inp.extraHeaders === 'object') {
    o.extraHeaders = {};
    for (const [k, v] of Object.entries(inp.extraHeaders).slice(0, 10)) if (typeof v === 'string') o.extraHeaders[String(k).slice(0, 64)] = v.slice(0, 500);
  }
  return o;
}

route('PUT', '/api/settings', {}, (req, res, body, user) => {
  const s = userSettings(user.id);
  const llm = body.llm ? cleanLlm(body.llm, s.llm) : s.llm;
  const ui = Object.assign({}, s.ui);
  if (body.ui) {
    if (['de', 'en'].includes(body.ui.lang)) ui.lang = body.ui.lang;
    if (['de', 'en'].includes(body.ui.narrLang)) ui.narrLang = body.ui.narrLang;
    if (body.ui.autoRoll !== undefined) ui.autoRoll = !!body.ui.autoRoll;
    if (body.ui.dice3d !== undefined) ui.dice3d = !!body.ui.dice3d;
    if (body.ui.proofread !== undefined) ui.proofread = !!body.ui.proofread;
    if (body.ui.wording !== undefined) ui.wording = !!body.ui.wording;
    if (body.ui.narrate !== undefined) ui.narrate = body.ui.narrate === 'rewrite' ? 'rewrite' : 'write';
    if (body.ui.fontSize !== undefined) ui.fontSize = Math.max(13, Math.min(24, body.ui.fontSize | 0));
  }
  db.prepare('UPDATE users SET settings = ? WHERE id = ?').run(JSON.stringify({ llm, ui }), user.id);
  if (body.llm && typeof body.llm.apiKey === 'string' && body.llm.apiKey.trim()) {
    db.prepare('UPDATE users SET api_key_enc = ? WHERE id = ?').run(D.encrypt(SECRET, body.llm.apiKey.trim()), user.id);
  }
  if (body.llm && body.llm.clearKey) db.prepare('UPDATE users SET api_key_enc = NULL WHERE id = ?').run(user.id);
  if (user.isAdmin && body.server) {
    const cur = serverSetting('llm') || {};
    const n = Object.assign({}, cur);
    if (typeof body.server.baseUrl === 'string') n.baseUrl = body.server.baseUrl.trim().slice(0, 300);
    if (typeof body.server.model === 'string') n.model = body.server.model.trim().slice(0, 200);
    if (body.server.roles !== undefined) n.roles = cleanRoles(body.server.roles);
    if (body.server.reasoning !== undefined) n.reasoning = ['', 'none', 'low', 'medium', 'high'].includes(body.server.reasoning) ? body.server.reasoning : '';
    if (body.server.maxTokens !== undefined) n.maxTokens = (body.server.maxTokens | 0) ? clampTok(body.server.maxTokens) : 0;
    if (body.server.shared !== undefined) n.shared = !!body.server.shared;
    if (body.server.extraHeaders && typeof body.server.extraHeaders === 'object') n.extraHeaders = cleanLlm({ extraHeaders: body.server.extraHeaders }, {}).extraHeaders;
    if (typeof body.server.apiKey === 'string' && body.server.apiKey.trim()) n.apiKeyEnc = D.encrypt(SECRET, body.server.apiKey.trim());
    if (body.server.clearKey) delete n.apiKeyEnc;
    setServerSetting('llm', n);
  }
  if (user.isAdmin && body.sound) {
    const n = Object.assign({}, serverSetting('sound') || {});
    if (typeof body.sound.youtubeKey === 'string' && body.sound.youtubeKey.trim()) n.youtubeKeyEnc = D.encrypt(SECRET, body.sound.youtubeKey.trim());
    if (body.sound.clearYoutubeKey) delete n.youtubeKeyEnc;
    setServerSetting('sound', n);
  }
  send(res, 200, { ok: true });
});

// ----- Kampagnen
const newId = () => crypto.randomBytes(9).toString('base64url');

const SYSTEMS = ['coc', 'dg', 'dsa', 'dnd', 'br', 'cp'];
const MAX_MEMBERS = 7;

/** Zugriff auf eine Kampagne: 'owner', 'member' oder null */
function campaignAccess(id, user) {
  const r = db.prepare('SELECT user_id FROM campaigns WHERE id = ?').get(id);
  if (!r) return null;
  if (r.user_id === user.id) return 'owner';
  return db.prepare('SELECT 1 FROM campaign_members WHERE campaign_id = ? AND user_id = ?').get(id, user.id) ? 'member' : null;
}
function campaignPeople(id) {
  const owner = db.prepare('SELECT u.id, u.username FROM campaigns c JOIN users u ON u.id = c.user_id WHERE c.id = ?').get(id);
  const members = db.prepare('SELECT u.id, u.username FROM campaign_members m JOIN users u ON u.id = m.user_id WHERE m.campaign_id = ? ORDER BY m.joined_at').all(id);
  return { owner: owner ? { id: owner.id, username: owner.username } : null, members: members.map(m => ({ id: m.id, username: m.username })) };
}

route('GET', '/api/campaigns', {}, (req, res, body, user) => {
  const rows = db.prepare(`SELECT c.id, c.title, c.system, c.version, c.created_at, c.updated_at, length(c.data) size, c.user_id, u.username owner, json_extract(c.data, '$.ended') ended, json_extract(c.data, '$.settings.mode') mode,
      (SELECT COUNT(*) FROM campaign_members m WHERE m.campaign_id = c.id) members
    FROM campaigns c JOIN users u ON u.id = c.user_id
    WHERE c.user_id = ? OR c.id IN (SELECT campaign_id FROM campaign_members WHERE user_id = ?)
    ORDER BY c.updated_at DESC`).all(user.id, user.id);
  send(res, 200, { campaigns: rows.map(r => ({ id: r.id, title: r.title, system: r.system, version: r.version, createdAt: r.created_at, updatedAt: r.updated_at, size: r.size, shared: r.user_id !== user.id, owner: r.owner, members: r.members, ended: !!r.ended, mode: r.mode === 'campaign' ? 'campaign' : 'oneshot' })) });
});

/** Figuren aus abgeschlossenen Geschichten (eigene Figur des Nutzers), um sie in eine neue Geschichte mitzunehmen */
route('GET', '/api/veterans', {}, (req, res, body, user) => {
  const rows = db.prepare(`SELECT c.id, c.title, c.system, c.updated_at, c.user_id, c.data FROM campaigns c
    WHERE (c.user_id = ? OR c.id IN (SELECT campaign_id FROM campaign_members WHERE user_id = ?)) AND json_extract(c.data, '$.ended')
    ORDER BY c.updated_at DESC LIMIT 60`).all(user.id, user.id);
  // schon in eine neue Geschichte mitgenommene Figuren nicht noch einmal anbieten
  const taken = new Set(db.prepare(`SELECT json_extract(data, '$.vetFrom') v FROM campaigns WHERE user_id = ? AND json_extract(data, '$.vetFrom') IS NOT NULL`).all(user.id).map(x => x.v));
  const out = [];
  for (const r of rows) {
    if (taken.has(r.id)) continue;
    let d; try { d = JSON.parse(r.data); } catch (e) { continue; }
    const ch = r.user_id === user.id ? d.character : d.players && d.players[String(user.id)] && d.players[String(user.id)].character;
    if (!ch || !ch.name || (ch.conditions || []).includes('dead')) continue; // Tote kommen nicht wieder
    const gms = (d.messages || []).filter(m => m.role === 'gm' && m.text);
    const last = gms.length ? String(gms[gms.length - 1].text).slice(-900) : '';
    out.push({ id: r.id, title: r.title, system: r.system, updatedAt: r.updated_at, character: ch,
      story: { title: r.title, chronicle: String(d.chronicle || '').slice(0, 2500), ending: String(d.ending || (d.chapter && d.chapter.ending) || d.campaignEnding || '').slice(0, 600),
        clues: (d.clues || []).slice(-12).map(x => String(x.text || '').slice(0, 200)), npcs: (d.npcs || []).slice(-12).map(n => n.name + (n.note ? ' (' + String(n.note).slice(0, 80) + ')' : '')), last } });
  }
  send(res, 200, { veterans: out });
});

route('POST', '/api/campaigns', {}, (req, res, body, user) => {
  if (!body.data || typeof body.data !== 'object') return fail(res, 400, 'bad_data');
  const count = db.prepare('SELECT COUNT(*) n FROM campaigns WHERE user_id = ?').get(user.id).n;
  if (count >= 200) return fail(res, 400, 'too_many_campaigns');
  const id = newId();
  const title = String(body.title || 'Unbenannt').slice(0, 120);
  const system = SYSTEMS.includes(body.system) ? body.system : 'coc';
  db.prepare('INSERT INTO campaigns (id, user_id, title, system, data, version, created_at, updated_at) VALUES (?,?,?,?,?,1,?,?)')
    .run(id, user.id, title, system, JSON.stringify(body.data), now(), now());
  send(res, 201, { id, version: 1 });
});

route('GET', '/api/campaigns/:id', {}, (req, res, body, user, p) => {
  const role = campaignAccess(p.id, user);
  if (!role) return fail(res, 404, 'not_found');
  const r = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(p.id);
  const people = campaignPeople(p.id);
  const inv = role === 'owner' ? db.prepare('SELECT token FROM campaign_invites WHERE campaign_id = ?').get(p.id) : null;
  send(res, 200, { id: r.id, title: r.title, system: r.system, version: r.version, updatedAt: r.updated_at, data: JSON.parse(r.data), role, owner: people.owner, members: people.members, invite: inv ? inv.token : null, online: online(p.id) });
});

route('PUT', '/api/campaigns/:id', {}, (req, res, body, user, p) => {
  if (!campaignAccess(p.id, user)) return fail(res, 404, 'not_found');
  const r = db.prepare('SELECT version FROM campaigns WHERE id = ?').get(p.id);
  if (!body.force && (body.version | 0) !== r.version) return fail(res, 409, 'version_conflict', { version: r.version });
  if (!body.data || typeof body.data !== 'object') return fail(res, 400, 'bad_data');
  const v = r.version + 1;
  db.prepare('UPDATE campaigns SET data = ?, title = COALESCE(?, title), version = ?, updated_at = ? WHERE id = ?')
    .run(JSON.stringify(body.data), body.title ? String(body.title).slice(0, 120) : null, v, now(), p.id);
  broadcast(p.id, 'update', { version: v, by: user.id });
  send(res, 200, { version: v });
});

route('DELETE', '/api/campaigns/:id', {}, (req, res, body, user, p) => {
  const role = campaignAccess(p.id, user);
  if (!role) return fail(res, 404, 'not_found');
  if (role === 'member') {
    // Mitspieler verlassen die Kampagne nur, sie wird nicht gelöscht
    db.prepare('DELETE FROM campaign_members WHERE campaign_id = ? AND user_id = ?').run(p.id, user.id);
    dropStreams(p.id, user.id);
    broadcast(p.id, 'members', campaignPeople(p.id));
    return send(res, 200, { ok: true, left: true });
  }
  db.prepare('DELETE FROM campaigns WHERE id = ? AND user_id = ?').run(p.id, user.id);
  broadcast(p.id, 'deleted', {});
  send(res, 200, { ok: true });
});

// ----- Mehrspieler: Einladungen, Live-Ereignisse, Sperre für den Spielleiter-Zug
route('POST', '/api/campaigns/:id/invite', {}, (req, res, body, user, p) => {
  if (campaignAccess(p.id, user) !== 'owner') return fail(res, 403, 'forbidden');
  let inv = db.prepare('SELECT token FROM campaign_invites WHERE campaign_id = ?').get(p.id);
  if (!inv || body.renew) {
    const token = crypto.randomBytes(12).toString('base64url');
    db.prepare('INSERT INTO campaign_invites (token, campaign_id, created_at) VALUES (?,?,?) ON CONFLICT(campaign_id) DO UPDATE SET token = excluded.token, created_at = excluded.created_at').run(token, p.id, now());
    inv = { token };
  }
  send(res, 200, { token: inv.token });
});
route('DELETE', '/api/campaigns/:id/invite', {}, (req, res, body, user, p) => {
  if (campaignAccess(p.id, user) !== 'owner') return fail(res, 403, 'forbidden');
  db.prepare('DELETE FROM campaign_invites WHERE campaign_id = ?').run(p.id);
  send(res, 200, { ok: true });
});
route('DELETE', '/api/campaigns/:id/members/:uid', {}, (req, res, body, user, p) => {
  if (campaignAccess(p.id, user) !== 'owner') return fail(res, 403, 'forbidden');
  db.prepare('DELETE FROM campaign_members WHERE campaign_id = ? AND user_id = ?').run(p.id, +p.uid);
  dropStreams(p.id, +p.uid, 'removed');
  broadcast(p.id, 'members', campaignPeople(p.id));
  send(res, 200, { ok: true });
});

function inviteInfo(token) {
  return db.prepare('SELECT c.id, c.title, c.system, c.user_id, u.username owner FROM campaign_invites i JOIN campaigns c ON c.id = i.campaign_id JOIN users u ON u.id = c.user_id WHERE i.token = ?').get(token);
}
route('GET', '/api/join/:token', {}, (req, res, body, user, p) => {
  const c = inviteInfo(p.token);
  if (!c) return fail(res, 404, 'invite_invalid');
  send(res, 200, { id: c.id, title: c.title, system: c.system, owner: c.owner, role: campaignAccess(c.id, user) });
});
route('POST', '/api/join/:token', {}, (req, res, body, user, p) => {
  const c = inviteInfo(p.token);
  if (!c) return fail(res, 404, 'invite_invalid');
  if (!campaignAccess(c.id, user)) {
    const n = db.prepare('SELECT COUNT(*) n FROM campaign_members WHERE campaign_id = ?').get(c.id).n;
    if (n >= MAX_MEMBERS) return fail(res, 400, 'party_full');
    db.prepare('INSERT OR IGNORE INTO campaign_members (campaign_id, user_id, joined_at) VALUES (?,?,?)').run(c.id, user.id, now());
    broadcast(c.id, 'members', campaignPeople(c.id));
  }
  send(res, 200, { id: c.id });
});

// Server-Sent Events je Kampagne
const streams = new Map(); // campaignId -> Set<{res, userId}>
function online(id) { return [...new Set([...(streams.get(id) || [])].map(s => s.userId))]; }
function broadcast(id, event, data, exceptUser) {
  const set = streams.get(id); if (!set) return;
  const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const s of set) if (s.userId !== exceptUser && !s.res.writableEnded) { try { s.res.write(msg); } catch (e) { /* geschlossen */ } }
}
/** Live-Verbindungen eines Nutzers beenden, der nicht mehr zur Kampagne gehört */
function dropStreams(id, userId, event) {
  const set = streams.get(id);
  for (const s of [...(set || [])]) if (s.userId === userId) { set.delete(s); try { if (event) s.res.write(`event: ${event}\ndata: {}\n\n`); s.res.end(); } catch (e) { /* geschlossen */ } }
  const l = turnLocks.get(id); if (l && l.userId === userId) turnLocks.delete(id);
}
/** Vor dem Löschen eines Kontos: Mitspieler informieren, danach (Rückgabe) die Gruppen aktualisieren */
function beforeUserDelete(userId) {
  const own = db.prepare('SELECT id FROM campaigns WHERE user_id = ?').all(userId).map(r => r.id);
  const joined = db.prepare('SELECT campaign_id id FROM campaign_members WHERE user_id = ?').all(userId).map(r => r.id);
  return () => {
    own.forEach(id => broadcast(id, 'deleted', {}));
    joined.forEach(id => { dropStreams(id, userId, 'removed'); broadcast(id, 'members', campaignPeople(id)); });
  };
}
route('GET', '/api/campaigns/:id/events', {}, (req, res, body, user, p) => {
  if (!campaignAccess(p.id, user)) return fail(res, 404, 'not_found');
  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no', Connection: 'keep-alive' });
  res.write('retry: 4000\n\n');
  const entry = { res, userId: user.id };
  if (!streams.has(p.id)) streams.set(p.id, new Set());
  streams.get(p.id).add(entry);
  broadcast(p.id, 'presence', { online: online(p.id) });
  const ping = setInterval(() => { try { res.write(': ping\n\n'); } catch (e) { /* */ } }, 25000);
  req.on('close', () => {
    clearInterval(ping);
    const set = streams.get(p.id); if (set) { set.delete(entry); if (!set.size) streams.delete(p.id); }
    broadcast(p.id, 'presence', { online: online(p.id) });
  });
});
// Live-Text der Erzählung an die anderen Spieler weiterreichen (wird nicht gespeichert)
route('POST', '/api/campaigns/:id/live', {}, (req, res, body, user, p) => {
  if (!campaignAccess(p.id, user)) return fail(res, 404, 'not_found');
  broadcast(p.id, 'stream', { by: user.id, text: String(body.text || '').slice(0, 20000), done: !!body.done }, user.id);
  send(res, 200, { ok: true });
});
// Gruppenchat zum Absprechen (geht nicht an die KI)
const chatRow = r => ({ id: r.id, by: r.user_id, name: r.name, text: r.text, t: r.created_at });
route('GET', '/api/campaigns/:id/chat', {}, (req, res, body, user, p) => {
  if (!campaignAccess(p.id, user)) return fail(res, 404, 'not_found');
  const rows = db.prepare('SELECT * FROM campaign_chat WHERE campaign_id = ? ORDER BY id DESC LIMIT 150').all(p.id).reverse();
  send(res, 200, { messages: rows.map(chatRow) });
});
const chatRate = new Map(); // userId -> [timestamps]
route('POST', '/api/campaigns/:id/chat', {}, (req, res, body, user, p) => {
  if (!campaignAccess(p.id, user)) return fail(res, 404, 'not_found');
  const text = String(body.text || '').replace(/\s+$/, '').slice(0, 1000);
  if (!text.trim()) return fail(res, 400, 'empty');
  const recent = (chatRate.get(user.id) || []).filter(x => x > now() - 10e3);
  if (recent.length >= 8) return fail(res, 429, 'too_fast');
  recent.push(now()); chatRate.set(user.id, recent);
  const name = String(body.name || user.username).slice(0, 60);
  const r = db.prepare('INSERT INTO campaign_chat (campaign_id, user_id, name, text, created_at) VALUES (?, ?, ?, ?, ?)').run(p.id, user.id, name, text, now());
  // je Kampagne die letzten 500 Nachrichten behalten (die ids zählen über alle Kampagnen hinweg)
  db.prepare('DELETE FROM campaign_chat WHERE campaign_id = ? AND id <= (SELECT id FROM campaign_chat WHERE campaign_id = ? ORDER BY id DESC LIMIT 1 OFFSET 500)').run(p.id, p.id);
  const msg = { id: Number(r.lastInsertRowid), by: user.id, name, text, t: now() };
  broadcast(p.id, 'chat', msg);
  send(res, 200, { message: msg });
});

// ----- Welt-Wiki: Gedächtnis der Welt-KI, auf dem Server je Kampagne
const WIKI_KINDS = ['world', 'place', 'person', 'faction', 'item', 'lore', 'thread', 'secret', 'timeline'];
const WIKI_MAX_PAGES = 300;
const wikiSlug = x => String(x || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
const wikiRow = r => ({ slug: r.slug, title: r.title, kind: r.kind, summary: r.summary, body: r.body, tags: r.tags ? r.tags.split('|').filter(Boolean) : [], secret: !!r.secret, updatedAt: r.updated_at });
route('GET', '/api/campaigns/:id/wiki', {}, (req, res, body, user, p) => {
  if (!campaignAccess(p.id, user)) return fail(res, 404, 'not_found');
  const rows = db.prepare('SELECT * FROM campaign_wiki WHERE campaign_id = ? ORDER BY kind, title COLLATE NOCASE').all(p.id);
  send(res, 200, { pages: rows.map(wikiRow) });
});
/** Seiten anlegen/ändern (zusammenführen) und entfernen: { pages: [...], remove: [slug], replace: bool } */
route('POST', '/api/campaigns/:id/wiki', {}, (req, res, body, user, p) => {
  if (!campaignAccess(p.id, user)) return fail(res, 404, 'not_found');
  const pages = Array.isArray(body.pages) ? body.pages.slice(0, 120) : [];
  const remove = Array.isArray(body.remove) ? body.remove.slice(0, 120).map(wikiSlug).filter(Boolean) : [];
  const t = now();
  let changed = 0;
  db.exec('BEGIN');
  try {
    if (body.replace) db.prepare('DELETE FROM campaign_wiki WHERE campaign_id = ?').run(p.id);
    const get = db.prepare('SELECT * FROM campaign_wiki WHERE campaign_id = ? AND slug = ?');
    const count = () => db.prepare('SELECT COUNT(*) n FROM campaign_wiki WHERE campaign_id = ?').get(p.id).n;
    const up = db.prepare(`INSERT INTO campaign_wiki (campaign_id, slug, title, kind, summary, body, tags, secret, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(campaign_id, slug) DO UPDATE SET title = excluded.title, kind = excluded.kind, summary = excluded.summary, body = excluded.body, tags = excluded.tags, secret = excluded.secret, updated_at = excluded.updated_at`);
    for (const x of pages) {
      if (!x || typeof x !== 'object') continue;
      const title = String(x.title || '').trim().slice(0, 120);
      const slug = wikiSlug(x.slug || title);
      if (!slug || !title && !x.slug) continue;
      const old = get.get(p.id, slug);
      if (!old && count() >= WIKI_MAX_PAGES) continue;
      const kind = WIKI_KINDS.includes(x.kind) ? x.kind : old ? old.kind : 'lore';
      const pick = (k, max) => (x[k] !== undefined && x[k] !== null ? String(x[k]).slice(0, max) : old ? old[k] : '');
      const tags = Array.isArray(x.tags) ? x.tags.map(v => String(v).replace(/\|/g, ' ').trim().slice(0, 60)).filter(Boolean).slice(0, 12).join('|') : old ? old.tags : '';
      const secret = x.secret !== undefined ? (x.secret ? 1 : 0) : old ? old.secret : 0;
      up.run(p.id, slug, title || old.title, kind, pick('summary', 400), pick('body', 6000), tags, secret, old ? old.created_at : t, t);
      changed++;
    }
    const del = db.prepare('DELETE FROM campaign_wiki WHERE campaign_id = ? AND slug = ?');
    for (const sl of remove) changed += Number(del.run(p.id, sl).changes);
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  if (changed) broadcast(p.id, 'wiki', { by: user.id, t });
  send(res, 200, { ok: true, changed });
});

// Nur ein Gerät darf gleichzeitig den Spielleiter-Zug ausführen
const turnLocks = new Map(); // campaignId -> { userId, until }
route('POST', '/api/campaigns/:id/lock', {}, (req, res, body, user, p) => {
  if (!campaignAccess(p.id, user)) return fail(res, 404, 'not_found');
  const l = turnLocks.get(p.id);
  // Derselbe Nutzer kann mit zwei Geräten/Tabs offen sein: die Sperre gehört dem Gerät
  const dev = String(body.device || '').slice(0, 40);
  const mine = !!l && l.userId === user.id && l.dev === dev;
  const free = !l || l.until < now() || mine;
  if (body.release) { if (mine) turnLocks.delete(p.id); return send(res, 200, { ok: true }); }
  if (!free) return send(res, 200, { ok: false, by: l.userId });
  turnLocks.set(p.id, { userId: user.id, dev, until: now() + 4 * 60e3 });
  send(res, 200, { ok: true });
});

// ----- Admin
route('GET', '/api/admin/users', { admin: true }, (req, res) => {
  const rows = db.prepare(`SELECT u.id, u.username, u.is_admin, u.created_at,
    (SELECT COUNT(*) FROM campaigns c WHERE c.user_id = u.id) campaigns,
    COALESCE(u.last_seen, (SELECT MAX(created_at) FROM sessions s WHERE s.user_id = u.id)) last_login
    FROM users u ORDER BY u.created_at`).all();
  send(res, 200, { users: rows.map(r => ({ id: r.id, username: r.username, isAdmin: !!r.is_admin, createdAt: r.created_at, campaigns: r.campaigns, lastLogin: r.last_login })), registration: REGISTRATION });
});

route('DELETE', '/api/admin/users/:id', { admin: true }, (req, res, body, user, p) => {
  if (+p.id === user.id) return fail(res, 400, 'cannot_delete_self');
  const tell = beforeUserDelete(+p.id);
  db.prepare('DELETE FROM users WHERE id = ?').run(+p.id);
  tell();
  send(res, 200, { ok: true });
});

route('POST', '/api/admin/users/:id/password', { admin: true }, (req, res, body, user, p) => {
  const pw = String(body.password || '');
  if (pw.length < 8) return fail(res, 400, 'weak_password');
  db.prepare('UPDATE users SET pw_hash = ? WHERE id = ?').run(D.hashPassword(pw), +p.id);
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(+p.id);
  send(res, 200, { ok: true });
});

// ----- KI-Proxy
route('GET', '/api/llm/models', {}, async (req, res, body, user) => {
  const cfg = effectiveLlm(user);
  if (cfg.source === 'none' || !cfg.baseUrl) return fail(res, 400, 'no_llm');
  const bad = await checkTarget(cfg.baseUrl, user, cfg.trusted);
  if (bad) return fail(res, 400, bad);
  try {
    const r = await fetch(llmUrl(cfg.baseUrl, '/models'), { headers: llmHeaders(cfg), signal: AbortSignal.timeout(15000) });
    const txt = await r.text();
    if (!r.ok) return fail(res, 502, 'upstream', { status: r.status, detail: txt.slice(0, 500) });
    let j; try { j = JSON.parse(txt); } catch { return fail(res, 502, 'upstream_json'); }
    const list = (j.data || j.models || []).map(m => (typeof m === 'string' ? m : m.id || m.name)).filter(Boolean).sort();
    send(res, 200, { models: list });
  } catch (e) { fail(res, 502, 'upstream_unreachable', { detail: String(e.message || e) }); }
});

/** Mitspieler nutzen die KI der Kampagnenleitung */
function llmUserFor(user, campaignId) {
  if (campaignId && campaignAccess(String(campaignId), user) === 'member') {
    const o = db.prepare('SELECT u.id, u.username, u.is_admin FROM campaigns c JOIN users u ON u.id = c.user_id WHERE c.id = ?').get(String(campaignId));
    if (o) return { id: o.id, username: o.username, isAdmin: !!o.is_admin };
  }
  return user;
}

// Spracheingabe: Aufnahme an das Sprachmodell derselben KI-Verbindung (OpenAI-kompatibel: /audio/transcriptions)
const AUDIO_EXT = { 'audio/webm': 'webm', 'audio/mp4': 'mp4', 'audio/ogg': 'ogg', 'audio/wav': 'wav' };
const SPEECH_RE = /whisper|transcri|voxtral|parakeet|canary|speech-to-text|(^|[^a-z])(stt|asr)([^a-z]|$)/i;
const speechModels = new Map(); // Verbindung -> { t, model }
async function findSpeechModel(cfg) {
  const key = sha256(cfg.baseUrl + '\n' + cfg.apiKey);
  const hit = speechModels.get(key);
  if (hit && now() - hit.t < 600e3) return hit.model;
  const r = await fetch(llmUrl(cfg.baseUrl, '/models'), { headers: llmHeaders(cfg), signal: AbortSignal.timeout(15000) });
  if (!r.ok) return '';
  const j = await r.json().catch(() => ({}));
  const model = (j.data || j.models || []).map(m => String(typeof m === 'string' ? m : m.id || m.name || '')).filter(x => SPEECH_RE.test(x)).sort()[0] || '';
  if (model) speechModels.set(key, { t: now(), model });
  return model;
}
route('POST', '/api/llm/transcribe', { raw: true }, async (req, res, audio, user) => {
  const q = new URL(req.url, 'http://x').searchParams;
  const type = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  if (!AUDIO_EXT[type] || !audio.length) return fail(res, 400, 'bad_audio');
  const llmUser = llmUserFor(user, q.get('campaignId'));
  const cfg = effectiveLlm(llmUser);
  if (cfg.source === 'none' || !cfg.baseUrl) return fail(res, 400, 'no_llm');
  const bad = await checkTarget(cfg.baseUrl, llmUser, cfg.trusted);
  if (bad) return fail(res, 400, bad);
  if (limited('stt:' + user.id, 20, 60e3)) return fail(res, 429, 'rate_limited');
  noteAttempt('stt:' + user.id);
  try {
    const chosen = (cfg.settings.roles || {}).speech || (cfg.source === 'server' ? serverLlm().roles.speech : '');
    const model = chosen || await findSpeechModel(cfg);
    if (!model) return fail(res, 400, 'no_speech_model');
    const form = new FormData();
    form.append('file', new Blob([audio], { type }), 'aufnahme.' + AUDIO_EXT[type]);
    form.append('model', model);
    form.append('response_format', 'json');
    if (['de', 'en'].includes(q.get('lang'))) form.append('language', q.get('lang'));
    // Eigennamen als Schreibhilfe
    const names = String(q.get('names') || '').replace(/\s+/g, ' ').trim().slice(0, 400);
    if (names) form.append('prompt', names);
    const headers = llmHeaders(cfg); delete headers['Content-Type']; // setzt fetch samt Trennzeichen selbst
    const r = await fetch(llmUrl(cfg.baseUrl, '/audio/transcriptions'), { method: 'POST', headers, body: form, signal: AbortSignal.timeout(90000) });
    const txt = await r.text();
    if (!r.ok) return fail(res, 502, 'upstream', { status: r.status, detail: txt.slice(0, 500) });
    let text = txt; try { const j = JSON.parse(txt); if (j && typeof j.text === 'string') text = j.text; else return fail(res, 502, 'upstream_json'); } catch (e) { /* manche Server antworten mit reinem Text */ }
    send(res, 200, { text: text.trim().slice(0, 4000) });
  } catch (e) { fail(res, 502, 'upstream_unreachable', { detail: String(e.message || e) }); }
});

route('POST', '/api/llm/chat', {}, async (req, res, body, user) => {
  const llmUser = llmUserFor(user, body.campaignId);
  const cfg = effectiveLlm(llmUser, LLM_ROLES.includes(body.role) ? body.role : '');
  if (cfg.source === 'none' || !cfg.baseUrl) return fail(res, 400, 'no_llm');
  if (!cfg.model) return fail(res, 400, 'no_model');
  const bad = await checkTarget(cfg.baseUrl, llmUser, cfg.trusted);
  if (bad) return fail(res, 400, bad);
  if (limited('llm:' + llmUser.id, 60, 60e3)) return fail(res, 429, 'rate_limited');
  noteAttempt('llm:' + llmUser.id);

  const messages = Array.isArray(body.messages) ? body.messages.filter(m => m && typeof m.content === 'string' && ['system', 'user', 'assistant'].includes(m.role)).map(m => ({ role: m.role, content: m.content })) : [];
  if (!messages.length) return fail(res, 400, 'no_messages');
  const stream = body.stream !== undefined ? !!body.stream : cfg.settings.stream !== false;
  const payload = {
    model: cfg.model,
    messages,
    temperature: body.temperature !== undefined ? Math.max(0, Math.min(2, +body.temperature)) : cfg.settings.temperature,
    // Aufgaben geben ihre eigene Mindestlänge vor; die eingestellte Antwortlänge ist die Untergrenze (Platz zum Nachdenken)
    max_tokens: Math.max(50, Math.min(16000, Math.max(body.max_tokens | 0, cfg.settings.maxTokens | 0) || 1200)),
    stream,
  };
  // Zweiter Versuch, nachdem ein Reasoning-Modell das ganze Budget zum Nachdenken verbraucht hat: viel mehr Platz geben
  if (body.think_retry) payload.max_tokens = Math.min(16000, Math.max(payload.max_tokens * 4, 8000));
  // Nachdenken bei Reasoning-Modellen (Ollama, DeepSeek, Qwen …): nur senden, wenn eingestellt – manche Anbieter lehnen das Feld ab
  if (cfg.settings.reasoning) payload.reasoning_effort = cfg.settings.reasoning;
  // Strafen gegen Wiederholungen (Spielleitung); lehnt der Anbieter sie ab, wird ohne sie erneut gefragt
  for (const k of ['presence_penalty', 'frequency_penalty']) if (body[k] !== undefined && isFinite(+body[k])) payload[k] = Math.max(-2, Math.min(2, +body[k]));

  const ctrl = new AbortController();
  res.on('close', () => { if (!res.writableFinished) ctrl.abort(); });
  let upstream;
  try {
    upstream = await fetch(llmUrl(cfg.baseUrl, '/chat/completions'), { method: 'POST', headers: llmHeaders(cfg), body: JSON.stringify(payload), signal: ctrl.signal });
    if ((upstream.status === 400 || upstream.status === 422) && ('presence_penalty' in payload || 'frequency_penalty' in payload)) {
      await upstream.text().catch(() => '');
      delete payload.presence_penalty; delete payload.frequency_penalty;
      upstream = await fetch(llmUrl(cfg.baseUrl, '/chat/completions'), { method: 'POST', headers: llmHeaders(cfg), body: JSON.stringify(payload), signal: ctrl.signal });
    }
  } catch (e) {
    if (ctrl.signal.aborted) return;
    return fail(res, 502, 'upstream_unreachable', { detail: String(e.message || e) });
  }
  if (!upstream.ok) {
    const txt = await upstream.text().catch(() => '');
    return fail(res, 502, 'upstream', { status: upstream.status, detail: txt.slice(0, 800) });
  }
  const ct = upstream.headers.get('content-type') || '';
  res.writeHead(200, {
    'Content-Type': stream && ct.includes('event-stream') ? 'text/event-stream; charset=utf-8' : 'application/json; charset=utf-8',
    'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no', 'X-LLM-Model': encodeURIComponent(cfg.model),
  });
  try {
    for await (const chunk of upstream.body) res.write(chunk);
  } catch (e) { /* Abbruch durch Client */ }
  res.end();
});

// ---------------------------------------------------------------- Musik & Geräusche
// Suche im Internet Archive (frei, ohne Schlüssel) und optional bei YouTube (API-Schlüssel des Admins).
// Der Server ruft nur diese festen Adressen ab; abgespielt wird direkt aus dem Browser.
const soundCache = new Map();
async function cachedJson(url, ttl, headers) {
  const hit = soundCache.get(url);
  if (hit && Date.now() - hit.t < ttl) return hit.v;
  const r = await fetch(url, { headers: Object.assign({ 'User-Agent': 'Splitterwelten (self-hosted)' }, headers || {}), signal: AbortSignal.timeout(12000) });
  if (!r.ok) { const e = new Error('upstream'); e.status = r.status; throw e; }
  const v = await r.json();
  soundCache.set(url, { t: Date.now(), v });
  if (soundCache.size > 300) soundCache.delete(soundCache.keys().next().value);
  return v;
}
function youtubeKey() {
  const snd = serverSetting('sound') || {};
  return snd.youtubeKeyEnc ? D.decrypt(SECRET, snd.youtubeKeyEnc) : (process.env.YOUTUBE_API_KEY || '');
}

route('GET', '/api/sound/search', {}, async (req, res, body, user) => {
  const u = new URL(req.url, 'http://x');
  const q = String(u.searchParams.get('q') || '').trim().slice(0, 120);
  const src = u.searchParams.get('src') === 'youtube' ? 'youtube' : 'archive';
  if (!q) return fail(res, 400, 'no_query');
  if (limited('sound:' + user.id, 60, 60e3)) return fail(res, 429, 'rate_limited');
  noteAttempt('sound:' + user.id);
  try {
    if (src === 'youtube') {
      const key = youtubeKey();
      if (!key) return fail(res, 400, 'no_youtube_key');
      const url = 'https://www.googleapis.com/youtube/v3/search?' + new URLSearchParams({ part: 'snippet', type: 'video', videoEmbeddable: 'true', maxResults: '20', safeSearch: 'moderate', q, key });
      const j = await cachedJson(url, 6 * 3600e3);
      return send(res, 200, { src, items: (j.items || []).filter(x => x.id && x.id.videoId).map(x => ({ id: x.id.videoId, title: x.snippet.title, creator: x.snippet.channelTitle, thumb: x.snippet.thumbnails && x.snippet.thumbnails.medium && x.snippet.thumbnails.medium.url })) });
    }
    const terms = q.replace(/[()"\\:]/g, ' ').trim();
    const query = `(${terms}) AND mediatype:(audio)`;
    const url = 'https://archive.org/advancedsearch.php?' + new URLSearchParams({ q: query, 'fl[]': 'identifier', rows: '30', output: 'json', 'sort[]': 'downloads desc' }).toString()
      + '&fl%5B%5D=title&fl%5B%5D=creator&fl%5B%5D=licenseurl&fl%5B%5D=downloads';
    const j = await cachedJson(url, 6 * 3600e3);
    const docs = (j.response && j.response.docs) || [];
    send(res, 200, { src, items: docs.map(d => ({ id: d.identifier, title: Array.isArray(d.title) ? d.title[0] : d.title || d.identifier, creator: Array.isArray(d.creator) ? d.creator[0] : d.creator || '', license: d.licenseurl || '' })) });
  } catch (e) {
    fail(res, 502, 'upstream', { status: e.status || 0, detail: String(e.message || e).slice(0, 200) });
  }
});

route('GET', '/api/sound/files', {}, async (req, res, body, user) => {
  const u = new URL(req.url, 'http://x');
  const id = String(u.searchParams.get('id') || '');
  if (!/^[A-Za-z0-9._-]{1,100}$/.test(id)) return fail(res, 400, 'bad_id');
  try {
    const j = await cachedJson('https://archive.org/metadata/' + encodeURIComponent(id), 24 * 3600e3);
    const files = (j.files || []).filter(f => /\.(mp3|ogg)$/i.test(f.name) && !/_64kb\.mp3$|sample/i.test(f.name));
    // MP3 bevorzugen, je Titel nur eine Datei
    const seen = new Set(); const out = [];
    for (const f of files.sort((a, b) => (/\.mp3$/i.test(b.name) ? 1 : 0) - (/\.mp3$/i.test(a.name) ? 1 : 0))) {
      const base = f.name.replace(/\.(mp3|ogg)$/i, '');
      if (seen.has(base)) continue; seen.add(base);
      out.push({ name: f.name, title: f.title || base.split('/').pop(), length: f.length ? Math.round(parseFloat(f.length) || 0) : 0, url: `https://archive.org/download/${encodeURIComponent(id)}/${f.name.split('/').map(encodeURIComponent).join('/')}` });
      if (out.length >= 60) break;
    }
    out.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    const meta = j.metadata || {};
    send(res, 200, { id, title: meta.title || id, license: meta.licenseurl || '', files: out });
  } catch (e) {
    fail(res, 502, 'upstream', { status: e.status || 0, detail: String(e.message || e).slice(0, 200) });
  }
});

// ---------------------------------------------------------------- Statische Dateien
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'X-Frame-Options': 'DENY',
// Musik: Audio direkt vom Internet Archive, YouTube nur als datensparsames Embed (youtube-nocookie)
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob: https://i.ytimg.com https://archive.org; media-src 'self' blob: https://archive.org https://*.archive.org; frame-src https://www.youtube-nocookie.com; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
};

function serveStatic(req, res, pathname) {
  let p = decodeURIComponent(pathname);
  if (p === '/' || !path.extname(p)) p = '/index.html';
  const file = path.normalize(path.join(PUBLIC_DIR, p));
  if (!file.startsWith(PUBLIC_DIR + path.sep)) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, SECURITY_HEADERS); return res.end('Not found'); }
    const ext = path.extname(file);
    if (ext === '.html') {
      // CSS/JS mit Versionsnummer verlinken, damit nach einem Update nie alte Dateien aus dem Browser-Cache kommen
      return fs.readFile(file, 'utf8', (e2, html) => {
        if (e2) { res.writeHead(500, SECURITY_HEADERS); return res.end(); }
        html = html.replace(/(href|src)="((?:css|js)\/[^"?]+\.(?:css|js))"/g, (m, a, f) => `${a}="${f}?v=${APP_VERSION}"`);
        res.writeHead(200, Object.assign({ 'Content-Type': MIME[ext], 'Cache-Control': 'no-cache' }, SECURITY_HEADERS));
        res.end(html);
      });
    }
    const versioned = /[?&]v=/.test(req.url || '');
    res.writeHead(200, Object.assign({ 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': versioned ? 'public, max-age=31536000, immutable' : 'public, max-age=300' }, SECURITY_HEADERS));
    fs.createReadStream(file).pipe(res);
  });
}

// ---------------------------------------------------------------- Server
let httpsOn = false; // eingebautes HTTPS auf demselben Port aktiv
const server = http.createServer((req, res) => {
  // Fehlerhafte Anfragen (kaputte Adressen, z. B. von Bots) dürfen nie den ganzen Server beenden
  handle(req, res).catch(e => {
    const bad = e instanceof URIError || e.code === 'ERR_INVALID_URL' || e.code === 'ERR_INVALID_ARG_VALUE';
    if (!bad) console.error(e);
    if (!res.headersSent) fail(res, bad ? 400 : 500, bad ? 'bad_request' : 'server_error'); else res.end();
  });
});
async function handle(req, res) {
  const url = new URL(req.url, 'http://x');
  const pathname = url.pathname;
  if (!pathname.startsWith('/api/')) {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    return serveStatic(req, res, pathname);
  }
  for (const k of Object.keys(SECURITY_HEADERS)) res.setHeader(k, SECURITY_HEADERS[k]);
  const r = routes.find(x => x.method === req.method && x.re.test(pathname));
  if (!r) return fail(res, 404, 'not_found');
  // CSRF-Schutz: verändernde Anfragen nur mit eigenem Header (Browser senden ihn nicht seitenübergreifend ohne CORS)
  if (req.method !== 'GET' && req.headers['x-splitterwelten'] !== '1') return fail(res, 403, 'csrf');
  const m = pathname.match(r.re);
  const params = {}; r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
  let user = null;
  if (r.auth) {
    user = currentUser(req);
    if (!user) return fail(res, 401, 'unauthorized');
    if (r.admin && !user.isAdmin) return fail(res, 403, 'forbidden');
  }
  try {
    const body = (req.method === 'GET' || req.method === 'HEAD') ? {} : await readBody(req, r.raw);
    await r.handler(req, res, body, user, params);
  } catch (e) {
    if (!res.headersSent) fail(res, e.status || 500, e.status ? e.message : 'server_error');
    if (!e.status) console.error(e);
  }
}

module.exports = Https.listen(server, PORT, HOST, path.join(DATA_DIR, 'tls'), tlsOn => {
  httpsOn = tlsOn;
  const srv = serverLlm();
  console.log(`Splitterwelten ${APP_VERSION} läuft auf ${tlsOn ? 'http:// und https://' : 'http://'}${HOST}:${PORT}  (Daten: ${DATA_DIR}, Registrierung: ${REGISTRATION}, Server-KI: ${srv.baseUrl || 'keine'})`);
});
