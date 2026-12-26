/* Splitterwelten – Oberfläche */
(function () {
  'use strict';
  const { Rules, Keeper, API, I18N, Dice } = window;

  // ---------------------------------------------------------------- Grundlagen
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const app = $('#app');

  const S = {
    config: null, user: null, serverLlm: null, settings: null,
    view: 'loading', tab: 'story', sideTab: 'sheet',
    campaign: null, campaignId: null, version: 0,
    dirty: false, saving: false, saveTimer: null, saveError: false, conflict: false,
    busy: false, abort: null, streamText: '',
    draft: null, editSheet: false, showSecret: false,
    // Mehrspieler
    role: null, members: [], online: [], invite: null, base: null, advancing: false, remotePending: false,
    remoteBusy: false, remoteText: '', remoteAt: 0, sheetUid: null, mergeTries: 0,
    seq: 0, // zählt bei jedem Betreten/Verlassen einer Kampagne hoch: laufende KI-Antworten erkennen daran, dass sie zu spät kommen
  };

  const lang = () => (S.settings && S.settings.ui && S.settings.ui.lang) || localStorage.getItem('sw_lang') || ((navigator.language || 'de').startsWith('en') ? 'en' : 'de');
  const t = (k, vars) => I18N.t(lang(), k, vars);
  const narrLang = () => (S.campaign && S.campaign.settings.narrLang) || (S.settings && S.settings.ui.narrLang) || 'de';
  const clone = o => JSON.parse(JSON.stringify(o));
  const DEVICE = uid(); // dieses Fenster (für die Sperre des Spielleiter-Zugs)

  // ---------------------------------------------------------------- Mehrspieler-Hilfen
  const sameId = (a, b) => a !== undefined && a !== null && b !== undefined && b !== null && String(a) === String(b);
  const meId = () => (S.user ? S.user.id : null);
  /** Mehrspieler, sobald mindestens ein Mitspieler einen Charakter hat */
  const MP = () => !!(S.campaign && S.campaign.players && Object.keys(S.campaign.players).length);
  const isOwner = () => !S.role || S.role === 'owner';
  const shared = () => MP() || (S.members && S.members.length > 0) || S.role === 'member';
  function charOf(uid) {
    const c = S.campaign;
    if (uid === undefined || uid === null || sameId(uid, c.ownerId) || !c.players) return c.character;
    const p = c.players[String(uid)];
    return p ? p.character : c.character;
  }
  const myChar = () => charOf(meId());
  const pc = p => charOf(p && p.who);
  const viewChar = () => charOf(S.sheetUid !== null && S.sheetUid !== undefined ? S.sheetUid : meId());
  function party() {
    const c = S.campaign;
    return [{ uid: c.ownerId, user: c.ownerName || '', ch: c.character }]
      .concat(Object.entries(c.players || {}).map(([id, p]) => ({ uid: +id, user: p.name, ch: p.character })));
  }
  /** Figur eines Spielers, der die Gruppe verlassen hat (oder nach einem Import nicht dabei ist): auf sie wird nicht gewartet */
  const isGone = x => !sameId(x.uid, S.campaign.ownerId) && !sameId(x.uid, meId()) && !(S.members || []).some(m => sameId(m.id, x.uid));
  const firstName = s => String(s || '').trim().split(/\s+/)[0].toLowerCase();
  // ---------------------------------------------------------------- Dialoge zwischen Spielerfiguren (@Name)
  const DIALOG_IDLE = 120000; // nach 2 Minuten Stille gilt ein Gespräch als beendet
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  /** Welche anderen Spielerfiguren werden mit @Name angesprochen? */
  function dialogTargets(text) {
    if (!MP()) return [];
    const me = myChar();
    return party().filter(x => x.ch && x.ch.name && x.ch !== me && !sameId(x.uid, meId()))
      .filter(x => { const full = x.ch.name.trim(); const first = full.split(/\s+/)[0]; return new RegExp('@(' + reEsc(full) + '|' + reEsc(first) + ')(?![\\p{L}\\d])', 'iu').test(text); })
      .map(x => x.ch.name);
  }
  /** Läuft gerade ein Gespräch zwischen Spielern? Dann wartet die Spielleitung. */
  function dialogOpen() {
    const c = S.campaign; if (!c || !MP()) return false;
    for (let i = c.messages.length - 1; i >= 0; i--) {
      const x = c.messages[i];
      if (x.role === 'gm') return false;
      if (x.role === 'player') return !!x.dialog && Date.now() - x.t < DIALOG_IDLE && !(c.round && c.round.dialogEnd >= x.t);
    }
    return false;
  }
  function endDialog() {
    const c = S.campaign; c.round = c.round || { actions: {} }; c.round.dialogEnd = Date.now();
    refreshGame(); saveNow().then(maybeAdvance);
  }
  function renderAtChips() {
    const el = $('#atChips'); if (!el) return;
    const others = MP() ? party().filter(x => x.ch && x.ch.name && !sameId(x.uid, meId())) : [];
    el.hidden = false;
    el.innerHTML = `<button type="button" class="chip dm-chip" data-at="dm" title="${esc(t('ooc.hint'))}">@DM</button>` + (others.length ? `<span class="muted small">${esc(t('dlg.hint'))}</span>` + others.map(x => `<button type="button" class="chip" data-at="${esc(x.ch.name.split(/\s+/)[0])}">@${esc(x.ch.name.split(/\s+/)[0])}</button>`).join('') : '');
    $$('[data-at]', el).forEach(b => (b.onclick = () => {
      const inp = $('#input'); const ins = '@' + b.dataset.at + ' ';
      const s0 = inp.selectionStart ?? inp.value.length;
      inp.value = inp.value.slice(0, s0) + (s0 && !/\s$/.test(inp.value.slice(0, s0)) ? ' ' : '') + ins + inp.value.slice(inp.selectionEnd ?? s0);
      inp.focus(); updateComposer();
    }));
  }
  setInterval(() => {
    // Gerät mit dem laufenden Zug ist weg (Tab zu, Verbindung verloren): nicht ewig auf seinen Text warten
    if (S.remoteBusy && Date.now() - S.remoteAt > 90000) { S.remoteBusy = false; S.remoteText = ''; refreshGame(); remoteUpdate(); }
    if (S.view === 'game' && MP() && !S.busy) maybeAdvance();
  }, 15000);
  /** Für welchen Charakter gilt ein Befehl der KI? Rückgabe: Nutzer-ID (Einzelspiel: undefined) */
  function whoOf(cmd) {
    if (!MP()) return undefined;
    const want = String(cmd.who || cmd.character || cmd.target || '').trim().toLowerCase();
    const list = party();
    if (want) {
      const hit = list.find(x => String(x.ch.name || '').toLowerCase() === want)
        || list.find(x => firstName(x.ch.name) && firstName(x.ch.name) === firstName(want))
        || list.find(x => firstName(x.ch.name) && (String(x.ch.name).toLowerCase().includes(want) || want.includes(firstName(x.ch.name))))
        || list.find(x => String(x.user).toLowerCase() === want);
      if (hit) return hit.uid;
    }
    const last = [...S.campaign.messages].reverse().find(m => m.role === 'player' && m.by !== undefined);
    return last ? last.by : S.campaign.ownerId;
  }
  /** Offene Proben, die den eigenen nächsten Zug blockieren */
  const blocking = () => S.campaign.pending.some(p => p.state !== 'done' && (!MP() || !p.fromOption || sameId(p.who, meId())));
  const gmPendingOpen = () => MP() && S.campaign.pending.some(p => p.state !== 'done' && !p.fromOption);
  function roundStatus() {
    const acts = (S.campaign.round && S.campaign.round.actions) || {};
    const list = party();
    return { acted: list.filter(x => acts[String(x.uid)]), waiting: list.filter(x => !acts[String(x.uid)] && !isGone(x)), meActed: !!acts[String(meId())], any: Object.keys(acts).length > 0 };
  }
  function applyPeople(r) {
    if (!r) return;
    if (r.role) S.role = r.role;
    if (r.members) S.members = r.members;
    if (r.online) S.online = r.online;
    if (r.invite !== undefined) S.invite = r.invite;
    if (S.campaign && r.owner && !S.campaign.ownerId) { S.campaign.ownerId = r.owner.id; S.campaign.ownerName = r.owner.username; }
  }

  /** Dreiwege-Zusammenführung: Änderungen von mir und von anderen seit dem letzten gemeinsamen Stand */
  function merge3(base, mine, theirs) {
    const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    if (eq(mine, base)) return theirs;
    if (eq(theirs, base) || theirs === undefined) return mine;
    if (Array.isArray(mine) && Array.isArray(theirs)) {
      const b0 = Array.isArray(base) ? base : [];
      // Schlüssel: id, sonst Zeit + Text (Hinweise, Würfelprotokoll, Wünsche) oder Name (NSC) – nur wenn eindeutig
      const key = x => !x || typeof x !== 'object' ? undefined : x.id !== undefined ? 'i' + x.id : typeof x.t === 'number' && x.text !== undefined ? 't' + x.t + x.text : typeof x.name === 'string' && x.name ? 'n' + x.name : undefined;
      const keyed = l => { const ks = l.map(key); return !ks.includes(undefined) && new Set(ks).size === ks.length; };
      if (keyed(mine) && keyed(theirs) && keyed(b0)) {
        const b = new Map(b0.map(x => [key(x), x])), m = new Map(mine.map(x => [key(x), x])), th = new Set(theirs.map(key));
        const out = [];
        for (const x of theirs) {
          const k = key(x);
          if (b.has(k) && !m.has(k)) continue; // von mir entfernt
          out.push(m.has(k) ? merge3(b.get(k), m.get(k), x) : x);
        }
        for (const x of mine) if (!b.has(key(x)) && !th.has(key(x))) out.push(x); // neu von mir
        if (out.length && out.every(x => typeof x.t === 'number')) out.sort((a, c) => a.t - c.t);
        return out;
      }
      return mine;
    }
    if (mine && theirs && typeof mine === 'object' && typeof theirs === 'object') {
      const out = {};
      for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
        const bk = base && typeof base === 'object' ? base[k] : undefined;
        if (!(k in mine)) { if (bk === undefined) out[k] = theirs[k]; continue; }
        if (!(k in theirs)) { if (bk === undefined || !eq(mine[k], bk)) out[k] = mine[k]; continue; }
        out[k] = merge3(bk, mine[k], theirs[k]);
      }
      return out;
    }
    return mine;
  }

  function toast(msg, kind) {
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ' ' + kind : '');
    el.textContent = msg;
    $('#toasts').appendChild(el);
    setTimeout(() => el.classList.add('out'), 3600);
    setTimeout(() => el.remove(), 4200);
  }

  function errText(e) {
    const k = 'err.' + (e && e.message || 'unknown');
    const txt = I18N.has(lang(), k) ? t(k) : t('err.generic', { code: e && e.message });
    const det = e && e.data && (e.data.detail || (e.data.status ? 'HTTP ' + e.data.status : ''));
    return det ? `${txt} (${String(det).slice(0, 220)})` : txt;
  }

  /** Mini-Markdown: Absätze, *kursiv*, **fett** – vorher escapen */
  function md(s) {
    return esc(s).split(/\n{2,}/).map(p => '<p>' + p
      .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
      .replace(/\n/g, '<br>') + '</p>').join('');
  }

  // ---------------------------------------------------------------- Modal
  function modal(title, html, opts) {
    opts = opts || {};
    closeModal();
    const wrap = document.createElement('div');
    wrap.className = 'modal-wrap';
    wrap.innerHTML = `<div class="modal ${opts.wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="mtitle">
      <div class="modal-head"><h2 id="mtitle">${esc(title)}</h2><button class="icon-btn" data-close aria-label="${esc(t('close'))}">✕</button></div>
      <div class="modal-body">${html}</div></div>`;
    wrap.addEventListener('click', e => { if (e.target === wrap || e.target.closest('[data-close]')) closeModal(); });
    document.body.appendChild(wrap);
    const f = wrap.querySelector('input,select,textarea,button:not([data-close])');
    if (f) setTimeout(() => f.focus(), 30);
    return wrap.querySelector('.modal');
  }
  function closeModal() { $$('.modal-wrap').forEach(m => { m.remove(); if (m._onClose) m._onClose(); }); }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-trace]'); if (!b || !S.campaign) return;
    const m = S.campaign.messages.find(x => x.id === b.dataset.trace); if (m) openTrace(m);
  });

  function confirmBox(text, okLabel, danger) {
    return new Promise(res => {
      const m = modal(t('confirm'), `<p>${esc(text)}</p><div class="row end"><button class="btn ghost" data-no>${esc(t('cancel'))}</button><button class="btn ${danger ? 'danger' : 'primary'}" data-yes>${esc(okLabel || t('ok'))}</button></div>`);
      m.parentElement._onClose = () => res(false); // auch ✕, Esc und Klick daneben sind eine Antwort
      m.querySelector('[data-yes]').onclick = () => { res(true); closeModal(); };
      m.querySelector('[data-no]').onclick = () => closeModal();
    });
  }

  // ---------------------------------------------------------------- Start
  async function boot() {
    try {
      const [cfg, me] = await Promise.all([API.config(), API.me()]);
      S.config = cfg;
      if (me.user) await afterLogin(me);
      else { S.view = 'auth'; render(); }
    } catch (e) {
      app.innerHTML = `<div class="center-msg"><h1>Splitterwelten</h1><p>${esc(t('err.offline'))}</p><button class="btn primary" onclick="location.reload()">${esc(t('retry'))}</button></div>`;
    }
  }

  async function afterLogin(me) {
    S.user = me.user;
    S.serverLlm = me.serverLlm;
    S.settings = await API.getSettings();
    applyUi();
    if (window.Sound) { window.Sound.configure(S.settings.sound || {}); window.Sound.setLang(lang()); }
    const last = localStorage.getItem('sw_last_' + S.user.id);
    const hash = location.hash.replace('#', '');
    if (hash.startsWith('join-')) return joinFlow(hash.slice(5));
    if (hash.startsWith('c-')) return openCampaign(hash.slice(2));
    if (last && sessionStorage.getItem('sw_resume') !== 'no') { sessionStorage.setItem('sw_resume', 'no'); return openCampaign(last, true); }
    showHome();
  }

  function applyUi() {
    document.documentElement.lang = lang();
    document.documentElement.style.setProperty('--story-size', (S.settings.ui.fontSize || 17) + 'px');
    if (window.Dice3D) window.Dice3D.setEnabled(S.settings.ui.dice3d !== false);
  }

  function setTheme(sys) {
    if (sys) document.body.dataset.theme = sys; else delete document.body.dataset.theme;
  }

  function render() {
    document.body.dataset.view = S.view;
    if (S.view !== 'new' && S.view !== 'game') setTheme(null);
    if (S.view !== 'game') stopTabAlert();
    if (S.view === 'auth') return renderAuth();
    if (S.view === 'home') return renderHome();
    if (S.view === 'new') return renderNew();
    if (S.view === 'game') return renderGame();
  }

  // ---------------------------------------------------------------- Anmeldung
  /** Seite über http geöffnet: Hinweis mit Link zur selben Adresse über https (für das Mikrofon) */
  const httpsHint = () => (window.isSecureContext || !S.config.https ? '' : `<p class="hint https-hint"><a href="${esc(`https://${location.host}/${location.hash}`)}">${esc(t('https.switch'))}</a> ${esc(t('https.why'))}</p>`);
  function renderAuth(mode) {
    mode = mode || (S.config.firstUser ? 'register' : 'login');
    const reg = mode === 'register';
    const joinTok = location.hash.startsWith('#join-') ? location.hash.slice(6) : '';
    const needInvite = reg && S.config.registration === 'invite';
    const closed = reg && S.config.registration === 'closed';
    app.innerHTML = `
    <div class="auth">
      <div class="auth-art" aria-hidden="true">${Art.authArt()}</div>
      <div class="auth-card">
        <h1 class="logo shatter" data-text="Splitterwelten"><span>Splitterwelten</span></h1>
        <p class="tag">${esc(t('auth.tagline'))}</p>
        ${S.config.firstUser ? `<p class="note">${esc(t('auth.first'))}</p>` : ''}
        ${joinTok && !S.config.firstUser ? `<p class="note">${esc(t('mp.invitedNote'))}</p>` : ''}
        <div class="seg" role="tablist">
          <button role="tab" class="${!reg ? 'on' : ''}" data-mode="login" aria-selected="${!reg}">${esc(t('auth.login'))}</button>
          <button role="tab" class="${reg ? 'on' : ''}" data-mode="register" aria-selected="${reg}">${esc(t('auth.register'))}</button>
        </div>
        ${closed ? `<p class="note">${esc(t('auth.closed'))}</p>` : `
        <form id="authForm" autocomplete="on">
          <label>${esc(t('auth.username'))}<input id="au" name="username" autocomplete="username" required minlength="3" maxlength="32" pattern="[A-Za-z0-9_.\\-]+" autocapitalize="none" spellcheck="false"></label>
          <label>${esc(t('auth.password'))}<input id="ap" name="password" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" required minlength="${reg ? 8 : 1}"></label>
          ${needInvite ? (joinTok ? `<input type="hidden" id="ai" value="${esc(joinTok)}">` : `<label>${esc(t('auth.invite'))}<input id="ai" name="invite" autocomplete="off" required></label>`) : ''}
          <p class="form-err" id="aerr" role="alert"></p>
          <button class="btn primary block" type="submit">${esc(reg ? t('auth.create') : t('auth.enter'))}</button>
          ${reg ? `<p class="hint">${esc(t('auth.pwhint'))}</p>` : ''}
        </form>`}
        ${httpsHint()}
        <div class="lang-switch">${['de', 'en'].map(l => `<button data-lang="${l}" class="${lang() === l ? 'on' : ''}">${l.toUpperCase()}</button>`).join('')}</div>
      </div>
    </div>`;
    $$('[data-mode]').forEach(b => (b.onclick = () => renderAuth(b.dataset.mode)));
    $$('[data-lang]').forEach(b => (b.onclick = () => { S.settings = S.settings || { ui: { lang: b.dataset.lang } }; S.settings.ui.lang = b.dataset.lang; localStorage.setItem('sw_lang', b.dataset.lang); renderAuth(mode); }));
    const f = $('#authForm');
    if (f) f.onsubmit = async e => {
      e.preventDefault();
      const btn = f.querySelector('button[type=submit]');
      btn.disabled = true; $('#aerr').textContent = '';
      try {
        const u = $('#au').value.trim(), p = $('#ap').value;
        if (reg) await API.register(u, p, needInvite ? $('#ai').value.trim() : undefined);
        else await API.login(u, p);
        const me = await API.me();
        S.config = await API.config();
        await afterLogin(me);
      } catch (err) {
        $('#aerr').textContent = errText(err);
        btn.disabled = false;
      }
    };
  }

  // ---------------------------------------------------------------- Übersicht
  /** Spiel verlassen: läuft gerade eine KI-Antwort, wird sie abgebrochen und lässt sich später neu anfordern */
  async function leaveGame() {
    if (S.conflict) { showConflict(); return false; }
    if (S.savePromise) await S.savePromise; // laufendes Speichern abwarten, sonst passt danach die Version nicht
    if (S.busy && S.campaign) {
      const ac = S.abort; const c = S.campaign;
      liveSend('', true);
      S.seq++;
      if (c.messages.length) pushMsg('error', t('game.aborted'), S.oocStream ? { ooc: true } : undefined);
      if (ac) ac.abort();
      S.busy = false; S.abort = null; S.dirty = true;
    }
    await flushSave();
    return true;
  }
  /** Alles zurücksetzen, was zu einer einzelnen Kampagne gehört */
  function resetGameState() {
    S.seq++; cancelMic();
    if (S.abort) S.abort.abort();
    clearTimeout(S.saveTimer);
    Object.assign(S, { busy: false, abort: null, busyNote: '', oocStream: false, proofing: false, passFail: [], passStopped: false, streamText: '', holdText: '', dirty: false, conflict: false, saveError: false, mergeTries: 0, remotePending: false, remoteBusy: false, remoteText: '', editSheet: false, showSecret: false, sheetUid: null, chat: [], chatFor: null, chatUnread: 0, spacerH: 0, pendShown: false });
  }
  async function showHome() {
    disconnectLive(); resetGameState();
    S.view = 'home'; S.campaign = null; S.campaignId = null; S.role = null; S.members = []; S.invite = null; S.sheetUid = null;
    if (location.hash) history.replaceState(null, '', location.pathname);
    render();
    try {
      const { campaigns } = await API.listCampaigns();
      renderCampaignList(campaigns);
    } catch (e) { if ($('#clist')) $('#clist').innerHTML = `<p class="form-err">${esc(errText(e))}</p>`; }
  }

  function topBar(center, extra) {
    return `<header class="bar">
      <button class="logo-btn" id="homeBtn" title="${esc(t('home'))}" aria-label="Splitterwelten – ${esc(t('home'))}"><img src="icon.svg" class="logo-ic" alt="" width="30" height="30"><span class="logo small">Splitterwelten</span></button>
      <div class="bar-center">${center || ''}</div>
      ${extra || ''}
      <button class="icon-btn" id="setBtn" aria-label="${esc(t('settings'))}" title="${esc(t('settings'))}">${ICON_GEAR}</button>
    </header>`;
  }
  function bindTopBar() {
    $('#homeBtn').onclick = async () => { if (S.view === 'game' && !(await leaveGame())) return; showHome(); };
    $('#setBtn').onclick = openSettings;
  }

  function renderHome() {
    const llmOk = S.settings.llm.mode === 'own' ? !!S.settings.llm.baseUrl : S.serverLlm && S.serverLlm.available;
    app.innerHTML = `${topBar(`<span class="who">${esc(S.user.username)}</span>`)}
    <div class="home-sky" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
    <main class="home">
      <section class="home-hero">
        <div>
          <h1 class="shatter" data-text="${esc(t('home.title'))}"><span>${esc(t('home.title'))}</span></h1>
          <p>${esc(t('home.lead'))}</p>
          <button class="btn primary big" id="newBtn">${esc(t('home.new'))}</button>
          ${!llmOk ? `<p class="warn">${esc(t('home.nollm'))} <button class="link" id="goSet">${esc(t('home.setup'))}</button></p>` : ''}
          ${httpsHint()}
        </div>
        <div class="hero-art" aria-hidden="true">${Art.homeArt()}</div>
      </section>
      <section>
        <div class="row between"><h2>${esc(t('home.campaigns'))}</h2>
        <label class="btn ghost small file-btn">${esc(t('home.import'))}<input type="file" id="impFile" accept=".json,application/json"></label></div>
        <div id="clist" class="clist"><p class="muted">${esc(t('loading'))}</p></div>
      </section>
    </main>`;
    bindTopBar();
    $('#newBtn').onclick = startNew;
    if ($('#goSet')) $('#goSet').onclick = openSettings;
    $('#impFile').onchange = importCampaign;
  }

  function renderCampaignList(list) {
    const el = $('#clist'); if (!el) return;
    if (!list.length) { el.innerHTML = `<p class="muted">${esc(t('home.empty'))}</p>`; return; }
    const order = id => { const i = SYSTEM_IDS.indexOf(id); return i < 0 ? 99 : i; };
    const sorted = list.slice().sort((a, b) => order(a.system) - order(b.system) || new Date(b.updatedAt) - new Date(a.updatedAt));
    const count = {}; sorted.forEach(c => (count[c.system] = (count[c.system] || 0) + 1));
    el.innerHTML = sorted.map((c, i) => `${i === 0 || sorted[i - 1].system !== c.system ? `<h3 class="clist-h ${esc(c.system)}"><span>${esc(Rules.system(c.system).name[lang()])}</span><small>${count[c.system]}</small></h3>` : ''}
      <article class="case ${esc(c.system)} ${c.ended ? 'ended' : ''}" style="--i:${Math.min(i, 24)};--k:${i % 5}">
        <span class="case-world" aria-hidden="true">${Art.cardArt(c.system)}</span>
        <button class="case-open" data-open="${esc(c.id)}">
          <span class="case-sys">${esc(Rules.system(c.system).name[lang()])}</span>
          <span class="case-title">${esc(c.title)}</span>
          ${c.ended ? `<span class="case-done">✓ ${esc(t('home.ended'))}</span>` : ''}
          <span class="case-date">${esc(new Date(c.updatedAt).toLocaleString(lang()))}</span>
          ${c.shared ? `<span class="case-meta">${esc(t('mp.by', { n: c.owner }))}</span>` : c.members ? `<span class="case-meta">${esc(t('mp.count', { n: c.members + 1 }))}</span>` : ''}
        </button>
        <div class="case-actions">
          <button class="icon-btn" data-export="${esc(c.id)}" title="${esc(t('home.export'))}" aria-label="${esc(t('home.export'))}">${ICON_DOWN}</button>
          <button class="icon-btn" data-del="${esc(c.id)}" title="${esc(t(c.shared ? 'mp.leave' : 'delete'))}" aria-label="${esc(t(c.shared ? 'mp.leave' : 'delete'))}">${ICON_TRASH}</button>
        </div>
      </article>`).join('');
    $$('[data-open]', el).forEach(b => (b.onclick = () => openCampaign(b.dataset.open)));
    $$('[data-del]', el).forEach(b => (b.onclick = async () => {
      const c = list.find(x => x.id === b.dataset.del);
      if (!(await confirmBox(t(c.shared ? 'mp.leaveQ' : 'home.confirmDel', { title: c.title }), t(c.shared ? 'mp.leave' : 'delete'), true))) return;
      try { await API.deleteCampaign(c.id); showHome(); } catch (e) { toast(errText(e), 'bad'); }
    }));
    $$('[data-export]', el).forEach(b => (b.onclick = () => exportCampaign(b.dataset.export)));
  }

  async function exportCampaign(id) {
    try {
      const c = await API.getCampaign(id);
      let wiki = []; try { wiki = (await API.wiki(id)).pages || []; } catch (e) { /* ohne Wiki */ }
      const blob = new Blob([JSON.stringify({ splitterwelten: 1, title: c.title, system: c.system, data: c.data, wiki }, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = (c.title || 'kampagne').replace(/[^\p{L}\p{N} _-]/gu, '').trim().replace(/\s+/g, '_') + '.json';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (e) { toast(errText(e), 'bad'); }
  }

  async function importCampaign(e) {
    const f = e.target.files[0]; if (!f) return;
    try {
      const j = JSON.parse(await f.text());
      if (!j.splitterwelten || !j.data || !j.data.character) throw new Error('bad_import');
      const r = await API.createCampaign(j.title || 'Import', j.system || j.data.system, j.data);
      if (Array.isArray(j.wiki) && j.wiki.length) await API.wikiSave(r.id, j.wiki, [], true);
      toast(t('home.imported'));
      showHome();
    } catch (err) { toast(errText(err.message === 'bad_import' ? err : new Error('bad_import')), 'bad'); }
  }

  // ---------------------------------------------------------------- Neue Kampagne
  const ERAS = {
    coc: ['era.coc1', 'era.coc2', 'era.coc3', 'era.coc4'],
    dg: ['era.dg1', 'era.dg2', 'era.dg3', 'era.dg4'],
    dsa: ['era.dsa1', 'era.dsa2', 'era.dsa3', 'era.dsa4'],
    dnd: ['era.dnd1', 'era.dnd2', 'era.dnd3', 'era.dnd4'],
    br: ['era.br1', 'era.br2', 'era.br3', 'era.br4'],
    cp: ['era.cp1', 'era.cp2', 'era.cp3', 'era.cp4'],
  };
  const TONES = { coc: ['tone.coc1', 'tone.coc2', 'tone.coc3'], dg: ['tone.dg1', 'tone.dg2', 'tone.dg3'], dsa: ['tone.dsa1', 'tone.dsa2', 'tone.dsa3'], dnd: ['tone.dnd1', 'tone.dnd2', 'tone.dnd3'], br: ['tone.br1', 'tone.br2', 'tone.br3'], cp: ['tone.cp1', 'tone.cp2', 'tone.cp3'] };
  const SYSTEM_IDS = ['coc', 'dg', 'br', 'cp', 'dsa', 'dnd'];
  const isF = sys => Rules.isFantasy(sys);
  const defaultAge = sys => (sys === 'coc' ? 30 : sys === 'dg' ? 35 : sys === 'br' ? 32 : sys === 'cp' ? 28 : 25);

  /** Abgeleitete Werte für Assistent und Bogen */
  function derivedList(ch) {
    if (ch.system === 'coc') return [['TP', ch.hp.max], [t('sheet.san'), ch.san.cur], [t('sheet.luck'), ch.luck], ['MP', ch.mp.max], [t('sheet.db'), ch.damageBonus]];
    if (ch.system === 'dg') return [['TP', ch.hp.max], [t('sheet.san'), ch.san.cur], ['BP', ch.san.bp], ['WP', ch.wp.max]];
    if (ch.system === 'br') return [[t('sheet.health'), ch.hp.max], [t('sheet.resolve'), ch.resolve.max]];
    if (ch.system === 'cp') return [['BTM', '−' + ch.btm], [t('cp.run'), ch.run + ' m'], [t('sheet.armor'), Object.values(ch.armorLoc || {}).join('/')], [t('sheet.luckpool'), ch.luckPool.max], [t('sheet.humanity'), ch.hum.max]];
    if (ch.system === 'dsa') return [['LeP', ch.hp.max]].concat(ch.ap ? [[ch.ap.kind === 'asp' ? 'AsP' : 'KaP', ch.ap.max]] : []).concat([['SchiP', ch.fate.max], ['SK', ch.sk], ['ZK', ch.zk], ['INI', ch.ini], ['GS', ch.gs], ['AT', ch.skills.attack], ['PA', ch.skills.parry], ['FK', ch.skills.ranged], ['AW', ch.skills.dodge]]);
    return [['HP', ch.hp.max], [lang() === 'de' ? 'RK' : 'AC', ch.ac], ['Init', Rules.signed(Rules.abilityMod(ch.stats.DEX))], [t('sheet.prof'), '+' + Rules.profBonus(ch.level)]];
  }
  function statValueHtml(ch, k) {
    if (ch.system === 'dg') return `${ch.stats[k]}<small>${ch.stats[k] * 5}%</small>`;
    if (ch.system === 'dnd') return `${ch.stats[k]}<small>${Rules.signed(Rules.abilityMod(ch.stats[k]))}</small>`;
    if (ch.system === 'br') return Rules.dieLabel(ch.stats[k]);
    return `${ch.stats[k]}`;
  }
  /** Fertigkeitswert als kurzer Text: 45 / FW 7 / +5 */
  function skillValueText(ch, id) {
    const v = ch.skills[id] || 0;
    if (ch.system === 'cp') { const def = Rules.system('cp').skills.find(x => x[0] === id); return String((def ? ch.stats[def[3]] || 0 : 0) + v); }
    return ch.system === 'dnd' ? Rules.signed(v) : ch.system === 'br' ? Rules.dieLabel(v) : String(v);
  }

  function startNew() {
    const sys = 'coc';
    S.draft = { system: sys, mode: 'oneshot', era: 0, eraCustom: '', tone: 0, idea: '', narrLang: S.settings.ui.narrLang || 'de', name: '', occupation: Rules.system(sys).occupations[0].id, age: defaultAge(sys), bonds: ['', ''] };
    draftChar(S.draft, true);
    S.view = 'new'; render();
    API.veterans().then(r => { S.veterans = r.veterans || []; if (S.view === 'new' && S.draft && !S.draft.join && S.veterans.some(v => v.system === S.draft.system)) { if (window._keepNew) window._keepNew(); renderNew(); } }).catch(() => { S.veterans = []; });
  }

  /** Charakter im Assistenten erzeugen. reroll: neue Grundwerte würfeln */
  function draftChar(d, reroll) {
    if (reroll || !d.baseStats || d.baseSys !== d.system) {
      d.baseStats = Rules.rollStats(d.system); d.baseSys = d.system; d.aged = null; d.alloc = null;
      if (d.gen && (d.gen.sys !== d.system || !['dnd', 'dg'].includes(d.system) && !(d.system === 'cp' && d.gen.method === 'fast'))) d.gen = null;
    }
    if (d.system === 'coc') {
      // Alterseinflüsse einmal würfeln (BI-Verbesserung, Glück), danach Punkte nach den Erschaffungsregeln verteilen
      if (!d.aged || d.aged.age !== d.age) { d.aged = Rules.cocAgeStats(d.baseStats, d.age); d.alloc = null; }
      const occ = Rules.cocOcc(d.occupation) || Rules.system('coc').occupations[0];
      if (!d.alloc || d.allocOcc !== occ.id) { d.alloc = Rules.cocAutoAlloc(occ, d.aged.stats); d.allocOcc = occ.id; }
      d.character = Rules.createCharacter('coc', { occupation: occ.id, stats: d.aged.stats, age: d.age, luck: d.aged.luck, alloc: d.alloc });
      return;
    }
    d.character = isF(d.system) ? Rules.createCharacter(d.system, Object.assign({ occupation: d.occupation, rawStats: d.baseStats, customOcc: d.occupation === 'custom' ? d.customOcc : null, species: d.dsaSpecies || 'human', years: d.brYears || 'seasoned', replicant: !!d.brRep, race: d.dndRace || 'human', background: d.dndBg, style: d.dndStyle, skills: d.system === 'dnd' ? d.dndSkills : undefined, raceCantrip: d.dndCantrip }, genOpts(d)))
      : Rules.createCharacter(d.system, Object.assign({ occupation: d.occupation, stats: d.baseStats, choice: d.dgChoice, picks: d.dgPicks }, genOpts(d)));
    if (d.system === 'dnd') { d.dndSkills = d.character.classSkills || null; d.dndBg = d.character.background; }
    if (d.system === 'dg') {
      // Bindungen: Anzahl laut Beruf
      const n = (Rules.system('dg').occupations.find(o => o.id === d.occupation) || {}).bonds || 3;
      d.bonds = (d.bonds || []).slice(0, n); while (d.bonds.length < n) d.bonds.push('');
      d.dgChoice = d.character.dgChoice; d.dgPicks = d.character.dgPicks;
    }
  }

  /** D&D-Erschaffung: Volk, Hintergrund, Kampfstil, Klassenfertigkeiten */
  function dndCreateHtml(d, occ) {
    const L = lang(); const ch = d.character; const de = L === 'de'; const nm = x => x[de ? 'de' : 'en'];
    const races = Rules.DND_RACES, bgs = Rules.DND_BACKGROUNDS, styles = Rules.DND_STYLES;
    const race = races[ch.race] || races.human; const bg = bgs[ch.background];
    const sk = occ.skillChoice; const bgSk = bg ? bg.skills : [];
    const cantrips = Rules.DND_SPELLS.filter(s => s[3] === 0 && s[4].split(' ').includes('wizard'));
    return `<div class="grid3 dnd-make">
      <label>${esc(t('dnd.race'))}<select id="dndRace">${Object.entries(races).map(([id, x]) => `<option value="${id}" ${id === ch.race ? 'selected' : ''}>${esc(nm(x))}</option>`).join('')}</select></label>
      <label>${esc(t('dnd.bg'))}<select id="dndBg">${Object.entries(bgs).map(([id, x]) => `<option value="${id}" ${id === ch.background ? 'selected' : ''}>${esc(nm(x))}</option>`).join('')}</select></label>
      ${occ.id === 'fighter' ? `<label>${esc(t('dnd.style'))}<select id="dndStyle">${Object.entries(styles).map(([id, x]) => `<option value="${id}" ${id === ch.style ? 'selected' : ''}>${esc(nm(x))}</option>`).join('')}</select></label>` : ''}
      ${race.cantrip ? `<label>${esc(t('dnd.raceCantrip'))}<select id="dndCantrip">${cantrips.map(s => `<option value="${s[0]}" ${s[0] === ch.raceCantrip ? 'selected' : ''}>${esc(de ? s[2] : s[1])}</option>`).join('')}</select></label>` : ''}
    </div>
    <p class="muted small">${esc(race.traits[de ? 'de' : 'en'])} ${esc(t('dnd.speed'))} ${esc(de ? String(race.speed * 3 / 10).replace('.', ',') + ' m' : race.speed + ' ft')}.${bg ? ' ' + esc(t('dnd.bgHint', { b: nm(bg), s: bg.skills.map(id => Rules.skillLabel('dnd', id, L)).join(', '), g: bg.gold })) + ' ' + esc(bg.feature[de ? 'de' : 'en']) : ''}${occ.id === 'fighter' && styles[ch.style] ? ' ' + esc(nm(styles[ch.style])) + ': ' + esc(styles[ch.style].text[de ? 'de' : 'en']) : ''}</p>
    ${sk ? `<div class="dnd-skills"><b>${esc(t('dnd.skills', { n: sk.n }))}</b><div class="chips">${sk.from.map(id => { const fromBg = bgSk.includes(id); const on = (ch.classSkills || []).includes(id); return `<label class="chip ${fromBg ? 'muted' : ''}"><input type="checkbox" data-dndskill="${id}" ${on || fromBg ? 'checked' : ''} ${fromBg ? 'disabled' : ''}> ${esc(Rules.skillLabel('dnd', id, L))}</label>`; }).join('')}</div>
      ${occ.id === 'rogue' ? `<p class="muted small">${esc(t('dnd.expertise'))}: ${esc((ch.expertise || []).map(id => Rules.skillLabel('dnd', id, L)).join(', '))}</p>` : ''}</div>` : ''}`;
  }
  /** D&D-Bogen: Volk, Hintergrund, Trefferwürfel, Todesrettungswürfe, Klassenmerkmale, Rasten */
  function dndSheetHtml(ch, ed) {
    const L = lang(); const de = L === 'de'; const nm = x => x ? x[de ? 'de' : 'en'] : '—';
    const race = Rules.DND_RACES[ch.race]; const bg = Rules.DND_BACKGROUNDS[ch.background];
    const hd = Rules.dndHitDice(ch); const res = Rules.dndResources(ch);
    const dead = (ch.conditions || []).includes('dead');
    const dying = ch.hp.cur === 0 && !dead;
    const pips = n => Array.from({ length: 3 }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
    const feats = Rules.dndFeatures(ch, L);
    const btn = r => r.id === 'channel'
      ? ['preserve', 'turn'].map(m => `<button class="btn ghost small" data-feat="channel" data-mode="${m}" ${r.left ? '' : 'disabled'}>${esc(t('dnd.channel.' + m))} (${r.left}/${r.max})</button>`).join('')
      : `<button class="btn ghost small" data-feat="${r.id}" ${r.left ? '' : 'disabled'} title="${esc(t(r.rest === 'short' ? 'dnd.perShort' : 'dnd.perLong'))}">${esc(nm(r.name))} (${r.left}/${r.max})</button>`;
    return `<p class="muted small dnd-base">${race ? esc(nm(race)) + ' · ' : ''}${bg ? esc(nm(bg)) + ' · ' : ''}${esc(t('dnd.speed'))} <b>${esc(de ? String((ch.speed || 30) * 3 / 10).replace('.', ',') + ' m' : (ch.speed || 30) + ' ft')}</b> · ${esc(t('dnd.hd'))} <b>${hd.left}/${hd.max}</b> (${de ? 'W' : 'd'}${hd.die}) · ${esc(t('dnd.attacks'))} <b>${Rules.dndAttacks(ch)}</b></p>
      ${dying ? `<div class="dnd-death"><span>${esc(t('dnd.death'))}</span><span class="pips ok" title="✓">${pips((ch.death || {}).s | 0)}</span><span class="pips bad" title="✗">${pips((ch.death || {}).f | 0)}</span>${(ch.conditions || []).includes('stabilized') ? `<b>${esc(t('cond.stabilized'))}</b>` : `<button class="btn primary small" id="dndDeath">${esc(t('dnd.deathSave'))}</button>`}</div>` : ''}
      ${!ed && res.length ? `<div class="row wrap dnd-res">${res.map(btn).join('')}</div>` : ''}
      ${!ed ? `<div class="row wrap dnd-rest"><select id="dndHdN" aria-label="${esc(t('dnd.hd'))}">${Array.from({ length: hd.left + 1 }, (_, i) => `<option value="${i}" ${i === Math.min(1, hd.left) ? 'selected' : ''}>${i} ${esc(t('dnd.hdShort'))}</option>`).join('')}</select><button class="btn ghost small" id="dndShort" ${dead ? 'disabled' : ''}>${esc(t('dnd.short'))}</button><button class="btn ghost small" id="dndLong" ${dead ? 'disabled' : ''}>${esc(t('dnd.long'))}</button></div>` : ''}
      ${feats.length || race || bg ? `<details class="dnd-feat"><summary>${esc(t('dnd.features'))}</summary><dl>${feats.map(([n, x]) => `<dt>${esc(n)}</dt><dd>${esc(x)}</dd>`).join('')}${race ? `<dt>${esc(nm(race))}</dt><dd>${esc(race.traits[de ? 'de' : 'en'])}</dd>` : ''}${bg ? `<dt>${esc(nm(bg))}</dt><dd>${esc(bg.feature[de ? 'de' : 'en'])}</dd>` : ''}</dl></details>` : ''}`;
  }
  function dndDeathText(r, L) {
    const de = L !== 'en';
    const out = { revive: de ? 'NATÜRLICHE 20 – kommt mit 1 TP zu sich' : 'NATURAL 20 – wakes up with 1 HP', stable: de ? 'drei Erfolge – STABIL' : 'three successes – STABLE', dead: de ? 'drei Fehlschläge – TOT' : 'three failures – DEAD', success: de ? 'Erfolg' : 'success', fail: de ? 'Fehlschlag' : 'failure' }[r.outcome];
    return `${de ? 'Todesrettungswurf' : 'Death save'}: ${de ? 'W20' : 'd20'} ${r.rolls.join(' → ')} ⇒ ${out} (${r.s} ✓ / ${r.f} ✗)`;
  }
  function bindDndSheet(el, ch) {
    const story = (line, deed) => {
      pushMsg('engine', (MP() ? ch.name + ': ' : '') + line); logRoll(line);
      markDirty(); renderSide();
      if (deed) act(deed);
    };
    $$('[data-feat]', el).forEach(b => (b.onclick = () => {
      if (spellBusy()) return toast(t('spell.wait'), 'bad');
      const r = Rules.dndUseFeature(ch, b.dataset.feat, { mode: b.dataset.mode });
      if (!r.ok) return toast(t(r.error === 'nothing' ? 'dnd.nothing' : 'dnd.used'), 'bad');
      const nde = narrLang() !== 'en'; const n = r.name[nde ? 'de' : 'en'];
      let line = n;
      if (r.heal) line += `: ${nde ? 'TP' : 'HP'} +${r.heal.amount} (${Dice.describe(r.heal.roll)}) → ${ch.hp.cur}/${ch.hp.max}`;
      if (r.slots) line += `: ${nde ? 'Zauberplätze zurück' : 'slots recovered'} ${r.slots.map(x => (nde ? 'Grad ' : 'L') + x).join(', ')}`;
      if (r.roll !== undefined) line += `: ${nde ? 'W100' : 'd100'} ${r.roll} ${nde ? 'gegen' : 'vs'} ${ch.level} ⇒ ${r.success ? (nde ? 'DEINE GOTTHEIT GREIFT EIN' : 'YOUR DEITY INTERVENES') : (nde ? 'keine Antwort' : 'no answer')}`;
      if (r.id === 'channel') line = `${n} – ${t('dnd.channel.' + r.mode)}: ` + (r.mode === 'preserve' ? (nde ? `bis zu ${r.pool} TP auf Wesen in 9 m verteilen (je höchstens bis zur Hälfte ihrer TP)` : `split up to ${r.pool} HP among creatures within 30 ft (each up to half its HP)`) : (nde ? `Untote in 9 m: Rettungswurf Weisheit gegen SG ${r.dc}, sonst fliehen sie 1 Minute` : `undead within 30 ft: Wisdom save vs DC ${r.dc} or they flee for 1 minute`));
      if (r.left !== undefined) line += nde ? ` (noch ${r.left})` : ` (${r.left} left)`;
      story(line, nde ? `Ich setze „${r.id === 'channel' ? t('dnd.channel.' + r.mode) : n}“ ein.` : `I use "${r.id === 'channel' ? t('dnd.channel.' + r.mode) : n}".`);
    }));
    const death = $('#dndDeath', el);
    if (death) death.onclick = () => { const r = Rules.dndDeathSave(ch); if (r) story(dndDeathText(r, narrLang()), null); };
    const rest = kind => {
      if (spellBusy()) return toast(t('spell.wait'), 'bad');
      const r = kind === 'short' ? Rules.dndShortRest(ch, +($('#dndHdN', el) || { value: 1 }).value) : Rules.dndLongRest(ch);
      if (r.error) return toast(t('dnd.cantRest'), 'bad');
      const nde = narrLang() !== 'en';
      story(restLine(ch, r, narrLang()), kind === 'short' ? (nde ? 'Ich lege eine kurze Rast ein.' : 'I take a short rest.') : (nde ? 'Ich lege eine lange Rast ein.' : 'I take a long rest.'));
    };
    const sb = $('#dndShort', el); if (sb) sb.onclick = () => rest('short');
    const lb = $('#dndLong', el); if (lb) lb.onclick = () => rest('long');
  }

  /** DSA-Erschaffung: Spezies, Kultur, Kampftechniken, Zauber */
  function dsaCreateHtml(d, occ) {
    const L = lang(); const ch = d.character; const de = L === 'de';
    const sp = Rules.DSA_SPECIES; const fixed = occ.species;
    const kts = Rules.DSA_KT.filter(k => (ch.kt[k[0]] || 6) > 6).map(k => `${de ? k[2] : k[1]} ${ch.kt[k[0]]}`).join(' · ');
    const spells = Rules.spellsOf(ch, L).map(x => `${Rules.spellName(x, L)} ${x.fw ?? ''}`).join(' · ');
    const cult = Rules.DSA_CULTURE[ch.species] || {};
    return `<div class="grid2 dsa-make">
      <label>${esc(t('dsa.species'))}<select id="dsaSpecies" ${fixed ? 'disabled' : ''}>${Object.entries(sp).map(([id, x]) => `<option value="${id}" ${id === ch.species ? 'selected' : ''}>${esc(x[de ? 'de' : 'en'])}</option>`).join('')}</select></label>
      <p class="muted small">${esc(t('dsa.makeHint', { c: cult.de || '', le: (sp[ch.species] || sp.human).le, sk: ch.sk, zk: ch.zk }))}${fixed ? ' ' + esc(t('dsa.speciesFixed')) : ''}</p>
    </div>
    <p class="muted small">${esc(t('dsa.kt'))}: ${esc(kts)}${spells ? `<br>${esc(t(ch.ap && ch.ap.kind === 'kap' ? 'tab.liturgies' : 'tab.spells'))}: ${esc(spells)}` : ''}</p>`;
  }

  /** CoC-Erschaffung: Alterseinflüsse und frei verteilbare Fertigkeitspunkte */
  function cocCreateHtml(d) {
    const L = lang(); const ch = d.character; const sys = Rules.system('coc');
    const occ = Rules.cocOcc(d.occupation) || sys.occupations[0];
    const a = d.aged || { loss: {}, edu: [] };
    const statN = k => sys.statNames[L][k];
    const lossTxt = Object.entries(a.loss || {}).filter(([, v]) => v).map(([k, v]) => `${statN(k)} −${v}`).join(', ');
    const eduTxt = (a.edu || []).map(e => e.gain ? `${e.roll} → +${e.gain}` : `${e.roll} → ±0`).join(' · ');
    const mv = Rules.cocAgeMove(d.age);
    const ageLine = [lossTxt, eduTxt ? `${t('alloc.eduRolls')}: ${eduTxt}` : '', mv ? `${t('sheet.move')} −${mv}` : '', d.age < 20 ? t('alloc.teenLuck') : ''].filter(Boolean).join(' · ');
    const chk = Rules.cocAllocCheck(occ, ch.stats, d.alloc);
    const own = new Set(Rules.occSkillList(occ).concat(occ.skills));
    const base = Rules.baseSkills('coc', ch.stats);
    const ptsTxt = occ.pts.any ? `${t('alloc.edu')}×2 + (${occ.pts.any.map(statN).join(` ${t('alloc.or')} `)})×2` : `${t('alloc.edu')}×${occ.pts.edu}`;
    const rows = sys.skills.filter(([id]) => id !== 'mythos').map(([id, , , , fl]) => {
      const o = d.alloc.occ[id] | 0, h = d.alloc.hobby[id] | 0;
      const isOwn = occ.skills.includes(id);
      const hide = fl && (fl.rare || fl.modern) && !o && !h && !own.has(id);
      return `<tr class="${isOwn ? 'own' : own.has(id) ? 'sugg' : ''} ${hide ? 'rare' : ''}" data-row="${id}"><td>${isOwn ? '★ ' : own.has(id) ? '☆ ' : ''}${esc(Rules.skillLabel('coc', id, L))}</td><td class="an">${base[id]}</td>
        <td><input type="number" min="0" max="99" data-ao="${id}" value="${o || ''}" ${id === 'credit' ? `title="${occ.credit[0]}–${occ.credit[1]}"` : ''}></td>
        <td>${id === 'credit' ? '' : `<input type="number" min="0" max="99" data-ah="${id}" value="${h || ''}">`}</td><td class="an" data-tot="${id}">${base[id] + o + h}</td></tr>`;
    }).join('');
    return `<p class="muted small age-note">${esc(t('alloc.age', { n: d.age }))}: ${esc(ageLine || '—')}</p>
      <details class="alloc" id="allocBox"><summary>${esc(t('alloc.title'))} <span id="allocSum" class="muted small"></span></summary>
        <p class="muted small">${esc(t('alloc.help', { pts: ptsTxt, credit: `${occ.credit[0]}–${occ.credit[1]}`, social: occ.social | 0, free: Rules.occFreeSlots(occ) }))}</p>
        <div class="row wrap"><button type="button" class="btn ghost small" id="allocAuto">${esc(t('alloc.auto'))}</button><button type="button" class="btn ghost small" id="allocClear">${esc(t('alloc.clear'))}</button><label class="inline small"><input type="checkbox" id="allocRare"> ${esc(t('alloc.showRare'))}</label></div>
        <div class="alloc-wrap"><table class="alloc-t"><thead><tr><th>${esc(t('sheet.skills'))}</th><th>${esc(t('alloc.base'))}</th><th>${esc(t('alloc.occ'))}</th><th>${esc(t('alloc.hobby'))}</th><th>${esc(t('alloc.total'))}</th></tr></thead><tbody>${rows}</tbody></table></div>
        <p class="alloc-err small" id="allocErr"></p>
      </details>`;
  }
  function bindCocCreate(d) {
    const box = $('#allocBox'); if (!box) return;
    if (d.allocOpen) box.open = true;
    box.ontoggle = () => { d.allocOpen = box.open; };
    const occ = () => Rules.cocOcc(d.occupation) || Rules.system('coc').occupations[0];
    const refresh = () => {
      const ch = d.character; const base = Rules.baseSkills('coc', ch.stats);
      const chk = Rules.cocAllocCheck(occ(), ch.stats, d.alloc);
      $('#allocSum').textContent = `${t('alloc.occ')} ${chk.used.occ}/${chk.pools.occ} · ${t('alloc.hobby')} ${chk.used.hobby}/${chk.pools.hobby}`;
      $('#allocSum').classList.toggle('bad-text', chk.errs.length > 0);
      $('#allocErr').textContent = chk.errs.map(e => t('alloc.err.' + e)).join(' ');
      $$('[data-tot]', box).forEach(td => { const id = td.dataset.tot; td.textContent = base[id] + (d.alloc.occ[id] | 0) + (d.alloc.hobby[id] | 0); });
      const top = Object.keys(ch.skills).filter(id => id !== 'credit' && id !== 'ownlang').map(id => [id, ch.skills[id]]).sort((a, b) => b[1] - a[1]).slice(0, 8);
      $('#topSkills').textContent = `${t('new.topSkills')}: ` + top.map(([id, v]) => `${Rules.skillLabel('coc', id, lang())} ${v}`).join(' · ');
    };
    const rebuild = () => { d.character = Rules.createCharacter('coc', { occupation: occ().id, stats: d.aged.stats, age: d.age, luck: d.aged.luck, alloc: d.alloc }); refresh(); };
    $$('[data-ao]', box).forEach(i => (i.oninput = () => { const v = Math.max(0, Math.min(99, parseInt(i.value, 10) || 0)); if (v) d.alloc.occ[i.dataset.ao] = v; else delete d.alloc.occ[i.dataset.ao]; rebuild(); }));
    $$('[data-ah]', box).forEach(i => (i.oninput = () => { const v = Math.max(0, Math.min(99, parseInt(i.value, 10) || 0)); if (v) d.alloc.hobby[i.dataset.ah] = v; else delete d.alloc.hobby[i.dataset.ah]; rebuild(); }));
    const rare = $('#allocRare'); rare.onchange = () => box.classList.toggle('show-rare', rare.checked);
    $('#allocAuto').onclick = () => { d.alloc = Rules.cocAutoAlloc(occ(), d.aged.stats); d.allocOpen = true; draftChar(d, false); renderNew(); };
    $('#allocClear').onclick = () => { d.alloc = { occ: { credit: occ().credit[0] }, hobby: {} }; d.allocOpen = true; draftChar(d, false); renderNew(); };
    refresh();
  }

  /* ---------- Eigene Werteverteilung bei der Erschaffung (D&D, Delta Green, Blade Runner, Cyberpunk 2020, DSA) ---------- */
  const GEN_SYS = ['dnd', 'dg', 'br', 'cp', 'dsa'];
  const genOn = d => d.gen && d.gen.sys === d.system;
  const descVals = o => Object.values(o).map(Number).sort((a, b) => b - a);
  /** Zuordnung Eigenschaft → Index in der absteigend sortierten Werteliste, so dass „stats“ herauskommt */
  function permFrom(keys, values, stats) {
    const used = new Set(); const p = {};
    for (const k of keys) { const i = values.findIndex((v, j) => v === stats[k] && !used.has(j)); p[k] = i; used.add(i); }
    keys.filter(k => p[k] < 0).forEach(k => { const i = values.findIndex((v, j) => !used.has(j)); p[k] = i; used.add(i); });
    return p;
  }
  const permStats = (keys, values, perm) => Object.fromEntries(keys.map(k => [k, values[perm[k]]]));
  function genOcc(d) { const sys = Rules.system(d.system); return (d.occupation === 'custom' && d.customOcc) || sys.occupations.find(o => o.id === d.occupation) || sys.occupations[0]; }
  function genValues(d, g) {
    if (d.system === 'dnd') return g.method === 'array' ? Rules.DND_ARRAY.slice() : descVals(d.baseStats);
    if (d.system === 'dg' || d.system === 'cp') return descVals(d.baseStats);
    return [];
  }
  /** Startzustand der eigenen Verteilung aus dem automatisch erzeugten Charakter */
  function genInit(d) {
    const ch = d.character; const keys = Rules.system(d.system).stats; const occ = genOcc(d);
    const g = { sys: d.system };
    if (d.system === 'dnd') {
      g.method = 'roll'; const vals = descVals(d.baseStats);
      g.perm = Object.fromEntries((occ.prio || keys).map((k, i) => [k, i]));
      g.buy = Object.fromEntries((occ.prio || keys).map((k, i) => [k, Rules.DND_ARRAY[i]]));
      if (vals.length !== 6) g.method = 'array';
    } else if (d.system === 'dg') {
      g.method = 'roll'; g.perm = permFrom(keys, descVals(d.baseStats), ch.stats);
      g.buy = Object.fromEntries(keys.map(k => [k, 12]));
    } else if (d.system === 'br') {
      g.stats = Object.assign({}, ch.stats); g.skills = Object.assign({}, ch.skills);
    } else if (d.system === 'cp') {
      g.method = 'fast'; g.perm = permFrom(keys, descVals(d.baseStats), ch.stats);
      g.level = 'minorhero'; g.pool = 0; g.stats = Object.assign({}, ch.stats); g.skills = Object.assign({}, ch.skills);
    } else if (d.system === 'dsa') {
      g.base = Object.assign({}, ch.baseStats || ch.stats); g.any = ch.anyStat || Rules.dsaPrio(occ)[0];
      g.skills = Object.assign({}, ch.skills); g.kt = Object.assign({}, ch.kt); g.spellFw = Object.assign({}, ch.spellFw);
    }
    return g;
  }
  /** Zusätzliche Optionen für createCharacter aus der eigenen Verteilung */
  function genOpts(d) {
    if (!genOn(d)) return {};
    const g = d.gen; const keys = Rules.system(d.system).stats;
    if (d.system === 'dnd') return { stats: g.method === 'buy' ? Object.assign({}, g.buy) : permStats(keys, genValues(d, g), g.perm) };
    if (d.system === 'dg') return { stats: g.method === 'buy' ? Object.assign({}, g.buy) : permStats(keys, genValues(d, g), g.perm) };
    if (d.system === 'br') return { stats: Object.assign({}, g.stats), skills: Object.assign({}, g.skills) };
    if (d.system === 'cp') return { stats: g.method === 'fast' ? permStats(keys, genValues(d, g), g.perm) : Object.assign({}, g.stats), skills: Object.assign({}, g.skills) };
    if (d.system === 'dsa') return { baseStats: Object.assign({}, g.base), anyStat: g.any, skills: g.skills, kt: g.kt, spellFw: g.spellFw };
    return {};
  }
  function cpStatPool(g) { return g.method === 'random' ? g.pool : g.method === 'cinematic' ? (Rules.CP_CINEMATIC.find(x => x[0] === g.level) || Rules.CP_CINEMATIC[3])[1] : 0; }
  /** Prüfung der eigenen Verteilung: { errs, sum } */
  function genCheck(d) {
    if (!genOn(d)) return { errs: [], sum: '' };
    const g = d.gen; const ch = d.character; const occ = genOcc(d);
    const pts = (u, p, k) => `${t(k)} ${u}/${p}`;
    if (d.system === 'dnd') { const c = Rules.dndGenCheck(g.method, genOpts(d).stats, genValues(d, g)); return { errs: c.errs, sum: g.method === 'buy' ? pts(c.used, c.pool, 'gen.points') : '' }; }
    if (d.system === 'dg') { const c = Rules.dgGenCheck(g.method, genOpts(d).stats, genValues(d, g)); return { errs: c.errs, sum: g.method === 'buy' ? pts(c.used, c.pool, 'gen.points') : '' }; }
    if (d.system === 'br') { const c = Rules.brGenCheck(occ, d.brYears || 'seasoned', ch.replicant, g.stats, g.skills); return { errs: c.errs, sum: `${pts(c.attr.used, c.attr.pool, 'gen.br.attr')} · ${pts(c.skill.used, c.skill.pool, 'gen.br.skill')}` }; }
    if (d.system === 'cp') {
      const c = Rules.cpGenCheck(occ, ch.stats, g.skills, cpStatPool(g));
      return { errs: c.errs, sum: [g.method !== 'fast' ? pts(c.stat.used, c.stat.pool, 'gen.cp.stats') : '', pts(c.career.used, c.career.pool, 'gen.cp.career'), pts(c.pickup.used, c.pickup.pool, 'gen.cp.pickup')].filter(Boolean).join(' · ') };
    }
    if (d.system === 'dsa') { const c = Rules.dsaGenCheck(ch); return { errs: c.errs, sum: `${pts(c.used, c.pool, 'gen.dsa.ap')} · ${pts(c.sum, Rules.DSA_EXP.sum, 'gen.dsa.attr')}` }; }
    return { errs: [], sum: '' };
  }
  const numIn = (attr, id, v, min, max) => `<input type="number" ${attr}="${id}" value="${v}" min="${min}" max="${max}">`;
  const brOpts = (v, min) => [12, 10, 8, 6].filter(x => x >= (min || 6)).map(x => `<option value="${x}" ${x === v ? 'selected' : ''}>${'ABCD'[(12 - x) / 2]} · ${esc(Rules.dieLabel(x))}</option>`).join('');
  function permSelect(k, values, perm) {
    return `<select data-perm="${k}">${values.map((v, i) => `<option value="${i}" ${perm[k] === i ? 'selected' : ''}>${v}</option>`).join('')}</select>`;
  }
  /** Inhalt des aufklappbaren Bereichs „Werte selbst verteilen“ */
  function genHtml(d) {
    if (!GEN_SYS.includes(d.system)) return '';
    const L = lang(); const de = L === 'de'; const ch = d.character; const sys = Rules.system(d.system); const occ = genOcc(d);
    const g = genOn(d) ? d.gen : genInit(d);
    const keys = sys.stats; const sn = k => sys.statNames[L][k];
    const method = list => `<label class="inline">${esc(t('gen.method'))} <select id="genMethod">${list.map(m => `<option value="${m}" ${g.method === m ? 'selected' : ''}>${esc(t('gen.' + d.system + '.' + m))}</option>`).join('')}</select></label>`;
    let body = '';
    if (d.system === 'dnd' || d.system === 'dg') {
      const vals = genValues(d, g); const buy = g.method === 'buy';
      const st = buy ? g.buy : permStats(keys, vals, g.perm);
      const rows = keys.map(k => {
        const inp = buy ? numIn('data-gbuy', k, st[k], d.system === 'dnd' ? 8 : 3, d.system === 'dnd' ? 15 : 18) : permSelect(k, vals, g.perm);
        const extra = d.system === 'dnd' ? `<td class="an">${Rules.signed(ch.stats[k] - st[k])}</td><td class="an" data-gout="${k}">${ch.stats[k]}</td>${buy ? `<td class="an" data-gcost="${k}">${Rules.DND_BUY_COST[st[k]] ?? '–'}</td>` : ''}`
          : `<td class="an" data-gout="${k}">${ch.stats[k] * 5}%</td>`;
        return `<tr class="${(occ.prio || []).slice(0, 2).includes(k) ? 'own' : ''}"><td>${esc(sn(k))}</td><td>${inp}</td>${extra}</tr>`;
      }).join('');
      const head = d.system === 'dnd' ? `<th>${esc(t('gen.base'))}</th><th>${esc(t('gen.dnd.race'))}</th><th>${esc(t('alloc.total'))}</th>${buy ? `<th>${esc(t('gen.cost'))}</th>` : ''}` : `<th>${esc(t('gen.value'))}</th><th>×5</th>`;
      body = `<div class="row wrap">${method(['roll', d.system === 'dnd' ? 'array' : null, 'buy'].filter(Boolean))}</div>
        <p class="muted small">${esc(t('gen.' + d.system + '.help.' + g.method))}</p>
        <table class="alloc-t gen-t"><thead><tr><th>${esc(t('gen.stat'))}</th>${head}</tr></thead><tbody>${rows}</tbody></table>`;
    } else if (d.system === 'br') {
      const y = Rules.BR_YEARS.find(x => x[0] === (d.brYears || 'seasoned')) || Rules.BR_YEARS[1];
      body = `<p class="muted small">${esc(t('gen.br.help', { a: y[3], s: y[4], k: sn(occ.key) }))}${ch.replicant ? ' ' + esc(t('gen.br.rep')) : ''}</p>
        <div class="gen-grid">${keys.map(k => `<label class="${k === occ.key ? 'own' : ''}">${k === occ.key ? '★ ' : ''}${esc(sn(k))}<select data-gbr="${k}">${brOpts(g.stats[k])}</select></label>`).join('')}</div>
        <div class="gen-grid">${Rules.system('br').skills.map(([id]) => { const key = occ.keySkills.includes(id); return `<label class="${key ? 'own' : ''}">${key ? '★ ' : ''}${esc(Rules.skillLabel('br', id, L))}<select data-gbrs="${id}">${brOpts(g.skills[id] || 6)}</select></label>`; }).join('')}</div>`;
    } else if (d.system === 'cp') {
      const vals = genValues(d, g);
      const stats = keys.map(k => `<label class="${occ.key.includes(k) ? 'own' : ''}">${esc(sn(k))} (${k})${g.method === 'fast' ? permSelect(k, vals, g.perm) : numIn('data-gcp', k, g.stats[k], 2, 10)}</label>`).join('');
      const car = occ.career;
      const sk = Rules.system('cp').skills;
      const row = ([id, , , st]) => `<tr class="${car.includes(id) ? 'own' : ''}"><td>${id === car[0] ? '★ ' : ''}${esc(Rules.skillLabel('cp', id, L))}</td><td class="an">${st}</td><td>${numIn('data-gsk', id, g.skills[id] | 0, 0, 10)}</td><td class="an" data-gout="${id}">${(ch.stats[st] || 0) + (g.skills[id] | 0)}</td></tr>`;
      const head = `<thead><tr><th>${esc(t('sheet.skills'))}</th><th></th><th>${esc(t('gen.points'))}</th><th>${esc(t('gen.cp.total'))}</th></tr></thead>`;
      body = `<div class="row wrap">${method(['fast', 'random', 'cinematic'])}
          ${g.method === 'cinematic' ? `<label class="inline">${esc(t('gen.cp.level'))} <select id="genLevel">${Rules.CP_CINEMATIC.map(([id, p]) => `<option value="${id}" ${g.level === id ? 'selected' : ''}>${esc(t('gen.cp.lv.' + id))} (${p})</option>`).join('')}</select></label>` : ''}
          ${g.method === 'random' ? `<span class="muted small">${de ? '9W10' : '9d10'} = <b>${g.pool}</b></span><button type="button" class="btn ghost small" id="genRoll">${ICON_DIE} ${esc(t('new.reroll'))}</button>` : ''}</div>
        <p class="muted small">${esc(t('gen.cp.help.' + g.method))} ${esc(t('gen.cp.skillHelp'))}</p>
        <div class="gen-grid">${stats}</div>
        <h4>${esc(t('gen.cp.careerT'))}</h4><table class="alloc-t gen-t">${head}<tbody>${sk.filter(x => car.includes(x[0])).sort((a, b) => car.indexOf(a[0]) - car.indexOf(b[0])).map(row).join('')}</tbody></table>
        <h4>${esc(t('gen.cp.pickupT'))}</h4><div class="alloc-wrap"><table class="alloc-t gen-t">${head}<tbody>${sk.filter(x => !car.includes(x[0]) && !x[5]).map(row).join('')}</tbody></table></div>`;
    } else if (d.system === 'dsa') {
      const sp = Rules.DSA_SPECIES[ch.species] || Rules.DSA_SPECIES.human;
      const statRows = keys.map(k => `<tr><td>${esc(sn(k))} (${k})</td><td>${numIn('data-gdsa', k, g.base[k], 8, Rules.DSA_EXP.attr)}</td><td class="an">${Rules.signed(ch.stats[k] - g.base[k])}</td><td class="an" data-gout="${k}">${ch.stats[k]}</td></tr>`).join('');
      const head = `<thead><tr><th></th><th>${esc(t('gen.value'))}</th><th>${esc(t('gen.dsa.skt'))}</th></tr></thead>`;
      const kts = Rules.DSA_KT.map(k => `<tr class="${(g.kt[k[0]] || 6) > 6 ? 'own' : ''}"><td>${esc(de ? k[2] : k[1])}</td><td>${numIn('data-gkt', k[0], g.kt[k[0]] || 6, 6, Rules.DSA_EXP.kt)}</td><td class="an">${k[4]}</td></tr>`).join('');
      const tal = Rules.system('dsa').skills.filter(x => x[4]).map(x => `<tr class="${(g.skills[x[0]] | 0) > 0 ? 'own' : ''}"><td>${esc(de ? x[2] : x[1])} <span class="muted small">${x[4].join('/')}</span></td><td>${numIn('data-gsk', x[0], g.skills[x[0]] | 0, 0, Rules.DSA_EXP.skill)}</td><td class="an">${x[5]}</td></tr>`).join('');
      const spl = Rules.DSA_SPELLS.filter(x => g.spellFw[x[0]] !== undefined).map(x => `<tr class="own"><td>${esc(de ? x[1] : x[2])}</td><td>${numIn('data-gspell', x[0], g.spellFw[x[0]] | 0, 0, Rules.DSA_EXP.spell)}</td><td class="an">${x[6]}</td></tr>`).join('');
      body = `<p class="muted small">${esc(t('gen.dsa.help'))}</p>
        ${sp.mods.any ? `<label class="inline">${esc(t('gen.dsa.any'))} <select id="genAny">${keys.map(k => `<option value="${k}" ${g.any === k ? 'selected' : ''}>${esc(sn(k))}</option>`).join('')}</select></label>` : ''}
        <table class="alloc-t gen-t"><thead><tr><th>${esc(t('gen.stat'))}</th><th>${esc(t('gen.base'))}</th><th>${esc(t('dsa.species'))}</th><th>${esc(t('alloc.total'))}</th></tr></thead><tbody>${statRows}</tbody></table>
        <h4>${esc(t('dsa.kt'))}</h4><div class="alloc-wrap short"><table class="alloc-t gen-t">${head}<tbody>${kts}</tbody></table></div>
        ${spl ? `<h4>${esc(t(ch.ap && ch.ap.kind === 'kap' ? 'tab.liturgies' : 'tab.spells'))}</h4><table class="alloc-t gen-t">${head}<tbody>${spl}</tbody></table>` : ''}
        <h4>${esc(t('gen.dsa.talents'))}</h4><div class="alloc-wrap"><table class="alloc-t gen-t">${head}<tbody>${tal}</tbody></table></div>`;
    }
    const c = genCheck(d);
    return `<details class="alloc gen" id="genBox" ${d.genOpen ? 'open' : ''}><summary>${esc(t('gen.title'))} <span id="genSum" class="muted small ${c.errs.length ? 'bad-text' : ''}">${esc(genOn(d) ? c.sum : t('gen.autoNow'))}</span></summary>
      ${body}
      <div class="row wrap"><button type="button" class="btn ghost small" id="genAuto">${esc(t('alloc.auto'))}</button></div>
      <p class="alloc-err small" id="genErr">${esc(c.errs.map(e => t('gen.err.' + e)).join(' '))}</p>
    </details>`;
  }
  /** Nach einer Änderung: Charakter neu bauen und Anzeige ohne komplettes Neuzeichnen aktualisieren */
  function genRefresh(d) {
    draftChar(d, false);
    const ch = d.character; const box = $('#genBox'); if (!box) return;
    $('.statblock .stats').innerHTML = statsInner(d);
    $('.statblock .derived').innerHTML = derivedInner(ch);
    $('#topSkills').innerHTML = topSkillsInner(d);
    const c = genCheck(d);
    $('#genSum').textContent = c.sum; $('#genSum').classList.toggle('bad-text', c.errs.length > 0);
    $('#genErr').textContent = c.errs.map(e => t('gen.err.' + e)).join(' ');
    $$('[data-gout]', box).forEach(td => {
      const k = td.dataset.gout;
      td.textContent = d.system === 'dg' ? ch.stats[k] * 5 + '%' : d.system === 'cp' ? (() => { const def = Rules.system('cp').skills.find(x => x[0] === k); return def ? (ch.stats[def[3]] || 0) + (d.gen.skills[k] | 0) : ch.stats[k]; })() : ch.stats[k];
    });
    $$('[data-gcost]', box).forEach(td => { const v = d.gen.buy[td.dataset.gcost]; td.textContent = Rules.DND_BUY_COST[v] ?? '–'; });
  }
  function bindGen(d, keep) {
    const box = $('#genBox'); if (!box) return;
    box.ontoggle = () => { d.genOpen = box.open; };
    const g = () => { if (!genOn(d)) d.gen = genInit(d); return d.gen; };
    const full = () => { if (keep) keep(); d.genOpen = true; draftChar(d, false); renderNew(); };
    const clampIn = (i, min, max) => Math.max(min, Math.min(max, parseInt(i.value, 10) || min));
    const m = $('#genMethod', box);
    if (m) m.onchange = () => {
      const x = g(); x.method = m.value;
      if (d.system === 'cp' && x.method !== 'fast') {
        if (x.method === 'random') x.pool = Dice.roll('9d10').total;
        x.stats = Rules.cpSpreadPoints(genOcc(d), cpStatPool(x));
      }
      if (d.system === 'cp') x.skills = Rules.cpAutoSkills(genOcc(d), x.method === 'fast' ? permStats(Rules.system('cp').stats, genValues(d, x), x.perm) : x.stats);
      full();
    };
    const lv = $('#genLevel', box); if (lv) lv.onchange = () => { const x = g(); x.level = lv.value; x.stats = Rules.cpSpreadPoints(genOcc(d), cpStatPool(x)); x.skills = Rules.cpAutoSkills(genOcc(d), x.stats); full(); };
    const rl = $('#genRoll', box); if (rl) rl.onclick = () => { const x = g(); x.pool = Dice.roll('9d10').total; x.stats = Rules.cpSpreadPoints(genOcc(d), x.pool); x.skills = Rules.cpAutoSkills(genOcc(d), x.stats); full(); };
    const an = $('#genAny', box); if (an) an.onchange = () => { g().any = an.value; genRefresh(d); };
    $$('[data-perm]', box).forEach(sel => (sel.onchange = () => {
      const x = g(); const k = sel.dataset.perm; const j = +sel.value;
      const other = Object.keys(x.perm).find(o => o !== k && x.perm[o] === j);
      if (other) { x.perm[other] = x.perm[k]; const os = box.querySelector(`[data-perm="${other}"]`); if (os) os.value = String(x.perm[other]); }
      x.perm[k] = j; genRefresh(d);
    }));
    $$('[data-gbuy]', box).forEach(i => (i.oninput = () => { g().buy[i.dataset.gbuy] = clampIn(i, +i.min, +i.max); genRefresh(d); }));
    $$('[data-gbr]', box).forEach(s => (s.onchange = () => { g().stats[s.dataset.gbr] = +s.value; genRefresh(d); }));
    $$('[data-gbrs]', box).forEach(s => (s.onchange = () => { g().skills[s.dataset.gbrs] = +s.value; genRefresh(d); }));
    $$('[data-gcp]', box).forEach(i => (i.oninput = () => { g().stats[i.dataset.gcp] = clampIn(i, 2, 10); genRefresh(d); }));
    $$('[data-gdsa]', box).forEach(i => (i.oninput = () => { g().base[i.dataset.gdsa] = clampIn(i, 8, Rules.DSA_EXP.attr); genRefresh(d); }));
    $$('[data-gsk]', box).forEach(i => (i.oninput = () => { g().skills[i.dataset.gsk] = clampIn(i, 0, 10); genRefresh(d); }));
    $$('[data-gkt]', box).forEach(i => (i.oninput = () => { g().kt[i.dataset.gkt] = clampIn(i, 6, Rules.DSA_EXP.kt); genRefresh(d); }));
    $$('[data-gspell]', box).forEach(i => (i.oninput = () => { g().spellFw[i.dataset.gspell] = clampIn(i, 0, Rules.DSA_EXP.spell); genRefresh(d); }));
    $('#genAuto', box).onclick = () => { if (keep) keep(); d.gen = null; d.genOpen = true; draftChar(d, false); renderNew(); };
  }
  function statsInner(d) { const ch = d.character; const sys = Rules.system(d.system); const L = lang(); return sys.stats.map(k => `<div class="stat"><span class="k" title="${esc(sys.statNames[L][k])}">${k}</span><span class="v">${statValueHtml(ch, k)}</span></div>`).join(''); }
  function derivedInner(ch) { return derivedList(ch).map(([k, v]) => `<span><b>${esc(k)}</b> ${esc(v)}</span>`).join(''); }
  function topSkillsInner(d) {
    const ch = d.character; const L = lang(); const occ = genOcc(d);
    const topIds = occ.career ? occ.career.slice() : occ.tal ? Object.keys(occ.tal) : occ.keySkills ? occ.keySkills.concat(occ.extra || []) : occ.bonus ? Object.keys(occ.bonus) : occ.skills ? (Array.isArray(occ.skills) ? occ.skills : Object.keys(occ.skills)) : occ.prof.filter(id => !id.startsWith('save_'));
    const top = topIds.map(k => [Rules.skillLabel(d.system, k, L), ch.skills[k] || 0, k]).sort((a, b) => b[1] - a[1]).slice(0, 8);
    return `${esc(t('new.topSkills'))}: ${top.map(([k, v, id]) => `${esc(k)} ${esc(skillValueText(ch, id))}`).join(' · ')}`;
  }

  function renderNew() {
    const d = S.draft; const L = lang(); const sys = Rules.system(d.system);
    const ch = d.character;
    setTheme(d.system);
    const res = derivedList(ch);
    const occ = (d.occupation === 'custom' && d.customOcc) || sys.occupations.find(o => o.id === d.occupation) || sys.occupations[0];
    const ownClass = d.system === 'dsa' || d.system === 'dnd';
    const topIds = occ.career ? occ.career.slice() : occ.tal ? Object.keys(occ.tal) : occ.keySkills ? occ.keySkills.concat(occ.extra || []) : occ.bonus ? Object.keys(occ.bonus) : occ.skills ? (Array.isArray(occ.skills) ? occ.skills : Object.keys(occ.skills)) : occ.prof.filter(id => !id.startsWith('save_'));
    const top = topIds.map(k => [Rules.skillLabel(d.system, k, L), ch.skills[k] || 0, k]).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const heroLabel = d.system === 'br' || d.system === 'cp' ? 'new.character' : isF(d.system) ? 'new.hero' : d.system === 'dg' ? 'new.agent' : 'new.investigator';
    app.innerHTML = `${topBar(`<span>${esc(d.join ? t('mp.joinTitle', { title: S.campaign.title }) : t('new.title'))}</span>`)}
    <main class="wizard ${d.join ? 'joining' : ''}">
      <form id="newForm">
        ${d.join ? `<p class="note">${esc(t('mp.joinLead', { title: S.campaign.title, sys: Rules.system(d.system).name[L] }))}</p>` : ''}
        <section class="step" ${d.join ? 'hidden' : ''}><h2><span class="num">1</span>${esc(t('new.system'))}</h2>
          <div class="sys-pick">
            ${SYSTEM_IDS.map(id => `<label class="sys-card ${id} ${d.system === id ? 'on' : ''}"><input type="radio" name="sys" value="${id}" ${d.system === id ? 'checked' : ''}><span class="sys-art" aria-hidden="true">${Art.cardArt(id)}</span>
              <span class="sys-name">${esc(Rules.system(id).name[L])}</span><span class="sys-desc">${esc(t('new.desc.' + id))}</span></label>`).join('')}
          </div>
        </section>
        <section class="step" ${d.join ? 'hidden' : ''}><h2><span class="num">2</span>${esc(t('new.setting'))}</h2>
          ${modePick(d.mode || 'oneshot', 'newMode')}
          <div class="grid2">
            <label>${esc(t('new.era'))}<select id="era">${ERAS[d.system].map((k, i) => `<option value="${i}" ${d.era == i ? 'selected' : ''}>${esc(t(k))}</option>`).join('')}<option value="custom" ${d.era === 'custom' ? 'selected' : ''}>${esc(t('new.custom'))}</option></select></label>
            <label>${esc(t('new.tone'))}<select id="tone">${TONES[d.system].map((k, i) => `<option value="${i}" ${d.tone == i ? 'selected' : ''}>${esc(t(k))}</option>`).join('')}</select></label>
          </div>
          <label class="${d.era === 'custom' ? '' : 'hidden'}" id="eraCustomWrap">${esc(t('new.eraCustom'))}<input id="eraCustom" value="${esc(d.eraCustom)}" maxlength="120"></label>
          <label>${esc(t('new.idea'))}<textarea id="idea" rows="3" maxlength="1500" placeholder="${esc(t('new.ideaPh.' + d.system))}">${esc(d.idea)}</textarea></label>
          <label class="inline">${esc(t('new.narr'))}<select id="narr"><option value="de" ${d.narrLang === 'de' ? 'selected' : ''}>Deutsch</option><option value="en" ${d.narrLang === 'en' ? 'selected' : ''}>English</option></select></label>
        </section>
        <section class="step ${vetOf(d) ? 'vet-on' : ''}" id="heroStep"><h2>${d.join ? '' : '<span class="num">3</span>'}${esc(t(heroLabel))}</h2>
          ${vetHtml(d)}
          <div class="grid3">
            <label>${esc(t('new.name'))}<input id="cname" value="${esc(d.name)}" ${vetOf(d) ? '' : 'required'} maxlength="60" placeholder="${esc(t('new.namePh.' + d.system))}"></label>
            <label>${esc(t(isF(d.system) ? 'new.occupation.' + d.system : 'new.occupation'))}<select id="occ">${sys.occupations.map(o => `<option value="${o.id}" ${o.id === d.occupation ? 'selected' : ''}>${esc(o[L])}</option>`).join('')}${ownClass ? `<option value="custom" ${d.occupation === 'custom' ? 'selected' : ''}>${esc(d.customOcc ? '★ ' + d.customOcc[L] : t('new.customClass'))}</option>` : ''}</select></label>
            <label>${esc(t('new.age'))}<input id="age" type="number" min="15" max="90" value="${d.age}"></label>
          </div>
          ${ownClass && d.occupation === 'custom' ? `<div class="custom-class">
            <label>${esc(t('new.classDesc'))}<textarea id="occDesc" rows="3" maxlength="800" placeholder="${esc(t('new.classDescPh.' + d.system))}">${esc(d.occDesc || '')}</textarea></label>
            <div class="row wrap"><button type="button" class="btn ${d.customOcc ? 'ghost' : 'primary'} small" id="occGen">✦ ${esc(t(d.customOcc ? 'new.classRegen' : 'new.classGen'))}</button><span id="occStatus" class="muted small"></span></div>
            ${d.customOcc ? `<p class="class-card"><b>${esc(d.customOcc[L])}</b> ${esc(d.customOcc.description)} ${d.customOcc.features ? `<span class="muted">${esc(d.customOcc.features)}</span>` : ''}</p>` : ''}
          </div>` : ''}
          <div class="statblock">
            <div class="stats">${sys.stats.map(k => `<div class="stat"><span class="k" title="${esc(sys.statNames[L][k])}">${k}</span><span class="v">${statValueHtml(ch, k)}</span></div>`).join('')}</div>
            <div class="derived">${res.map(([k, v]) => `<span><b>${esc(k)}</b> ${esc(v)}</span>`).join('')}</div>
            <button type="button" class="btn ghost small" id="reroll" ${d.system === 'br' ? 'hidden' : ''}>${ICON_DIE} ${esc(t('new.reroll'))}</button>
          </div>
          ${d.system === 'coc' ? cocCreateHtml(d) : ''}
          ${d.system === 'dsa' ? dsaCreateHtml(d, occ) : ''}
          ${d.system === 'dnd' ? dndCreateHtml(d, occ) : ''}
          ${d.system === 'br' ? `<div class="grid2 br-make">
            <label>${esc(t('br.years'))}<select id="brYears">${Rules.BR_YEARS.map(y => `<option value="${y[0]}" ${y[0] === (d.brYears || 'seasoned') ? 'selected' : ''}>${esc(L === 'de' ? y[1] : y[2])}</option>`).join('')}</select></label>
            <label class="inline check"><input type="checkbox" id="brRep" ${ch.replicant ? 'checked' : ''} ${occ.human || occ.replicantOnly ? 'disabled' : ''}> ${esc(t('br.replicant'))}${occ.human ? ` <span class="muted small">(${esc(t('br.humanOnly'))})</span>` : occ.replicantOnly ? ` <span class="muted small">(${esc(t('br.repOnly'))})</span>` : ''}</label>
          </div><p class="muted small">${esc(t('br.makeHint', { k: sys.statNames[L][occ.key], p: ch.promotion }))}</p>` : ''}
          <p class="muted small" id="topSkills">${esc(t('new.topSkills'))}: ${top.map(([k, v, id]) => `${esc(k)} ${esc(skillValueText(ch, id))}`).join(' · ')}</p>
          ${genHtml(d)}
          ${d.system === 'dg' ? dgCreateHtml(d, occ) : ''}
          ${d.system === 'dg' ? `<div class="grid2">${d.bonds.map((b, i) => `<label>${esc(t('new.bond'))} ${i + 1}<input data-bond="${i}" value="${esc(b)}" maxlength="80" placeholder="${esc(t('new.bondPh'))}"></label>`).join('')}</div>` : ''}
        </section>
        <div class="row end sticky-actions">
          <button type="button" class="btn ghost" id="cancelNew">${esc(t('cancel'))}</button>
          <button type="submit" class="btn primary big" id="beginBtn">${esc(t(d.join ? 'mp.joinGo' : d.system === 'cp' ? 'new.beginCp' : d.system === 'br' ? 'new.begin' : isF(d.system) ? 'new.beginFantasy' : 'new.begin'))}</button>
        </div>
      </form>
    </main>`;
    bindTopBar();
    const keep = window._keepNew = () => {
      if ($('#vetSel')) d.vet = $('#vetSel').value || '';
      d.era = $('#era').value === 'custom' ? 'custom' : +$('#era').value;
      d.eraCustom = $('#eraCustom').value; d.tone = +$('#tone').value; d.idea = $('#idea').value;
      d.narrLang = $('#narr').value; d.name = $('#cname').value; const mp = $('[name=newMode]:checked'); if (mp) d.mode = mp.value; d.age = +$('#age').value || defaultAge(d.system);
      if ($('#occDesc')) d.occDesc = $('#occDesc').value;
      $$('[data-bond]').forEach(i => (d.bonds[+i.dataset.bond] = i.value));
    };
    $$('input[name=sys]').forEach(r => (r.onchange = () => {
      keep(); d.system = r.value; d.era = 0; d.tone = 0; d.customOcc = null; d.gen = null; d.genOpen = false;
      d.occupation = Rules.system(d.system).occupations[0].id; d.age = defaultAge(d.system);
      draftChar(d, true); renderNew();
    }));
    $('#era').onchange = () => { keep(); $('#eraCustomWrap').classList.toggle('hidden', d.era !== 'custom'); };
    $('#occ').onchange = () => {
      keep(); d.occupation = $('#occ').value; d.dgChoice = null; d.dgPicks = null; d.dndSkills = null; d.dndBg = null;
      if (d.gen && !['dnd', 'dg'].includes(d.system)) d.gen = null;
      const luck = d.character.luck;
      draftChar(d, false);
      if (luck !== undefined) d.character.luck = luck;
      renderNew();
    };
    $('#reroll').onclick = () => { keep(); draftChar(d, true); renderNew(); };
    if (d.system === 'dg') {
      $$('[data-dgchoice]').forEach(c => (c.onchange = () => {
        keep(); const on = $$('[data-dgchoice]').filter(x => x.checked).map(x => x.dataset.dgchoice);
        const occ0 = Rules.system('dg').occupations.find(o => o.id === d.occupation);
        if (on.length > (occ0.choose | 0)) { c.checked = false; toast(t('dg.choose', { n: occ0.choose }), 'bad'); return; }
        d.dgChoice = on; draftChar(d, false); renderNew();
      }));
      $$('[data-dgpick]').forEach(sel => (sel.onchange = () => { keep(); d.dgPicks = $$('[data-dgpick]').map(x => x.value); draftChar(d, false); renderNew(); }));
    }
    if (d.system === 'dsa' && $('#dsaSpecies')) $('#dsaSpecies').onchange = () => { keep(); d.dsaSpecies = $('#dsaSpecies').value; draftChar(d, false); renderNew(); };
    if (d.system === 'dnd') {
      const re = () => { draftChar(d, false); renderNew(); };
      if ($('#dndRace')) $('#dndRace').onchange = () => { keep(); d.dndRace = $('#dndRace').value; re(); };
      if ($('#dndBg')) $('#dndBg').onchange = () => { keep(); d.dndBg = $('#dndBg').value; d.dndSkills = null; re(); };
      if ($('#dndStyle')) $('#dndStyle').onchange = () => { keep(); d.dndStyle = $('#dndStyle').value; re(); };
      if ($('#dndCantrip')) $('#dndCantrip').onchange = () => { keep(); d.dndCantrip = $('#dndCantrip').value; re(); };
      $$('[data-dndskill]').forEach(c => (c.onchange = () => {
        keep(); const occ0 = Rules.system('dnd').occupations.find(o => o.id === d.occupation) || {};
        const on = $$('[data-dndskill]').filter(x => x.checked && !x.disabled).map(x => x.dataset.dndskill);
        if (occ0.skillChoice && on.length > occ0.skillChoice.n) { c.checked = false; toast(t('dnd.skills', { n: occ0.skillChoice.n }), 'bad'); return; }
        d.dndSkills = on; re();
      }));
    }
    if (d.system === 'br') {
      $('#brYears').onchange = () => { keep(); d.brYears = $('#brYears').value; d.gen = null; draftChar(d, false); renderNew(); };
      $('#brRep').onchange = () => { keep(); d.brRep = $('#brRep').checked; d.gen = null; draftChar(d, false); renderNew(); };
    }
    if (d.system === 'coc') {
      $('#age').onchange = () => { keep(); draftChar(d, false); renderNew(); };
      bindCocCreate(d);
    }
    bindGen(d, keep);
    if ($('#vetSel')) $('#vetSel').onchange = () => { keep(); renderNew(); };
    $('#cancelNew').onclick = showHome;
    if ($('#occGen')) $('#occGen').onclick = () => { keep(); generateClass(); };
    $('#newForm').onsubmit = e => {
      e.preventDefault(); keep();
      if (vetOf(d)) { beginCampaign(); return; }
      if (d.occupation === 'custom' && !d.customOcc) { toast(t('new.classFirst'), 'bad'); return; }
      if (d.system === 'coc') {
        const chk = Rules.cocAllocCheck(Rules.cocOcc(d.occupation), d.character.stats, d.alloc);
        if (chk.errs.length) { toast(chk.errs.map(e => t('alloc.err.' + e)).join(' '), 'bad'); const det = $('#allocBox'); if (det) det.open = true; return; }
      }
      const gc = genCheck(d);
      if (gc.errs.length) { toast(gc.errs.map(e => t('gen.err.' + e)).join(' '), 'bad'); const det = $('#genBox'); if (det) det.open = true; d.genOpen = true; return; }
      beginCampaign();
    };
  }

  /** Eigene Klasse: Beschreibung des Spielers → KI schlägt Werte vor → Regel-Engine macht sie spielbar */
  async function generateClass() {
    const d = S.draft;
    const desc = String(d.occDesc || '').trim();
    if (desc.length < 5) { toast(t('new.classNeedDesc'), 'bad'); return; }
    const here = () => S.view === 'new' && S.draft === d; // inzwischen abgebrochen oder weggeklickt?
    const btn = $('#occGen'); btn.disabled = true; $('#occStatus').textContent = t('new.classBusy');
    try {
      const out = await API.chat(Keeper.classTask(d.system, desc, d.narrLang), { role: 'logic', stream: false, temperature: 0.6, max_tokens: 1800, campaignId: d.join ? S.campaignId : undefined });
      if (!here()) return;
      if (window._keepNew) window._keepNew(); // Eingaben während des Wartens behalten
      const txt = Keeper.stripThink(out);
      const a = txt.indexOf('{'), b = txt.lastIndexOf('}');
      if (a < 0 || b <= a) throw new Error('class_parse');
      const raw = Keeper.tryJson(txt.slice(a, b + 1));
      if (!raw || typeof raw !== 'object') throw new Error('class_parse');
      d.customOcc = Rules.customOccupation(d.system, raw);
      d.occupation = 'custom';
      draftChar(d, false);
      renderNew();
      toast(t('new.classDone', { n: d.customOcc[lang()] }), 'ok');
    } catch (e) {
      if (!here()) return;
      const b2 = $('#occGen'); if (b2) b2.disabled = false;
      if ($('#occStatus')) $('#occStatus').textContent = '';
      toast(e.message === 'class_parse' ? t('new.classFail') : errText(e), 'bad');
    }
  }

  /** Figur aus einer abgeschlossenen Geschichte (gleiches System) */
  const vetOf = d => (d.vet && (S.veterans || []).find(v => v.id === d.vet && v.system === d.system)) || null;
  function vetHtml(d) {
    const list = (S.veterans || []).filter(v => v.system === d.system);
    if (!list.length) return '';
    const v = vetOf(d); const L = lang();
    const occName = ch => { const o = Rules.occOf(ch); return o ? o[L] || '' : ''; };
    const card = v ? `<div class="vet-card"><b>${esc(v.character.name)}</b>${occName(v.character) ? ` · ${esc(occName(v.character))}` : ''}
      <p class="small">${esc(t('vet.from', { title: v.title }))}${(v.character.history || []).length ? ' · ' + esc(t('vet.more', { n: v.character.history.length })) : ''}</p>
      <p class="muted small">${esc(t('vet.hint'))}</p></div>` : '';
    return `<label class="vet-pick">${esc(t('vet.pick'))}<select id="vetSel"><option value="">${esc(t('vet.new'))}</option>${list.map(x => `<option value="${esc(x.id)}" ${v && v.id === x.id ? 'selected' : ''}>${esc(x.character.name)}${occName(x.character) ? ' – ' + esc(occName(x.character)) : ''} · ${esc(x.title)}</option>`).join('')}</select></label>${card}`;
  }
  /** Veteran übernehmen: Werte, Fertigkeiten, Ausrüstung und Erfahrung bleiben; Wunden sind verheilt; die Geschichte wird zur Erinnerung */
  function vetChar(v) {
    const ch = clone(v.character);
    if (ch.hp && typeof ch.hp === 'object' && ch.hp.max) ch.hp.cur = ch.hp.max;
    const healed = ['dying', 'unconscious', 'stabilized', 'major_wound', 'mortal', 'prone', 'grappled', 'restrained', 'stunned', 'paralyzed', 'broken', 'incapacitated'];
    ch.conditions = (ch.conditions || []).filter(x => !healed.includes(x));
    if (ch.death) ch.death = { s: 0, f: 0 };
    if (Array.isArray(ch.crits)) ch.crits = [];
    Rules.derive(ch); if (ch.system === 'dsa') Rules.dsaPain(ch);
    const st = v.story || {};
    const parts = [st.chronicle || (st.last && (lang() === 'de' ? 'Zuletzt: ' : 'Last: ') + st.last), st.ending && (lang() === 'de' ? 'Finale: ' : 'Finale: ') + st.ending, st.clues && st.clues.length && (lang() === 'de' ? 'Erkenntnisse: ' : 'Learned: ') + st.clues.join('; '), st.npcs && st.npcs.length && (lang() === 'de' ? 'Bekannte: ' : 'Known people: ') + st.npcs.join('; ')].filter(Boolean);
    const summary = (parts.join(' ') || st.last || '').slice(0, 1800);
    ch.history = (Array.isArray(ch.history) ? ch.history : []).concat({ title: st.title || v.title, summary, at: Date.now() }).slice(-6);
    return ch;
  }
  function charFromDraft(d) {
    const v = vetOf(d); if (v) return vetChar(v);
    const ch = isF(d.system) ? JSON.parse(JSON.stringify(d.character)) : Rules.createCharacter(d.system, { occupation: d.occupation, stats: d.character.stats, name: d.name.trim(), age: d.age, alloc: d.alloc, luck: d.character.luck, choice: d.dgChoice, picks: d.dgPicks });
    ch.name = d.name.trim(); ch.age = d.age;
    if (d.character.luck !== undefined) ch.luck = d.character.luck;
    if (d.system === 'dg') ch.bonds = d.bonds.map((b, i) => ({ name: b.trim() || t('new.bond') + ' ' + (i + 1), score: ch.stats.CHA }));
    return ch;
  }

  async function beginCampaign() {
    const d = S.draft;
    if (d.join) return joinWithChar();
    const L = d.narrLang;
    const ch = charFromDraft(d);
    const era = d.era === 'custom' ? d.eraCustom.trim() : I18N.t(L, ERAS[d.system][d.era]);
    const tone = I18N.t(L, TONES[d.system][d.tone]);
    const c = {
      v: 1, system: d.system, title: ch.name || d.name || 'Splitterwelten', createdAt: Date.now(),
      settings: { era, tone, idea: d.idea.trim(), narrLang: L, mode: d.mode === 'campaign' ? 'campaign' : 'oneshot' },
      character: ch, ownerId: S.user.id, ownerName: S.user.username, scene: { title: '', time: '' }, secret: '', notes: [], clues: [], npcs: [],
      chronicle: '', messages: [], pending: [], rollLog: [], started: false,
    };
    if (vetOf(d)) c.vetFrom = vetOf(d).id;
    $('#beginBtn').disabled = true;
    try {
      const r = await API.createCampaign(c.title, c.system, c);
      resetGameState();
      S.campaign = c; S.campaignId = r.id; S.version = r.version; S.base = clone(c); S.role = 'owner'; S.members = []; S.wiki = [];
      localStorage.setItem('sw_last_' + S.user.id, r.id);
      S.view = 'game'; S.tab = 'story'; history.replaceState(null, '', '#c-' + r.id);
      render();
      connectLive();
      runScenarioStart();
    } catch (e) { toast(errText(e), 'bad'); $('#beginBtn').disabled = false; }
  }

  // ---------------------------------------------------------------- Kampagne laden & speichern
  async function openCampaign(id, quiet) {
    resetGameState(); const seq = S.seq;
    try {
      const r = await API.getCampaign(id);
      if (seq !== S.seq) return;
      S.campaign = migrate(r.data); S.campaignId = r.id; S.version = r.version; S.base = clone(S.campaign);
      S.wiki = []; const wiki = loadWiki();
      applyPeople(r);
      if (S.role === 'owner' && !sameId(S.campaign.ownerId, meId())) { S.campaign.ownerId = meId(); S.campaign.ownerName = S.user.username; markDirty(); }
      localStorage.setItem('sw_last_' + S.user.id, r.id);
      history.replaceState(null, '', '#c-' + r.id);
      // Eingeladen, aber noch ohne Charakter: erst einen erstellen
      if (S.role === 'member' && !(S.campaign.players && S.campaign.players[String(meId())])) return startJoinChar();
      S.view = 'game'; render();
      connectLive();
      if (isOwner() && !S.campaign.started && !S.campaign.messages.some(m => m.role === 'gm')) {
        await wiki; // schon erschaffene Welt weiterverwenden, nicht neu erfinden
        if (seq === S.seq) runScenarioStart();
      } else { syncPasses(); maybeAdvance(); }
    } catch (e) {
      if (quiet) { localStorage.removeItem('sw_last_' + S.user.id); showHome(); }
      else { toast(errText(e), 'bad'); showHome(); }
    }
  }

  function migrate(c) {
    c.notes = c.notes || []; c.clues = c.clues || []; c.npcs = c.npcs || []; c.pending = c.pending || []; c.rollLog = c.rollLog || []; c.messages = c.messages || [];
    c.scene = c.scene || {}; c.settings = c.settings || { narrLang: 'de' };
    if (c.character) Rules.migrateInventory(c.character);
    Object.values(c.players || {}).forEach(p => p && p.character && Rules.migrateInventory(p.character));
    return c;
  }

  function markDirty() {
    S.dirty = true;
    renderSync();
    clearTimeout(S.saveTimer);
    S.saveTimer = setTimeout(save, 1200);
  }

  /** Speichern; läuft schon ein Speichervorgang, wird danach mit dem neuesten Stand gespeichert */
  function save(force) {
    if (S.savePromise) return S.dirty || force ? S.savePromise.then(() => save(force)) : S.savePromise;
    S.savePromise = saveInner(force).finally(() => { S.savePromise = null; });
    return S.savePromise;
  }
  async function saveInner(force) {
    const seq = S.seq;
    if (!S.campaign || !S.campaignId || S.saving || (S.conflict && !force)) return;
    if (!S.dirty && !force) return;
    S.saving = true; renderSync();
    const snapshotDirty = S.dirty;
    S.dirty = false;
    let merged = false;
    try {
      const snap = JSON.stringify(S.campaign);
      const r = await API.saveCampaign(S.campaignId, S.version, S.campaign, S.campaign.title, !!force);
      if (seq !== S.seq) { S.saving = false; return; }
      S.version = r.version; S.saveError = false; S.conflict = false; S.base = JSON.parse(snap); S.mergeTries = 0;
    } catch (e) {
      if (seq !== S.seq) { S.saving = false; return; }
      S.dirty = snapshotDirty || S.dirty;
      if (e.status === 409 && shared() && S.mergeTries < 6) {
        // Gemeinsame Kampagne: Stand der anderen holen und automatisch zusammenführen
        S.mergeTries++;
        try { await pullRemote(); merged = true; } catch (e2) { S.saveError = true; }
      } else if (e.status === 409) { S.conflict = true; showConflict(); }
      else { S.saveError = true; clearTimeout(S.saveTimer); S.saveTimer = setTimeout(save, 5000); }
    }
    S.saving = false; renderSync();
    if (merged) { if (S.view === 'game') refreshGame(); return saveInner(); }
    if (S.dirty && !S.conflict && !S.saveError) { clearTimeout(S.saveTimer); S.saveTimer = setTimeout(save, 400); }
    if (S.remotePending) remoteUpdate();
  }
  async function saveNow() { clearTimeout(S.saveTimer); S.dirty = true; await save(); }

  /** Neuesten Stand vom Server holen und mit eigenen, noch nicht gespeicherten Änderungen zusammenführen */
  async function pullRemote() {
    const seq = S.seq;
    const r = await API.getCampaign(S.campaignId);
    if (seq !== S.seq || r.version <= S.version && !S.dirty) return false;
    const theirs = migrate(r.data);
    const baseCopy = clone(theirs);
    S.campaign = S.dirty ? migrate(merge3(S.base || theirs, S.campaign, theirs)) : theirs;
    S.base = baseCopy; S.version = r.version;
    applyPeople(r);
    return true;
  }
  /** Teile der Spielansicht neu zeichnen, ohne das Eingabefeld zu verlieren */
  function refreshGame() {
    if (S.view !== 'game' || !S.campaign) return;
    if (MP() !== !!$('[data-side=chat]') && !S.editSheet) return renderGame(); // Chat-Tab erscheint, sobald jemand beitritt
    const gt = $('.game-title'); if (gt && gt.textContent !== S.campaign.title) { gt.textContent = S.campaign.title; gt.title = S.campaign.title; }
    renderScene(); renderLog(); renderPending(); renderParty(); updateComposer();
    softSide();
  }
  /** Seitenleiste im Hintergrund auffrischen – aber nicht, während dort jemand schreibt oder den Bogen bearbeitet */
  function softSide() {
    const ae = document.activeElement;
    const typing = ae && ae.tagName === 'INPUT' && ae.closest('#side') && S.sideTab !== 'chat' && !['checkbox', 'range'].includes(ae.type) && (S.sideTab === 'spells' || ae.value);
    const editing = S.sideTab === 'sheet' && (S.editSheet || S.invEdit);
    if (!editing && !typing) renderSide();
  }

  // ---------------------------------------------------------------- Live-Verbindung (Mehrspieler)
  let es = null;
  function connectLive() {
    disconnectLive();
    if (!S.campaignId || !window.EventSource) return;
    es = new EventSource('/api/campaigns/' + encodeURIComponent(S.campaignId) + '/events');
    es.onopen = () => { remoteUpdate(); loadChat(); }; // Änderungen während des Verbindungsaufbaus nachholen
    es.addEventListener('update', e => { const d = JSON.parse(e.data || '{}'); if (d.version > S.version) remoteUpdate(); });
    es.addEventListener('presence', e => { S.online = (JSON.parse(e.data || '{}').online) || []; renderParty(); });
    es.addEventListener('members', e => { applyPeople(JSON.parse(e.data || '{}')); renderParty(); refreshGame(); maybeAdvance(); });
    es.addEventListener('removed', () => { toast(t('mp.removed'), 'bad'); showHome(); });
    es.addEventListener('stream', e => {
      const d = JSON.parse(e.data || '{}');
      if (S.busy) return;
      S.remoteAt = Date.now();
      S.remoteBusy = !d.done; S.remoteText = d.done ? '' : (d.text || '');
      if (d.done) S.quietUntil = Date.now() + 10000;
      const el = $('#remoteMsg');
      if (el && S.remoteBusy) { el.innerHTML = S.remoteText ? md(S.remoteText) : '<p class="typing"><span></span><span></span><span></span></p>'; scrollLog(true); }
      else { renderLog(); updateComposer(); }
    });
    es.addEventListener('chat', e => onChat(JSON.parse(e.data || '{}')));
    es.addEventListener('wiki', () => loadWiki());
    es.addEventListener('deleted', () => { toast(t('mp.deleted'), 'bad'); showHome(); });
  }
  // ---------------------------------------------------------------- Gruppenchat (geht nicht an die KI)
  function chatVisible() {
    if (S.view !== 'game') return false;
    const mobile = window.matchMedia('(max-width: 900px)').matches;
    return mobile ? S.tab === 'chat' : S.sideTab === 'chat';
  }
  async function loadChat() {
    if (!S.campaignId) return;
    const id = S.campaignId;
    try {
      const r = await API.chatList(id); if (id !== S.campaignId) return;
      const seen = new Set((S.chat || []).map(m => m.id));
      const before = S.chatFor === id ? (S.chat || []).length : null;
      S.chat = r.messages || []; S.chatFor = id;
      if (before !== null) S.chatUnread = (S.chatUnread || 0) + S.chat.filter(m => !seen.has(m.id) && !sameId(m.by, meId())).length * (chatVisible() ? 0 : 1);
      else S.chatUnread = 0;
      renderChatBadge(); if (chatVisible()) renderSide();
    } catch (e) { /* kein Chat */ }
  }
  function onChat(m) {
    if (!m || !m.id || S.chatFor !== S.campaignId) return;
    if ((S.chat || []).some(x => x.id === m.id)) return;
    S.chat.push(m); if (S.chat.length > 300) S.chat.shift();
    if (chatVisible()) { renderSide(); }
    else if (!sameId(m.by, meId())) { S.chatUnread = (S.chatUnread || 0) + 1; renderChatBadge(); toast(t('chat.new', { name: m.name })); }
    if (document.hidden && !sameId(m.by, meId())) startTabAlert('💬 ' + t('chat.new', { name: m.name }));
  }
  function renderChatBadge() {
    $$('.chat-badge').forEach(b => { b.hidden = !S.chatUnread; b.textContent = S.chatUnread > 9 ? '9+' : String(S.chatUnread || ''); });
  }
  function renderChat(el) {
    S.chatUnread = 0; renderChatBadge();
    const list = S.chat || [];
    const items = list.length ? list.map(m => `<div class="chat-msg ${sameId(m.by, meId()) ? 'me' : ''}"><div class="chat-meta"><b>${esc(m.name)}</b><time>${esc(new Date(m.t).toLocaleTimeString(lang(), { hour: '2-digit', minute: '2-digit' }))}</time></div><div class="chat-text">${esc(m.text)}</div></div>`).join('') : `<p class="muted small chat-empty">${esc(t('chat.empty'))}</p>`;
    // Schon offen: nur den Verlauf erneuern, damit Eingabe und Fokus erhalten bleiben
    const openLog = $('#chatLog', el);
    if (openLog && $('#chatForm', el)) { if (openLog.dataset.n !== String(list.length)) { openLog.innerHTML = items; openLog.dataset.n = list.length; openLog.scrollTop = openLog.scrollHeight; } return; }
    el.innerHTML = `<div class="chat">
      <div class="chat-log" id="chatLog" data-n="${list.length}">${items}</div>
      <form class="chat-form" id="chatForm"><input id="chatIn" maxlength="1000" autocomplete="off" placeholder="${esc(t('chat.ph'))}"><button class="btn primary small" type="submit">${esc(t('chat.send'))}</button></form>
    </div>`;
    const log = $('#chatLog', el); log.scrollTop = log.scrollHeight;
    const inp = $('#chatIn', el);
    $('#chatForm', el).onsubmit = async e => {
      e.preventDefault();
      const text = inp.value.trim(); if (!text) return;
      inp.value = '';
      try { const r = await API.chatSend(S.campaignId, text, myChar().name || ''); onChat(r.message); } catch (err) { inp.value = text; toast(errText(err), 'bad'); }
      const ni = $('#chatIn'); if (ni) ni.focus();
    };
  }

  function disconnectLive() { if (es) { es.close(); es = null; } S.remoteBusy = false; S.remoteText = ''; }

  async function remoteUpdate() {
    if (!S.campaignId || S.view !== 'game') return;
    if (S.saving || S.busy || S.advancing) { S.remotePending = true; return; }
    S.remotePending = false;
    try {
      const changed = await pullRemote();
      if (!changed) return;
      S.remoteBusy = false; S.remoteText = '';
      refreshGame();
      if (S.dirty) save();
      maybeAdvance();
    } catch (e) { /* nächstes Ereignis */ }
  }

  // ---------------------------------------------------------------- Runden im Mehrspieler
  /** Ist eine Runde fertig? 'results' = alle verlangten Proben gewürfelt, 'turn' = alle haben gehandelt */
  function readyState() {
    const c = S.campaign;
    const gmP = c.pending.filter(p => !p.fromOption);
    if (gmP.length) return gmP.every(p => p.state === 'done') ? 'results' : '';
    if (c.pending.some(p => p.state !== 'done')) return '';
    const st = roundStatus();
    if (!st.any) return '';
    if (dialogOpen() && !(c.round && c.round.force)) return '';
    return st.waiting.length === 0 || (c.round && c.round.force) ? 'turn' : '';
  }
  /** Den Spielleiter-Zug auslösen, wenn die Runde fertig ist. Nur ein Gerät bekommt die Sperre. */
  async function maybeAdvance() {
    // Gleichzeitig abgegebene Stimmen: die Spielleitung (Besitzer) wertet nach dem Abgleich aus
    if (MP() && !S.busy && !S.advancing && S.view === 'game' && isOwner() && resolveVote(false)) { refreshGame(); await saveNow(); }
    if (!MP() || S.busy || S.advancing || S.view !== 'game' || !readyState()) return;
    S.advancing = true;
    let locked = false; const id = S.campaignId, seq = S.seq;
    try {
      const l = await API.lock(id, false, DEVICE);
      if (!l.ok) return;
      locked = true;
      await flushSave();
      await pullRemote();
      if (seq !== S.seq) return;
      const kind = readyState();
      if (!kind) { refreshGame(); return; }
      const c = S.campaign;
      if (kind === 'results') {
        const lines = c.pending.filter(x => x.state === 'done').map(x => x.report).filter(Boolean);
        c.pending = c.pending.filter(x => x.state !== 'done');
        if (lines.length) pushMsg('engine', lines.join('\n'));
      }
      c.round = { actions: {} };
      refreshGame();
      await saveNow();
      if (seq !== S.seq) return;
      await gmTurn();
      await flushSave();
    } catch (e) { console.warn('Runde', e); }
    finally {
      if (locked) API.lock(id, true, DEVICE).catch(() => {});
      S.advancing = false;
      if (S.remotePending) remoteUpdate();
    }
  }
  function forceRound() {
    const c = S.campaign;
    c.round = c.round || { actions: {} };
    c.round.force = true;
    saveNow().then(maybeAdvance);
  }

  // ---------------------------------------------------------------- Beitritt über Einladungslink
  async function joinFlow(token) {
    try {
      const info = await API.joinInfo(token);
      if (!info.role) {
        const ok = await confirmBox(t('mp.joinQ', { title: info.title, owner: info.owner }), t('mp.join'));
        if (!ok) { history.replaceState(null, '', location.pathname); return showHome(); }
        await API.join(token);
      }
      return openCampaign(info.id);
    } catch (e) { toast(errText(e), 'bad'); history.replaceState(null, '', location.pathname); showHome(); }
  }
  function startJoinChar() {
    const c = S.campaign; const sys = c.system;
    S.draft = { join: true, system: sys, era: 0, eraCustom: '', tone: 0, idea: '', narrLang: c.settings.narrLang || 'de', name: '', occupation: Rules.system(sys).occupations[0].id, age: defaultAge(sys), bonds: ['', ''] };
    draftChar(S.draft, true);
    S.view = 'new'; render();
  }
  async function joinWithChar() {
    const d = S.draft; const ch = charFromDraft(d);
    $('#beginBtn').disabled = true;
    try {
      const r = await API.getCampaign(S.campaignId);
      const c = migrate(r.data);
      S.campaign = c; S.base = clone(c); S.version = r.version; applyPeople(r);
      c.players = c.players || {};
      c.players[String(meId())] = { name: S.user.username, character: ch, joinedAt: Date.now() };
      const L = c.settings.narrLang || 'de';
      const occ = Rules.occOf(ch);
      pushMsg('player', t('mp.joinedMsg.' + L, { n: ch.name, o: occ ? occ[L] : '' }), { by: meId(), name: ch.name });
      await saveNow();
      S.view = 'game'; S.tab = 'story'; render(); connectLive();
    } catch (e) { toast(errText(e), 'bad'); const b = $('#beginBtn'); if (b) b.disabled = false; }
  }

  // ---------------------------------------------------------------- Einladen
  async function openInvite() {
    try { if (!S.invite) S.invite = (await API.invite(S.campaignId)).token; } catch (e) { return toast(errText(e), 'bad'); }
    const link = () => `${location.origin}${location.pathname}#join-${S.invite}`;
    const charName = id => { const p = S.campaign.players && S.campaign.players[String(id)]; return p ? ` – ${p.character.name}` : ''; };
    const m = modal(t('mp.inviteTitle'), `<p>${esc(t('mp.inviteLead'))}</p>
      <div class="row invite-row"><input id="invLink" readonly value="${esc(link())}"><button class="btn primary small" id="copyLink">${esc(t('mp.copy'))}</button></div>
      <p class="muted small">${esc(t('mp.inviteHint'))}</p>
      <h3>${esc(t('mp.members'))}</h3>
      <ul class="members">${(S.members || []).map(u => `<li><span>${esc(u.username)}${esc(charName(u.id))}</span><button class="btn ghost small" data-kick="${u.id}">${esc(t('mp.kick'))}</button></li>`).concat(party().filter(isGone).map(x => `<li><span class="muted">${esc(x.user || '?')} – ${esc(x.ch.name || '')} (${esc(t('mp.gone'))})</span><button class="btn ghost small" data-kick="${x.uid}">${esc(t('mp.kick'))}</button></li>`)).join('') || `<li class="muted">${esc(t('mp.none'))}</li>`}</ul>
      <div class="row end wrap"><button class="btn ghost small" id="renewLink">${esc(t('mp.renew'))}</button><button class="btn ghost small" id="stopLink">${esc(t('mp.stop'))}</button></div>`);
    $('#copyLink', m).onclick = async () => {
      const inp = $('#invLink', m);
      try { await navigator.clipboard.writeText(inp.value); } catch (e) { inp.select(); document.execCommand && document.execCommand('copy'); }
      toast(t('mp.copied'), 'ok');
    };
    $('#renewLink', m).onclick = async () => { try { S.invite = (await API.invite(S.campaignId, true)).token; $('#invLink', m).value = link(); toast(t('mp.renewed'), 'ok'); } catch (e) { toast(errText(e), 'bad'); } };
    $('#stopLink', m).onclick = async () => { try { await API.stopInvite(S.campaignId); S.invite = null; closeModal(); toast(t('mp.stopped'), 'ok'); } catch (e) { toast(errText(e), 'bad'); } };
    $$('[data-kick]', m).forEach(b => (b.onclick = async () => {
      const id = +b.dataset.kick; const u = S.members.find(x => x.id === id) || { username: ((S.campaign.players || {})[String(id)] || {}).name || '' };
      if (!(await confirmBox(t('mp.kickQ', { n: u.username }), t('mp.kick'), true))) return;
      try {
        await API.kick(S.campaignId, id);
        S.members = S.members.filter(x => x.id !== id);
        if (S.campaign.players) delete S.campaign.players[String(id)];
        if (S.campaign.round && S.campaign.round.actions) delete S.campaign.round.actions[String(id)];
        markDirty(); refreshGame(); saveNow().then(maybeAdvance);
      } catch (e) { toast(errText(e), 'bad'); }
    }));
  }

  function renderParty() {
    renderAtChips();
    const el = $('#party'); if (!el) return;
    if (!MP()) { el.hidden = true; el.innerHTML = ''; return; }
    const acts = (S.campaign.round && S.campaign.round.actions) || {};
    el.hidden = false;
    el.innerHTML = party().map(x => {
      const on = sameId(x.uid, meId()) || (S.online || []).some(u => sameId(u, x.uid));
      const done = !!acts[String(x.uid)];
      const hp = x.ch.hp ? `${x.ch.hp.cur}/${x.ch.hp.max}` : '';
      return `<span class="pm ${on ? 'on' : ''} ${done ? 'done' : ''} ${sameId(x.uid, meId()) ? 'me' : ''}" title="${esc(x.user)}${on ? '' : ' · offline'}${done ? ' · ' + esc(t('mp.acted')) : ''}"><i class="dot"></i>${avatar(x.ch, 'pm-ava')}<span class="pm-n">${esc(x.ch.name || x.user)}</span>${done ? '<b class="pm-ok">✓</b>' : ''}<small>${esc(hp)}</small></span>`;
    }).join('');
  }
  async function flushSave() { clearTimeout(S.saveTimer); if (S.dirty || S.savePromise) await save(); }

  function showConflict() {
    const m = modal(t('sync.conflictTitle'), `<p>${esc(t('sync.conflict'))}</p>
      <div class="row end wrap"><button class="btn ghost" data-load>${esc(t('sync.loadServer'))}</button><button class="btn danger" data-keep>${esc(t('sync.keepMine'))}</button></div>`);
    m.querySelector('[data-load]').onclick = () => { closeModal(); S.conflict = false; S.dirty = false; openCampaign(S.campaignId); };
    m.querySelector('[data-keep]').onclick = () => { closeModal(); save(true); };
  }

  function renderSync() {
    const el = $('#sync'); if (!el) return;
    let k = 'saved', cls = 'ok';
    if (S.conflict) { k = 'conflict'; cls = 'bad'; }
    else if (S.saveError) { k = 'offline'; cls = 'bad'; }
    else if (S.saving) { k = 'saving'; cls = 'busy'; }
    else if (S.dirty) { k = 'unsaved'; cls = 'busy'; }
    el.className = 'sync ' + cls; el.title = t('sync.' + k); el.innerHTML = `<span class="dot"></span><span class="lbl">${esc(t('sync.' + k))}</span>`;
    el.onclick = S.conflict ? showConflict : null; el.style.cursor = S.conflict ? 'pointer' : '';
  }

  // Beim Zurückkehren auf den Tab prüfen, ob ein anderes Gerät weitergespielt hat
  async function checkRemote() {
    if (S.view !== 'game' || !S.campaignId || S.busy || S.dirty || S.saving || document.hidden) return;
    try {
      const { campaigns } = await API.listCampaigns();
      const c = campaigns.find(x => x.id === S.campaignId);
      if (c && c.version > S.version && !S.dirty && !S.busy) {
        const seq = S.seq;
        const r = await API.getCampaign(S.campaignId);
        if (seq !== S.seq || S.dirty || S.busy) return;
        S.campaign = migrate(r.data); S.version = r.version; S.base = clone(S.campaign); applyPeople(r);
        if (shared()) refreshGame(); else { renderGame(); toast(t('sync.updated')); }
      }
    } catch (e) { /* still */ }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkRemote(); else flushSave(); });
  setInterval(checkRemote, 45000);
  window.addEventListener('beforeunload', e => { if (S.dirty || S.busy) { flushSave(); e.preventDefault(); e.returnValue = ''; } });

  // ---------------------------------------------------------------- Spielansicht
  function renderGame() {
    const c = S.campaign; if (!c) return;
    const gm = Rules.system(c.system).gm[lang()];
    setTheme(c.system);
    if (MP() && c.npcs.some(n => Keeper.isPcName(c, n.name))) { c.npcs = c.npcs.filter(n => !Keeper.isPcName(c, n.name)); S.dirty = true; }
    const tabLabel = k => t(k === 'file' && isF(c.system) ? 'tab.journal' : k === 'spells' ? spellTabKey(myChar()) : 'tab.' + k);
    const invBtn = isOwner() ? `<button class="icon-btn" id="inviteBtn" aria-label="${esc(t('mp.invite'))}" title="${esc(t('mp.invite'))}">${ICON_USERS}</button>` : '';
    const oldIn = $('#input'); const draft = oldIn && oldIn.dataset.c === S.campaignId ? { v: oldIn.value, focus: document.activeElement === oldIn, a: oldIn.selectionStart, b: oldIn.selectionEnd } : null;
    app.innerHTML = `${topBar(`<span class="game-title" title="${esc(c.title)}">${esc(c.title)}</span><span id="sync" class="sync"></span>`, invBtn)}
    <main class="game sys-${c.system}" data-tab="${S.tab}">
      <section class="pane story-pane" id="storyPane" aria-label="${esc(t('tab.story'))}">
        <div id="fx" aria-hidden="true"><i class="fx1"></i><i class="fx2"></i><i class="fx3"></i><i class="fx4"></i><i class="fx5"></i><i class="fx6"></i><i class="fx7"></i><i class="fx8"></i></div>
        <div class="scene-line" id="sceneLine"></div>
        <div class="party" id="party" hidden></div>
        <div class="log" id="log" aria-live="polite"></div>
        <button id="newMsgBtn" class="new-msg" type="button" hidden>↓ ${esc(t('game.newMsg'))}</button>
        <div id="options" class="options" hidden></div>
        <div id="pending" class="pending"></div>
        <div id="atChips" class="at-chips" hidden></div>
        <form id="composer" class="composer">
          <textarea id="input" rows="2" maxlength="4000" placeholder="${esc(t(isF(c.system) ? 'game.inputPhDu' : 'game.inputPh', { gm }))}" aria-label="${esc(t('game.input'))}"></textarea>
          <div class="composer-actions">
            <button type="button" class="icon-btn mic-btn" id="micBtn">${ICON_MIC}</button>
            <button type="button" class="btn ghost small" id="stopBtn" hidden>${esc(t('game.stop'))}</button>
            <button type="button" class="btn ghost small" id="retryBtn" hidden>${esc(t('game.retry'))}</button>
            <button type="submit" class="btn primary" id="sendBtn">${esc(t('game.send'))}</button>
          </div>
        </form>
      </section>
      <aside class="pane side-pane" id="sidePane">
        <div class="side-tabs" role="tablist">
          ${['sheet'].concat(Rules.isCaster(myChar()) ? ['spells'] : [], ['file', 'dice', 'sound'], MP() ? ['chat'] : []).map(k => `<button role="tab" data-side="${k}" class="${S.sideTab === k ? 'on' : ''}">${esc(tabLabel(k))}${k === 'chat' ? '<b class="chat-badge" hidden></b>' : ''}</button>`).join('')}
        </div>
        <div id="side" class="side"></div>
      </aside>
    </main>
    <nav class="mobtabs" role="tablist">
      ${[['story', ICON_BOOK], ['sheet', ICON_USER]].concat(Rules.isCaster(myChar()) ? [['spells', ICON_SPARK]] : [], [['file', ICON_FOLDER], ['dice', ICON_DIE], ['sound', ICON_NOTE]], MP() ? [['chat', ICON_CHAT]] : []).map(([k, ic]) => `<button role="tab" data-tab="${k}" class="${S.tab === k ? 'on' : ''}">${ic}<span>${esc(tabLabel(k))}</span>${k === 'chat' ? '<b class="chat-badge" hidden></b>' : ''}</button>`).join('')}
    </nav>`;
    bindTopBar();
    if ($('#inviteBtn')) $('#inviteBtn').onclick = openInvite;
    renderSync();
    renderScene(); renderParty(); renderLog(); renderPending(); renderSide(); renderChatBadge();
    $$('[data-side]').forEach(b => (b.onclick = () => { S.sideTab = b.dataset.side; $$('[data-side]').forEach(x => x.classList.toggle('on', x === b)); renderSide(); }));
    $$('.mobtabs [data-tab]').forEach(b => (b.onclick = () => {
      S.tab = b.dataset.tab; if (S.tab !== 'story') S.sideTab = S.tab;
      $('.game').dataset.tab = S.tab; $$('.mobtabs [data-tab]').forEach(x => x.classList.toggle('on', x === b));
      $$('[data-side]').forEach(x => x.classList.toggle('on', x.dataset.side === S.sideTab));
      renderSide(); if (S.tab === 'story') scrollLog();
    }));
    bindLogScroll(); smoothWheel($("#side"));
    const inp = $('#input'); inp.dataset.c = S.campaignId;
    if (draft && draft.v) { inp.value = draft.v; if (draft.focus) { inp.focus(); inp.setSelectionRange(draft.a, draft.b); } } // Angefangenes überlebt das Neuzeichnen
    inp.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.isComposing) return;
      // Strg/Cmd + Enter: Zeilenumbruch (wie Umschalt + Enter)
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const a = inp.selectionStart, b = inp.selectionEnd;
        inp.setRangeText('\n', a, b, 'end');
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }
      if (!e.shiftKey && window.matchMedia('(pointer:fine)').matches) { e.preventDefault(); $('#composer').requestSubmit(); }
    });
    inp.addEventListener('input', () => { updateComposer(); inp.style.height = 'auto'; inp.style.height = Math.min(inp.scrollHeight, 200) + 'px'; });
    $('#composer').onsubmit = e => { e.preventDefault(); sendPlayer(); };
    $('#stopBtn').onclick = () => { if (S.abort) S.abort.abort(); };
    $('#retryBtn').onclick = retryGM;
    $('#micBtn').onclick = toggleMic; renderMic();
    updateComposer();
  }

  // ---------------------------------------------------------------- Spracheingabe
  // Der gesprochene Text landet zum Prüfen im Eingabefeld und wird nie von selbst abgeschickt.
  let mic = null; // { state: 'start' | 'rec' | 'text', rec, off }
  function renderMic() {
    const b = $('#micBtn'), inp = $('#input'); if (!b) return;
    const st = mic ? mic.state : '';
    const label = t(st === 'rec' ? 'mic.stop' : st === 'text' ? 'mic.working' : 'mic.start');
    b.classList.toggle('rec', st === 'rec'); b.classList.toggle('wait', st === 'start' || st === 'text');
    b.title = label; b.setAttribute('aria-label', label); b.setAttribute('aria-pressed', String(st === 'rec'));
    if (!inp.dataset.ph) inp.dataset.ph = inp.placeholder;
    inp.placeholder = st === 'rec' ? t('mic.listening') : st === 'text' ? t('mic.working') : inp.dataset.ph;
  }
  function cancelMic() { if (!mic) return; mic.off = true; if (mic.rec) mic.rec.cancel(); mic = null; renderMic(); }
  async function toggleMic() {
    if (mic) { if (mic.state === 'rec') mic.rec.stop(); return; }
    const my = mic = { state: 'start', rec: null, off: false };
    renderMic();
    try {
      my.rec = await Voice.record(v => { const b = $('#micBtn'); if (b) b.style.setProperty('--lvl', v.toFixed(2)); });
      if (my.off) return my.rec.cancel(); // Kampagne inzwischen verlassen
      my.state = 'rec'; renderMic();
      const blob = await my.rec.done;
      if (my.off || !blob) return;
      my.state = 'text'; renderMic();
      const c = S.campaign;
      const names = [...new Set(party().map(x => x.ch && x.ch.name).concat(c.npcs.map(n => n.name)).filter(Boolean))].slice(0, 25).join(', ');
      const text = await Voice.transcribe(blob, { lang: lang(), names, campaignId: S.campaignId });
      if (my.off) return;
      if (!text) throw new Error('mic_silent');
      insertSpoken(text);
    } catch (e) { if (!my.off) toast(errText(e), 'bad'); }
    finally { if (mic === my) { mic = null; renderMic(); } }
  }
  function insertSpoken(text) {
    const inp = $('#input'); if (!inp) return;
    const a = inp.selectionStart, b = inp.selectionEnd, v = inp.value;
    const ins = (a && !/\s$/.test(v.slice(0, a)) ? ' ' : '') + text + (v.slice(b) && !/^\s/.test(v.slice(b)) ? ' ' : '');
    inp.setRangeText(ins, a, b, 'end');
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    if (!coarse()) inp.focus(); // am Handy nicht die Tastatur aufklappen
  }

  function renderScene() {
    const el = $('#sceneLine'); if (!el) return;
    const s = S.campaign.scene || {};
    const turns = Keeper.storyTurns(S.campaign, 0);
    const camp = Keeper.modeOf(S.campaign) === 'campaign';
    const label = S.campaign.ended ? t('game.turnEnd', { n: turns }) : camp ? t('game.turnCh', { c: (S.campaign.chapter || {}).n || 1, n: turns }) : t('game.turn', { n: turns });
    const turn = turns ? `<span class="time turn-no" title="${esc(t(camp ? 'game.turnHintCh' : 'game.turnHint'))}">${esc(label)}</span>` : '';
    el.innerHTML = (s.title || s.time ? `<span>${esc(s.title || '')}</span>${s.time ? `<span class="time">${esc(s.time)}</span>` : ''}` : '') + turn;
    el.hidden = !(s.title || s.time || turns);
  }

  function msgHtml(m) {
    if (m.role === 'gm') return `<div class="msg gm"${m.trace ? ` data-mid="${esc(m.id)}"` : ''}>${m.trace ? `<button type="button" class="trace-btn" data-trace="${esc(m.id)}" title="${esc(t('trace.title'))}" aria-label="${esc(t('trace.title'))}">⋯</button>` : ''}${md(m.text)}${m.passFail ? `<p class="pass-fail">${m.passFail.map(f => esc(t('pass.fail.' + f.kind, { why: f.why === 'length' ? t('pass.why.length') : f.why === 'rejected' ? t('pass.why.rejected') : f.why }))).join('<br>')}</p>` : ''}</div>`;
    if (m.role === 'player') {
      const other = m.by !== undefined && !sameId(m.by, meId());
      const dlg = Array.isArray(m.dialog) && m.dialog.length;
      const txt = esc(m.text).replace(/\n/g, '<br>').replace(/@([\p{L}\d][\p{L}\d_-]*)/gu, '<b class="at">@$1</b>');
      return `<div class="msg player ${other ? 'other' : ''} ${dlg ? 'dialog' : ''} ${m.vote ? 'vote-result' : ''}"><div class="bubble">${m.name && MP() ? `<span class="who">${m.by !== undefined ? avatar(charOf(m.by), 'who-ava') : ''}${esc(m.name)}${dlg ? ` <span class="to">→ ${esc(m.dialog.join(', '))}</span>` : ''}</span>` : ''}${txt}</div></div>`;
    }
    if (m.role === 'ooc') {
      const gm = m.from === 'gm';
      return `<div class="msg ooc ${gm ? 'from-gm' : 'from-player'}"><div class="ooc-box"><span class="ooc-who">${gm ? esc(t('ooc.gm', { gm: Rules.system(S.campaign.system).gm[lang()] })) : `@DM${m.name && MP() ? ' · ' + esc(m.name) : ''}`}</span>${gm ? md(m.text) : esc(m.text).replace(/\n/g, '<br>')}</div></div>`;
    }
    if (m.role === 'mark') return `<div class="msg mark"><span>${esc(m.text)}</span></div>`;
    if (m.role === 'engine') return `<div class="msg engine">${ICON_DIE}<div>${esc(m.text).replace(/\n/g, '<br>')}</div></div>`;
    if (m.role === 'error') return `<div class="msg error">${esc(m.text)}</div>`;
    return `<div class="msg sys">${esc(m.text)}</div>`;
  }

  function renderLog() {
    const el = $('#log'); if (!el) return;
    const prevTop = el.scrollTop, prevGap = el.scrollHeight - el.scrollTop - el.clientHeight, prevCount = el.querySelectorAll('.msg').length;
    const msgs = S.campaign.messages;
    const start = Math.max(0, msgs.length - 200);
    let html = start > 0 ? `<p class="muted small center">${esc(t('game.older', { n: start }))}</p>` : '';
    // Nur neue Nachrichten bekommen die Einblend-Animation der Themes (nicht bei jedem Neuzeichnen)
    if (S.seenFor !== S.campaignId) { S.seen = new Set(msgs.map(m => m.id)); S.seenFor = S.campaignId; }
    const quiet = Date.now() < (S.quietUntil || 0);
    html += msgs.slice(start).map(m => { const h = msgHtml(m); const fresh = !S.seen.has(m.id) && !(quiet && m.role === 'gm'); S.seen.add(m.id); return fresh ? h.replace('class="msg ', 'class="msg fresh ') : h; }).join('');
    if (S.busy && S.oocStream) html += `<div class="msg ooc from-gm streaming"><div class="ooc-box" id="streamMsg">${S.streamText ? md(S.streamText) : `<p class="typing"><span></span><span></span><span></span></p>`}</div></div>`;
    else if (S.busy && S.proofing) html += `<div class="msg gm streaming proofing" id="streamMsg">${md(S.streamText)}<p class="proof-note"><span class="typing"><span></span><span></span><span></span></span><em>${esc(t(S.proofing === 'proof' ? 'game.proofing' : 'game.wording'))}</em></p></div>`;
    else if (S.busy) html += `<div class="msg gm streaming" id="streamMsg">${S.streamText ? md(S.streamText) : `<p class="typing ${S.busyNote ? 'thinking' : ''}"><span></span><span></span><span></span>${S.busyNote ? `<em>${esc(S.busyNote)}</em>` : ''}</p>`}</div>`;
    else if (S.holdText) html += `<div class="msg gm" id="streamMsg">${md(S.holdText)}</div>`; // fertig gestreamt, wird gleich als Nachricht übernommen
    else if (S.remoteBusy) html += `<div class="msg gm streaming" id="remoteMsg">${S.remoteText ? md(S.remoteText) : `<p class="typing"><span></span><span></span><span></span></p>`}</div>`;
    html += `<div id="logSpacer" aria-hidden="true" style="height:${S.spacerH || 0}px"></div>`;
    el.innerHTML = html;
    fitSpacer(el, prevTop);
    if (el.dataset.ready) el.scrollTop = prevTop; // Neuzeichnen setzt die Position zurück: sofort wiederherstellen, sonst springt die Ansicht
    renderOptions();
    // Vorschläge ein-/ausblenden ändert die Höhe des Verlaufs: Abstand anpassen und Position halten
    fitSpacer(el, prevTop);
    if (el.dataset.ready) el.scrollTop = prevTop;
    if (!el.dataset.ready) { el.dataset.ready = '1'; jumpLog(el, el.scrollHeight); return; }
    // Wer gerade weiter oben liest, bleibt dort; neue Nachrichten zeigt ein Knopf an
    const lastMsg = msgs[msgs.length - 1];
    const mineNew = lastMsg && lastMsg.id !== el.dataset.last && (lastMsg.role === 'player' || lastMsg.role === 'ooc') && (!MP() || sameId(lastMsg.by, meId()));
    el.dataset.last = lastMsg ? lastMsg.id : '';
    const following = Date.now() - lastSmooth < 900; // weiches Scrollen läuft noch
    if (prevGap > LOG_NEAR && !mineNew && !following) { jumpLog(el, prevTop); if (el.querySelectorAll('.msg').length > prevCount) showNewMsg(true); return; }
    scrollLog();
  }

  /** Drei Handlungsvorschläge der KI unter der letzten Erzählung */
  // ---------------------------------------------------------------- Browser-Tab: zeigt an, wenn die Geschichte auf dich wartet
  const tabState = { need: false, alert: false, timer: null, icon: null, baseIcon: null };
  function needsInput() {
    if (S.view !== 'game' || !S.campaign || S.busy || S.remoteBusy) return false;
    const c = S.campaign;
    if (!c.messages.some(m => m.role === 'gm')) return false;
    const mine = c.pending.some(p => p.state !== 'done' && (!MP() || !p.who || sameId(p.who, meId())));
    if (mine) return true;
    if (c.pending.some(p => p.state !== 'done')) return false;
    return !(MP() && roundStatus().meActed);
  }
  function baseTitle() { return S.view === 'game' && S.campaign ? `${S.campaign.title} – Splitterwelten` : 'Splitterwelten'; }
  function alertIcon() {
    if (tabState.icon) return Promise.resolve(tabState.icon);
    return new Promise(res => {
      const img = new Image();
      img.onload = () => {
        try {
          const cv = document.createElement('canvas'); cv.width = cv.height = 64;
          const g = cv.getContext('2d'); g.drawImage(img, 0, 0, 64, 64);
          g.beginPath(); g.arc(48, 16, 15, 0, Math.PI * 2); g.fillStyle = '#e0362c'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke();
          tabState.icon = cv.toDataURL('image/png');
        } catch (e) { tabState.icon = null; }
        res(tabState.icon);
      };
      img.onerror = () => res(null);
      img.src = 'icon.svg';
    });
  }
  function setFavicon(href) { const l = document.querySelector('link[rel=icon]'); if (!l) return; if (!tabState.baseIcon) tabState.baseIcon = { href: l.getAttribute('href'), type: l.type }; l.type = href ? 'image/png' : tabState.baseIcon.type; l.href = href || tabState.baseIcon.href; }
  function stopTabAlert() {
    tabState.alert = false; clearInterval(tabState.timer); tabState.timer = null;
    document.title = baseTitle(); if (tabState.baseIcon) setFavicon(null);
  }
  function startTabAlert(text) {
    if (tabState.alert && (text || tabState.kind === 'turn')) return;
    if (tabState.alert) stopTabAlert();
    tabState.alert = true; tabState.kind = text ? 'chat' : 'turn';
    const msg = text || `● ${t('tab.yourTurn')}`;
    let on = true; document.title = `${msg} · ${baseTitle()}`;
    alertIcon().then(ic => { if (tabState.alert && ic) setFavicon(ic); });
    tabState.timer = setInterval(() => { on = !on; document.title = on ? `${msg} · ${baseTitle()}` : baseTitle(); }, 1500);
  }
  function updateTab() {
    const need = needsInput();
    if (need && !tabState.need && document.hidden) startTabAlert();
    if (!need && tabState.alert && tabState.kind === 'turn') stopTabAlert();
    tabState.need = need;
    if (!tabState.alert) document.title = baseTitle();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) stopTabAlert(); });
  window.addEventListener('focus', () => stopTabAlert());

  /** Auswahl der Spielart mit kurzer Erklärung */
  function modePick(cur, name, disabled) {
    return `<fieldset class="radio-row mode-pick"><legend>${esc(t('mode.head'))}</legend>` + ['oneshot', 'campaign'].map(m =>
      `<label class="radio ${cur === m ? 'on' : ''}"><input type="radio" name="${name}" value="${m}" ${cur === m ? 'checked' : ''} ${disabled ? 'disabled' : ''}><span><b>${esc(t('mode.' + m))}</b><small>${esc(t('mode.' + m + 'Desc'))}</small></span></label>`).join('') + '</fieldset>';
  }
  function bindModePick(root, name, onPick) {
    $$(`[name=${name}]`, root).forEach(r => (r.onchange = () => { $$(`[name=${name}]`, root).forEach(x => x.closest('.radio').classList.toggle('on', x.checked)); onPick(r.value); }));
  }
  function renderOptions() { renderOptionsInner(); placePending(); }
  function renderOptionsInner() {
    const el = $('#options'); if (!el) return;
    updateTab();
    const c = S.campaign; const msgs = c.messages;
    let last = null;
    // Im Gruppenspiel gelten die Vorschläge weiter, auch wenn andere schon gehandelt haben
    for (let i = msgs.length - 1; i >= 0; i--) { const m = msgs[i]; if (m.role === 'player' && !MP()) break; if (m.role === 'gm') { last = m; break; } }
    const open = blocking() || gmPendingOpen();
    const mine = MP() && last && last.optionsBy ? last.optionsBy[String(meId())] : null;
    const voting = MP() && last && !mine && Array.isArray(last.options) && last.options.length;
    const list = mine || (last && Array.isArray(last.options) && !voting ? last.options : []);
    if (S.busy || S.remoteBusy || open) { el.hidden = true; el.innerHTML = ''; return; }
    const dHint = dialogOpen() ? `<div class="waiting dialog-hint">${ICON_CHAT}<span>${esc(t('dlg.open'))}</span><button class="btn ghost small" id="endDlgBtn">${esc(t('dlg.end'))}</button></div>` : '';
    const bindDlg = () => { if ($('#endDlgBtn')) $('#endDlgBtn').onclick = endDialog; };
    if (MP() && roundStatus().meActed) {
      // Schon gehandelt: auf die anderen warten
      const st = roundStatus();
      el.hidden = false;
      el.innerHTML = dHint + `<div class="waiting">${ICON_USERS}<span>${esc(st.waiting.length ? t('mp.waiting', { names: st.waiting.map(x => x.ch.name || x.user).join(', ') }) : t('mp.gmSoon'))}</span>${isOwner() && st.waiting.length ? `<button class="btn ghost small" id="forceBtn">${esc(t('mp.force'))}</button>` : ''}</div>`;
      if ($('#forceBtn')) $('#forceBtn').onclick = forceRound;
      bindDlg();
      return;
    }
    if (voting && !(c.round && c.round.voteDone === last.id)) return renderVote(el, last, dHint, bindDlg);
    if (!list.length) { el.hidden = true; el.innerHTML = ''; return; }
    const L = lang();
    el.hidden = false;
    el.innerHTML = dHint + `<div class="opt-head">${esc(t('opt.head'))}</div>` + list.map((o, i) => {
      const ref = o.skill ? Rules.resolve(myChar(), o.skill, L) : null;
      const tag = o.skill ? `<span class="opt-roll">${ICON_DIE}<span>${esc(ref ? ref.label : o.skill)}${ref ? ` <b>${esc(Rules.targetText(myChar(), ref, o.difficulty, optTarget(o, ref)))}</b>` : ''}${o.difficulty && o.difficulty !== 'regular' ? ` · ${esc(Rules.diffText(o.difficulty, L))}` : ''}</span></span>` : '';
      return `<button class="opt ${o.skill ? 'needs-roll' : ''}" data-opt="${i}"><span class="opt-n">${i + 1}</span><span class="opt-text">${esc(o.text)}</span>${tag}</button>`;
    }).join('') + `<div class="opt-own muted small">${esc(t('opt.own'))}</div>`;
    $$('[data-opt]', el).forEach(b => (b.onclick = () => chooseOption(list[+b.dataset.opt])));
    bindDlg();
  }

  // ---------------------------------------------------------------- Abstimmung im Gruppenspiel
  function renderVote(el, last, dHint, bindDlg) {
    const c = S.campaign; const r = c.round || {}; const votes = r.voteMsg === last.id ? r.votes || {} : {};
    const members = party(); const L = lang();
    const myVote = votes[String(meId())];
    const counts = last.options.map((_, i) => Object.values(votes).filter(v => v === i).length);
    const nameOf = u => { const x = members.find(m => String(m.uid) === String(u)); return x ? x.ch.name || x.user : '?'; };
    el.hidden = false;
    el.innerHTML = dHint + `<div class="opt-head vote-head">${ICON_USERS}<span>${esc(t('vote.head', { n: Object.keys(votes).length, total: members.length }))}</span></div>` + last.options.map((o, i) => {
      const ref = o.skill ? Rules.resolve(myChar(), o.skill, L) : null;
      const tag = o.skill ? `<span class="opt-roll">${ICON_DIE}<span>${esc(ref ? ref.label : o.skill)}${o.difficulty && o.difficulty !== 'regular' ? ` · ${esc(Rules.diffText(o.difficulty, L))}` : ''}</span></span>` : '';
      const who = Object.keys(votes).filter(u => votes[u] === i).map(nameOf);
      const btn = `<button class="opt vote ${myVote === i ? 'voted' : ''} ${o.skill ? 'needs-roll' : ''}" data-vote="${i}"><span class="opt-n">${i + 1}</span><span class="opt-text">${esc(o.text)}</span>${tag}<span class="vote-count" ${counts[i] ? '' : 'hidden'} title="${esc(who.join(', '))}">${counts[i] ? `<b>${counts[i]}</b> <small>${esc(who.join(', '))}</small>` : ''}</span></button>`;
      if (!o.skill) return btn;
      // Wer würfelt? Werte aller Figuren, bester Wert hervorgehoben
      const rs = rollerStats(last, i);
      const pick = chosenRoller(last, i, rs);
      return btn + `<div class="vote-rollers"><span class="vr-label">${ICON_DIE}${esc(t('vote.roller'))}</span>` + rs.map(x => `<button class="vr ${x.best ? 'best' : ''} ${sameId(x.uid, pick) ? 'picked' : ''}" data-roller="${i}" data-uid="${esc(String(x.uid))}" title="${esc(t('vote.chance', { p: x.pct }))}">${avatar(x.ch, 'vr-ava')}<span class="vr-name">${esc(x.ch.name || x.user)}</span><span class="vr-val">${esc(x.text)}</span><span class="vr-pct">${x.pct}%</span>${x.best ? `<span class="vr-best">★ ${esc(t('vote.best'))}</span>` : ''}</button>`).join('') + `</div>`;
    }).join('') + `<div class="opt-own muted small">${esc(t('vote.hint'))}</div>` + (isOwner() && Object.keys(votes).length ? `<button class="btn ghost small" id="voteNow">${esc(t('vote.now'))}</button>` : '');
    $$('[data-vote]', el).forEach(b => (b.onclick = () => castVote(last, +b.dataset.vote)));
    $$('[data-roller]', el).forEach(b => (b.onclick = () => pickRoller(last, +b.dataset.roller, b.dataset.uid)));
    if ($('#voteNow')) $('#voteNow').onclick = () => { if (resolveVote(true)) { refreshGame(); saveNow().then(maybeAdvance); } };
    bindDlg();
  }
  /** Erfolgschance je Figur für eine Option (simuliert, ohne die Figur zu verändern) */
  const rollerCache = new Map();
  function rollerStats(last, i) {
    const o = last.options[i]; const L = lang();
    const rows = party().map(x => {
      const ref = Rules.resolve(x.ch, o.skill, L);
      const key = [last.id, i, x.uid, ref ? ref.value : '-', JSON.stringify(x.ch.stats || {})].join('|');
      let pct = rollerCache.get(key);
      if (pct === undefined) {
        pct = 0;
        if (ref) {
          // fester Startwert, damit alle Spieler dieselbe Zahl sehen
          const N = 600; let ok = 0; let seed = 0x5eed1234;
          Dice.setRng(() => { seed = (seed + 0x6d2b79f5) | 0; let z = seed; z = Math.imul(z ^ (z >>> 15), z | 1); z ^= z + Math.imul(z ^ (z >>> 7), z | 61); return ((z ^ (z >>> 14)) >>> 0) / 4294967296; });
          try { for (let k = 0; k < N; k++) {
            const tmp = JSON.parse(JSON.stringify(x.ch));
            const r = Rules.check(tmp, { ref: Rules.resolve(tmp, o.skill, L), difficulty: o.difficulty || 'regular', dc: o.dc, modifier: o.modifier, advantage: o.advantage, disadvantage: o.disadvantage }, L);
            if (r && r.success) ok++;
          } } finally { Dice.setRng(null); }
          pct = Math.round((ok / N) * 100);
        }
        rollerCache.set(key, pct);
      }
      return { uid: x.uid, ch: x.ch, user: x.user, pct, value: ref ? ref.value : -Infinity, text: ref ? Rules.targetText(x.ch, ref, o.difficulty, o) : '–' };
    });
    const top = Math.max(...rows.map(r => r.pct * 1000 + (Number.isFinite(r.value) ? r.value : 0)));
    rows.forEach(r => (r.best = rows.length > 1 && r.pct * 1000 + (Number.isFinite(r.value) ? r.value : 0) === top));
    return rows;
  }
  function chosenRoller(last, i, rs) {
    const r = S.campaign.round || {};
    const set = r.voteMsg === last.id && r.rollers ? r.rollers[i] : undefined;
    if (set !== undefined && rs.some(x => sameId(x.uid, set))) return set;
    const best = rs.find(x => x.best) || rs[0];
    return best ? best.uid : undefined;
  }
  function pickRoller(last, i, u) {
    if (S.busy || blocking()) return;
    const c = S.campaign;
    c.round = c.round || { actions: {} }; c.round.actions = c.round.actions || {};
    if (c.round.voteMsg !== last.id) { c.round.voteMsg = last.id; c.round.votes = {}; c.round.rollers = {}; }
    c.round.rollers = c.round.rollers || {};
    const m = party().find(x => String(x.uid) === String(u));
    c.round.rollers[i] = m ? m.uid : u;
    refreshGame();
    saveNow();
  }
  function castVote(last, i) {
    if (S.busy || blocking()) return;
    const c = S.campaign;
    c.round = c.round || { actions: {} }; c.round.actions = c.round.actions || {};
    if (c.round.voteMsg !== last.id) { c.round.voteMsg = last.id; c.round.votes = {}; c.round.rollers = {}; }
    c.round.votes = c.round.votes || {};
    c.round.votes[String(meId())] = i;
    const done = resolveVote(false);
    refreshGame();
    saveNow().then(() => { if (done) maybeAdvance(); });
  }
  /** Abstimmung auswerten, sobald alle abgestimmt oder selbst gehandelt haben. Gleichstand: Zufall. */
  function resolveVote(force) {
    const c = S.campaign; const r = c.round; if (!r || !r.votes || !r.voteMsg) return false;
    const last = c.messages.find(m => m.id === r.voteMsg);
    if (!last || !Array.isArray(last.options) || r.voteDone === last.id) return false;
    r.actions = r.actions || {};
    const members = party();
    const ids = Object.keys(r.votes).filter(u => members.some(m => String(m.uid) === u));
    if (!ids.length) return false;
    const allIn = members.every(x => isGone(x) || r.votes[String(x.uid)] !== undefined || r.actions[String(x.uid)]);
    if (!allIn && !force) return false;
    const counts = last.options.map((_, i) => ids.filter(u => r.votes[u] === i).length);
    const max = Math.max(...counts);
    const top = counts.map((n, i) => (n === max ? i : -1)).filter(i => i >= 0);
    const win = top[Math.floor(Math.random() * top.length)];
    const o = last.options[win];
    const voters = ids.filter(u => r.votes[u] === win);
    let actor = members.find(m => String(m.uid) === voters[Math.floor(Math.random() * voters.length)]) || members[0];
    if (o.skill) { const pick = chosenRoller(last, win, rollerStats(last, win)); actor = members.find(m => sameId(m.uid, pick)) || actor; }
    const tie = top.length > 1;
    const de = narrLang() !== 'en';
    const text = de ? `Die Gruppe hat abgestimmt (${tie ? `Gleichstand mit je ${max} Stimme${max === 1 ? '' : 'n'} – der Zufall hat entschieden` : `${max} von ${ids.length} Stimme${ids.length === 1 ? '' : 'n'}`}): ${o.text}${o.skill ? ` – ${actor.ch.name} übernimmt das.` : ''}`
      : `The group voted (${tie ? `a tie at ${max} vote${max === 1 ? '' : 's'} each – chance decided` : `${max} of ${ids.length} vote${ids.length === 1 ? '' : 's'}`}): ${o.text}${o.skill ? ` – ${actor.ch.name} takes care of it.` : ''}`;
    r.voteDone = last.id;
    pushMsg('player', text, { by: actor.uid, name: t('vote.group'), vote: { index: win, counts, tie } });
    for (const u of ids) r.actions[u] = r.actions[u] || Date.now();
    if (o.skill) c.pending.push({ id: uid(), cmd: { cmd: 'check', skill: o.skill, difficulty: o.difficulty || 'regular', dc: o.dc, modifier: o.modifier, advantage: o.advantage, disadvantage: o.disadvantage, target: o.target, reason: o.text }, state: 'open', fromOption: true, who: actor.uid });
    return true;
  }

  function chooseOption(o) {
    if (!o || S.busy || blocking()) return;
    // Probe sofort anlegen: das Ergebnis geht zusammen mit der Handlung an die KI
    act(o.text, o.skill ? { cmd: 'check', skill: o.skill, difficulty: o.difficulty || 'regular', dc: o.dc, modifier: o.modifier, advantage: o.advantage, disadvantage: o.disadvantage, target: o.target, reason: o.text } : null);
  }

  /** Eigene Handlung des Spielers (Text, optional mit Probe) */
  function act(text, check) {
    const c = S.campaign;
    if (MP()) {
      pushMsg('player', text, { by: meId(), name: myChar().name });
      c.round = c.round || { actions: {} }; c.round.actions = c.round.actions || {};
      c.round.actions[String(meId())] = Date.now();
      if (check) c.pending.push({ id: uid(), cmd: check, state: 'open', fromOption: true, who: meId() });
      resolveVote(false);
      renderLog(); renderPending(); renderParty();
      if (check && S.settings.ui.autoRoll) autoResolve();
      saveNow().then(maybeAdvance);
      return;
    }
    pushMsg('player', text);
    if (check) {
      c.pending.push({ id: uid(), cmd: check, state: 'open', fromOption: true });
      markDirty(); renderLog(); renderPending();
      if (S.settings.ui.autoRoll) autoResolve();
      return;
    }
    markDirty(); renderLog();
    gmTurn();
  }

  // ---------------------------------------------------------------- Weiches Scrollen im Verlauf
  const LOG_NEAR = 220;
  function jumpLog(el, top) { stopSmooth(el); el.scrollTo({ top, behavior: 'instant' }); }
  /* Weiches Scrollen per Skript – unabhängig davon, ob der Browser weiches Scrollen eingeschaltet hat */
  const reducedMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function stopSmooth(el) { if (el && el._raf) { cancelAnimationFrame(el._raf); el._raf = 0; el._goal = null; } }
  const coarse = () => window.matchMedia && matchMedia('(pointer: coarse)').matches;
  /** Handy-Tastatur geht zu (sichtbarer Bereich ändert sich): Seite zurück an den Anfang, Verlauf neu ausrichten */
  if (window.visualViewport && !window._vvBound) {
    window._vvBound = true;
    let vvT = 0;
    visualViewport.addEventListener('resize', () => {
      clearTimeout(vvT);
      vvT = setTimeout(() => {
        if (document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return; // Tastatur offen: nichts tun
        if (window.scrollY) window.scrollTo(0, 0);
        const el = $('#log'); if (!el || el._touch) return;
        fitSpacer(el);
        if (Date.now() - (S.sentAt || 0) < 8000 && logAnchor(el)) smoothTo(el, logTarget(el));
      }, 120);
    });
  }
  function smoothTo(el, top, dur) {
    if (!el) return;
    top = Math.max(0, Math.min(el.scrollHeight - el.clientHeight, top));
    stopSmooth(el);
    const from = el.scrollTop; const dist = top - from;
    if (Math.abs(dist) < 1) return;
    if (reducedMotion()) { el.scrollTop = top; return; }
    const d = dur || Math.min(750, 280 + Math.abs(dist) * 0.5);
    const t0 = performance.now(); el._goal = top;
    const step = now => {
      const k = Math.min(1, (now - t0) / d); const e = 1 - Math.pow(1 - k, 3);
      el.scrollTop = from + dist * e;
      if (k < 1) el._raf = requestAnimationFrame(step); else { el._raf = 0; el._goal = null; }
    };
    el._raf = requestAnimationFrame(step);
  }
  /** Mausrad weich scrollen (Touchpads mit feinen Schritten bleiben nativ) */
  function smoothWheel(el) {
    if (!el || el._wheel) return; el._wheel = true;
    el.addEventListener('wheel', e => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || reducedMotion()) return;
      const dy = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? el.clientHeight : 1);
      if (e.deltaMode === 0 && Math.abs(dy) < 50) { stopSmooth(el); return; }
      const max = el.scrollHeight - el.clientHeight;
      const base = el._raf && el._goal != null ? el._goal : el.scrollTop;
      if ((dy < 0 && base <= 0) || (dy > 0 && base >= max)) return;
      e.preventDefault();
      smoothTo(el, base + dy, 320);
    }, { passive: false });
    el.addEventListener('touchstart', () => { stopSmooth(el); el._touch = true; el._touchAt = Date.now(); }, { passive: true });
    el.addEventListener('touchmove', () => { el._touchAt = Date.now(); }, { passive: true });
    const up = () => { el._touch = false; el._touchAt = Date.now(); };
    el.addEventListener('touchend', up, { passive: true }); el.addEventListener('touchcancel', up, { passive: true });
  }
  /** Ziel: ganz nach unten, aber nie über den Anfang der neuesten Erzählung hinaus (damit man sie von vorn liest) */
  /** Anfang der neuesten KI-Antwort nach der letzten eigenen Eingabe (auch wenn danach noch Würfel-/Systemzeilen folgen) */
  function logAnchor(el) {
    const msgs = [...el.querySelectorAll('.msg')];
    let i = msgs.length - 1;
    while (i >= 0 && !msgs[i].classList.contains('player') && !msgs[i].classList.contains('from-player')) i--;
    return msgs.slice(i + 1).reverse().find(m => m.classList.contains('gm') || m.classList.contains('from-gm')) || null;
  }
  const anchorTop = (el, a) => el.scrollTop + a.getBoundingClientRect().top - el.getBoundingClientRect().top - 14;
  /** Leerraum unter dem Verlauf, damit der Anfang der neuen Antwort von Beginn an oben stehen kann:
   *  so muss beim Weiterschreiben, Korrigieren und Übernehmen nichts mehr scrollen. */
  function fitSpacer(el, keepTop) {
    const sp = el.querySelector('#logSpacer'); if (!sp) return;
    const a = logAnchor(el);
    // Inhaltshöhe ohne Abstandshalter (scrollHeight ist nie kleiner als die sichtbare Höhe, taugt hier also nicht)
    const content = sp.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop + (parseFloat(getComputedStyle(el).paddingBottom) || 0);
    if (!a) {
      // eigene Eingabe ohne Antwort darunter: Abstand so lassen, dass die bisherige Position bleibt (sonst rutscht der Verlauf kurz nach unten)
      if (keepTop === undefined) return;
      S.spacerH = Math.max(S.spacerH || 0, Math.ceil(keepTop + el.clientHeight - content));
    } else S.spacerH = Math.max(0, Math.ceil(anchorTop(el, a) + el.clientHeight - content));
    S.spacerH = Math.max(S.spacerH, pendOverlayH() + 16);
    const h = S.spacerH + 'px';
    if (sp.style.height !== h) sp.style.height = h;
  }
  function logTarget(el) {
    const bottom = el.scrollHeight - el.clientHeight;
    const first = logAnchor(el);
    if (!first) return bottom;
    return Math.max(0, Math.min(bottom, anchorTop(el, first)));
  }
  let lastSmooth = 0;
  function scrollLog(soft) {
    const el = $('#log'); if (!el) return;
    const target = logTarget(el);
    if (Math.abs(target - el.scrollTop) < 2) return; // Anfang der neuen Antwort steht schon oben: dort bleiben
    // Handy: wer gerade mit dem Finger liest/scrollt (auch Nachschwung), wird nicht verschoben
    if (soft && (el._touch || Date.now() - (el._touchAt || 0) < 1500)) return;
    if (soft && el.scrollHeight - el.scrollTop - el.clientHeight > LOG_NEAR && Date.now() - lastSmooth > 900) { showNewMsg(true); return; }
    // Läuft schon eine Bewegung zum selben Ziel: weiterlaufen lassen, nicht neu starten
    const now = Date.now();
    if (el._raf && el._goal != null && Math.abs(el._goal - target) < 2) { lastSmooth = now; return; }
    lastSmooth = now;
    smoothTo(el, target);
    showNewMsg(false);
  }
  function showNewMsg(on) {
    const b = $('#newMsgBtn'); const el = $('#log'); if (!b) return;
    // wartet eine Würfelkarte oder Auswahl, zeigt deren Hinweis schon nach unten – nie zwei Hinweise übereinander
    if (on && document.querySelector('#storyPane > .held')) on = false;
    if (on && el) b.style.top = Math.max(60, el.offsetTop + el.clientHeight - 54) + 'px';
    b.hidden = !on;
  }
  function bindLogScroll() {
    const el = $('#log'); const b = $('#newMsgBtn'); if (!el) return;
    el.addEventListener('scroll', () => { if (activeOverlay()) placePending(true); }, { passive: true });
    el.addEventListener('scroll', () => { if (b && !b.hidden && el.scrollHeight - el.scrollTop - el.clientHeight < 60) b.hidden = true; }, { passive: true });
    // Vorschläge/Würfelkarten verkleinern den Verlauf nachträglich: dann den Anfang der neuen Antwort erneut ansteuern
    let lastH = el.clientHeight;
    if (window.ResizeObserver) new ResizeObserver(() => { placePending(); fitSpacer(el); const h = el.clientHeight; if (h < lastH && Date.now() - lastSmooth < 2500) { lastSmooth = 0; const tg = logTarget(el); if (el._raf) smoothTo(el, tg); else el.scrollTo({ top: tg, behavior: 'instant' }); lastSmooth = Date.now(); } lastH = h; }).observe(el);
    if (b) b.onclick = () => { smoothTo(el, logTarget(el) > el.scrollTop ? logTarget(el) : el.scrollHeight); b.hidden = true; };
    smoothWheel(el);
  }

  function updateComposer() {
    const c = S.campaign; if (!c || !$('#sendBtn')) return;
    const open = blocking() || gmPendingOpen();
    const free = dialogTargets($('#input').value).length || (oocText($('#input').value) !== null && !S.remoteBusy);
    $('#sendBtn').disabled = S.busy || ((S.remoteBusy || open) && !free);
    $('#input').disabled = S.busy;
    $('#stopBtn').hidden = !S.busy;
    $('#retryBtn').hidden = S.busy || S.remoteBusy || S.advancing || !(lastIsError(c) || unanswered(c));
  }

  const lastIsError = c => (c.messages[c.messages.length - 1] || {}).role === 'error';
  /** Einzelspiel: Handlung ohne Antwort (z. B. Seite während der Antwort geschlossen) → „Erneut versuchen“ anbieten */
  function unanswered(c) {
    if (MP() || c.pending.length) return false;
    for (let i = c.messages.length - 1; i >= 0; i--) { const r = c.messages[i].role; if (r === 'player') return true; if (r !== 'engine' && r !== 'sys') return false; }
    return false;
  }

  function pushMsg(role, text, extra) {
    S.campaign.messages.push(Object.assign({ id: uid(), role, text, t: Date.now() }, extra || {}));
  }

  // ---------------------------------------------------------------- Spielzüge
  async function runScenarioStart() {
    const seq = S.seq;
    S.campaign.messages = S.campaign.messages.filter(m => m.role !== 'error');
    // Erst erschafft die Welt-KI die Welt und das Wiki, dann eröffnet die Spielleitung
    const made = worldOn() && !(S.wiki || []).length ? await worldGenesis() : (S.wiki || []).length > 0;
    if (made === null || seq !== S.seq) return;
    const messages = Keeper.buildMessages(S.campaign, { extra: made ? Keeper.openingTask(S.campaign) : Keeper.scenarioTask(S.campaign), window: 0, wiki: S.wiki });
    await liveTurn(async () => {
      const raw = await streamGM(messages, 'story');
      if (raw === null) return;
      const p = Keeper.parse(raw);
      if (p.narration && (wordingOn() || proofOn())) p.narration = await proofread(p.narration);
      if (seq !== S.seq) return;
      const c = S.campaign; const text = p.narration || Keeper.visible(raw);
      if (!text) { pushMsg('error', errText(new Error('empty_reply'))); markDirty(); renderLog(); updateComposer(); return; }
      if (p.title && !made) c.title = p.title.slice(0, 120);
      if (p.secret && !made) c.secret = p.secret;
      if (p.plan) { c.plan = p.plan; keepEnding(c, p.plan); }
      c.started = true;
      settleGm();
      pushMsg('gm', text, { raw: p.narration + (p.commands.length ? '\n<engine>' + JSON.stringify(p.commands) + '</engine>' : ''), passFail: takePassFail() });
      applyCommands(p.commands);
      markDirty();
      renderGame();
    });
  }

  async function sendPlayer() {
    // Senden während der Aufnahme beendet nur die Aufnahme: erst prüfen, dann abschicken
    if (mic) { if (mic.state === 'rec') mic.rec.stop(); return; }
    const inp = $('#input');
    const text = inp.value.trim();
    if (!text || S.busy) return;
    if (coarse()) { inp.blur(); S.sentAt = Date.now(); }
    const ooc = oocText(text);
    if (ooc !== null) {
      if (S.remoteBusy) return toast(t('ooc.wait'), 'bad');
      if (!ooc) return toast(t('ooc.empty'), 'bad');
      inp.value = ''; inp.style.height = '';
      return oocTurn(ooc);
    }
    const to = dialogTargets(text);
    if (to.length) {
      // Gespräch zwischen Spielern: kein Zug, die Spielleitung wartet
      inp.value = ''; inp.style.height = '';
      pushMsg('player', text, { by: meId(), name: myChar().name, dialog: to });
      refreshGame(); saveNow();
      return;
    }
    if (blocking() || gmPendingOpen()) return;
    inp.value = ''; inp.style.height = '';
    if (MP()) return act(text, null);
    pushMsg('player', text);
    markDirty();
    renderLog();
    await gmTurn();
  }

  // ---------------------------------------------------------------- @dm: Nachricht an die Spielleitung außerhalb der Geschichte
  const OOC_RE = /^\s*@(dm|gm|sl|spielleitung|spielleiter|meister|ki|ai)(?![\p{L}\d])[\s:,]*/iu;
  function oocText(text) { const m = OOC_RE.exec(text); return m ? text.slice(m[0].length).trim() : null; }
  async function oocTurn(text) {
    const c = S.campaign;
    c.wishes = Array.isArray(c.wishes) ? c.wishes : [];
    const who = MP() ? myChar().name : '';
    pushMsg('ooc', text, { from: 'player', by: MP() ? meId() : undefined, name: who });
    c.wishes.push({ text: text.slice(0, 600), name: who, t: Date.now() });
    if (c.wishes.length > 12) c.wishes.splice(0, c.wishes.length - 12);
    markDirty(); renderLog();
    await oocAsk(text, who);
  }
  async function oocAsk(text, who) {
    const seq = S.seq;
    S.oocStream = true;
    const raw = await streamGM(Keeper.buildMessages(S.campaign, { extra: Keeper.oocTask(S.campaign, text, who), wiki: S.wiki, noPlan: true }));
    if (seq !== S.seq) return;
    S.oocStream = false;
    if (raw !== null) {
      const reply = Keeper.visible(raw).trim() || Keeper.stripThink(raw).replace(/<engine>[\s\S]*?(<\/engine>|$)/gi, '').trim();
      if (reply) pushMsg('ooc', reply.slice(0, 2000), { from: 'gm' });
    }
    markDirty(); renderLog(); updateComposer();
    if (MP()) saveNow();
  }

  /** Korrekturdurchgang (Einstellung): Erzählung vor der Anzeige in der Erzählsprache glätten.
   *  In Gruppen gilt die Einstellung der Kampagnenleitung (wird in der Kampagne gespeichert). */
  /** Formulierung (freies Umschreiben) und Korrekturlesen (nur Fehler) – in Gruppen gilt die Einstellung der Leitung */
  function passFlags() {
    const ui = S.settings.ui || {};
    // ältere Einstellungen kannten nur "Korrekturlesen" (das war das freie Umschreiben)
    return ui.wording === undefined ? { wording: !!ui.proofread, proof: false } : { wording: !!ui.wording, proof: !!ui.proofread };
  }
  function wordingOn() {
    const c = S.campaign; if (!c) return false;
    c.settings = c.settings || {};
    if (!MP() || isOwner()) c.settings.wording = passFlags().wording;
    return c.settings.wording === undefined ? !!c.settings.proofread : !!c.settings.wording;
  }
  function proofOn() {
    const c = S.campaign; if (!c) return false;
    c.settings = c.settings || {};
    if (!MP() || isOwner()) { c.settings.proofread = passFlags().proof; c.settings.wording = passFlags().wording; }
    return c.settings.wording === undefined ? false : !!c.settings.proofread;
  }
  /** Erzählweise: "write" = Spielleitung liefert Notizen, Formulierungs-KI schreibt den Text; "rewrite" = Entwurf überarbeiten */
  const narrateOf = ui => ((ui || {}).narrate === 'rewrite' ? 'rewrite' : 'write');
  function writeOn() {
    const c = S.campaign; if (!c || !wordingOn()) return false;
    if (!MP() || isOwner()) c.settings.narrate = narrateOf(S.settings.ui);
    return narrateOf(c.settings) === 'write';
  }
  /** Leitung: eigene Einstellung in die Kampagne übernehmen, damit sie auch gilt, wenn ein Mitspieler den Zug auslöst */
  function syncPasses() {
    const c = S.campaign; if (!c || !c.settings || !isOwner()) return;
    const f = passFlags();
    const n = narrateOf(S.settings.ui);
    if (c.settings.wording === f.wording && c.settings.proofread === f.proof && c.settings.narrate === n) return;
    c.settings.wording = f.wording; c.settings.proofread = f.proof; c.settings.narrate = n;
    if (MP()) markDirty();
  }
  /** Ein Nachbearbeitungs-Durchgang über die fertige Erzählung (Text bleibt sichtbar, Hinweis darunter) */
  async function textPass(text, kind, ctx) {
    const seq = S.seq;
    S.busy = true; S.proofing = kind; S.streamText = S.holdText || text; S.holdText = ''; S.abort = new AbortController();
    renderLog(); updateComposer();
    try {
      // reichlich Platz: Modelle mit Nachdenken verbrauchen sonst das Limit und der Text endet mittendrin
      const meta = {};
      const task = kind === 'proof' ? Keeper.lightProofTask(text, narrLang()) : Keeper.proofTask(text, narrLang(), ctx);
      const opts = { role: kind, stream: false, temperature: kind === 'proof' ? 0.1 : 0.5, max_tokens: Math.min(8000, Math.ceil(text.length * 0.8) + 1500), campaignId: S.campaignId, signal: S.abort.signal, meta };
      let out;
      try { out = await API.chat(task, opts); }
      catch (e) { if (e.name === 'AbortError' || seq !== S.seq) throw e; out = await API.chat(task, opts); } // ein zweiter Versuch, bevor der Rohtext stehen bleibt
      if (seq !== S.seq) return text;
      if (meta.finish === 'length') { passFail(kind, 'length'); return text; } // abgeschnitten: lieber das Original
      const res = Keeper.cleanProof(out, text, kind === 'proof' ? [] : ctx && ctx.repeats);
      if (res === text.trim() && String(out || '').trim() && String(out).trim() !== text.trim()) passFail(kind, 'rejected');
      traceStep(kind, meta.model, res === text.trim() && String(out || '').trim() !== text.trim() ? String(out || '') + '\n\n[' + t('trace.discarded') + ']' : res);
      return res;
    } catch (e) {
      if (e.name === 'AbortError') S.passStopped = true;
      else if (seq === S.seq) passFail(kind, errText(e));
      return text;
    } finally {
      if (seq === S.seq) { S.busy = false; S.proofing = false; S.holdText = S.streamText; S.streamText = ''; S.abort = null; }
    }
  }
  /** Namen aus der Kampagne (Figuren, Wiki), die in den Notizen stehen, müssen auch im Text vorkommen */
  function missingNames(notes, prose) {
    const c = S.campaign; const names = new Set();
    // nur Spielerfiguren und bekannte NSC – unwichtige Orte oder Nebennotizen darf die Formulierung weglassen
    Keeper.pcNames(c).forEach(n => names.add(n));
    (c.npcs || []).forEach(n => n && n.name && names.add(n.name));
    const low = prose.toLowerCase();
    return [...names].filter(n => n && n.length > 2 && notes.includes(n) && !low.includes(n.toLowerCase().split(/\s+/)[0].slice(0, Math.max(4, Math.min(8, n.length - 1)))));
  }
  /** Erzählweise „Neu schreiben“: aus den Notizen der Spielleitung den Text schreiben lassen (live mitlesbar) */
  async function writeNarration(notes, ctx) {
    const seq = S.seq; let frame = 0;
    const run = async extra => {
      S.busy = true; S.proofing = false; S.busyNote = t('game.writing'); S.streamText = ''; S.holdText = ''; S.abort = new AbortController();
      renderLog(); updateComposer();
      const meta = {};
      const out = await API.chat(Keeper.writeTask(notes, narrLang(), Object.assign({}, ctx, extra)), {
        role: 'wording', temperature: 0.7, max_tokens: Math.min(8000, Math.ceil(notes.length * 1.5) + 1500), campaignId: S.campaignId, signal: S.abort.signal, meta,
        onDelta: full => {
          if (seq !== S.seq) return;
          liveSend(full, false);
          if (frame) return;
          frame = requestAnimationFrame(() => {
            frame = 0; if (seq !== S.seq) return;
            S.streamText = Keeper.visible(full);
            const el = $('#streamMsg');
            if (el && S.streamText) { el.innerHTML = md(S.streamText); fitSpacer($('#log')); scrollLog(true); }
          });
        },
      });
      return { text: Keeper.stripThink(String(out || '')).trim(), finish: meta.finish, model: meta.model };
    };
    try {
      let r;
      try { r = await run({}); }
      catch (e) { if (e.name === 'AbortError' || seq !== S.seq) throw e; r = await run({}); } // ein zweiter Versuch
      if (seq !== S.seq) return null;
      if (!r.text || r.finish === 'length') r = await run({});
      if (seq !== S.seq) return null;
      const miss = r.text ? missingNames(notes, r.text) : [];
      if (miss.length) { const r2 = await run({ missing: miss }); if (seq !== S.seq) return null; if (r2.text && r2.finish !== 'length' && missingNames(notes, r2.text).length < miss.length) r = r2; }
      if (!r.text) { passFail('write', 'rejected'); return null; }
      // typische unverständliche Muster gezielt neu schreiben lassen
      const flags = Keeper.styleFlags(r.text, narrLang());
      if (flags.length) {
        traceStep('write', r.model, r.text);
        const r3 = await run({ fix: flags, draft: r.text }); if (seq !== S.seq) return null;
        if (r3.text && r3.finish !== 'length' && Keeper.styleFlags(r3.text, narrLang()).length < flags.length && missingNames(notes, r3.text).length <= missingNames(notes, r.text).length) { r = r3; r.step = 'fix'; }
      }
      traceStep(r.step || 'write', r.model, r.text);
      return r.text;
    } catch (e) {
      if (e.name === 'AbortError') { S.passStopped = true; return S.streamText || null; }
      if (seq === S.seq) passFail('write', errText(e));
      return null;
    } finally {
      if (frame) cancelAnimationFrame(frame);
      if (seq === S.seq) { S.busy = false; S.busyNote = ''; S.holdText = S.streamText; S.streamText = ''; S.abort = null; renderLog(); updateComposer(); }
    }
  }
  /** Was jeder Schritt einer Antwort geliefert hat (Notizen/Entwurf, Formulierung, Korrektur) – zum Nachsehen und Kopieren */
  function traceStep(step, model, text) { (S.trace = S.trace || []).push({ step, model: String(model || ''), text: String(text || '').slice(0, 12000) }); }
  function takeTrace() {
    const tr = S.trace && S.trace.length ? S.trace : undefined; S.trace = [];
    // nur bei den letzten Antworten aufheben, damit die Kampagne nicht unnötig wächst
    const gms = S.campaign.messages.filter(m => m.role === 'gm' && m.trace);
    gms.slice(0, Math.max(0, gms.length - 11)).forEach(m => { delete m.trace; });
    return tr;
  }
  function traceText(m) {
    return (m.trace || []).map(s => `### ${t('trace.' + s.step)}${s.model ? ' · ' + s.model : ''}\n${s.text}`).join('\n\n');
  }
  function openTrace(m) {
    const body = (m.trace || []).map(s => `<section class="trace-step"><h4>${esc(t('trace.' + s.step))}${s.model ? ` <code>${esc(s.model)}</code>` : ''}</h4><pre>${esc(s.text)}</pre></section>`).join('');
    const box = modal(t('trace.title'), `<p class="muted small">${esc(t('trace.lead'))}</p>${body}<textarea class="trace-copy" readonly hidden>${esc(traceText(m))}</textarea><div class="row end"><button type="button" class="btn primary" id="traceCopy">${esc(t('trace.copy'))}</button></div>`, { wide: true });
    const btn = box && $('#traceCopy', box); if (!btn) return;
    btn.onclick = async () => {
      const txt = traceText(m);
      try { await navigator.clipboard.writeText(txt); }
      catch (e) { const ta = $('.trace-copy', box); ta.hidden = false; ta.select(); try { document.execCommand('copy'); } catch (e2) { /* markiert zum Kopieren */ } }
      toast(t('trace.copied'));
    };
  }
  /** Fehlgeschlagene Überarbeitung merken: wird an der Antwort angezeigt, damit nicht still der Rohtext stehen bleibt */
  function passFail(kind, why) { (S.passFail = S.passFail || []).push({ kind, why: String(why).slice(0, 200) }); }
  function takePassFail() { const f = S.passFail && S.passFail.length ? S.passFail : undefined; S.passFail = []; return f; }
  async function proofread(text, ctx) {
    let out = text; const seq = S.seq; S.passStopped = false; S.passFail = [];
    if (wordingOn()) out = await textPass(out, 'wording', ctx || {});
    if (seq !== S.seq || S.passStopped) return out; // „Stopp“ überspringt auch das Korrekturlesen
    if (proofOn()) { S.holdText = out; out = await textPass(out, 'proof'); }
    return out;
  }
  /** Das Ende der Geschichte aus dem Plan übernehmen: einmal festgelegt, bleibt es (Details verfeinern ja, wegschieben nein) */
  function keepEnding(c, plan) {
    const grab = label => {
      const m = new RegExp('^\\s*' + label + '\\s*:\\s*(.+(?:\\n(?!\\s*(?:\\d+\\.|<|[A-Z ]+:|$)).+)*)', 'im').exec(plan || '');
      if (!m) return '';
      const e = m[1].trim().slice(0, 600);
      return e.length < 15 || /^<.*>$/.test(e) ? '' : e;
    };
    if (Keeper.modeOf(c) === 'campaign') {
      c.chapter = c.chapter || { n: 1, start: 0, ending: '', done: [] };
      const big = grab('CAMPAIGN ENDING'); if (big && !c.campaignEnding) c.campaignEnding = big;
      const chap = grab('CHAPTER ENDING') || grab('(?:ENDING|ENDE)'); if (chap && !c.chapter.ending) c.chapter.ending = chap;
    } else {
      const e = grab('(?:ENDING|ENDE)'); if (e && !c.ending) c.ending = e;
    }
  }
  /** Spielart umstellen, ohne die Partie zu verlieren: das nächstliegende Ende wird übernommen */
  function setMode(c, mode) {
    if (Keeper.modeOf(c) === mode) return;
    if (mode === 'campaign') {
      c.chapter = { n: 1, start: 0, ending: c.ending || '', done: [] };
      c.campaignEnding = c.campaignEnding || '';
    } else {
      const ch = c.chapter || {};
      c.ending = ch.ending || c.campaignEnding || c.ending || '';
    }
    c.settings.mode = mode; c.ended = false;
  }
  /** Nach der Antwort: Wiederholungen früherer Antworten erkennen; mit Korrektur umschreiben lassen, sonst streichen */
  async function polishNarration(narration) {
    const prev = S.campaign.messages.filter(m => m.role === 'gm' && m.text).slice(-6).map(m => m.text);
    const repeats = Keeper.repeatedSentences(narration, prev);
    if (wordingOn()) return proofread(narration, { prev: prev[prev.length - 1] || '', repeats });
    if (proofOn()) return proofread(repeats.length ? Keeper.dropRepeats(narration, prev) : narration);
    return repeats.length ? Keeper.dropRepeats(narration, prev) : narration;
  }
  /** Fertige Antwort übernehmen: ohne Einblend-Animation, an derselben Stelle wie der Live-Text */
  function settleGm() { S.holdText = ''; S.quietUntil = Date.now() + 1500; }

  async function gmTurn() {
    const seq = S.seq;
    const done = await liveTurn(async () => {
      const write = writeOn();
      const raw = await streamGM(Keeper.buildMessages(S.campaign, { wiki: S.wiki, beats: write }), 'logic', { beats: write });
      if (raw === null) return false;
      if (write && S.gmAborted) { pushMsg('error', t('game.aborted')); markDirty(); renderLog(); return false; }
      const p = Keeper.parse(raw);
      let narration = p.narration || (p.commands.length ? '' : Keeper.visible(raw));
      let meta = Keeper.stripThink(raw).replace(/<secret>[\s\S]*?<\/secret>/i, '').replace(/<plan>[\s\S]*?(<\/plan>|(?=<engine)|$)/i, '').trim();
      S.trace = []; if (narration) traceStep(write ? 'notes' : 'draft', (S.gmMeta || {}).model, narration);
      if (narration && write) {
        // Szenenstand aus der ersten Notizzeile übernehmen (wird beim nächsten Zug wieder mitgegeben)
        const st = /^\s*(?:[-*]\s*)?STATE\s*:\s*(.+)$/im.exec(narration);
        if (st) { S.campaign.sceneState = st[1].trim().slice(0, 500); narration = narration.replace(st[0], '').trim(); }
        // Die Notizen bleiben im Verlauf für die Spielleitung (raw), die Spieler lesen den geschriebenen Text
        S.passFail = []; S.passStopped = false;
        const msgs = S.campaign.messages;
        let lastGm = -1; for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].role === 'gm' && msgs[i].text) { lastGm = i; break; }
        const prev = msgs.filter(m => m.role === 'gm' && m.text).slice(-2).map(m => m.text).join('\n\n');
        const acts = msgs.slice(lastGm + 1).filter(m => m.role === 'player' || m.role === 'engine').map(m => (m.role === 'engine' ? '[' : '') + (m.name ? m.name + ': ' : '') + m.text + (m.role === 'engine' ? ']' : '')).join('\n');
        const cast = Keeper.pcNames(S.campaign).concat((S.campaign.npcs || []).map(n => n.name + (n.note ? ' (' + String(n.note).slice(0, 60) + ')' : ''))).slice(0, 30);
        const pcs = Keeper.pcNames(S.campaign);
        const prose = await writeNarration(narration, { state: S.campaign.sceneState || '', prev, acts, cast, pcs, group: pcs.length > 1, formal: ['coc', 'dg'].includes(S.campaign.system) });
        if (seq !== S.seq) return false;
        if (prose) {
          narration = prose;
          if (proofOn() && !S.passStopped) { S.holdText = narration; narration = await textPass(narration, 'proof'); if (seq !== S.seq) return false; }
        }
      } else if (narration) {
        const fixed = await polishNarration(narration);
        if (seq !== S.seq) return false;
        if (fixed !== narration) { meta = meta.includes(narration) ? meta.replace(narration, () => fixed) : fixed + (p.commands.length ? '\n<engine>' + JSON.stringify(p.commands) + '</engine>' : ''); narration = fixed; }
      }
      const c = S.campaign; // kann inzwischen durch einen Abgleich mit Mitspielern ersetzt worden sein
      if (p.plan) { c.plan = p.plan; keepEnding(c, p.plan); }
      settleGm(); // schon live mitgelesen: nicht noch einmal einblenden
      if (narration || p.commands.length) pushMsg('gm', narration, { raw: meta, passFail: takePassFail(), trace: takeTrace() });
      else pushMsg('error', errText(new Error('empty_reply')));
      applyCommands(p.commands);
      markDirty();
      renderLog(); renderScene(); renderPending(); softSide(); updateComposer();
      return !!(narration || p.commands.length);
    });
    if (!done || seq !== S.seq) return;
    maybeChronicle();
    worldTick();
    if (S.settings.ui.autoRoll) autoResolve();
  }
  /** Rahmen um einen Spielleiter-Zug im Gruppenspiel: Die anderen sehen den Text, bis er fertig bearbeitet und
   *  gespeichert ist (sonst tauchten während Formulierung/Korrektur kurz die alten Auswahlmöglichkeiten wieder auf). */
  async function liveTurn(fn) {
    if (!MP()) return fn();
    const id = S.campaignId, seq = S.seq;
    const beat = setInterval(() => { if (seq !== S.seq) return; liveSend(S.liveRaw || '', false); if (S.advancing) API.lock(id, false, DEVICE).catch(() => {}); }, 10000);
    try {
      const out = await fn();
      if (seq === S.seq) await flushSave();
      return out;
    } finally { clearInterval(beat); if (seq === S.seq) liveSend('', true); }
  }

  // ---------------------------------------------------------------- Welt-KI („Weltenlenker“) und Wiki auf dem Server
  const worldOn = () => !!S.campaign && (S.campaign.settings || {}).worldAi !== false;
  async function loadWiki() {
    const id = S.campaignId; if (!id) return;
    try {
      const r = await API.wiki(id);
      if (id !== S.campaignId) return;
      S.wiki = r.pages || [];
      if (S.view === 'game' && $('.wiki')) softSide();
    } catch (e) { /* später erneut */ }
  }
  /** Welt und Abenteuer erschaffen. true = Wiki angelegt, false = Fallback (klassischer Start), null = abgebrochen */
  async function worldGenesis() {
    const c = S.campaign; const id = S.campaignId;
    const seq = S.seq; const ac = S.abort = new AbortController();
    S.busy = true; S.busyNote = t('world.genesis'); renderLog(); updateComposer();
    try {
      let w = null;
      for (let i = 0; i < 2 && !w; i++) {
        const out = await API.chat(Keeper.worldGenesisTask(c), { role: 'story', stream: false, temperature: 0.8, max_tokens: 6000, campaignId: id, signal: ac.signal });
        w = Keeper.parseWorld(out);
        if (w && w.pages.length < 3) w = null;
      }
      if (seq !== S.seq) return null;
      if (!w) return false;
      await API.wikiSave(id, w.pages, [], true);
      if (seq !== S.seq) return null;
      S.wiki = w.pages.map(p => Object.assign({ updatedAt: Date.now() }, p));
      if (w.title) c.title = w.title;
      if (w.secret) c.secret = w.secret;
      c.world = { turn: 0, directives: [], events: [] };
      markDirty();
      return true;
    } catch (e) {
      if (seq !== S.seq) return null;
      if (e && e.name === 'AbortError') { pushMsg('error', t('game.aborted')); return null; }
      return false; // Welt-KI nicht verfügbar: klassischer Start
    } finally {
      if (seq === S.seq) { S.busy = false; S.busyNote = ''; S.abort = null; renderLog(); updateComposer(); }
    }
  }
  /** Nach jedem Zug im Hintergrund: Wiki pflegen, Welt weiterlaufen lassen, Anweisungen für die Spielleitung */
  let worldRunning = false;
  async function worldTick() {
    const c = S.campaign; const id = S.campaignId;
    if (!worldOn() || worldRunning || !id || !c.started) return;
    worldRunning = true; S.worldBusy = true; refreshWikiBadge();
    try {
      const pages = S.wiki || [];
      const out = await API.chat(Keeper.worldUpdateTask(c, pages, { bootstrap: !pages.length }), { role: 'story', stream: false, temperature: 0.5, max_tokens: 3500, campaignId: id });
      const w = Keeper.parseWorld(out);
      if (!w || id !== S.campaignId) return;
      // bestehende Seiten unter ihrem bisherigen Kennzeichen fortschreiben
      const known = new Map(pages.map(p => [p.slug, p]));
      const byTitle = new Map(pages.map(p => [String(p.title).toLowerCase(), p]));
      w.pages.forEach(p => { const o = byTitle.get(p.title.toLowerCase()); if (o) p.slug = o.slug; if (!p.body && known.get(p.slug)) p.body = known.get(p.slug).body; });
      const remove = w.remove.filter(sl => known.has(sl) && !w.pages.some(p => p.slug === sl));
      if (w.pages.length || remove.length) {
        await API.wikiSave(id, w.pages, remove);
        await loadWiki();
      }
      if (id !== S.campaignId) return;
      const cur = S.campaign; // im Gruppenspiel kann der Stand inzwischen abgeglichen (ersetzt) worden sein
      cur.world = cur.world || {};
      cur.world.turn = (cur.world.turn || 0) + 1;
      cur.world.directives = w.directives;
      cur.world.events = (w.events || []).concat(cur.world.events || []).slice(0, 12);
      markDirty();
    } catch (e) { /* beim nächsten Zug erneut */ }
    finally { worldRunning = false; S.worldBusy = false; refreshWikiBadge(); }
  }
  function refreshWikiBadge() { const b = $('#wikiBusy'); if (b) b.hidden = !S.worldBusy; }

  async function retryGM() {
    if (S.busy || S.advancing) return;
    const id = S.campaignId; const group = MP();
    if (group) {
      // Nur einer darf den Zug wiederholen
      S.advancing = true;
      let ok = false; try { ok = (await API.lock(id, false, DEVICE)).ok; } catch (e) { toast(errText(e), 'bad'); }
      if (!ok || id !== S.campaignId) { S.advancing = false; return; }
    }
    try {
      const c = S.campaign;
      const last = c.messages[c.messages.length - 1];
      if (last && last.role === 'error') c.messages.pop();
      renderLog();
      const q = last && last.ooc && [...c.messages].reverse().find(m => m.role === 'ooc' && m.from === 'player');
      if (q) await oocAsk(q.text, q.name || '');
      else if (!c.started) await runScenarioStart();
      else await gmTurn();
    } finally { if (group) { API.lock(id, true, DEVICE).catch(() => {}); S.advancing = false; updateComposer(); if (S.remotePending) remoteUpdate(); } }
  }

  /** KI-Antwort streamen. Gibt Rohtext oder null (Fehler/Abbruch) zurück. */
  let liveT = 0, liveTimer = null;
  function liveSend(raw, done) {
    if (!S.campaignId || !S.campaign || !MP()) return;
    S.liveRaw = done ? '' : raw;
    const id = S.campaignId;
    const go = () => { liveT = Date.now(); liveTimer = null; API.live(id, done ? '' : Keeper.visible(raw), !!done).catch(() => {}); };
    clearTimeout(liveTimer);
    if (done || Date.now() - liveT > 700) go(); else liveTimer = setTimeout(go, 700);
  }

  async function streamGM(messages, role, gopts) {
    const seq = S.seq; const ooc = S.oocStream; const beats = !!(gopts && gopts.beats);
    S.busy = true; S.streamText = ''; S.holdText = ''; S.abort = new AbortController(); S.remoteBusy = false; S.gmAborted = false;
    if (beats) S.busyNote = t('game.planning');
    renderLog(); updateComposer();
    liveSend('', false);
    let raw = '';
    let frame = 0;
    try {
      raw = await API.chat(messages, {
        signal: S.abort.signal, campaignId: S.campaignId, role: role || 'logic', presence_penalty: 0.4, frequency_penalty: 0.2, meta: (S.gmMeta = {}),
        onDelta: full => {
          if (seq !== S.seq) return;
          raw = full;
          if (beats) return; // nur Notizen für die Formulierungs-KI: nicht anzeigen
          liveSend(raw, false);
          if (frame) return;
          frame = requestAnimationFrame(() => {
            frame = 0; if (seq !== S.seq) return;
            S.streamText = Keeper.visible(raw);
            const el = $('#streamMsg');
            if (el && S.streamText) { el.innerHTML = md(S.streamText); fitSpacer($('#log')); scrollLog(true); }
          });
        },
        onThinking: n => {
          const el = $('#streamMsg');
          if (!el || S.streamText || beats) return;
          const txt = t('game.thinking', { n: Math.round(n / 4) });
          const em = $('.thinking em', el);
          if (em) em.textContent = txt;
          else el.innerHTML = `<p class="typing thinking"><span></span><span></span><span></span><em>${esc(txt)}</em></p>`;
        },
      });
      if (seq !== S.seq) return null;
      if (!Keeper.stripThink(raw).trim()) throw new Error('empty_reply');
      if (!S.oocStream && !beats) S.holdText = Keeper.visible(raw); // bleibt stehen, bis die fertige Nachricht übernommen ist
      return raw;
    } catch (e) {
      if (seq !== S.seq) return null; // Kampagne inzwischen verlassen
      const extra = ooc ? { ooc: true } : undefined;
      if (e.name === 'AbortError') {
        if (beats && Keeper.visible(raw)) { S.gmAborted = true; return raw; }
        if (Keeper.visible(raw)) return raw; // abgebrochen, aber Text vorhanden -> behalten
        pushMsg('error', t('game.aborted'), extra);
      } else {
        pushMsg('error', errText(e), extra);
      }
      markDirty(); // auch nach dem Neuladen und bei den Mitspielern sichtbar, mit „Erneut versuchen“
      return null;
    } finally {
      if (frame) cancelAnimationFrame(frame);
      if (seq === S.seq) {
        if (ooc) liveSend('', true); // Spielzüge beendet liveTurn, wenn alles gespeichert ist
        S.busy = false; S.abort = null; S.streamText = ''; if (beats) S.busyNote = '';
        renderLog(); updateComposer();
      }
    }
  }

  /** Text für eine Gegenstandsänderung, z. B. „Langschwert (geschliffen): Treffen +0 → +1“ */
  function itemChangeText(r, L) {
    const de = L !== 'en'; const a = r.change.from, b = r.change.to; const bits = [];
    if (a.name !== b.name) bits.push(`${a.name} → ${b.name}`);
    if (a.bonus !== b.bonus) bits.push(`${de ? 'Treffen' : 'to hit'} ${Rules.signed(a.bonus)} → ${Rules.signed(b.bonus)}`);
    if (a.dmgBonus !== b.dmgBonus) bits.push(`${de ? 'Schaden' : 'damage'} ${Rules.signed(a.dmgBonus)} → ${Rules.signed(b.dmgBonus)}`);
    if (a.damage !== b.damage) bits.push(`${de ? 'Schadenswürfel' : 'damage dice'} ${a.damage || '–'} → ${b.damage || '–'}`);
    if (a.defense !== b.defense) bits.push(`${de ? 'Abwehr' : 'defense'} ${Rules.signed(a.defense)} → ${Rules.signed(b.defense)}`);
    return `${b.name}${r.change.note ? ' (' + r.change.note + ')' : ''}: ${bits.join(', ') || (de ? 'verändert' : 'changed')}`;
  }

  // ---------------------------------------------------------------- Befehle der KI anwenden
  function applyCommands(cmds) {
    const c = S.campaign; const L = narrLang();
    const engineLines = [];
    const fantasy = isF(c.system);
    let needTabs = false;
    setTimeout(() => { if (needTabs && S.campaign === c) renderGame(); }, 0);
    for (const cmd of cmds) {
      const who = whoOf(cmd); const ch = charOf(who);
      const tag = line => (MP() ? `${ch.name}: ${line}` : line);
      try {
        switch (cmd.cmd) {
          case 'stress':
          case 'sanity':
            if (c.system === 'br') {
              // Blade Runner: belastende Situation mit Stressfaktor → Menschenkenntnis-Probe, jeder Erfolg verhindert 1 Stress
              const factor = Math.max(1, Math.min(5, parseInt(cmd.factor || cmd.stress || cmd.amount || cmd.loss, 10) || 1));
              c.pending.push({ id: uid(), cmd: { cmd: 'check', skill: 'insight', difficulty: 'regular', stress: factor, reason: cmd.source || cmd.reason || '' }, state: 'open', who });
              break;
            }
            if (cmd.cmd === 'stress') break;
            if (fantasy) {
              // Fantasy kennt keine Stabilität: Willensprobe statt Stabilitätswurf
              c.pending.push({ id: uid(), cmd: { cmd: 'check', skill: c.system === 'dsa' ? 'selfcontrol' : c.system === 'cp' ? 'COOL' : c.system === 'br' ? 'insight' : 'save_wis', difficulty: 'regular', reason: cmd.source || '' }, state: 'open', who });
              break;
            }
            c.pending.push({ id: uid(), cmd, state: 'open', who });
            break;
          case 'check': case 'opposed': case 'attack':
            c.pending.push({ id: uid(), cmd, state: 'open', who });
            break;
          case 'options': {
            const list = (Array.isArray(cmd.choices) ? cmd.choices : Array.isArray(cmd.options) ? cmd.options : Array.isArray(cmd.list) ? cmd.list : [])
              .map(o => (typeof o === 'string' ? { text: o } : o)).filter(o => o && o.text)
              .slice(0, 4).map(o => ({ text: String(o.text).slice(0, 160), skill: o.skill ? String(o.skill).slice(0, 60) : '', difficulty: o.difficulty || '', dc: o.dc | 0 || undefined, modifier: o.modifier, advantage: !!o.advantage, disadvantage: !!o.disadvantage, target: o.target ? String(o.target).slice(0, 40) : undefined }));
            const gmMsg = [...c.messages].reverse().find(m => m.role === 'gm');
            if (gmMsg && list.length) {
              if (MP() && (cmd.who || cmd.character) && !cmd.vote && who !== undefined) { gmMsg.optionsBy = gmMsg.optionsBy || {}; gmMsg.optionsBy[String(who)] = list; }
              else { gmMsg.options = list; if (MP()) gmMsg.vote = true; }
            }
            break;
          }
          case 'spend': {
            if (ch.system === 'coc' && ch.mp) {
              let n = Math.max(0, Math.min(99, parseInt(cmd.amount, 10) || 0));
              const fromMp = Math.min(n, ch.mp.cur); ch.mp.cur -= fromMp; n -= fromMp;
              let line = `MP −${fromMp}${cmd.source ? ' (' + cmd.source + ')' : ''} → ${ch.mp.cur}/${ch.mp.max}`;
              if (n > 0) { const r = Rules.damage(ch, n, { source: L === 'de' ? 'Magie ohne MP' : 'magic without MP', lang: L }); line += '; ' + Rules.reportDamage(r, L); }
              engineLines.push(tag(line)); logRoll(tag(line));
              break;
            }
            if (ch.ap) {
              const n = Math.max(0, Math.min(99, parseInt(cmd.amount, 10) || 0));
              ch.ap.cur = Math.max(0, ch.ap.cur - n);
              const line = `${ch.ap.kind === 'asp' ? 'AsP' : 'KaP'} −${n}${cmd.source ? ' (' + cmd.source + ')' : ''} → ${ch.ap.cur}/${ch.ap.max}`;
              engineLines.push(tag(line)); logRoll(tag(line));
            }
            break;
          }
          case 'damage': {
            const r = Rules.damage(ch, cmd.amount, { source: cmd.source, type: cmd.type, lang: L });
            if (!r.error) { const line = Rules.reportDamage(r, L); engineLines.push(tag(line)); logRoll(tag(line)); }
            break;
          }
          case 'heal': {
            const r = Rules.heal(ch, cmd.amount);
            if (!r.error) { const line = `${L === 'de' ? 'Heilung' : 'Healing'}${cmd.source ? ' (' + cmd.source + ')' : ''}: +${r.amount} → ${r.after}/${ch.hp.max}`; engineLines.push(tag(line)); logRoll(tag(line)); }
            break;
          }
          case 'recovery': {
            const r = Rules.recovery(ch, { bonus: cmd.bonus, penalty: cmd.penalty, days: cmd.days, amount: cmd.amount });
            if (r && !r.error) { const line = tag(Rules.reportRecovery(r, L)); engineLines.push(line); logRoll(line); }
            break;
          }
          case 'san_gain': {
            if (fantasy) break;
            const r = Rules.gainSanity(ch, cmd.amount || '1d6');
            const line = tag(`${L === 'de' ? 'Stabilität' : 'Sanity'}${cmd.source ? ' (' + cmd.source + ')' : ''}: +${r.amount} → ${r.after}/${ch.san.max}`); engineLines.push(line); logRoll(line);
            break;
          }
          case 'spell_add': {
            const had = Rules.isCaster(ch);
            const sp = Rules.learnSpell(ch, cmd);
            if (sp) { pushMsg('sys', t('sys.spell', { x: sp.name }) + (MP() ? ` (${ch.name})` : '')); if (!had && ch === myChar()) needTabs = true; }
            break;
          }
          case 'wp': case 'exhaust': {
            if (ch.system !== 'dg') break;
            const r = cmd.cmd === 'exhaust' ? Rules.dgExhaust(ch) : Rules.dgWp(ch, parseInt(cmd.amount, 10) || 0);
            if (r) { const line = tag(`${cmd.cmd === 'exhaust' ? (L === 'de' ? 'Erschöpfung: −20 % auf alles, ' : 'Exhaustion: −20 % to everything, ') : ''}WP ${r.before} → ${r.after}${cmd.source ? ' (' + cmd.source + ')' : ''}${r.after <= 0 ? (L === 'de' ? ' ⇒ ZUSAMMENBRUCH' : ' ⇒ COLLAPSE') : r.after <= 2 ? (L === 'de' ? ' ⇒ NERVENZUSAMMENBRUCH (−20 %)' : ' ⇒ BREAKDOWN (−20 %)') : ''}`); engineLines.push(line); logRoll(line); }
            break;
          }
          case 'award': {
            if (ch.system !== 'br') break;
            const r = Rules.brAward(ch, cmd);
            const bits = [];
            if (r.promotion[0] !== r.promotion[1]) bits.push(`${L === 'de' ? 'Beförderungspunkte' : 'Promotion Points'} ${r.promotion[0]} → ${r.promotion[1]}`);
            if (r.humanity[0] !== r.humanity[1]) bits.push(`${L === 'de' ? 'Menschlichkeitspunkte' : 'Humanity Points'} ${r.humanity[0]} → ${r.humanity[1]}`);
            if (r.baseline) bits.push(L === 'de' ? 'BASELINE-TEST fällig' : 'BASELINE TEST due');
            if (bits.length) { const line = tag(bits.join(', ') + (cmd.source || cmd.reason ? ` (${cmd.source || cmd.reason})` : '')); engineLines.push(line); logRoll(line); }
            break;
          }
          case 'rest': {
            if (ch.system === 'dg') {
              const r = Rules.dgSleep(ch);
              if (r) { const line = tag(L === 'de' ? `Nachtschlaf: WP +${r.roll} (${r.before} → ${r.after})` : `Night's sleep: WP +${r.roll} (${r.before} → ${r.after})`); engineLines.push(line); logRoll(line); }
              break;
            }
            if (ch.system === 'br') {
              const r = Rules.brDowntime(ch, { shifts: cmd.shifts, medical: cmd.medical === true || cmd.medical === 'true' });
              const line = tag(L === 'de' ? `Ruhephase (${r.shifts} Schicht${r.shifts > 1 ? 'en' : ''}): Gesundheit ${r.hp.before} → ${r.hp.after}, Willenskraft ${r.resolve.before} → ${r.resolve.after}` : `Downtime (${r.shifts} shift${r.shifts > 1 ? 's' : ''}): Health ${r.hp.before} → ${r.hp.after}, Resolve ${r.resolve.before} → ${r.resolve.after}`);
              engineLines.push(line); logRoll(line);
              break;
            }
            if (ch.system === 'dnd') {
              const short = /short|kurz/i.test(String(cmd.type || cmd.kind || ''));
              const r = short ? Rules.dndShortRest(ch, cmd.dice !== undefined ? cmd.dice : cmd.hit_dice) : Rules.dndLongRest(ch);
              if (!r.error) { const line = tag(restLine(ch, r, L)); engineLines.push(line); logRoll(line); }
              break;
            }
            const r = ch.system === 'dsa' ? Rules.dsaRegen(ch, { modifier: cmd.modifier, half: cmd.half === true || cmd.half === 'true' }) : Rules.restSpells(ch);
            if (r.slots || r.ap !== undefined || r.lep !== undefined) { const line = tag(restLine(ch, r, L)); engineLines.push(line); logRoll(line); }
            break;
          }
          case 'ip': {
            if (ch.system !== 'cp') break;
            const ref = Rules.resolve(ch, cmd.skill || '', L); if (!ref || ref.kind !== 'skill') break;
            const r = Rules.cpAddIP(ch, ref.id, cmd.amount || cmd.points || 0); if (!r) break;
            const line = tag(t('cp.ipLine', { s: ref.label, n: parseInt(cmd.amount || cmd.points, 10) || 0, ip: r.ip, next: r.next }) + (r.ups.length ? ' ⇒ ' + t('cp.ipUp', { v: ch.skills[ref.id] }) : ''));
            engineLines.push(line); logRoll(line);
            break;
          }
          case 'death_save': {
            if (ch.system === 'dnd') {
              const r = Rules.dndDeathSave(ch); if (!r) break;
              const line = tag(dndDeathText(r, L)); engineLines.push(line); logRoll(line);
              break;
            }
            if (ch.system !== 'cp') break;
            const r = Rules.cpDeathSave(ch); if (!r) break;
            const line = tag(t(r.ok ? 'cp.deathOk' : 'cp.deathFail', { r: r.roll, t: r.target }));
            engineLines.push(line); logRoll(line);
            break;
          }
          case 'ap': {
            if (ch.system !== 'dsa') break;
            const r = Rules.dsaAwardAP(ch, parseInt(cmd.amount || cmd.points, 10) || 0); if (!r.amount) break;
            const line = tag(t('dsa.apLine', { n: r.amount, f: r.free }) + (cmd.source || cmd.reason ? ` (${cmd.source || cmd.reason})` : ''));
            engineLines.push(line); logRoll(line); pushMsg('sys', line);
            break;
          }
          case 'fate': {
            if (ch.system !== 'dsa' || !ch.fate) break;
            const n = Math.max(-3, Math.min(6, parseInt(cmd.amount, 10) || 1)); const b = ch.fate.cur;
            ch.fate.cur = Math.max(0, Math.min(ch.fate.max, b + n));
            const line = tag(`${L === 'de' ? 'Schicksalspunkte' : 'Fate points'} ${b} → ${ch.fate.cur}${cmd.source || cmd.reason ? ` (${cmd.source || cmd.reason})` : ''}`); engineLines.push(line); logRoll(line);
            break;
          }
          case 'stabilize': {
            if (ch.system === 'dsa') {
              const hn = String(cmd.healer || '').toLowerCase();
              const healer = hn ? (party().map(x => x.ch).find(x => x && x !== ch && x.name && hn.includes(x.name.toLowerCase().split(' ')[0])) || null) : null;
              const r = Rules.dsaStabilize(ch, healer, L); if (r.error) break;
              const line = tag(`${L === 'de' ? 'Stabilisieren' : 'Stabilize'} (${Rules.reportCheck(r.check, L)}, ${Rules.signed(r.modifier)}) ⇒ ${r.success ? (L === 'de' ? 'gerettet, 1 LeP' : 'saved, 1 LP') : (L === 'de' ? 'TOT' : 'DEAD')}`);
              engineLines.push(line); logRoll(line);
              break;
            }
            if (ch.system !== 'cp') break;
            Rules.cpStabilize(ch); const line = tag(t('cp.stabilized')); engineLines.push(line); logRoll(line);
            break;
          }
          case 'encounter': {
            if (c.system !== 'dnd') break;
            const list = Array.isArray(cmd.monsters) ? cmd.monsters : Array.isArray(cmd.foes) ? cmd.foes : [];
            if (!list.length) break;
            const pcs = party().map(x => x.ch).filter(Boolean);
            const run = c.encounter && Array.isArray(c.encounter.foes) && c.encounter.foes.some(f => f.hp > 0) ? c.encounter : null;
            // Laufende Begegnung: bekannte Gegner bleiben mit ihren TP, nur neue Arten kommen als Verstärkung dazu
            const fresh = run ? list.filter(e => !run.foes.some(f => f.name.replace(/ \d+$/, '') === Rules.dndEncounter(pcs, [Object.assign({}, e, { count: 1 })], L).foes[0].name)) : list;
            if (run && !fresh.length) break;
            const enc = Rules.dndEncounter(pcs, run ? run.foes.map(f => ({ name: f.monster || f.name, cr: f.cr, hp: f.max, ac: f.ac, bonus: f.atk, damage: f.dmg })).concat(fresh) : list, L);
            if (!enc.foes.length) break;
            if (run) enc.foes.forEach((f, i) => { if (run.foes[i]) { f.name = run.foes[i].name; f.hp = run.foes[i].hp; } });
            c.encounter = enc;
            const line = tag(Rules.dndEncounterText(enc, L)); engineLines.push(line); logRoll(line);
            break;
          }
          case 'xp': {
            if (c.system !== 'dnd') break;
            let xp = parseInt(cmd.amount || cmd.xp, 10) || 0;
            if (!xp && Array.isArray(cmd.monsters)) xp = Rules.dndEncounter([], cmd.monsters, L).xp;
            if (!xp && c.encounter) { xp = c.encounter.xp; c.encounter = null; }
            if (xp > 0) { const line = tag(xpLine(xp, cmd.source || cmd.reason, L)); engineLines.push(line); logRoll(line); }
            break;
          }
          case 'foe_damage': {
            // D&D: Schaden an einem Gegner der Begegnung durch Rettungswurf-Zauber, Fallen oder Verbündete
            if (c.system !== 'dnd' || !c.encounter) break;
            const amt = String(cmd.amount || cmd.damage || '0').replace(/[wW]/g, 'd').replace(/\s+/g, '');
            if (!Dice.isValid(amt)) break;
            const dr = Dice.roll(amt); let total = Math.max(0, dr.total);
            if (cmd.half === true || cmd.half === 'true') total = Math.floor(total / 2);
            const foe = encounterFoe(cmd.target || cmd.npc); if (!foe) break;
            const hf = Rules.dndHitFoe(c.encounter, foe.name, total); if (!hf) break;
            let line = `${L === 'de' ? 'Schaden' : 'Damage'}${cmd.source ? ' (' + cmd.source + ')' : ''}: ${/d/i.test(amt) ? Dice.describe(dr) + ((cmd.half === true || cmd.half === 'true') ? (L === 'de' ? ', halbiert' : ', halved') : '') + ' → ' : ''}${hf.foe} ${hf.before} → ${hf.after}/${hf.max} ${L === 'de' ? 'TP' : 'HP'}${hf.down ? (L === 'de' ? ' – BESIEGT' : ' – DEFEATED') : ''}`;
            if (hf.allDown) { const xp = c.encounter.xp; c.encounter = null; line += ' | ' + xpLine(xp, L === 'de' ? 'Begegnung gewonnen' : 'encounter won', L); }
            line = tag(line); engineLines.push(line); logRoll(line);
            break;
          }
          case 'encounter_end': {
            if (c.system !== 'dnd' || !c.encounter) break;
            // Nur besiegte Gegner bringen EP (Flucht, Verhandlung: was überwunden wurde)
            const won = c.encounter.foes.filter(f => f.hp === 0 || cmd.outcome === 'won' || cmd.outcome === 'overcome');
            const xp = won.reduce((a, f) => a + f.xp, 0); c.encounter = null;
            if (xp > 0) { const line = tag(xpLine(xp, cmd.source || cmd.reason, L)); engineLines.push(line); logRoll(line); }
            break;
          }
          case 'humanity': {
            if (ch.system !== 'cp') break;
            const r = Rules.cpHumanity(ch, cmd.amount);
            if (!r.error) { const line = tag(`${L === 'de' ? 'Menschlichkeit' : 'Humanity'}${cmd.source ? ' (' + cmd.source + ')' : ''}: −${r.amount} → ${r.after}/${ch.hum.max}${r.effects.length ? ' ⇒ ' + r.effects.map(e => Rules.effectText(e, L).toUpperCase()).join(', ') : ''}`); engineLines.push(line); logRoll(line); }
            break;
          }
          case 'item_add': {
            const name = cmd.item || cmd.name; if (!name) break;
            const had = Rules.findItem(ch, name); const before = had ? had.qty : 0;
            const it = Rules.addItem(ch, Object.assign({}, cmd, { name }));
            if (it && (!had || it.qty !== before)) pushMsg('sys', tag(t('sys.item', { x: Rules.itemText(it, L) })));
            break;
          }
          case 'item_remove': {
            const r = Rules.removeItem(ch, cmd.item || cmd.name, cmd.qty || cmd.amount);
            if (r) pushMsg('sys', tag(t(r.left ? 'sys.itemLess' : 'sys.itemGone', { x: r.item.name, n: r.left })));
            break;
          }
          case 'item_update': {
            const r = Rules.updateItem(ch, cmd);
            if (r) {
              const line = tag(itemChangeText(r, L));
              engineLines.push(line); logRoll(line);
            }
            break;
          }
          case 'equip': {
            const it = Rules.findItem(ch, cmd.item || cmd.name);
            if (it) { it.equipped = cmd.equipped !== false && cmd.unequip !== true; if (it.equipped && it.type === 'weapon') ch.inventory.forEach(x => { if (x !== it && x.type === 'weapon' && x.skill === it.skill) x.equipped = false; }); }
            break;
          }
          case 'clue': if (cmd.text && !c.clues.some(x => x.text === cmd.text)) { c.clues.push({ text: String(cmd.text).slice(0, 400), t: Date.now() }); pushMsg('sys', t('sys.clue', { x: cmd.text })); } break;
          case 'npc': if (cmd.name && !(MP() && Keeper.isPcName(c, cmd.name))) {
            const n = c.npcs.find(x => x.name.toLowerCase() === String(cmd.name).toLowerCase());
            if (n) { if (cmd.note) n.note = String(cmd.note).slice(0, 300); } else c.npcs.push({ name: String(cmd.name).slice(0, 80), note: String(cmd.note || '').slice(0, 300) });
          } break;
          case 'scene':
            c.scene = { title: String(cmd.title || c.scene.title || '').slice(0, 120), time: String(cmd.time || c.scene.time || '').slice(0, 120), mood: String(cmd.mood || c.scene.mood || '').slice(0, 30).toLowerCase() };
            if (cmd.mood && window.Sound) window.Sound.mood(c.scene.mood, c.system);
            break;
          case 'mythos': {
            if (fantasy) break; const r = Rules.gainMythos(ch, cmd.amount); const line = `${Rules.skillLabel(c.system, r.skill, L)} +${r.amount} → ${r.value} (max. ${L === 'de' ? 'Stabilität' : 'SAN'} ${r.sanMax})`; engineLines.push(tag(line)); logRoll(tag(line)); break; }
          case 'condition': if (cmd.add) Rules.addCondition(ch, String(cmd.add).slice(0, 60)); if (cmd.remove) Rules.removeCondition(ch, String(cmd.remove)); break;
          case 'note': if (cmd.text) c.notes.push(String(cmd.text).slice(0, 500)); break;
          case 'chapter_end': {
            if (Keeper.modeOf(c) !== 'campaign') break;
            const ch = c.chapter = c.chapter || { n: 1, start: 0, ending: '', done: [] };
            const title = String(cmd.title || '').slice(0, 120) || (L === 'de' ? 'Kapitel ' + (ch.n || 1) : 'Chapter ' + (ch.n || 1));
            ch.done = (ch.done || []).concat(title); ch.n = (ch.n || 1) + 1; ch.ending = '';
            ch.start = c.messages.filter(m => m.role === 'gm').length;
            pushMsg('mark', t('mode.chapterDone', { n: ch.n - 1, title, next: ch.n }));
            break;
          }
          case 'story_end': if (!c.ended) { c.ended = true; pushMsg('mark', t('mode.storyDone')); } break;
        }
      } catch (e) { console.warn('Befehl fehlgeschlagen', cmd, e); }
    }
    if (engineLines.length) pushMsg('engine', engineLines.join('\n'));
  }

  function logRoll(text) {
    S.campaign.rollLog.push({ t: Date.now(), text });
    if (S.campaign.rollLog.length > 300) S.campaign.rollLog.splice(0, S.campaign.rollLog.length - 300);
  }

  // ---------------------------------------------------------------- Würfelkarten
  function allSkillOptions(sel, ch) {
    const c = S.campaign; const sys = Rules.system(c.system); const L = lang();
    ch = ch || myChar();
    const opts = sys.stats.map(k => [k, `${sys.statNames[L][k]} (${k})`]);
    if (c.system === 'coc') opts.push(['luck', t('sheet.luck')]);
    sys.skills.forEach(([id]) => opts.push([id, `${Rules.skillLabel(c.system, id, L)} ${skillValueText(ch, id)}${isF(c.system) ? '' : '%'}`]));
    return opts.map(([v, l]) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(l)}</option>`).join('');
  }

  function pendingTitle(p) {
    const cmd = p.cmd; const L = lang();
    const ch = pc(p);
    const forWho = MP() ? `<span class="for">${esc(ch.name)}</span> ` : '';
    return forWho + pendingTitleInner(p, cmd, L, ch);
  }
  function pendingTitleInner(p, cmd, L, ch) {
    if (cmd.cmd === 'sanity') return `${t('roll.sanity')} <span class="loss">${esc(cmd.loss)}</span>`;
    if (cmd.cmd === 'attack') {
      const head = `<span class="atk">${esc(t('roll.attack', { npc: cmd.npc || '?' }))}</span>`;
      const dmg = cmd.damage ? ` <span class="pct">${esc(t('roll.dmg', { d: cmd.damage }))}</span>` : '';
      if (ch.system === 'dnd') return `${head} <span class="pct">${Rules.signed(cmd.bonus | 0)} ${L === 'de' ? 'gegen RK' : 'vs AC'} ${ch.ac}</span>${dmg}`;
      if (ch.system === 'dsa' && (cmd.at !== undefined || cmd.bonus !== undefined)) return `${head} <span class="pct">AT ${esc(cmd.at !== undefined ? cmd.at : cmd.bonus)}</span>${dmg}`;
      return `${head}${dmg}`;
    }
    const ref = Rules.resolve(ch, p.chosen || cmd.skill, L);
    const wpn = ref && cmd.cmd !== 'attack' ? Rules.weaponFor(ch, ref, cmd.item || cmd.weapon) : null;
    const name = ref ? `${esc(ref.label)}${wpn ? ` <span class="wpn-tag">⚔ ${esc(wpn.name)}</span>` : ''} <span class="pct">${esc(Rules.targetText(ch, ref, cmd.difficulty, cmd))}</span>` : `<span class="unknown">${esc(cmd.skill || '?')}</span>`;
    const diff = cmd.difficulty && cmd.difficulty !== 'regular' ? ` · ${esc(Rules.diffText(cmd.difficulty, L))}` : '';
    let bp = '';
    if (ch.system === 'dnd') bp = (cmd.advantage || (cmd.bonus | 0) > 0) ? ` · ${esc(t('roll.adv'))}` : (cmd.disadvantage || (cmd.penalty | 0) > 0) ? ` · ${esc(t('roll.dis'))}` : '';
    else if (!isF(ch.system)) bp = (cmd.bonus | 0) ? ` · +${cmd.bonus | 0} ${esc(t('roll.bonus'))}` : (cmd.penalty | 0) ? ` · −${cmd.penalty | 0} ${esc(t('roll.penalty'))}` : '';
    if (cmd.cmd === 'opposed') {
      const nv = ch.system === 'dnd' ? Rules.signed(cmd.npcValue | 0) : ch.system === 'dsa' ? 'FW ' + (cmd.npcValue | 0 || 6) : (cmd.npcValue | 0 || 50) + '%';
      return `${name} <span class="vs">${esc(t('roll.vs'))} ${esc(cmd.npc || 'NSC')} ${esc(cmd.vs || '')} ${esc(nv)}</span>`;
    }
    return name + (ch.system === 'dnd' ? '' : diff) + bp;
  }

  function resultHtml(p) {
    const r = p.result; if (!r) return '';
    const L = lang();
    if (p.cmd.cmd === 'sanity') {
      return `<div class="res ${r.success ? 'ok' : 'bad'}"><span class="big-roll">${r.roll}</span><span>${esc(Rules.levelText(r.level, L))} · ${esc(t('roll.loss'))} <b>${r.loss}</b> (${r.before} → ${r.after})</span>
      ${r.effects.length ? `<span class="effects">${r.effects.map(e => esc(Rules.effectText(e, L))).join(' · ')}</span>` : ''}</div>`;
    }
    if (r.error) return `<div class="res bad">${esc(t('roll.unknown'))}</div>`;
    if (r.kind === 'npcattack') {
      return `<div class="res ${r.hit ? 'bad' : 'ok'}"><span class="big-roll">${r.roll}</span><span>W20 ${r.d20} ${Rules.signed(r.roll - r.d20)} ${L === 'de' ? 'gegen RK' : 'vs AC'} ${r.target} ⇒ <b>${esc(r.hit ? t('roll.hit') : t('roll.miss'))}</b></span>${p.dmgReport ? `<span class="small">${esc(p.dmgReport)}</span>` : ''}</div>`;
    }
    if (r.system === 'dsa' || r.system === 'dnd' || r.system === 'br' || r.system === 'cp') {
      let f = `<div class="res ${r.success ? 'ok' : 'bad'} lvl-${r.level}">`;
      if (r.system === 'cp') {
        const d = r.d10; const dtxt = d.crit ? `10 + ${d.extra}` : d.fumble ? `1 − ${-d.extra}` : `${d.d}`;
        f += `<span class="big-roll">${r.total}</span><span>${L === 'de' ? 'W10' : 'd10'} ${dtxt} + ${r.base}${r.modifier ? ' ' + Rules.signed(r.modifier) : ''}${r.kind === 'defense' ? ` · ${esc(r.npc)}: ${r.npcRoll}` : r.opposed ? '' : ` · ${L === 'de' ? 'SW' : 'DV'} ${r.dv}`} · ${esc(Rules.levelText(r.level, L))}${r.luckSpent ? ` <span class="muted small">(+${r.luckSpent} ${esc(t('sheet.luckpool'))})</span>` : ''}</span>`;
      } else if (r.system === 'br') {
        f += `<span class="dice3">${r.rolls.map(d => `<span class="dpool ${d.v >= 10 ? 'two' : d.v >= 6 ? 'one' : d.v === 1 ? 'bane' : ''}" title="W${d.n}"><small>W${d.n}</small>${d.v}</span>`).join('')}</span>`;
        f += `<span>${r.kind === 'defense' && r.ranged ? esc(r.npc) + ': ' : esc(Rules.levelText(r.level, L)) + ' · '}<b>${r.successes} ${esc(t(r.successes === 1 ? 'roll.success1' : 'roll.successes'))}</b>${r.kind === 'defense' && !r.ranged && r.npcDice ? ` <span class="muted small">· ${esc(r.npc)}: ${r.npcRoll} (${r.npcSuccesses})</span>` : ''}${r.pushed && r.firstRoll ? ` <span class="muted small">(${esc(t('roll.before'))} ${esc(r.firstRoll)})</span>` : ''}</span>`;
        if (r.pushCost) f += `<span class="small bad-text">${esc(t(r.pushCost.kind === 'hp' ? 'roll.pushHp' : 'roll.pushRes', { n: r.pushCost.amount }))}</span>`;
      } else if (r.system === 'dsa') {
        f += `<span class="dice3">${r.dice.rolls.map((d, i) => `<span class="d20 ${d > r.dice.targets[i] ? 'over' : ''}" title="≤ ${r.dice.targets[i]}">${d}</span>`).join('')}</span>`;
        f += `<span>${r.npcMiss ? esc(t('dsa.npcMiss')) : esc(Rules.levelText(r.level, L))}${r.success && r.ref.attrs ? ` · <b>QS ${r.qs}</b>` : ''}${r.ref.attrs && !r.impossible ? ` <span class="muted small">(FP ${r.fp})</span>` : ''}${r.impossible ? ` <span class="muted small">${esc(t('dsa.impossible'))}</span>` : ''}${r.penalty ? ` <span class="muted small">(${esc(t('dsa.states'))} −${r.penalty})</span>` : ''}</span>`;
        if (r.npcRoll) f += `<span class="small">${esc(r.npc)}: AT ${r.npcRoll.value}, W20 ${r.npcRoll.roll}${r.npcRoll.confirm ? ' → ' + r.npcRoll.confirm : ''}${r.critAt ? ' · ' + esc(t('dsa.halfDef')) : ''}${r.crit ? ' · ' + esc(t('dsa.critDmg')) : ''}</span>`;
        if (r.passierschlag) f += `<span class="small ok-text">${esc(t('dsa.passier'))}</span>`;
      } else {
        f += `<span class="big-roll">${r.total}</span><span>W20 ${r.dice.rolls.join(' / ')} ${Rules.signed(r.base)}${r.opposed ? '' : ` · SG ${r.dc}`} · ${esc(Rules.levelText(r.level, L))}</span>`;
      }
      if (r.kind === 'defense') f += `<span class="small">${esc(r.npc)}: <b>${esc(r.hit ? t('roll.hit') : r.system === 'br' && !r.ranged && !r.counter ? t('roll.tie') : r.counter ? t('roll.counter') : t('roll.defended'))}</b></span>`;
      if (r.opposed) f += `<span class="small">${esc(r.npc.name)}: ${r.npc.roll} ⇒ <b>${esc(t('roll.win.' + r.winner))}</b></span>`;
      if (p.dmgReport) f += `<span class="small">${esc(p.dmgReport)}</span>`;
      return f + '</div>';
    }
    let s = `<div class="res ${r.success ? 'ok' : 'bad'} lvl-${r.level}"><span class="big-roll">${r.roll}</span><span>${esc(Rules.levelText(r.level, L))}</span>`;
    if (r.kind === 'defense') s += `<span class="small">${esc(r.npc)}${r.system === 'dg' && r.npcRoll ? ` (${r.npcRoll.value}%: ${r.npcRoll.roll})` : ''}: <b>${esc(r.hit ? t('roll.hit') : r.counter ? t('roll.counter') : t('roll.defended'))}</b></span>`;
    if (p.dmgReport) s += `<span class="small">${esc(p.dmgReport)}</span>`;
    if (r.system === 'coc' && r.dice.tens.length > 1) s += `<span class="muted small">${esc(t('roll.tens'))}: ${r.dice.tens.map(x => (x + r.dice.units) || 100).join(' / ')}</span>`;
    if (r.opposed) s += `<span class="small">${esc(r.npc.name)}: ${r.npc.roll} (${esc(Rules.levelText(r.npc.level, L))}) ⇒ <b>${esc(t('roll.win.' + r.winner))}</b></span>`;
    if (r.luckSpent) s += `<span class="small">${esc(t('roll.luckUsed', { n: r.luckSpent }))}</span>`;
    return s + '</div>';
  }

  function renderPending() {
    const el = $('#pending'); if (!el) return;
    const c = S.campaign;
    const list = c.pending.filter(p => p.state !== 'done');
    if (!list.length) { el.innerHTML = ''; el.hidden = true; updateComposer(); return; }
    el.hidden = false;
    el.innerHTML = `<div class="pending-head">${esc(t('roll.requested', { gm: Rules.system(c.system).gm[lang()] }))}</div>` + list.map(p => {
      const r = p.result;
      const ch = pc(p);
      const ref = p.cmd.cmd !== 'sanity' && p.cmd.cmd !== 'attack' ? Rules.resolve(ch, p.chosen || p.cmd.skill, lang()) : true;
      const mine = !MP() || sameId(p.who, meId()) || (p.who === undefined && isOwner());
      let actions = '';
      if (!mine && !isOwner()) {
        actions = `<span class="muted small">${esc(t(r ? 'mp.decides' : 'mp.rolls', { n: ch.name }))}</span>`;
      } else if (!r && p.cmd.cmd === 'attack' && ch.system === 'dsa') {
        const rng = cocAtkSpec(p.cmd).ranged;
        const opts = [];
        if (!rng && ch.skills.parry > 0) opts.push(['parry', t('dsa.parry'), ch.skills.parry]);
        if (rng && ch.combat && ch.combat.shield) opts.push(['parry', t('dsa.shield'), Rules.dsaPA(ch, 'shields') + 2 * ch.combat.shield]);
        opts.push(['dodge', t('dsa.dodge'), ch.skills.dodge]);
        actions = opts.map((o, i) => `<button class="btn ${i ? 'ghost' : 'primary'}" data-roll="${p.id}" data-react="${o[0]}">${i ? '' : ICON_DIE + ' '}${esc(o[1])} <span class="muted small">${o[2]}</span></button>`).join('');
      } else if (!r && p.cmd.cmd === 'attack' && (ch.system === 'coc' || ch.system === 'dg')) {
        actions = (ch.system === 'dg' ? Rules.dgReactions : Rules.cocReactions)(ch, cocAtkSpec(p.cmd), lang()).map((o, i) => `<button class="btn ${i ? 'ghost' : 'primary'}" data-roll="${p.id}" data-react="${o.id}" ${o.ref || o.id === 'stand' ? '' : 'disabled'}>${i ? '' : ICON_DIE + ' '}${esc(o.label)}${o.ref ? ` <span class="muted small">${o.ref.value}%</span>` : ''}</button>`).join('');
      } else if (!r) {
        actions = ref ? `<button class="btn primary" data-roll="${p.id}">${ICON_DIE} ${esc(mine ? t('roll.roll') : t('mp.rollFor', { n: ch.name }))}</button>`
          : `<label class="inline">${esc(t('roll.pick'))}<select data-pick="${p.id}"><option value=""></option>${allSkillOptions('', ch)}</select></label>`;
      } else {
        if (r.canPush) actions += `<button class="btn ghost small" data-push="${p.id}">${esc(t('roll.push'))}</button>`;
        if (r.canLuck) actions += `<button class="btn ghost small" data-luck="${p.id}">${esc(t('roll.useLuck', { n: r.luckCost }))}</button>`;
        if (r.canWillpower) actions += `<button class="btn ghost small" data-wp="${p.id}">${esc(t('roll.useWp'))}</button>`;
        if (p.cmd.cmd === 'sanity' && r.system === 'dg' && ch.wp && ch.wp.cur > 0 && (ch.bonds || []).some(b => b.score > 0)) {
          const bondSel = `<select data-bondpick="${p.id}">${ch.bonds.map((b, i) => b.score > 0 ? `<option value="${i}">${esc(b.name || t('new.bond') + ' ' + (i + 1))} (${b.score})</option>` : '').join('')}</select>`;
          if (r.loss > 0 && !r.projected) actions += `<span class="inline">${bondSel}<button class="btn ghost small" data-project="${p.id}" title="${esc(t('dg.projectHint'))}">${esc(t('dg.project'))}</button></span>`;
          else if ((r.effects.includes('temporary') || r.effects.includes('acute')) && !r.repressed) actions += `<span class="inline">${bondSel}<button class="btn ghost small" data-repress="${p.id}" title="${esc(t('dg.repressHint'))}">${esc(t('dg.repress'))}</button></span>`;
        }
        if (r.canReroll) actions += `<button class="btn ghost small" data-reroll="${p.id}">${esc(t('roll.reroll.' + c.system))} (${ch.fate.cur})</button>`;
        if (r.canQuality) actions += `<button class="btn ghost small" data-quality="${p.id}" title="${esc(t('dsa.qualityHint'))}">${esc(t('dsa.quality'))} (${ch.fate.cur})</button>`;
        actions += `<button class="btn primary small" data-accept="${p.id}">${esc(t('roll.accept'))}</button>`;
      }
      return `<div class="roll-card ${p.cmd.cmd} ${r ? (r.success === false || r.hit ? 'is-bad' : 'is-ok') : ''}${S.awaitDice === p.id ? ' await-dice' : ''}" id="card-${p.id}">
        <div class="rc-title">${pendingTitle(p)}</div>
        ${p.cmd.reason || p.cmd.source ? `<div class="rc-reason">${esc(p.cmd.reason || p.cmd.source)}</div>` : ''}
        ${resultHtml(p)}
        <div class="rc-push hidden" id="push-${p.id}"><input maxlength="200" placeholder="${esc(t('roll.pushPh'))}"><button class="btn danger small" data-dopush="${p.id}">${esc(t('roll.pushGo'))}</button></div>
        <div class="rc-actions">${actions}</div></div>`;
    }).join('');
    $$('[data-roll]', el).forEach(b => (b.onclick = () => doRoll(b.dataset.roll, b.dataset.react)));
    $$('[data-pick]', el).forEach(s => (s.onchange = () => { const p = findP(s.dataset.pick); if (s.value) { p.chosen = s.value; renderPending(); } }));
    $$('[data-accept]', el).forEach(b => (b.onclick = () => accept(b.dataset.accept)));
    $$('[data-luck]', el).forEach(b => (b.onclick = () => { const p = findP(b.dataset.luck); Rules.spendLuck(pc(p), p.result); if (p.cmd.cmd === 'attack') applyAttackDamage(p); markDirty(); renderPending(); renderSide(); }));
    $$('[data-reroll]', el).forEach(b => (b.onclick = () => {
      const p = findP(b.dataset.reroll); const again = Rules.spendReroll(pc(p), p.result, { bonus: p.cmd.bonus, penalty: p.cmd.penalty });
      if (again) { if (p.result.ref) again.ref = p.result.ref; if (p.result.kind) { again.kind = p.result.kind; again.npc = p.result.npc; again.hit = !again.success; } p.result = again; p.dmgReport = ''; applyAttackDamage(p); applySpellCost(p); animateDie(p.id); }
      markDirty(); renderPending(); renderSide();
    }));
    $$('[data-quality]', el).forEach(b => (b.onclick = () => { const p = findP(b.dataset.quality); const q = Rules.spendQuality(pc(p), p.result); if (q) p.result = q; markDirty(); renderPending(); renderSide(); }));
    $$('[data-project]', el).forEach(b => (b.onclick = () => { const p = findP(b.dataset.project); const sel = $(`[data-bondpick="${p.id}"]`, el); Rules.dgProject(pc(p), p.result, sel ? +sel.value : 0); markDirty(); renderPending(); renderSide(); }));
    $$('[data-repress]', el).forEach(b => (b.onclick = () => { const p = findP(b.dataset.repress); const sel = $(`[data-bondpick="${p.id}"]`, el); Rules.dgRepress(pc(p), p.result, sel ? +sel.value : 0); markDirty(); renderPending(); renderSide(); }));
    $$('[data-wp]', el).forEach(b => (b.onclick = () => { const p = findP(b.dataset.wp); const again = Rules.spendWillpower(pc(p), p.result); if (again) { p.result = again; logRoll(Rules.reportCheck(again, narrLang())); } markDirty(); renderPending(); renderSide(); }));
    $$('[data-push]', el).forEach(b => (b.onclick = () => { $('#push-' + b.dataset.push).classList.remove('hidden'); $('#push-' + b.dataset.push + ' input').focus(); }));
    $$('[data-dopush]', el).forEach(b => (b.onclick = () => doPush(b.dataset.dopush, $('#push-' + b.dataset.dopush + ' input').value.trim())));
    updateComposer();
    placePending();
  }
  /** Würfelkarten schweben über dem Ende des Verlaufs (verschieben nichts) und erscheinen erst,
   *  wenn man unten am Text angekommen ist; bis dahin nur ein kleiner Hinweis. */
  function logContentEnd(el) {
    const sp = el.querySelector('#logSpacer');
    return sp ? sp.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop : el.scrollHeight;
  }
  /** Aktives Overlay: offene Würfelkarten haben Vorrang vor den Auswahlmöglichkeiten */
  function activeOverlay() {
    const pend = $('#pending'); const opt = $('#options');
    if (pend && !pend.hidden) return pend;
    if (opt && !opt.hidden && !S.busy && !S.remoteBusy) return opt;
    return null;
  }
  function placePending(fromScroll) {
    const log = $('#log'); const pane = $('#storyPane');
    if (!log || !pane) return;
    pane.style.setProperty('--pend-b', Math.max(0, pane.getBoundingClientRect().bottom - log.getBoundingClientRect().bottom + 8) + 'px');
    const el = activeOverlay();
    ['#pending', '#options'].forEach(s => { const x = $(s); if (x && x !== el) x.classList.remove('held'); });
    if (!el) { S.pendH = 0; S.pendShown = false; return; }
    const isPend = el.id === 'pending';
    let key;
    if (isPend) key = 'p:' + S.campaign.pending.filter(p => p.state !== 'done').map(p => p.id).join(',');
    else { const ms = S.campaign.messages; let g = null; for (let i = ms.length - 1; i >= 0; i--) if (ms[i].role === 'gm') { g = ms[i]; break; } key = 'o:' + (g ? g.id || ms.indexOf(g) : ''); }
    // Höhe messen (ohne Zeichnen dazwischen), damit das Textende über dem Overlay stehen kann
    const was = el.classList.contains('held'); el.classList.remove('held'); S.pendH = el.offsetHeight; if (was) el.classList.add('held');
    fitSpacer(log);
    // sichtbar nur am Textende; beim Hochscrollen wieder einklappen (mit etwas Spiel, damit nichts flackert)
    const gap = logContentEnd(log) - (log.scrollTop + log.clientHeight - S.pendH - 8);
    const up = fromScroll && log.scrollTop < (S.pendTop || 0) - 2;
    if (fromScroll) S.pendTop = log.scrollTop;
    if (S.pendShown && !fromScroll) {
      // war schon offen (z. B. nach dem Würfeln: Ergebnis, nächste Probe, neue Zeile im Verlauf) → offen lassen
      // und das Textende sanft über die Karte holen, statt den Spieler selbst scrollen zu lassen
      S.pendSeen = key;
      if (isPend && !S.busy && !S.proofing && key !== 'p:' && !log._touch && gap > 2 && gap < 600) smoothTo(log, log.scrollTop + gap + 2);
    } else if (gap <= (S.pendShown ? 24 : 6) || S.busy) S.pendSeen = key;
    else if (S.pendShown && !up) S.pendSeen = key; // nur beim Hochscrollen einklappen
    else if (S.pendSeen === key) S.pendSeen = '';
    S.pendShown = S.pendSeen === key;
    if (S.pendShown) S.pendTop = log.scrollTop;
    el.classList.toggle('held', !S.pendShown);
    if (!S.pendShown) { const nb = $('#newMsgBtn'); if (nb) nb.hidden = true; }
    let hint = el.querySelector(':scope > .pend-hint');
    if (!hint) {
      hint = document.createElement('button'); hint.type = 'button'; hint.className = 'pend-hint';
      hint.onclick = () => { smoothTo(log, logContentEnd(log) - log.clientHeight + (S.pendH || 0) + 30); };
      el.prepend(hint);
    }
    hint.innerHTML = `${ICON_DIE} ${esc(t(isPend ? 'roll.waitHint' : 'opt.waitHint'))}`;
    fitSpacer(log);
  }
  const pendOverlayH = () => (activeOverlay() ? S.pendH || 0 : 0);

  const findP = id => S.campaign.pending.find(p => p.id === id);

  /** Angriffsbefehl der KI → Werte für die CoC-Kampfregeln */
  function cocAtkSpec(cmd) {
    const ranged = cmd.ranged === true || cmd.ranged === 'true' || /schuss|schie(ß|ss)|feuert|pistole|revolver|gewehr|flinte|shot|shoot|fires|gun|rifle|pistol/i.test(String(cmd.weapon || '') + ' ' + String(cmd.reason || ''));
    return { npc: cmd.npc, skill: cmd.skill | 0 || cmd.npcValue | 0 || cmd.value | 0, ranged, weapon: cmd.weapon, reason: cmd.reason, impale: cmd.impale, bonus: cmd.bonus, penalty: cmd.penalty, difficulty: cmd.difficulty };
  }

  function dndExtraText(wd, L) {
    const x = (wd && wd.extra) || []; const de = L === 'de'; const bits = [];
    if (x.includes('sneak')) bits.push(de ? 'hinterhältiger Angriff' : 'sneak attack');
    if (x.includes('divine')) bits.push(de ? 'göttlicher Schlag' : 'divine strike');
    if (wd && wd.crit) bits.push(de ? 'kritisch: Würfel doppelt' : 'critical: dice doubled');
    if (wd && wd.gwf) bits.push(de ? 'große Waffe: 1–2 neu' : 'great weapon: 1–2 rerolled');
    return bits.length ? ` (${bits.join(', ')})` : '';
  }
  /** D&D: Angriffsoption gegen einen Gegner der Begegnung zeigt dessen RK als SG */
  function optTarget(o, ref) {
    if (o.dc || S.campaign.system !== 'dnd' || !ref || !/^(attack_melee|attack_ranged|spell_attack)$/.test(ref.id)) return o;
    const f = encounterFoe(o.target); return f ? Object.assign({}, o, { dc: f.ac }) : o;
  }
  /** D&D: lebender Gegner der laufenden Begegnung (nach Name oder der erste) */
  function encounterFoe(target) {
    const enc = S.campaign.encounter; if (!enc || !Array.isArray(enc.foes)) return null;
    const alive = enc.foes.filter(f => f.hp > 0); if (!alive.length) return null;
    const n = String(target || '').toLowerCase().trim();
    return (n && (alive.find(f => f.name.toLowerCase() === n) || alive.find(f => f.name.toLowerCase().startsWith(n)))) || alive[0];
  }
  /** D&D: EP an die Gruppe verteilen, Stufenaufstiege melden */
  function xpLine(xp, source, L) {
    const de = L === 'de';
    const res = Rules.dndAwardXp(party().map(x => x.ch).filter(Boolean), xp);
    const each = res.length ? res[0].each : xp;
    let s = `${de ? 'Erfahrung' : 'Experience'}${source ? ' (' + source + ')' : ''}: ${xp} ${de ? 'EP' : 'XP'}${res.length > 1 ? (de ? `, je ${each} pro Figur` : `, ${each} each`) : ''}`;
    for (const r of res) {
      s += ` | ${r.name || '?'}: ${r.xp}${r.next ? '/' + r.next : ''} ${de ? 'EP' : 'XP'}`;
      if (r.to > r.from) s += de ? ` ⇒ STUFENAUFSTIEG auf ${r.to} (+${r.hp} TP)` : ` ⇒ LEVEL UP to ${r.to} (+${r.hp} HP)`;
    }
    return s;
  }

  function doRoll(id, reaction) {
    const p = findP(id); const ch = pc(p); const L = narrLang();
    if (!p || p.state !== 'open') return;
    const cmd = p.cmd;
    if (cmd.cmd === 'sanity') {
      p.result = Rules.sanityCheck(ch, cmd.loss, { kind: cmd.kind || cmd.type || cmd.threat, victims: cmd.victims | 0, source: cmd.source, creature: cmd.creature, mythos: cmd.mythos === true || cmd.mythos === 'true' || !!cmd.creature, alone: !MP() && !!cmd.alone });
      p.report = Rules.reportSanity(p.result, L);
      if (p.result.error) { p.result = null; p.report = ''; toast(t('roll.badLoss'), 'bad'); accept(id, Rules.reportSanity({ error: 1, loss: cmd.loss }, L)); return; }
    } else if (cmd.cmd === 'attack') {
      p.result = ch.system === 'coc' || ch.system === 'dg' ? Rules.npcAttack(ch, Object.assign(cocAtkSpec(cmd), { reaction }), L)
        : ch.system === 'br' ? Rules.npcAttack(ch, { npc: cmd.npc, ranged: cocAtkSpec(cmd).ranged || /blaster|schie|shoot/i.test(String(cmd.weapon || '')), npcAttr: cmd.npcAttr || cmd.attr, npcValue: cmd.npcValue || cmd.skill, damage: cmd.damage, critDie: cmd.critDie || cmd.crit_die, dmgType: cmd.dmgType || cmd.damage_type, bonus: cmd.bonus }, L)
        : ch.system === 'cp' ? Rules.npcAttack(ch, { npc: cmd.npc, bonus: cmd.bonus, ranged: cocAtkSpec(cmd).ranged || !!cmd.range, range: cmd.range, dv: cmd.dv, location: cmd.location }, L)
        : ch.system === 'dsa' ? Rules.npcAttack(ch, { npc: cmd.npc, at: cmd.at !== undefined ? cmd.at : cmd.bonus, ranged: cocAtkSpec(cmd).ranged, defense: reaction, modifier: cmd.modifier }, L)
        : Rules.npcAttack(ch, { npc: cmd.npc, monster: cmd.monster, bonus: cmd.bonus, difficulty: cmd.difficulty }, L);
      if (ch.system === 'dnd' && !cmd.damage && p.result.monsterDmg) cmd.damage = p.result.monsterDmg;
      applyAttackDamage(p);
    } else {
      const ref = Rules.resolve(ch, p.chosen || cmd.skill, L);
      const spec = { ref, difficulty: cmd.difficulty, bonus: cmd.bonus, penalty: cmd.penalty, dc: cmd.dc, modifier: cmd.modifier, advantage: cmd.advantage, disadvantage: cmd.disadvantage };
      const foe = ch.system === 'dnd' && ref && /^(attack_melee|attack_ranged|spell_attack)$/.test(ref.id) ? encounterFoe(cmd.target) : null;
      if (foe && !cmd.dc) { spec.dc = foe.ac; p.target = foe.name; }
      p.result = cmd.cmd === 'opposed' ? Rules.opposed(ch, Object.assign(spec, { npcValue: cmd.npcValue, npcName: cmd.npc, vs: cmd.vs }), L) : Rules.check(ch, spec, L);
      applySpellCost(p);
    }
    p.state = 'rolled';
    animateDie(id);
    markDirty(); renderPending(); renderSide();
  }

  /** DSA: Probe auf einen Zauber/eine Liturgie kostet AsP/KaP (voll bei Gelingen, halb bei Misslingen); bei Wiederholung neu verrechnet */
  function applySpellCost(p) {
    const ch = pc(p); const r = p.result; const L = narrLang();
    if (ch.system !== 'dsa' || !r || !r.ref || r.ref.kind !== 'spell' || !ch.ap) return;
    if (p.spellPaid) ch.ap.cur = Math.min(ch.ap.max, ch.ap.cur + p.spellPaid);
    const sp = Rules.spellsOf(ch, L).find(x => x.id === r.ref.id); if (!sp) return;
    const cost = Math.min(ch.ap.cur, r.success ? sp.cost : Math.ceil(sp.cost / 2));
    ch.ap.cur -= cost; p.spellPaid = cost;
    const k = sp.kind === 'kap' ? 'KaP' : 'AsP';
    let txt = `${k} −${cost}${r.success ? '' : (L === 'de' ? ' (misslungen, halbe Kosten)' : ' (failed, half cost)')} → ${ch.ap.cur}/${ch.ap.max}`;
    if (r.success && sp.dmg && sp.dmg !== 'heal') { const extra = sp.id === 'hexengalle' ? r.qs : r.qs * 2; const dr = Dice.roll(sp.dmg); txt += ` · ${L === 'de' ? 'Schaden' : 'damage'} ${Dice.describe(dr)} + ${extra} = ${dr.total + extra} TP`; }
    p.dmgReport = txt;
  }

  /** Treffer eines Gegners: Schaden sofort anwenden (einmal pro Karte, bei Wiederholung zurückgerechnet) */
  function applyAttackDamage(p) {
    const ch = pc(p); const L = narrLang();
    if (p.cmd.cmd !== 'attack' || !p.result) return;
    if (p.dmgApplied) { ch.hp.cur = p.dmgApplied.before; ch.conditions = p.dmgApplied.conditions; if (p.dmgApplied.crits) ch.crits = p.dmgApplied.crits; if (ch.armor && p.dmgApplied.armor !== undefined) ch.armor.sp = p.dmgApplied.armor; if (p.dmgApplied.armorLoc) ch.armorLoc = p.dmgApplied.armorLoc; if (p.dmgApplied.death) ch.death = p.dmgApplied.death; p.dmgApplied = null; p.dmgReport = ''; }
    if (ch.system === 'br') {
      if (!p.result.hit || !p.result.brDmg) return;
      p.dmgApplied = { before: ch.hp.cur, conditions: ch.conditions.slice(), crits: (ch.crits || []).slice() };
      p.dmgReport = Rules.brHitReport(Rules.brApplyHit(ch, p.result.brDmg), L);
      return;
    }
    if (!p.result.hit || !p.cmd.damage) return;
    const before = { before: ch.hp.cur, conditions: ch.conditions.slice() };
    let amount = String(p.cmd.damage);
    if (p.result.crit && ch.system === 'dnd') amount = amount.replace(/(\d+)d(\d+)/gi, (m, n, d) => `${n * 2}d${d}`);
    if (ch.system === 'dnd') before.death = Object.assign({}, ch.death || { s: 0, f: 0 });
    if (p.result.crit && ch.system === 'dsa') amount = `2*(${amount})`;
    if (p.result.extreme && ch.system === 'coc') amount = Rules.cocExtremeDamage(amount, p.result.impale);
    const dg = ch.system === 'dg';
    if (ch.system === 'cp') {
      before.armorLoc = Object.assign({}, ch.armorLoc);
      const r = Rules.damage(ch, amount, { source: p.cmd.npc, lang: L, armor: true, location: p.cmd.location, ap: p.cmd.ap === true || p.cmd.armor_piercing === true });
      if (r.error) return;
      p.dmgApplied = before; p.dmgReport = Rules.reportDamage(r, L);
      return;
    }
    const r = Rules.damage(ch, amount, { source: p.cmd.npc, lang: L, armor: dg || ch.system === 'dsa', crit: (dg || ch.system === 'dnd') && p.result.crit, dmgType: p.cmd.type || p.cmd.damage_type, lethality: dg ? parseInt(p.cmd.lethality, 10) || 0 : 0, ap: dg && (p.cmd.ap === true || p.cmd.armor_piercing === true) });
    if (r.error) return;
    if (ch.armor) before.armor = r.armor ? r.armor.sp : ch.armor.sp;
    p.dmgApplied = before;
    p.dmgReport = Rules.reportDamage(r, L);
  }

  function doPush(id, how) {
    const p = findP(id); const ch = pc(p); const L = narrLang();
    const prev = p.result;
    const r = ch.system === 'br' ? Rules.brPush(ch, prev) : Rules.check(ch, { ref: prev.ref, difficulty: prev.difficulty, bonus: p.cmd.bonus, penalty: p.cmd.penalty, pushed: true }, L);
    if (prev.kind) { r.kind = prev.kind; r.npc = prev.npc; r.hit = !r.success; }
    r.pushHow = how;
    p.firstRoll = Rules.reportCheck(prev, L);
    p.result = r;
    markDirty(); renderPending();
  }

  function accept(id, forcedReport) {
    const p = findP(id); const L = narrLang();
    if (!p || p.state === 'done') return;
    if (!forcedReport && p.result) {
      p.report = p.cmd.cmd === 'sanity' ? Rules.reportSanity(p.result, L) : Rules.reportCheck(p.result, L);
      if (p.dmgReport) p.report += '\n' + p.dmgReport;
      const r = p.result;
      if (r.system === 'br' && p.cmd.stress) {
        const ch = pc(p); const n = Math.max(0, p.cmd.stress - r.successes);
        p.report += '\n' + (L === 'de' ? `Stressfaktor ${p.cmd.stress} − ${r.successes} = ${n} Stress` : `Stress factor ${p.cmd.stress} − ${r.successes} = ${n} stress`);
        if (n) p.report += ' → ' + Rules.reportDamage(Rules.damage(ch, n, { type: 'stress', lang: L }), L);
      }
      if (r.system === 'br' && (p.cmd.cmd === 'check' || p.cmd.cmd === 'opposed') && r.kind !== 'defense') {
        const line = Rules.brPlayerHit(pc(p), r, r.gear, L);
        if (line) p.report += '\n' + line;
      }
      if (r.kind === 'defense' && r.counter && r.system === 'br') p.report += '\n' + (L === 'de' ? `Gegenschlag trifft ${r.npc}: ${r.counterDmg} Schaden${r.counterCrit ? ' + kritische Verletzung' : ''}` : `Counter hits ${r.npc}: ${r.counterDmg} damage${r.counterCrit ? ' + critical injury' : ''}`);
      if (r.system !== 'br' && r.gear && r.success && (p.cmd.cmd === 'check' || p.cmd.cmd === 'opposed') && r.gear.damage) {
        const wd = Rules.weaponDamage(pc(p), r.gear, r.ref, r.opposed && r.winner !== 'player' ? 'fail' : r.level, { mode: r.mode, sneak: p.cmd.sneak === true || p.cmd.sneak === 'true' });
        const hitFoe = wd && r.system === 'dnd' && S.campaign.encounter ? Rules.dndHitFoe(S.campaign.encounter, p.target || p.cmd.target, wd.total) : null;
        if (hitFoe) {
          p.report += '\n' + (L === 'de' ? `Schaden mit ${r.gear.name}${dndExtraText(wd, L)}: ${wd.text.replace(/d/g, 'W')} → ${hitFoe.foe} ${hitFoe.before} → ${hitFoe.after}/${hitFoe.max} TP${hitFoe.down ? ' – BESIEGT' : ''}` : `Damage with ${r.gear.name}${dndExtraText(wd, L)}: ${wd.text} → ${hitFoe.foe} ${hitFoe.before} → ${hitFoe.after}/${hitFoe.max} HP${hitFoe.down ? ' – DEFEATED' : ''}`);
          if (hitFoe.allDown) { const xp = S.campaign.encounter.xp; S.campaign.encounter = null; p.report += '\n' + xpLine(xp, L === 'de' ? 'Begegnung gewonnen' : 'encounter won', L); }
        } else if (wd && !(r.opposed && r.winner !== 'player')) p.report += '\n' + (L === 'de' ? `Schaden mit ${r.gear.name}${dndExtraText(wd, L)}${wd.extreme ? (wd.impale ? ' (extrem: durchdringend)' : ' (extrem: Höchstschaden)') : ''}: ${wd.text.replace(/d/g, 'W')} – gegen das Ziel` : `Damage with ${r.gear.name}${dndExtraText(wd, L)}${wd.extreme ? (wd.impale ? ' (extreme: impale)' : ' (extreme: max damage)') : ''}: ${wd.text} – against the target`);
      }
      if (p.result.pushed) p.report = (p.firstRoll ? p.firstRoll + '\n' : '') + p.report + (p.result.pushHow ? (L === 'de' ? ` – Wie: „${p.result.pushHow}“` : ` – How: "${p.result.pushHow}"`) : '');
    } else if (forcedReport) p.report = forcedReport;
    if (MP() && p.report) p.report = `${pc(p).name}: ${p.report}`;
    p.state = 'done';
    logRoll(p.report);
    markDirty();
    const c = S.campaign;
    if (MP()) {
      // Probe aus einer eigenen Handlung: Ergebnis sofort in die Geschichte, die Runde läuft weiter
      if (p.fromOption) { pushMsg('engine', p.report, { by: p.who }); c.pending = c.pending.filter(x => x !== p); }
      renderLog(); renderPending(); renderSide(); renderParty();
      saveNow().then(maybeAdvance);
      return;
    }
    if (!c.pending.some(x => x.state !== 'done')) {
      const lines = c.pending.map(x => x.report).filter(Boolean);
      c.pending = [];
      pushMsg('engine', lines.join('\n'));
      renderLog(); renderPending(); renderSide();
      gmTurn();
    } else renderPending();
  }

  function autoResolve() {
    const own = x => !MP() || sameId(x.who, meId());
    for (const p of S.campaign.pending.filter(x => x.state === 'open' && own(x))) {
      const ref = p.cmd.cmd === 'sanity' || p.cmd.cmd === 'attack' || Rules.resolve(pc(p), p.cmd.skill, narrLang());
      if (!ref) return; // unbekannte Fertigkeit: Spieler muss wählen
      doRoll(p.id);
    }
    const ids = S.campaign.pending.filter(x => x.state === 'rolled' && own(x)).map(x => x.id);
    const seq = S.seq;
    setTimeout(() => ids.forEach(id => { if (seq !== S.seq) return; const p = findP(id); if (p && p.state === 'rolled') accept(id); }), S.settings.ui.dice3d !== false && window.Dice3D ? 2600 : 900);
  }

  function animateDie(id) {
    const p = findP(id);
    const dice = window.Dice3D && p && p.result ? window.Dice3D.fromResult(p.result) : [];
    const pop = () => { const el = $('#card-' + id); if (el) { el.classList.remove('await-dice', 'rolled'); void el.offsetWidth; el.classList.add('rolled'); } };
    if (dice.length && S.settings.ui.dice3d !== false) {
      // Ergebnis erst zeigen, wenn die Würfel liegen
      S.awaitDice = id;
      const el = $('#card-' + id); if (el) el.classList.add('await-dice');
      window.Dice3D.roll(dice).then(() => { if (S.awaitDice === id) S.awaitDice = null; pop(); });
      return;
    }
    pop();
    if (window.Sound) window.Sound.dice();
  }

  // ---------------------------------------------------------------- Seitenleiste
  function renderSide() {
    const el = $('#side'); if (!el) return;
    if (S.sideTab === 'sheet') { renderSheet(el); if (MP()) sheetPartyChips(el); return; }
    if (S.sideTab === 'file') return renderFile(el);
    if (S.sideTab === 'spells') return Rules.isCaster(myChar()) ? renderSpells(el) : renderDice(el);
    if (S.sideTab === 'chat') return MP() ? renderChat(el) : renderDice(el);
    if (S.sideTab === 'sound') return window.Sound ? window.Sound.render(el, { system: S.campaign.system, mood: S.campaign.scene && S.campaign.scene.mood, lang: lang(), toast }) : (el.innerHTML = '');
    return renderDice(el);
  }

  // ---------------------------------------------------------------- Zauber
  function spellTabKey(ch) { return ch && ch.system === 'dsa' && ch.ap && ch.ap.kind === 'kap' && !(ch.extraSpells || []).some(x => x.kind === 'asp') ? 'tab.liturgies' : 'tab.spells'; }
  function restLine(ch, r, L) {
    const de = L !== 'en';
    if (ch.system === 'dnd' && r.kind === 'short') return de ? `Kurze Rast: ${r.rolls.length ? `${r.rolls.length} Trefferwürfel (${r.rolls.join(', ')}, je ${Rules.signed(r.con)} KO) → TP ${r.before} → ${r.after}/${ch.hp.max}` : 'keine Trefferwürfel ausgegeben'}, noch ${r.hdLeft}/${r.hdMax} Trefferwürfel${r.reset.length ? ', wieder bereit: ' + r.reset.map(id => (Rules.dndResources(ch).find(x => x.id === id) || { name: { de: id } }).name.de).join(', ') : ''}` : `Short rest: ${r.rolls.length ? `${r.rolls.length} hit dice (${r.rolls.join(', ')}, ${Rules.signed(r.con)} CON each) → HP ${r.before} → ${r.after}/${ch.hp.max}` : 'no hit dice spent'}, ${r.hdLeft}/${r.hdMax} hit dice left${r.reset.length ? ', ready again: ' + r.reset.map(id => (Rules.dndResources(ch).find(x => x.id === id) || { name: { en: id } }).name.en).join(', ') : ''}`;
    if (ch.system === 'dnd' && r.kind === 'long') return r.error ? (de ? 'Keine Rast möglich.' : 'No rest possible.') : de ? `Lange Rast: TP ${r.before} → ${r.after}/${ch.hp.max}, alle Zauberplätze und Klassenmerkmale wieder frei, ${r.hdBack} Trefferwürfel zurück (${r.hdLeft}/${r.hdMax})` : `Long rest: HP ${r.before} → ${r.after}/${ch.hp.max}, all spell slots and class features restored, ${r.hdBack} hit dice regained (${r.hdLeft}/${r.hdMax})`;
    if (r.slots) return de ? 'Lange Rast: alle Zauberplätze wieder frei' : 'Long rest: all spell slots restored';
    if (ch.system === 'dsa') return `${de ? 'Regenerationsphase' : 'Regeneration'}: ` + [r.lep !== undefined ? `LeP +${r.lep} → ${ch.hp.cur}/${ch.hp.max}` : '', r.ap !== undefined ? `${r.kind === 'kap' ? 'KaP' : 'AsP'} +${r.ap} → ${ch.ap.cur}/${ch.ap.max}` : ''].filter(Boolean).join(', ');
    const k = ch.ap.kind === 'kap' ? 'KaP' : 'AsP';
    return `${de ? 'Rast' : 'Rest'}: ${k} +${r.ap} → ${ch.ap.cur}/${ch.ap.max}`;
  }
  function spellBusy() { return S.busy || S.remoteBusy || blocking() || gmPendingOpen(); }
  function renderSpells(el) {
    const ch = myChar(); const L = lang();
    const list = Rules.spellsOf(ch, L);
    const dsa = ch.system === 'dsa';
    const slots = dsa ? [] : Rules.slotState(ch);
    let head = '';
    if (dsa && ch.ap) head = bar(ch.ap.kind === 'kap' ? t('spell.kap') : t('spell.asp'), ch.ap.cur, ch.ap.max, 'mp');
    else if (slots.length) head = `<div class="slots"><div class="slots-h">${esc(t('spell.slots'))}</div>${slots.map(x => `<div class="slot-row"><span>${esc(t('spell.grade', { n: x.level }))}</span><span class="pips">${Array.from({ length: x.max }, (_, i) => `<i class="${i < x.left ? 'on' : ''}"></i>`).join('')}</span><b>${x.left}/${x.max}</b></div>`).join('')}</div>`;
    const dnd = ch.system === 'dnd';
    const occ = dnd ? Rules.occOf(ch) : null;
    if (dnd && occ && occ.cast) head += `<p class="muted small dnd-dc">${esc(t('dnd.spellDc', { dc: Rules.dndSpellDC(ch), a: Rules.signed(Rules.dndSpellAtk(ch)) }))}</p>`;
    const prep = dnd ? Rules.dndSpellPrep(ch) : null;
    if (prep) {
      const nm = row => L === 'de' ? row[2] : row[1];
      const book = prep.occ.id === 'wizard';
      const box = (kind, id, on, dis) => `<input type="checkbox" data-tog="${kind}:${id}" ${on ? 'checked' : ''} ${dis ? 'disabled' : ''} title="${esc(t('dnd.tog.' + kind))}">`;
      const lv = {}; prep.leveled.forEach(r => (lv[r[3]] = lv[r[3]] || []).push(r));
      head += `<details class="dnd-prep" ${S.prepOpen ? 'open' : ''}><summary>${esc(t('dnd.prep'))} · ${esc(t('dnd.cantrips', { n: (ch.cantrips || []).length, m: prep.cantripMax }))} · ${esc(t('dnd.prepared', { n: (ch.prepared || []).length, m: prep.prepMax }))}${book ? ' · ' + esc(t('dnd.book', { n: (ch.spellbook || []).length, m: prep.bookMax })) : ''}</summary>
        <p class="muted small">${esc(t(book ? 'dnd.prepHintWiz' : 'dnd.prepHintCleric'))}</p>
        <div class="prep-group"><b>${esc(t('spell.cantrip').split(' · ')[0])}</b>${prep.cantrips.map(r => `<label class="prep-row">${box('cantrip', r[0], (ch.cantrips || []).includes(r[0]))}<span>${esc(nm(r))}</span></label>`).join('')}</div>
        ${Object.keys(lv).map(l => `<div class="prep-group"><b>${esc(t('spell.grade', { n: l }))}</b>${lv[l].map(r => {
          const dom = prep.domain.includes(r[0]); const inBook = (ch.spellbook || []).includes(r[0]);
          return `<label class="prep-row">${book ? box('book', r[0], inBook) : ''}${dom ? `<span class="chip small">${esc(t('dnd.domain'))}</span>` : box('prep', r[0], (ch.prepared || []).includes(r[0]), book && !inBook)}<span>${esc(nm(r))}</span></label>`;
        }).join('')}</div>`).join('')}
      </details>`;
    }
    const once = sp => !dsa && sp.extra && sp.level && !slots.length;
    const cost = sp => dsa ? `FW ${sp.fw ?? 0}${sp.probe ? ' · ' + sp.probe.join('/') : ''} · ${sp.cost} ${sp.kind === 'kap' ? 'KaP' : 'AsP'}`
      : !sp.level ? t('spell.cantrip') : once(sp) ? t('spell.once') : t('spell.grade', { n: sp.level });
    const can = sp => dsa ? !!ch.ap && ch.ap.cur >= sp.cost
      : !sp.level || (once(sp) ? !(ch.spellUses || {})[sp.id] : slots.some(x => x.level >= sp.level && x.left > 0));
    el.innerHTML = `<div class="spelltab">
      ${head}
      <p class="muted small">${esc(t(dsa ? 'spell.helpDsa' : 'spell.helpDnd'))}</p>
      <div class="spell-list">${list.map(sp => `<details class="spell ${can(sp) ? '' : 'spent'}" data-sp="${esc(sp.id)}" ${S.spellOpen === sp.id ? 'open' : ''}>
        <summary><span class="sp-name">${esc(Rules.spellName(sp, L))}${sp.extra ? ' <small>✦</small>' : ''}</span><span class="sp-cost">${esc(cost(sp))}</span></summary>
        <p class="sp-desc">${esc(sp.desc || '')}</p>
        <form class="sp-cast"><input maxlength="200" value="${esc((S.spellTgt || {})[sp.id] || '')}" placeholder="${esc(t('spell.target'))}" aria-label="${esc(t('spell.target'))}">${dnd && sp.level && slots.length ? `<select class="sp-slot" aria-label="${esc(t('dnd.slot'))}">${slots.filter(x => x.level >= sp.level && x.left > 0).map(x => `<option value="${x.level}">${esc(t('spell.grade', { n: x.level }))}</option>`).join('')}</select>` : ''}<button class="btn primary small" ${can(sp) ? '' : 'disabled'}>${esc(t('spell.cast'))}</button></form>
      </details>`).join('') || `<p class="muted">${esc(t('spell.none'))}</p>`}</div>
      <button class="btn ghost small" id="restBtn">${esc(t(dsa ? 'spell.restDsa' : 'spell.rest'))}</button>
    </div>`;
    const pd = $('.dnd-prep', el); if (pd) pd.ontoggle = () => (S.prepOpen = pd.open);
    $$('[data-tog]', el).forEach(c => (c.onchange = () => {
      const [kind, id] = c.dataset.tog.split(':');
      const r = Rules.dndToggleSpell(ch, kind, id);
      if (!r.ok) { c.checked = !c.checked; return toast(t(r.error === 'full' ? 'dnd.full' : r.error === 'domain' ? 'dnd.domainHint' : r.error === 'not_in_book' ? 'dnd.notInBook' : 'spell.none', { m: r.max }), 'bad'); }
      markDirty(); renderSpells(el);
    }));
    $$('.sp-cast input', el).forEach(i => (i.oninput = () => { S.spellTgt = S.spellTgt || {}; S.spellTgt[i.closest('[data-sp]').dataset.sp] = i.value; }));
    $$('.spell > summary', el).forEach(sm => (sm.onclick = () => { const d = sm.parentElement; S.spellOpen = d.open ? null : d.dataset.sp; }));
    $$('.sp-cast', el).forEach(f => (f.onsubmit = e => {
      e.preventDefault();
      if (spellBusy()) return toast(t('spell.wait'), 'bad');
      const id = f.closest('[data-sp]').dataset.sp;
      const tgtIn = $('input', f).value.trim();
      const foe = dnd ? encounterFoe(tgtIn) : null;
      const r = Rules.castSpell(ch, id, L, dnd ? { slot: +($('.sp-slot', f) || { value: 0 }).value || undefined, ac: foe ? foe.ac : undefined } : undefined);
      if (!r.ok) return toast(t(r.error === 'no_points' ? 'spell.noPoints' : 'spell.noSlot'), 'bad');
      const nde = narrLang() !== 'en';
      const nm = Rules.spellName(r.spell, narrLang());
      const tgt0 = $('input', f).value.trim();
      const selfTgt = !tgt0 || /^(mich|selbst|me|myself)$/i.test(tgt0) || (ch.name && tgt0.toLowerCase().includes(ch.name.toLowerCase().split(' ')[0]));
      if (dsa && r.heal && selfTgt) { const h = Rules.heal(ch, r.heal); r.healed = h.amount; }
      let dndFx = '';
      const dmgType = (k, de) => (({ fire: ['Feuer', 'fire'], cold: ['Kälte', 'cold'], lightning: ['Blitz', 'lightning'], thunder: ['Schall', 'thunder'], acid: ['Säure', 'acid'], poison: ['Gift', 'poison'], necrotic: ['nekrotisch', 'necrotic'], radiant: ['gleißend', 'radiant'], force: ['Energie', 'force'], psychic: ['psychisch', 'psychic'], slashing: ['Hieb', 'slashing'], piercing: ['Stich', 'piercing'], bludgeoning: ['Wucht', 'bludgeoning'] })[k] || [k, k])[de ? 0 : 1];
      if (dnd) {
        const W = s0 => nde ? String(s0).replace(/(\d)d(\d)/g, '$1W$2') : s0;
        const bits = [];
        if (r.attack) bits.push(`${nde ? 'Zauberangriff' : 'spell attack'} ${nde ? 'W20' : 'd20'} ${r.attack.rolls.join('/')}${r.attack.mode === 'adv' ? (nde ? ' (Vorteil)' : ' (advantage)') : r.attack.mode === 'dis' ? (nde ? ' (Nachteil)' : ' (disadvantage)') : ''} ${Rules.signed(r.attack.bonus)} = ${r.attack.total}${r.attack.ac ? ` ${nde ? 'gegen RK' : 'vs AC'} ${r.attack.ac}` : ''} ⇒ ${r.attack.crit ? (nde ? 'KRITISCHER TREFFER' : 'CRITICAL HIT') : r.attack.fumble ? (nde ? 'PATZER' : 'MISS (natural 1)') : r.attack.ac ? (r.attack.hit ? (nde ? 'TREFFER' : 'HIT') : (nde ? 'VERFEHLT' : 'MISS')) : (nde ? 'Treffer, wenn ≥ RK des Ziels' : 'hits if ≥ target AC')}`);
        if (r.save) bits.push(`${nde ? 'Rettungswurf' : 'saving throw'} ${Rules.system('dnd').statNames[nde ? 'de' : 'en'][r.save.ability] || r.save.ability} ${nde ? 'SG' : 'DC'} ${r.save.dc}${r.save.half ? (nde ? ' (bei Erfolg halber Schaden)' : ' (half damage on success)') : (nde ? ' (bei Erfolg kein Schaden)' : ' (no damage on success)')}`);
        if (r.damage && (!r.attack || r.attack.hit)) {
          bits.push(`${nde ? 'Schaden' : 'damage'} ${W(r.damage.text)}${r.damage.type ? ' ' + dmgType(r.damage.type, nde) : ''}${r.damage.empowered ? (nde ? ' (inkl. verstärkte Hervorrufung)' : ' (incl. empowered evocation)') : ''}`);
          if (foe && (r.attack ? r.attack.hit : r.mech === 'M')) {
            const hf = Rules.dndHitFoe(S.campaign.encounter, foe.name, r.damage.total);
            if (hf) { bits.push(`${hf.foe} ${hf.before} → ${hf.after}/${hf.max} ${nde ? 'TP' : 'HP'}${hf.down ? (nde ? ' – BESIEGT' : ' – DEFEATED') : ''}`); if (hf.allDown) { const xp = S.campaign.encounter.xp; S.campaign.encounter = null; bits.push(xpLine(xp, nde ? 'Begegnung gewonnen' : 'encounter won', narrLang())); } }
          }
        }
        if (r.heal) { bits.push(`${nde ? 'Heilung' : 'healing'} ${W(r.heal.text)}${r.heal.life ? (nde ? ` (inkl. Jünger des Lebens +${r.heal.life})` : ` (incl. Disciple of Life +${r.heal.life})`) : ''}`); if (selfTgt) { const h = Rules.heal(ch, r.heal.total); bits.push(nde ? `an dir selbst: TP ${h.before} → ${h.after}/${ch.hp.max}` : `on yourself: HP ${h.before} → ${h.after}/${ch.hp.max}`); } }
        if (r.pool) bits.push(`${nde ? 'Trefferpunkte-Vorrat' : 'hit point pool'} ${W(r.pool.text)}`);
        dndFx = bits.length ? ' · ' + bits.join(' · ') : '';
      }
      let line = dsa ? `${r.spell.kind === 'kap' ? (nde ? 'Liturgie' : 'Liturgy') : (nde ? 'Zauber' : 'Spell')} „${nm}“: ${Rules.reportCheck(r.check, narrLang())} · ${r.spell.kind === 'kap' ? 'KaP' : 'AsP'} −${r.paid}${r.success ? '' : (nde ? ' (misslungen, halbe Kosten)' : ' (failed, half cost)')} → ${ch.ap.cur}/${ch.ap.max}`
          + (r.damage ? ` · ${nde ? 'Schaden' : 'damage'} ${r.damage.text} = ${r.damage.total} TP` : '') + (r.heal ? ` · ${nde ? 'Heilung' : 'healing'} ${r.heal} LeP${r.healed !== undefined ? (nde ? ' (an sich selbst angewendet)' : ' (applied to self)') : ''}` : '') + (nde ? ' (bereits abgerechnet)' : ' (already resolved)')
        : (!r.slot ? (r.once ? `${nde ? 'Zauber' : 'Spell'} „${nm}“ (${nde ? 'einmal pro Rast, verbraucht' : 'once per rest, used'})` : `${nde ? 'Zaubertrick' : 'Cantrip'} „${nm}“`)
        : `${nde ? 'Zauber' : 'Spell'} „${nm}“: ${nde ? 'Zauberplatz Grad' : 'level'} ${r.slot} ${nde ? 'verbraucht, noch' : 'slot used,'} ${r.left}${nde ? ' frei' : ' left'}`) + dndFx + (dndFx ? (nde ? ' (bereits ausgewürfelt)' : ' (already rolled)') : '');
      if (MP()) line = `${ch.name}: ${line}`;
      pushMsg('engine', line); logRoll(line);
      const tgt = $('input', f).value.trim(); if (S.spellTgt) delete S.spellTgt[id];
      renderSide();
      if (S.tab === 'spells') { const b = $('.mobtabs [data-tab="story"]'); if (b) b.click(); }
      act((nde ? `Ich wirke „${nm}“` : `I cast "${nm}"`) + (tgt ? `: ${tgt}` : '') + (dsa && !r.success ? (tgt ? '.' : '') + (nde ? ' Der Zauber misslingt.' : ' The spell fails.') : (tgt ? '' : '.')));
    }));
    $('#restBtn').onclick = () => {
      if (spellBusy()) return toast(t('spell.wait'), 'bad');
      const r = Rules.restSpells(ch);
      const line = (MP() ? ch.name + ': ' : '') + restLine(ch, r, narrLang());
      pushMsg('engine', line); logRoll(line);
      renderSide();
      if (S.tab === 'spells') { const b = $('.mobtabs [data-tab="story"]'); if (b) b.click(); }
      act(narrLang() === 'en' ? (dsa ? 'I rest for a night (regeneration).' : 'I take a long rest.') : (dsa ? 'Ich ruhe eine Nacht (Regenerationsphase).' : 'Ich lege eine lange Rast ein.'));
    };
  }

  function sheetPartyChips(el) {
    const cur = S.sheetUid !== null && S.sheetUid !== undefined ? S.sheetUid : meId();
    el.insertAdjacentHTML('afterbegin', `<div class="party-pick">${party().map(x => `<button class="chip ${sameId(x.uid, cur) ? 'on' : ''}" data-sheet="${x.uid}">${esc(x.ch.name || x.user)}</button>`).join('')}</div>`);
    $$('[data-sheet]', el).forEach(b => (b.onclick = () => { S.sheetUid = +b.dataset.sheet; S.editSheet = false; renderSide(); }));
    if (!sameId(cur, meId()) && !isOwner()) {
      ['#editBtn', '#sessEnd', '#invForm'].forEach(s => { const x = $(s, el); if (x) x.hidden = true; });
      $$('[data-uninv],[data-uncond]', el).forEach(x => (x.hidden = true));
    }
  }

  function bar(label, cur, max, cls, extra) {
    const pct = max ? Math.max(0, Math.min(100, (cur / max) * 100)) : 0;
    return `<div class="res-bar ${cls}"><div class="rb-head"><span>${esc(label)}</span><b>${cur}<small>/${max}</small></b></div><div class="rb-track"><div style="width:${pct}%"></div>${extra || ''}</div></div>`;
  }

  // ---------------------------------------------------------------- Charakterbild
  const PORTRAIT_PX = 360;
  // ---------------------------------------------------------------- Inventar
  const INV_ORDER = ['weapon', 'armor', 'magic', 'cyberware', 'consumable', 'gear', 'valuable'];
  const INV_ICON = { weapon: '⚔', armor: '🛡', magic: '✦', cyberware: '⚙', consumable: '⚗', gear: '◆', valuable: '◈' };
  function invChips(it) {
    const L = lang(); const out = [];
    if (it.type === 'weapon') {
      const ref = it.skill ? Rules.skillLabel(S.campaign.system, it.skill, L) : '';
      if (it.damage || it.dmgBonus) out.push(`<span class="ic-chip dmg" title="${esc(t('inv.damage'))}">${esc((it.damage || '').replace(/d/g, L === 'de' ? 'W' : 'd'))}${it.dmgBonus ? esc(Rules.signed(it.dmgBonus)) : ''}</span>`);
      if (it.bonus) out.push(`<span class="ic-chip hit ${it.bonus > 0 ? 'up' : 'down'}" title="${esc(t('inv.bonus'))}">${esc(t('inv.hit'))} ${esc(Rules.signed(it.bonus))}</span>`);
      if (ref) out.push(`<span class="ic-chip skill">${esc(ref)}</span>`);
    }
    if (it.defense) out.push(`<span class="ic-chip def ${it.defense > 0 ? 'up' : 'down'}" title="${esc(t('inv.defense'))}">${esc(t('inv.def'))} ${esc(Rules.signed(it.defense))}</span>`);
    return out.join('');
  }
  function invHtml(ch) {
    Rules.migrateInventory(ch);
    const ed = canEditView(); const L = lang();
    const items = ch.inventory.filter(x => x.qty > 0);
    const groups = INV_ORDER.map(k => [k, items.filter(x => x.type === k)]).filter(g => g[1].length);
    const row = it => {
      const open = S.invOpen === it.id; const edit = S.invEdit === it.id;
      const canEquip = it.type === 'weapon' || it.type === 'armor' || it.type === 'magic' || it.type === 'cyberware';
      const head = `<div class="inv-row ${it.equipped ? 'equipped' : ''}" data-invopen="${esc(it.id)}">
          <span class="inv-ico">${INV_ICON[it.type] || '◆'}</span>
          <span class="inv-name">${esc(it.name)}${it.qty !== 1 ? ` <b class="inv-qty">×${it.qty}</b>` : ''}${it.mods.length ? ` <span class="inv-up" title="${esc(t('inv.improved'))}">▲</span>` : ''}</span>
          <span class="inv-chips">${invChips(it)}</span>
          ${ed && canEquip ? `<button class="inv-eq ${it.equipped ? 'on' : ''}" data-inveq="${esc(it.id)}" title="${esc(t(it.equipped ? 'inv.unequip' : 'inv.equip'))}">${esc(t(it.equipped ? 'inv.equipped' : 'inv.equip'))}</button>` : ''}
          ${ed && it.type === 'consumable' ? `<button class="inv-eq" data-invuse="${esc(it.id)}">${esc(t('inv.use'))}</button>` : ''}
        </div>`;
      if (!open && !edit) return `<li class="inv-item t-${it.type}">${head}</li>`;
      if (edit) {
        const skills = Rules.system(S.campaign.system).skills.map(x => x[0]);
        return `<li class="inv-item t-${it.type} open">${head}<form class="inv-edit" data-invform="${esc(it.id)}">
          <label>${esc(t('inv.name'))}<input name="name" maxlength="80" value="${esc(it.name)}"></label>
          <label>${esc(t('inv.type'))}<select name="type">${Rules.ITEM_TYPES.map(k => `<option value="${k}" ${k === it.type ? 'selected' : ''}>${esc(t('inv.t.' + k))}</option>`).join('')}</select></label>
          <label>${esc(t('inv.qty'))}<input name="qty" type="number" min="0" max="9999" value="${it.qty}"></label>
          <label>${esc(t('inv.damage'))}<input name="damage" maxlength="20" value="${esc(it.damage)}" placeholder="1d8"></label>
          <label>${esc(t('inv.dmgBonus'))}<input name="dmgBonus" type="number" min="-10" max="20" value="${it.dmgBonus}"></label>
          <label>${esc(t('inv.bonus'))}<input name="bonus" type="number" min="-10" max="10" value="${it.bonus}"></label>
          <label>${esc(t('inv.defense'))}<input name="defense" type="number" min="-5" max="10" value="${it.defense}"></label>
          <label>${esc(t('inv.skill'))}<select name="skill"><option value="">—</option>${skills.map(k => `<option value="${k}" ${k === it.skill ? 'selected' : ''}>${esc(Rules.skillLabel(S.campaign.system, k, L))}</option>`).join('')}</select></label>
          <label class="wide">${esc(t('inv.notes'))}<input name="notes" maxlength="300" value="${esc(it.notes)}"></label>
          <div class="row wide"><button class="btn primary small">${esc(t('save'))}</button><button type="button" class="btn ghost small" data-invcancel>${esc(t('cancel'))}</button><button type="button" class="btn ghost small danger" data-invdel="${esc(it.id)}">${esc(t('remove'))}</button></div>
        </form></li>`;
      }
      return `<li class="inv-item t-${it.type} open">${head}<div class="inv-detail">
          ${it.notes ? `<p>${esc(it.notes)}</p>` : ''}
          ${it.mods.length ? `<ul class="inv-mods">${it.mods.slice().reverse().map(m => `<li>▲ ${esc(itemChangeText({ change: m }, L))}</li>`).join('')}</ul>` : `<p class="muted small">${esc(t('inv.noMods'))}</p>`}
          ${ed ? `<div class="row"><button class="btn ghost small" data-invedit="${esc(it.id)}">${esc(t('inv.edit'))}</button><button class="btn ghost small" data-invdel="${esc(it.id)}">${esc(t('remove'))}</button></div>` : ''}
        </div></li>`;
    };
    return `<h3>${esc(t('sheet.inventory'))} <span class="count">${items.length}</span></h3>
      <div class="inv2">${groups.map(([k, list]) => `<div class="inv-group"><div class="inv-kind">${esc(t('inv.g.' + k))}</div><ul class="inv-list">${list.map(row).join('')}</ul></div>`).join('') || `<p class="muted small">${esc(t('inv.empty'))}</p>`}</div>
      ${ed ? `<form id="invForm" class="row"><input id="invIn" maxlength="80" placeholder="${esc(t('sheet.addItem'))}"><button class="btn ghost small">+</button></form>` : ''}`;
  }
  function bindInv(el, ch) {
    const find = id => ch.inventory.find(x => x.id === id);
    const re = () => { markDirty(); renderSheet(el); };
    $$('[data-invopen]', el).forEach(r => (r.onclick = e => { if (e.target.closest('button')) return; const id = r.dataset.invopen; S.invOpen = S.invOpen === id && S.invEdit !== id ? null : id; S.invEdit = null; renderSheet(el); }));
    $$('[data-inveq]', el).forEach(b => (b.onclick = () => { const it = find(b.dataset.inveq); if (!it) return; it.equipped = !it.equipped; if (it.equipped && it.type === 'weapon') ch.inventory.forEach(x => { if (x !== it && x.type === 'weapon' && x.skill === it.skill) x.equipped = false; }); re(); }));
    $$('[data-invuse]', el).forEach(b => (b.onclick = () => { const it = find(b.dataset.invuse); if (!it) return; const name = it.name; const r = Rules.removeItem(ch, name, 1); if (r) pushMsg('sys', t('sys.itemUsed', { x: name, n: r.left })); re(); }));
    $$('[data-invedit]', el).forEach(b => (b.onclick = () => { S.invEdit = b.dataset.invedit; S.invOpen = b.dataset.invedit; renderSheet(el); }));
    $$('[data-invcancel]', el).forEach(b => (b.onclick = () => { S.invEdit = null; renderSheet(el); }));
    $$('[data-invdel]', el).forEach(b => (b.onclick = () => { ch.inventory = ch.inventory.filter(x => x.id !== b.dataset.invdel); S.invEdit = S.invOpen = null; re(); }));
    $$('[data-invform]', el).forEach(f => (f.onsubmit = e => {
      e.preventDefault();
      const it = find(f.dataset.invform); if (!it) return;
      const v = k => f.elements[k].value;
      Object.assign(it, { name: v('name').trim() || it.name, type: v('type'), qty: +v('qty'), damage: v('damage').trim(), dmgBonus: +v('dmgBonus'), bonus: +v('bonus'), defense: +v('defense'), skill: v('skill'), notes: v('notes') });
      Rules.normItem(it, ch.system);
      if (it.qty <= 0) ch.inventory = ch.inventory.filter(x => x !== it);
      S.invEdit = null; re();
    }));
    const form = $('#invForm', el);
    if (form) form.onsubmit = e => { e.preventDefault(); const v = $('#invIn').value.trim(); if (v) { const it = Rules.addItem(ch, { name: v, stack: true }); if (it) pushMsg('sys', t('sys.item', { x: Rules.itemText(it, lang()) })); re(); } };
  }

  function canEditView() { const uid = S.sheetUid !== null && S.sheetUid !== undefined ? S.sheetUid : meId(); return sameId(uid, meId()) || isOwner(); }
  function avatar(ch, cls) { return ch && ch.portrait ? `<img class="${cls || 'ava'}" src="${esc(ch.portrait)}" alt="">` : ''; }
  /** Bild verkleinern und quadratisch zuschneiden (Mitte), als kleines JPEG/WebP speichern */
  async function shrinkImage(file) {
    if (!file || !/^image\//.test(file.type)) throw new Error('bad_image');
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new Error('bad_image')); i.src = url; });
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const sx = (img.naturalWidth - side) / 2, sy = Math.max(0, (img.naturalHeight - side) / 2 - side * 0.08); // leicht nach oben: Gesichter
      const cv = document.createElement('canvas'); cv.width = cv.height = PORTRAIT_PX;
      const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
      g.drawImage(img, sx, Math.min(sy, img.naturalHeight - side), side, side, 0, 0, PORTRAIT_PX, PORTRAIT_PX);
      let out = cv.toDataURL('image/webp', 0.82);
      if (!out.startsWith('data:image/webp')) out = cv.toDataURL('image/jpeg', 0.82);
      if (out.length > 200000) out = cv.toDataURL('image/jpeg', 0.6);
      return out;
    } finally { URL.revokeObjectURL(url); }
  }
  function addPortrait(el) {
    const head = $('.sheet-head', el); if (!head) return;
    const ch = viewChar(); const edit = canEditView();
    head.classList.add('has-portrait');
    head.insertAdjacentHTML('afterbegin', `<div class="portrait ${ch.portrait ? '' : 'empty'}">
      ${ch.portrait ? `<button type="button" class="pt-img" id="ptView" title="${esc(t('pt.view'))}">${avatar(ch, 'pt')}</button>` : edit ? `<button type="button" class="pt-add" id="ptAdd" title="${esc(t('pt.add'))}">${ICON_USER}<small>${esc(t('pt.addShort'))}</small></button>` : `<span class="pt-add">${ICON_USER}</span>`}
      ${edit ? `<input type="file" id="ptFile" accept="image/*" hidden>${ch.portrait ? `<span class="pt-acts"><button type="button" class="icon-btn small" id="ptChange" title="${esc(t('pt.change'))}" aria-label="${esc(t('pt.change'))}">✎</button><button type="button" class="icon-btn small" id="ptDel" title="${esc(t('pt.remove'))}" aria-label="${esc(t('pt.remove'))}">✕</button></span>` : ''}` : ''}
    </div>`);
    const pick = () => $('#ptFile', el).click();
    if ($('#ptAdd', el)) $('#ptAdd', el).onclick = pick;
    if ($('#ptChange', el)) $('#ptChange', el).onclick = pick;
    if ($('#ptDel', el)) $('#ptDel', el).onclick = () => { delete ch.portrait; markDirty(); if (MP()) saveNow(); renderSide(); renderParty(); renderLog(); };
    if ($('#ptView', el)) $('#ptView', el).onclick = () => modal(ch.name || t('pt.view'), `<img class="pt-big" src="${esc(ch.portrait)}" alt="">`);
    if ($('#ptFile', el)) $('#ptFile', el).onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      try { ch.portrait = await shrinkImage(f); markDirty(); if (MP()) saveNow(); renderSide(); renderParty(); renderLog(); toast(t('pt.saved')); }
      catch (err) { toast(t('pt.bad'), 'bad'); }
    };
  }

  function renderSheet(el) {
    renderSheetInner(el); addPortrait(el);
  }
  function renderSheetInner(el) {
    if (isF(S.campaign.system)) return renderFantasySheet(el);
    const c = S.campaign; const ch = viewChar(); const sys = Rules.system(c.system); const L = lang();
    const occ = Rules.occOf(ch);
    const ed = S.editSheet;
    const bpMark = c.system === 'dg' ? `<i class="bp" style="left:${(ch.san.bp / ch.san.max) * 100}%" title="Breaking Point ${ch.san.bp}"></i>` : '';
    const marks = Object.keys(ch.marks).filter(k => ch.marks[k]).length;
    el.innerHTML = `
      <div class="sheet">
        <div class="sheet-head">
          ${ed ? `<input class="name-edit" id="edName" value="${esc(ch.name)}">` : `<h2>${esc(ch.name || '—')}</h2>`}
          <p>${esc(occ ? occ[L] : ch.occupation)}, ${esc(ch.age)}</p>
          <button type="button" class="icon-btn small sheet-edit ${ed ? 'on' : ''}" id="editBtn" title="${esc(ed ? t('sheet.done') : t('sheet.edit'))}" aria-label="${esc(ed ? t('sheet.done') : t('sheet.edit'))}">${ed ? '✓' : '✎'}</button>
        </div>
        ${bar(t('sheet.hp'), ch.hp.cur, ch.hp.max, 'hp')}
        ${bar(t('sheet.san'), ch.san.cur, ch.san.max, 'san', bpMark)}
        ${c.system === 'coc' ? bar(t('sheet.luck'), ch.luck, 99, 'luck') + bar('MP', ch.mp.cur, ch.mp.max, 'mp') : bar(t('sheet.wp'), ch.wp.cur, ch.wp.max, 'wp')}
        ${ed ? `<div class="grid3 small-inputs">
          <label>${esc(t('sheet.hp'))}<input type="number" data-res="hp" value="${ch.hp.cur}"></label>
          <label>${esc(t('sheet.san'))}<input type="number" data-res="san" value="${ch.san.cur}"></label>
          ${c.system === 'coc' ? `<label>${esc(t('sheet.luck'))}<input type="number" data-res="luck" value="${ch.luck}"></label>` : `<label>WP<input type="number" data-res="wp" value="${ch.wp.cur}"></label>`}
        </div>` : ''}
        ${ch.conditions.length ? `<div class="chips">${ch.conditions.map(x => `<span class="chip bad">${esc(I18N.has(L, 'cond.' + x) ? t('cond.' + x) : x)}<button data-uncond="${esc(x)}" aria-label="${esc(t('remove'))}">✕</button></span>`).join('')}</div>` : ''}
        <h3>${esc(t('sheet.stats'))}</h3>
        <div class="stats">${sys.stats.map(k => `<button class="stat" data-free="${k}" title="${esc(sys.statNames[L][k])} – ${esc(t('sheet.clickRoll'))}" ${ed ? 'disabled' : ''}><span class="k">${k}</span>${ed ? `<input type="number" data-stat="${k}" value="${ch.stats[k]}">` : `<span class="v">${ch.stats[k]}${c.system === 'dg' ? `<small>${ch.stats[k] * 5}%</small>` : ''}</span>`}</button>`).join('')}</div>
        <p class="muted small">${c.system === 'coc' ? `${esc(t('sheet.db'))} ${esc(ch.damageBonus)} · ${esc(t('sheet.build'))} ${ch.build} · ${esc(t('sheet.move'))} ${ch.move}` : `${esc(t('sheet.db'))} ${esc(ch.damageBonus)} · Breaking Point ${ch.san.bp}`}</p>
        <h3>${esc(t('sheet.skills'))} <span class="muted small">${esc(t('sheet.clickRoll'))}</span></h3>
        <div class="skills">${sys.skills.filter(sk => ed || !sk[4] || !(sk[4].rare || (sk[4].modern && !/heute|gegenwart|present|modern|20[0-9]{2}/i.test(c.settings.era || ''))) || (ch.skills[sk[0]] || 0) > (typeof sk[3] === 'number' ? sk[3] : 0)).map(([id]) => {
          const v = ch.skills[id] || 0;
          return `<button class="skill ${v >= 50 ? 'high' : v === 0 ? 'zero' : ''}" data-free="${id}" ${ed ? 'disabled' : ''}>
            <span class="sk-name">${ch.marks[id] ? '<i class="mark" title="' + esc(t('sheet.marked')) + '"></i>' : ''}${esc(Rules.skillLabel(c.system, id, L))}</span>
            ${ed ? `<input type="number" data-skill="${id}" value="${v}" min="0" max="${c.system === 'coc' ? 199 : 99}">` : `<span class="sk-v">${v}</span>`}</button>`;
        }).join('')}</div>
        ${c.system === 'dg' && ch.adapt ? `<p class="muted small dg-adapt">${esc(t('dg.adapt'))}: ${['violence', 'helplessness'].map(k => `${esc(t('dg.' + k))} ${ch.adapt[k] === 'adapted' ? '<b>' + esc(t('dg.adapted')) + '</b>' : '☒'.repeat(ch.adapt[k] | 0) + '☐'.repeat(3 - (ch.adapt[k] | 0))}`).join(' · ')}</p>` : ''}
        ${c.system === 'dg' ? `<h3>${esc(t('sheet.bonds'))}</h3><div class="bonds">${(ch.bonds || []).map((b, i) => `<div class="bond">${ed ? `<input data-bondname="${i}" value="${esc(b.name)}"><input type="number" data-bondscore="${i}" value="${b.score}">` : `<span>${esc(b.name)}</span><b>${b.score}</b>`}</div>`).join('') || `<p class="muted small">—</p>`}</div>` : ''}
        ${invHtml(ch)}
        <div class="sheet-foot">
          <button class="btn ghost" id="sessEnd">${esc(t('sheet.sessionEnd'))}${marks ? ` (${marks})` : ''}</button>
        </div>
      </div>`;
    $('#editBtn').onclick = () => {
      if (S.editSheet) saveSheetEdits();
      S.editSheet = !S.editSheet; renderSheet(el);
    };
    $$('[data-free]', el).forEach(b => (b.onclick = () => freeRoll(b.dataset.free)));
    $$('[data-uncond]', el).forEach(b => (b.onclick = e => { e.stopPropagation(); Rules.removeCondition(ch, b.dataset.uncond); markDirty(); renderSheet(el); }));
    bindInv(el, ch);
    if (ch.system === 'br') bindBrSheet(el, ch);
    $('#sessEnd').onclick = sessionEnd;
  }

  /** Cyberpunk 2020: Wundzustand (40er-Schadensleiste) und Panzerung je Trefferzone */
  function cpStateHtml(ch, ed) {
    const L = lang(); const dmg = 40 - ch.hp.cur;
    const boxes = Array.from({ length: 10 }, (_, i) => `<span class="cp-wbox ${dmg > i * 4 ? 'hit' : ''} ${i >= 4 ? 'mortal' : ''}" title="${esc(Rules.cpWoundText(Rules.cpWoundKey(i + 1), L))}">${Array.from({ length: 4 }, (_, j) => `<i class="${dmg > i * 4 + j ? 'on' : ''}"></i>`).join('')}</span>`).join('');
    const locs = Rules.CP_LOCS.map(l => `<span class="cp-loc"><small>${esc(Rules.CP_LOC_TEXT[L === 'en' ? 'en' : 'de'][l])}</small>${ed ? `<input type="number" data-armorloc="${l}" value="${(ch.armorLoc || {})[l] | 0}" min="0" max="40">` : `<b>${(ch.armorLoc || {})[l] | 0}</b>`}</span>`).join('');
    return `<div class="cp-state"><div class="cp-wounds">${boxes}</div><p class="small"><b>${esc(Rules.cpWoundText(Rules.cpWoundKey(Rules.cpWound(ch)), L))}</b> · ${esc(t('cp.damage'))} ${dmg}/40 · BTM −${ch.btm} · ${esc(t('cp.run'))} ${ch.run} m</p><div class="cp-locs"><span class="muted small">${esc(t('sheet.armor'))} (SP)</span>${locs}</div></div>`;
  }

  function foeListHtml() {
    const enc = S.campaign.encounter; if (!enc || !Array.isArray(enc.foes) || !enc.foes.length) return '';
    const L = lang();
    return `<div class="foes"><h3>${esc(t('dnd.foes'))} <span class="muted small">${esc(Rules.DND_DIFF_TXT[L === 'en' ? 'en' : 'de'][enc.difficulty] || '')}</span></h3>${enc.foes.map(f => `<div class="foe ${f.hp === 0 ? 'down' : ''}"><span>${esc(f.name)}</span><span class="muted small">${L === 'de' ? 'RK' : 'AC'} ${f.ac}</span><span class="bar"><i style="width:${Math.round(100 * f.hp / Math.max(1, f.max))}%"></i></span><b>${f.hp}/${f.max}</b></div>`).join('')}</div>`;
  }

  function renderFantasySheet(el) {
    const c = S.campaign; const ch = viewChar(); const sys = Rules.system(c.system); const L = lang();
    const occ = Rules.occOf(ch);
    const ed = S.editSheet; const dsa = c.system === 'dsa'; const br = c.system === 'br'; const cp = c.system === 'cp';
    const marks = Object.keys(ch.marks || {}).filter(k => ch.marks[k]).length;
    const skillRow = id => {
      const v = ch.skills[id] || 0;
      const def = sys.skills.find(x => x[0] === id);
      const sub = br || cp ? def[3] + (cp ? ' ' + ch.stats[def[3]] + ' + ' + v + (ch.ip && ch.ip[id] ? ' · IP ' + ch.ip[id] + '/' + Math.max(1, v) * 10 * def[4] : '') + (def[4] > 1 ? ' · ×' + def[4] : '') : '') : dsa ? (def[4] ? def[4].join('/') : 'W20') : (ch.prof[id] ? t('sheet.proficient') : '');
      const cls = cp ? (v >= 6 ? 'high' : v === 0 ? 'zero' : '') : br ? (v >= 10 ? 'high' : v === 0 ? 'zero' : '') : dsa ? (v >= 10 ? 'high' : v === 0 ? 'zero' : '') : (ch.prof[id] ? 'high' : '');
      return `<button class="skill ${cls}" data-free="${id}" ${ed ? 'disabled' : ''}>
        <span class="sk-name">${ch.marks && ch.marks[id] ? '<i class="mark" title="' + esc(t('sheet.marked')) + '"></i>' : ''}${esc(Rules.skillLabel(c.system, id, L))}<small class="sk-sub">${esc(sub)}</small></span>
        ${ed && dsa && ['attack', 'parry', 'ranged', 'dodge'].includes(id) ? `<span class="sk-v">${esc(skillValueText(ch, id))}</span>` : ed && cp ? `<input type="number" data-skill="${id}" value="${v}" min="0" max="10">` : ed && br ? `<select data-skill="${id}">${[0, 6, 8, 10, 12].map(n => `<option value="${n}" ${n === v ? 'selected' : ''}>${n ? 'W' + n : '–'}</option>`).join('')}</select>` : ed && dsa ? `<input type="number" data-skill="${id}" value="${v}" min="0" max="25">` : ed && !dsa ? `<input type="checkbox" data-prof="${id}" ${ch.prof[id] ? 'checked' : ''} title="${esc(t('sheet.proficient'))}">` : `<span class="sk-v">${esc(skillValueText(ch, id))}</span>`}</button>`;
    };
    const combat = cp ? [occ && occ.career ? occ.career[0] : 'combatsense', 'handgun', 'rifle', 'smg', 'melee', 'brawling', 'dodge', 'awareness'] : br ? ['closecombat', 'firearms', 'mobility'] : dsa ? ['attack', 'parry', 'ranged', 'dodge'] : ['attack_melee', 'attack_ranged', 'spell_attack'];
    const saves = dsa || br || cp ? [] : sys.skills.filter(x => x[0].startsWith('save_')).map(x => x[0]);
    const talents = sys.skills.map(x => x[0]).filter(id => !combat.includes(id) && !saves.includes(id));
    el.innerHTML = `
      <div class="sheet">
        <div class="sheet-head">
          ${ed ? `<input class="name-edit" id="edName" value="${esc(ch.name)}">` : `<h2>${esc(ch.name || '—')}</h2>`}
          <p>${esc(occ ? occ[L] : ch.occupation)}${dsa || br || cp ? '' : `, ${esc(t('sheet.level'))} ${ch.level}`} · ${esc(ch.age)}</p>
          <button type="button" class="icon-btn small sheet-edit ${ed ? 'on' : ''}" id="editBtn" title="${esc(ed ? t('sheet.done') : t('sheet.edit'))}" aria-label="${esc(ed ? t('sheet.done') : t('sheet.edit'))}">${ed ? '✓' : '✎'}</button>
        </div>
        ${cp ? '' : bar(br ? t('sheet.health') : dsa ? t('sheet.lep') : t('sheet.hp'), ch.hp.cur, ch.hp.max, 'hp')}
        ${ch.ap ? bar(t('sheet.' + ch.ap.kind), ch.ap.cur, ch.ap.max, 'mp') : ''}
        ${cp ? bar(t('sheet.luckpool'), ch.luckPool.cur, ch.luckPool.max, 'luck') + bar(t('sheet.humanity'), ch.hum.cur, ch.hum.max, 'san') + cpStateHtml(ch, ed) : br ? bar(t('sheet.resolve'), ch.resolve.cur, ch.resolve.max, 'san') : bar(dsa ? t('sheet.fate') : t('sheet.insp'), ch.fate.cur, ch.fate.max, 'luck')}
        ${ed ? `<div class="grid3 small-inputs">
          <label>${esc(dsa ? 'LeP' : 'HP')}<input type="number" data-res="hp" value="${ch.hp.cur}"></label>
          ${ch.ap ? `<label>${ch.ap.kind === 'asp' ? 'AsP' : 'KaP'}<input type="number" data-res="ap" value="${ch.ap.cur}"></label>` : ''}
          ${cp ? `<label>${esc(t('sheet.luckpool'))}<input type="number" data-res="luckpool" value="${ch.luckPool.cur}"></label><label>${esc(t('sheet.humanity'))}<input type="number" data-res="hum" value="${ch.hum.cur}"></label>` : br ? `<label>${esc(t('sheet.resolve'))}<input type="number" data-res="resolve" value="${ch.resolve.cur}"></label>` : `<label>${esc(dsa ? 'SchiP' : t('sheet.insp'))}<input type="number" data-res="fate" value="${ch.fate.cur}"></label>`}
          ${dsa || br || cp ? '' : `<label>${esc(t('sheet.level'))}<input type="number" data-res="level" value="${ch.level}" min="1" max="20"></label><label>${esc(t('sheet.ac'))}<input type="number" data-res="ac" value="${ch.ac}" min="5" max="30"></label>`}
        </div>` : ''}
        ${br && ch.replicant ? `<p class="muted small">${esc(t('sheet.replicant'))}</p>` : ''}
        ${br ? brSheetHtml(ch, ed) : ''}
        ${dsa ? dsaSheetHtml(ch, ed) : ''}
        ${cp && occ && occ.ability ? `<p class="muted small role-ability"><b>${esc(t('sheet.roleAbility'))}:</b> ${esc(occ.ability[L])}</p>` : ''}
        ${dsa || br || cp ? '' : `<p class="muted small">${esc(t('sheet.ac'))} <b>${ch.ac}</b> · ${esc(t('sheet.prof'))} +${Rules.profBonus(ch.level)} · Init ${Rules.signed(Rules.abilityMod(ch.stats.DEX))} · ${esc(t('dnd.xp'))} <b>${ch.xp || 0}</b>${ch.level < 20 ? '/' + Rules.DND_LEVEL_XP[ch.level] : ''}</p>${c.system === 'dnd' ? dndSheetHtml(ch, ed) : ''}${foeListHtml()}`}
        ${ch.conditions.length ? `<div class="chips">${ch.conditions.map(x => `<span class="chip bad">${esc(I18N.has(L, 'cond.' + x) ? t('cond.' + x) : x)}<button data-uncond="${esc(x)}" aria-label="${esc(t('remove'))}">✕</button></span>`).join('')}</div>` : ''}
        <h3>${esc(t(dsa || br || cp ? 'sheet.attrs' : 'sheet.abilities'))}</h3>
        <div class="stats">${sys.stats.map(k => `<button class="stat" data-free="${k}" title="${esc(sys.statNames[L][k])} – ${esc(t('sheet.clickRoll'))}" ${ed ? 'disabled' : ''}><span class="k">${k}</span>${ed && br ? `<select data-stat="${k}">${[6, 8, 10, 12].map(n => `<option value="${n}" ${n === ch.stats[k] ? 'selected' : ''}>W${n}</option>`).join('')}</select>` : ed ? `<input type="number" data-stat="${k}" value="${ch.stats[k]}">` : `<span class="v">${statValueHtml(ch, k)}</span>`}</button>`).join('')}</div>
        <h3>${esc(t('sheet.talents'))} <span class="muted small">${esc(t('sheet.clickRoll'))}</span></h3>
        <div class="skills combat">${combat.map(skillRow).join('')}</div>
        ${saves.length ? `<div class="skills saves">${saves.map(skillRow).join('')}</div>` : ''}
        <div class="skills">${talents.map(skillRow).join('')}</div>
        ${invHtml(ch)}
        <div class="sheet-foot">
          <button class="btn ghost" id="sessEnd">${esc(t('sheet.sessionEnd'))}${marks ? ` (${marks})` : ''}</button>
        </div>
      </div>`;
    $('#editBtn').onclick = () => { if (S.editSheet) saveSheetEdits(); S.editSheet = !S.editSheet; renderSheet(el); };
    $$('[data-free]', el).forEach(b => (b.onclick = () => freeRoll(b.dataset.free)));
    $$('[data-uncond]', el).forEach(b => (b.onclick = e => { e.stopPropagation(); Rules.removeCondition(ch, b.dataset.uncond); markDirty(); renderSheet(el); }));
    bindInv(el, ch);
    if (ch.system === 'br') bindBrSheet(el, ch);
    if (ch.system === 'dsa') bindDsaSheet(el, ch);
    if (ch.system === 'dnd') bindDndSheet(el, ch);
    $('#sessEnd').onclick = sessionEnd;
  }

  /** Delta Green: Zusatzfertigkeiten des Berufs und die 8 Bonusfertigkeiten */
  function dgCreateHtml(d, occ) {
    const L = lang(); const sys = Rules.system('dg'); const ch = d.character;
    const opts = Object.keys(occ.options || {});
    const sk = id => Rules.skillLabel('dg', id, L);
    const all = sys.skills.map(x => x[0]).filter(id => id !== 'unnatural');
    return `<p class="muted small">${occ.extra ? esc(t('dg.extra')) + ' ' : ''}${esc(t('dg.rec', { s: occ.rec.join(', '), n: occ.bonds }))}</p>
      <details class="alloc dg-make" id="dgBox"><summary>${esc(t('dg.picks'))}${occ.choose ? ' · ' + esc(t('dg.choose', { n: occ.choose })) : ''}</summary>
      ${occ.choose ? `<div class="dg-choice"><b>${esc(t('dg.choose', { n: occ.choose }))}</b><div class="chips">${opts.map(id => `<label class="chip"><input type="checkbox" data-dgchoice="${id}" ${(ch.dgChoice || []).includes(id) ? 'checked' : ''}> ${esc(sk(id))} ${occ.options[id]}%</label>`).join('')}</div></div>` : ''}
      <div class="dg-picks grid4">${(ch.dgPicks || []).concat(Array(8).fill('')).slice(0, 8).map((p, i) => `<select data-dgpick="${i}">${all.map(id => `<option value="${id}" ${id === p ? 'selected' : ''}>${esc(sk(id))}</option>`).join('')}</select>`).join('')}</div>
      </details>`;
  }

  /** DSA: Basiswerte, Kampftechniken und Steigern mit Abenteuerpunkten */
  function dsaSheetHtml(ch, ed) {
    const L = lang(); const de = L === 'de';
    const free = ch.advp ? ch.advp.total - ch.advp.spent : 0;
    const ktName = k => de ? k[2] : k[1];
    const kts = Rules.DSA_KT.map(k => {
      const v = ch.kt[k[0]] || 6; const val = k[5] ? `FK ${Rules.dsaFK(ch, k[0])}` : k[0] === 'shields' ? `PA ${Rules.dsaPA(ch, k[0])}` : `AT ${Rules.dsaAT(ch, k[0])} / PA ${Rules.dsaPA(ch, k[0])}`;
      return `<div class="kt ${v > 6 ? 'high' : ''} ${ch.combat && (ch.combat.melee === k[0] || ch.combat.ranged === k[0]) ? 'on' : ''}"><span>${esc(ktName(k))}</span>${ed ? `<input type="number" data-kt="${k[0]}" value="${v}" min="0" max="25">` : `<b>${v}</b>`}<small>${esc(val)}</small></div>`;
    }).join('');
    const opts = [];
    const add = (kind, id, label, cur, skt) => { const mx = Rules.dsaMax(ch, kind, id); if (cur + 1 > mx) return; const cost = Rules.dsaCost(skt, cur + 1); opts.push(`<option value="${kind}:${id}" ${cost > free ? 'disabled' : ''}>${esc(label)} ${cur} → ${cur + 1} (${cost} AP)</option>`); };
    const sys = Rules.system('dsa');
    sys.stats.forEach(k => add('stat', k, sys.statNames[L][k], ch.stats[k], 'E'));
    Rules.DSA_KT.forEach(k => add('kt', k[0], ktName(k), ch.kt[k[0]] || 6, k[4]));
    sys.skills.filter(x => x[4]).forEach(x => add('skill', x[0], de ? x[2] : x[1], ch.skills[x[0]] || 0, x[5]));
    Rules.DSA_SPELLS.filter(x => ch.spellFw && ch.spellFw[x[0]] !== undefined).forEach(x => add('spell', x[0], de ? x[1] : x[2], ch.spellFw[x[0]], x[6]));
    return `<p class="muted small dsa-base">SK <b>${ch.sk}</b> · ZK <b>${ch.zk}</b> · INI <b>${ch.ini}</b> · GS <b>${ch.gs}</b> · RS <b>${ch.combat ? ch.combat.rs : 0}</b>${ch.combat && ch.combat.be ? ` · BE <b>${ch.combat.be}</b>` : ''} · ${esc(t('dsa.ap'))} <b>${free}</b> / ${ch.advp ? ch.advp.total : 0}</p>
      <h3>${esc(t('dsa.kt'))}</h3><div class="kts">${kts}</div>
      ${!ed && opts.length ? `<div class="row wrap br-buy dsa-raise"><select id="dsaRaiseSel">${opts.join('')}</select><button class="btn ghost small" id="dsaRaise" ${free ? '' : 'disabled'}>${esc(t('dsa.raise'))}</button></div><p class="muted small">${esc(t('dsa.raiseHint'))}</p>` : ''}`;
  }
  function bindDsaSheet(el, ch) {
    const b = $('#dsaRaise', el);
    if (b) b.onclick = () => {
      const [kind, id] = $('#dsaRaiseSel', el).value.split(':');
      const r = Rules.dsaRaise(ch, kind, id);
      if (r.error) { toast(t(r.error === 'no_ap' ? 'dsa.noAp' : 'dsa.atMax'), 'bad'); return; }
      const sel = $('#dsaRaiseSel', el); const label = sel.options[sel.selectedIndex].text.replace(/ \d+ → .*$/, '');
      logRoll(`${label}: ${r.from} → ${r.to} (−${r.cost} AP, ${t('dsa.apLeft', { n: r.left })})`);
      markDirty(); renderSheet(el);
    };
  }

  /** Blade Runner: Beförderungs-/Menschlichkeitspunkte, Steigern mit Menschlichkeitspunkten, kritische Verletzungen */
  function brSheetHtml(ch, ed) {
    const L = lang();
    const buyable = Rules.system('br').skills.map(x => x[0]).filter(id => Rules.BR_COST[ch.skills[id] || 6]);
    return `<div class="br-points">
      <span><b>${esc(t('br.promotion'))}</b> ${ed ? `<input type="number" data-brp="promotion" value="${ch.promotion | 0}" min="0" max="99">` : ch.promotion | 0}</span>
      <span><b>${esc(t('br.humanityPts'))}</b> ${ed ? `<input type="number" data-brp="humanityPts" value="${ch.humanityPts | 0}" min="0" max="99">` : ch.humanityPts | 0}</span>
    </div>
    ${!ed && buyable.length ? `<div class="row wrap br-buy"><select id="brBuySel">${buyable.map(id => { const v = ch.skills[id] || 6; return `<option value="${id}">${esc(Rules.skillLabel('br', id, L))}: ${Rules.dieLabel(v)} → ${Rules.dieLabel(v + 2)} (${Rules.BR_COST[v]})</option>`; }).join('')}</select><button class="btn ghost small" id="brBuy">${esc(t('br.buy'))}</button></div><p class="muted small">${esc(t('br.buyHint'))}</p>` : ''}
    ${(ch.crits || []).length ? `<h3>${esc(t('br.crits'))}</h3><div class="chips">${ch.crits.map(c => `<span class="chip bad" title="${esc(Rules.brCritText(c, L))}">${esc(c[L === 'de' ? 'de' : 'en'])}${c.lethal ? ' ☠' : ''}<button data-uncrit="${esc(c.id)}" aria-label="${esc(t('remove'))}">✕</button></span>`).join('')}</div>` : ''}`;
  }
  function bindBrSheet(el, ch) {
    const b = $('#brBuy', el);
    if (b) b.onclick = () => {
      const r = Rules.brBuySkill(ch, $('#brBuySel', el).value);
      if (!r) { toast(t('br.noPts'), 'bad'); return; }
      logRoll(`${Rules.skillLabel('br', r.id, narrLang())}: ${Rules.dieLabel(r.from)} → ${Rules.dieLabel(r.to)} (−${r.cost} ${t('br.humanityPts')})`);
      markDirty(); renderSheet(el);
    };
    $$('[data-uncrit]', el).forEach(x => (x.onclick = e => { e.stopPropagation(); ch.crits = ch.crits.filter(c => c.id !== x.dataset.uncrit); if (!ch.crits.some(c => c.lethal)) Rules.removeCondition(ch, 'dying'); markDirty(); renderSheet(el); }));
  }

  function saveSheetEdits() {
    const ch = viewChar();
    const num = (v, lo, hi) => Math.max(lo, Math.min(hi, parseInt(v, 10) || 0));
    if ($('#edName')) ch.name = $('#edName').value.trim().slice(0, 60);
    $$('[data-stat]').forEach(i => (ch.stats[i.dataset.stat] = num(i.value, ch.system === 'cp' ? 2 : 1, ch.system === 'coc' ? 99 : ch.system === 'cp' ? 15 : isF(ch.system) ? 25 : 18)));
    $$('[data-kt]').forEach(i => { ch.kt = ch.kt || {}; ch.kt[i.dataset.kt] = num(i.value, 0, 25); });
    $$('[data-armorloc]').forEach(i => { ch.armorLoc = ch.armorLoc || {}; ch.armorLoc[i.dataset.armorloc] = num(i.value, 0, 40); });
    $$('[data-skill]').forEach(i => (ch.skills[i.dataset.skill] = num(i.value, 0, ch.system === 'dsa' ? 25 : ch.system === 'br' ? 12 : ch.system === 'cp' ? 10 : ch.system === 'coc' ? 199 : 99)));
    $$('[data-prof]').forEach(i => { if (i.checked) ch.prof[i.dataset.prof] = true; else delete ch.prof[i.dataset.prof]; });
    $$('[data-res=level]').forEach(i => (ch.level = num(i.value, 1, 20)));
    $$('[data-res=ac]').forEach(i => { const v = num(i.value, 5, 30); if (v !== ch.ac) ch.acOverride = v; });
    $$('[data-bondname]').forEach(i => (ch.bonds[+i.dataset.bondname].name = i.value.trim()));
    $$('[data-bondscore]').forEach(i => (ch.bonds[+i.dataset.bondscore].score = num(i.value, 0, 99)));
    $$('[data-brp]').forEach(i => (ch[i.dataset.brp] = num(i.value, 0, 99)));
    Rules.derive(ch);
    $$('[data-res]').forEach(i => {
      const k = i.dataset.res;
      if (k === 'hp') ch.hp.cur = num(i.value, 0, ch.hp.max);
      if (k === 'san') ch.san.cur = num(i.value, 0, ch.san.max);
      if (k === 'luck') ch.luck = num(i.value, 0, 99);
      if (k === 'wp') ch.wp.cur = num(i.value, 0, ch.wp.max);
      if (k === 'ap' && ch.ap) ch.ap.cur = num(i.value, 0, ch.ap.max);
      if (k === 'fate' && ch.fate) ch.fate.cur = num(i.value, 0, ch.fate.max);
      if (k === 'resolve' && ch.resolve) ch.resolve.cur = num(i.value, 0, ch.resolve.max);
      if (k === 'luckpool' && ch.luckPool) ch.luckPool.cur = num(i.value, 0, ch.luckPool.max);
      if (k === 'hum' && ch.hum) ch.hum.cur = num(i.value, 0, ch.hum.max);
      if (k === 'sp' && ch.armor) { ch.armor.sp = num(i.value, 0, 25); ch.armor.max = Math.max(ch.armor.max, ch.armor.sp); }
      if (k === 'hp' && ch.system === 'dsa') ch.hp.cur = Math.max(-ch.stats.KO, Math.min(ch.hp.max, parseInt(i.value, 10) || 0));
    });
    if (S.campaign.title === '' && ch.name) S.campaign.title = ch.name;
    markDirty();
  }

  function freeRoll(id) {
    if (S.editSheet) return;
    const c = S.campaign; const L = narrLang();
    const ch = viewChar();
    const ref = Rules.resolve(ch, id, L);
    const r = Rules.check(ch, { ref }, L);
    const line = (MP() ? ch.name + ' – ' : '') + (L === 'de' ? 'Freie Probe: ' : 'Free roll: ') + Rules.reportCheck(r, L);
    pushMsg('engine', line, { free: true });
    logRoll(line);
    markDirty();
    const show = () => toast(`${ref.label}: ${r.roll}${r.qs ? ' (QS ' + r.qs + ')' : ''} – ${Rules.levelText(r.level, lang())}`, r.success ? 'ok' : 'bad');
    renderLog(); renderSide();
    if (window.Dice3D && S.settings.ui.dice3d !== false) window.Dice3D.roll(window.Dice3D.fromResult(r)).then(show); else show();
  }

  async function sessionEnd() {
    const sysQ = isF(S.campaign.system) ? 'sheet.sessionEndQ.' + S.campaign.system : 'sheet.sessionEndQ';
    if (!(await confirmBox(t(sysQ), t('sheet.sessionEndGo')))) return;
    const c = S.campaign; const L = narrLang();
    const me = myChar();
    const r = Rules.improve(me);
    const ups = r.skills.filter(x => x.gain > 0).map(x => x.id === 'fate' ? `${L === 'de' ? 'Schicksalspunkte' : 'Fate points'} ${x.from}→${x.to}` : x.id === 'level' ? `${L === 'de' ? 'Stufe' : 'Level'} ${x.from}→${x.to} (+${x.hp} HP)` : `${Rules.skillLabel(c.system, x.id, L)} ${x.from}→${x.to}`);
    let line = (MP() ? me.name + ' – ' : '') + (L === 'de' ? 'Sitzungsende – Entwicklung: ' : 'End of session – improvement: ') + (ups.length ? ups.join(', ') : (L === 'de' ? 'keine Steigerung' : 'no improvement'));
    if (r.sanGain) line += L === 'de' ? `; Stabilität +${r.sanGain.amount}` : `; SAN +${r.sanGain.amount}`;
    if (r.luckGain) line += L === 'de' ? `; Glück ${r.luckGain.gain ? `+${r.luckGain.gain} → ${r.luckGain.after}` : 'unverändert'} (W100 ${r.luckGain.roll})` : `; Luck ${r.luckGain.gain ? `+${r.luckGain.gain} → ${r.luckGain.after}` : 'unchanged'} (d100 ${r.luckGain.roll})`;
    pushMsg('engine', line);
    logRoll(line);
    markDirty();
    renderLog(); renderSide();
    toast(line);
  }

  function renderFile(el) {
    const c = S.campaign; const L = lang();
    el.innerHTML = `<div class="casefile">
      <h3>${esc(t('file.scene'))}</h3>
      <p>${esc(c.scene.title || '—')}${c.scene.time ? `<br><span class="muted">${esc(c.scene.time)}</span>` : ''}</p>
      <h3>${esc(t('file.clues'))} <span class="count">${c.clues.length}</span></h3>
      ${c.clues.length ? `<ol class="clues">${c.clues.map((x, i) => `<li><span>${esc(x.text)}</span><button class="icon-btn small" data-unclue="${i}" aria-label="${esc(t('remove'))}">✕</button></li>`).join('')}</ol>` : `<p class="muted small">${esc(t('file.noClues'))}</p>`}
      <form id="clueForm" class="row"><input id="clueIn" maxlength="300" placeholder="${esc(t('file.addClue'))}"><button class="btn ghost small">+</button></form>
      <h3>${esc(t('file.npcs'))} <span class="count">${c.npcs.length}</span></h3>
      ${c.npcs.length ? `<dl class="npcs">${c.npcs.map(n => `<dt>${esc(n.name)}</dt><dd>${esc(n.note || '')}</dd>`).join('')}</dl>` : `<p class="muted small">—</p>`}
      <h3>${esc(t('ooc.wishes'))} <span class="count">${(c.wishes || []).length}</span></h3>
      ${(c.wishes || []).length ? `<ol class="clues wishes">${c.wishes.map((x, i) => `<li><span>${x.name && MP() ? `<b>${esc(x.name)}:</b> ` : ''}${esc(x.text)}</span><button class="icon-btn small" data-unwish="${i}" aria-label="${esc(t('remove'))}">✕</button></li>`).join('')}</ol>` : `<p class="muted small">${esc(t('ooc.noWishes'))}</p>`}
      <h3>${esc(t('mode.head'))}</h3>
      ${modePick(Keeper.modeOf(c), 'campMode', !isOwner())}
      <p class="muted small">${esc(t(isOwner() ? 'mode.switchHint' : 'mode.ownerOnly'))}</p>
      ${isOwner() ? `<p class="row wrap"><button type="button" class="btn ghost small" id="endStory">${esc(t(c.ended ? 'end.reopen' : 'end.mark'))}</button><span class="muted small">${esc(t(c.ended ? 'end.reopenHint' : 'end.markHint'))}</span></p>` : ''}
      ${wikiHtml()}
      <h3>${esc(t('file.chronicle'))}</h3>
      <p class="chronicle">${c.chronicle ? esc(c.chronicle) : `<span class="muted small">${esc(t('file.noChronicle'))}</span>`}</p>
      <h3>${esc(t('file.setup'))}</h3>
      <p class="small">${esc(Rules.system(c.system).name[L])} · ${esc(c.settings.era || '')} · ${esc(c.settings.tone || '')}</p>
      ${c.settings.idea ? `<p class="small muted">${esc(c.settings.idea)}</p>` : ''}
      <div class="secret ${S.showSecret ? 'open' : ''}">
        ${S.showSecret ? `<h3>${esc(t('file.secret'))}</h3><p>${esc(c.secret || '—')}</p>${c.notes.length ? `<h3>${esc(t('file.notes'))}</h3><ul>${c.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}<button class="btn ghost small" id="hideSecret">${esc(t('file.hide'))}</button>`
          : `<button class="btn ghost small" id="showSecret">${esc(t('file.reveal'))}</button><p class="muted small">${esc(t('file.revealHint'))}</p>`}
      </div>
    </div>`;
    $$('[data-unwish]', el).forEach(b => (b.onclick = () => { c.wishes.splice(+b.dataset.unwish, 1); markDirty(); renderFile(el); }));
    $$('[data-unclue]', el).forEach(b => (b.onclick = () => { c.clues.splice(+b.dataset.unclue, 1); markDirty(); renderFile(el); }));
    $('#clueForm').onsubmit = e => { e.preventDefault(); const v = $('#clueIn').value.trim(); if (v) { c.clues.push({ text: v, t: Date.now() }); markDirty(); renderFile(el); } };
    if ($('#showSecret')) $('#showSecret').onclick = async () => { if (await confirmBox(t('file.revealQ'), t('file.revealGo'), true)) { S.showSecret = true; renderFile(el); } };
    if ($('#hideSecret')) $('#hideSecret').onclick = () => { S.showSecret = false; renderFile(el); };
    bindWiki(el);
    if ($('#endStory', el)) $('#endStory', el).onclick = async () => {
      const c = S.campaign;
      if (!c.ended && !(await confirmBox(t('end.confirm'), t('end.mark')))) return;
      c.ended = !c.ended; if (c.ended) pushMsg('mark', t('mode.storyDone'));
      markDirty(); renderLog(); renderScene(); renderSide();
    };
    if (isOwner()) bindModePick(el, 'campMode', m => { setMode(S.campaign, m); markDirty(); renderScene(); toast(t('mode.switched', { mode: t('mode.' + m) }), 'ok'); });
  }

  // ---------------------------------------------------------------- Welt-Wiki im Journal
  const WIKI_ORDER = ['world', 'thread', 'place', 'person', 'faction', 'item', 'lore', 'timeline', 'secret'];
  function wikiHtml() {
    const c = S.campaign;
    const all = (S.wiki || []).filter(p => S.showSecret || !p.secret);
    const q = (S.wikiQ || '').trim().toLowerCase();
    const list = q ? all.filter(p => [p.title, p.summary, p.body].concat(p.tags || []).join(' ').toLowerCase().includes(q)) : all;
    const groups = WIKI_ORDER.map(k => [k, list.filter(p => p.kind === k)]).filter(g => g[1].length);
    const on = worldOn();
    const head = `<h3 class="wiki-h">${esc(t('wiki.head'))} <span class="count">${all.length}</span><span id="wikiBusy" class="wiki-busy" ${S.worldBusy ? '' : 'hidden'}>${esc(t('wiki.busy'))}</span></h3>`;
    const tog = isOwner() ? `<label class="check small wiki-toggle"><input type="checkbox" id="worldAi" ${on ? 'checked' : ''}> ${esc(t('wiki.toggle'))}</label>` : '';
    if (!all.length) return `<div class="wiki">${head}<p class="muted small">${esc(t(on ? 'wiki.empty' : 'wiki.off'))}</p>${tog}</div>`;
    const dirs = S.showSecret && c.world && (c.world.directives || []).length ? `<div class="wiki-dirs"><b>${esc(t('wiki.directives'))}</b><ul>${c.world.directives.map(d => `<li>${esc(d)}</li>`).join('')}</ul>${c.plan ? `<b>${esc(t('wiki.plan'))}</b><p>${esc(c.plan)}</p>` : ''}</div>` : '';
    return `<div class="wiki">${head}
      <input id="wikiQ" class="wiki-q" type="search" placeholder="${esc(t('wiki.search'))}" value="${esc(S.wikiQ || '')}">
      ${groups.map(([k, ps]) => `<div class="wiki-group"><div class="wiki-kind">${esc(t('wiki.k.' + k))}</div>${ps.map(p => `<details class="wiki-page ${p.secret ? 'secret' : ''}" data-slug="${esc(p.slug)}" ${S.wikiOpen === p.slug ? 'open' : ''}><summary><span class="wp-title">${esc(p.title)}</span>${p.summary ? `<span class="wp-sum">${esc(p.summary)}</span>` : ''}</summary><div class="wp-body">${md(p.body || p.summary || '')}${(p.tags || []).length ? `<p class="muted small">${esc(p.tags.join(' · '))}</p>` : ''}</div></details>`).join('')}</div>`).join('') || `<p class="muted small">${esc(t('wiki.none'))}</p>`}
      ${dirs}${tog}</div>`;
  }
  function bindWiki(el) {
    const q = $('#wikiQ', el);
    if (q) q.oninput = () => { S.wikiQ = q.value; const pos = q.selectionStart; renderSide(); const n = $('#wikiQ'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } };
    $$('.wiki-page', el).forEach(d => (d.ontoggle = () => { if (d.open) S.wikiOpen = d.dataset.slug; else if (S.wikiOpen === d.dataset.slug) S.wikiOpen = null; }));
    const tg = $('#worldAi', el);
    if (tg) tg.onchange = () => { S.campaign.settings.worldAi = tg.checked; markDirty(); if (tg.checked && S.campaign.started && !(S.wiki || []).length) worldTick(); renderSide(); };
  }

  function renderDice(el) {
    const c = S.campaign;
    el.innerHTML = `<div class="dicetab">
      <form id="diceForm" class="row"><input id="diceIn" value="${isF(c.system) ? '1d20' : '1d100'}" aria-label="${esc(t('dice.expr'))}" autocapitalize="none" spellcheck="false"><button class="btn primary small">${esc(t('roll.roll'))}</button></form>
      <div class="quick">${(isF(c.system) ? ['1d20', '3d20', '1d12', '1d10', '1d8', '1d6', '2d6', '1d4'] : ['1d100', '1d20', '1d10', '1d8', '1d6', '1d4', '3d6', '2d6+6']).map(x => `<button class="chip" data-q="${x}">${x}</button>`).join('')}</div>
      <p class="muted small">${esc(t('dice.private'))}</p>
      <h3>${esc(t('dice.log'))}</h3>
      <ol class="rolllog" reversed>${c.rollLog.slice().reverse().slice(0, 120).map(r => `<li><time>${esc(new Date(r.t).toLocaleTimeString(lang(), { hour: '2-digit', minute: '2-digit' }))}</time><span>${esc(r.text)}</span></li>`).join('')}</ol>
    </div>`;
    const roll = expr => {
      try {
        const r = Dice.roll(expr); const line = `${t('dice.manual')}: ${Dice.describe(r)}`; logRoll(line); markDirty(); renderDice(el);
        if (window.Dice3D && S.settings.ui.dice3d !== false) window.Dice3D.roll(window.Dice3D.fromExpr(r)).then(() => toast(line)); else toast(line);
      }
      catch (e) { toast(t('dice.bad'), 'bad'); }
    };
    $('#diceForm').onsubmit = e => { e.preventDefault(); roll($('#diceIn').value); };
    $$('[data-q]', el).forEach(b => (b.onclick = () => roll(b.dataset.q)));
  }

  // ---------------------------------------------------------------- Chronik (Zusammenfassung alter Züge)
  let chronicleRunning = false;
  async function maybeChronicle() {
    const c = S.campaign; const id = S.campaignId;
    const live = c.messages.filter(m => !m.summarized && ['player', 'gm', 'engine'].includes(m.role));
    if (live.length < 44 || chronicleRunning) return;
    chronicleRunning = true;
    const chunk = live.slice(0, 26);
    const transcript = chunk.map(m => (m.role === 'player' ? 'PLAYER: ' : m.role === 'engine' ? 'ENGINE: ' : 'GM: ') + m.text).join('\n');
    try {
      const msgs = [{ role: 'system', content: 'You write concise, accurate chronicles of tabletop roleplaying sessions.' }, { role: 'user', content: Keeper.chronicleTask(c, transcript) }];
      const out = await API.chat(msgs, { role: 'story', stream: false, temperature: 0.3, max_tokens: 700, campaignId: S.campaignId });
      const txt = Keeper.stripThink(out).trim();
      if (txt && S.campaignId === id) {
        const cur = S.campaign; // siehe worldTick
        cur.chronicle = txt.slice(0, 4000);
        const ids = new Set(chunk.map(m => m.id));
        cur.messages.forEach(m => { if (ids.has(m.id)) m.summarized = true; });
        markDirty();
      }
    } catch (e) { /* nächster Versuch beim nächsten Zug */ }
    chronicleRunning = false;
  }

  // ---------------------------------------------------------------- Einstellungen
  const PRESETS = [
    ['openai', 'OpenAI', 'https://api.openai.com/v1'],
    ['openrouter', 'OpenRouter', 'https://openrouter.ai/api/v1'],
    ['gemini', 'Google Gemini', 'https://generativelanguage.googleapis.com/v1beta/openai'],
    ['anthropic', 'Anthropic (Claude)', 'https://api.anthropic.com/v1'],
    ['mistral', 'Mistral', 'https://api.mistral.ai/v1'],
    ['groq', 'Groq', 'https://api.groq.com/openai/v1'],
    ['deepseek', 'DeepSeek', 'https://api.deepseek.com/v1'],
    ['ollama', 'Ollama', 'http://host.docker.internal:11434/v1'],
    ['lmstudio', 'LM Studio', 'http://host.docker.internal:1234/v1'],
  ];

  async function openSettings() {
    try { S.settings = await API.getSettings(); } catch (e) { /* alte Werte */ }
    const s = S.settings; const L = s.llm;
    const own = L.mode === 'own';
    const m = modal(t('settings'), `
      <div class="seg" role="tablist" id="setTabs">
        <button data-st="ai" class="on">${esc(t('set.ai'))}</button><button data-st="ui">${esc(t('set.ui'))}</button><button data-st="acc">${esc(t('set.account'))}</button>${S.user.isAdmin ? `<button data-st="admin">${esc(t('set.admin'))}</button>` : ''}
      </div>
      <section data-sp="ai">
        <form id="aiForm">
          <fieldset class="radio-row">
            <label class="radio ${!own ? 'on' : ''}"><input type="radio" name="mode" value="server" ${!own ? 'checked' : ''} ${S.serverLlm && S.serverLlm.available ? '' : 'disabled'}><span><b>${esc(t('set.serverAi'))}</b><small>${esc(S.serverLlm && S.serverLlm.available ? t('set.serverAiOn', { m: S.serverLlm.model || '?' }) : t('set.serverAiOff'))}</small></span></label>
            <label class="radio ${own ? 'on' : ''}"><input type="radio" name="mode" value="own" ${own ? 'checked' : ''}><span><b>${esc(t('set.ownAi'))}</b><small>${esc(t('set.ownAiHint'))}</small></span></label>
          </fieldset>
          <div id="ownBox" class="${own ? '' : 'hidden'}">
            <label>${esc(t('set.preset'))}<select id="preset"><option value="">${esc(t('set.choose'))}</option>${PRESETS.map(p => `<option value="${p[2]}">${esc(p[1])}</option>`).join('')}</select></label>
            <label>${esc(t('set.baseUrl'))}<input id="baseUrl" value="${esc(L.baseUrl)}" placeholder="https://…/v1" autocapitalize="none" spellcheck="false" inputmode="url"></label>
            <label>${esc(t('set.apiKey'))}<input id="apiKey" type="password" autocomplete="off" placeholder="${esc(L.hasKey ? t('set.keySaved') : t('set.keyNone'))}"></label>
            ${L.hasKey ? `<label class="check"><input type="checkbox" id="clearKey"> ${esc(t('set.clearKey'))}</label>` : ''}
            <label>${esc(t('set.headers'))}<input id="headers" value="${esc(Object.keys(L.extraHeaders || {}).length ? JSON.stringify(L.extraHeaders) : '')}" placeholder='{"HTTP-Referer":"https://…"}' spellcheck="false"></label>
          </div>
          <label>${esc(t('set.model'))}<div class="row"><input id="model" value="${esc(L.model)}" list="modelList" placeholder="${esc(!own && S.serverLlm ? S.serverLlm.model || '' : 'gpt-4o, gemini-2.5-flash, …')}" autocapitalize="none" spellcheck="false"><button type="button" class="btn ghost small" id="loadModels">${esc(t('set.loadModels'))}</button></div><datalist id="modelList"></datalist></label>
          <p class="muted small" id="modelHint">${esc(!own ? t('set.modelServerHint') : '')}</p>
          <details class="roles-box" ${Object.keys(L.roles || {}).length ? 'open' : ''}><summary>${esc(t('roles.head'))}</summary>
            <p class="muted small">${esc(t('roles.lead'))}</p>
            ${rolesFields('r', L.roles || {}, role => (role === 'speech' ? (!own && (S.serverLlm && S.serverLlm.roles || {}).speech) || t('roles.auto') : own ? L.model : ((S.serverLlm && S.serverLlm.roles || {})[role] || L.model || (S.serverLlm && S.serverLlm.model) || '')), 'modelList')}
          </details>
          <div class="grid3">
            <label>${esc(t('set.temp'))}<input id="temp" type="number" min="0" max="2" step="0.05" value="${L.temperature}"></label>
            <label>${esc(t('set.maxTokens'))}<input id="maxTok" type="number" min="100" max="16000" step="50" value="${L.maxTokens || ''}" placeholder="${esc(t('set.maxTokensDefault', { n: own ? 4000 : ((S.serverLlm && S.serverLlm.maxTokens) || 4000) }))}"></label>
            <label class="check"><input type="checkbox" id="stream" ${L.stream ? 'checked' : ''}> ${esc(t('set.stream'))}</label>
          </div>
          <label>${esc(t('set.reasoning'))}<select id="reasoning">${['', 'none', 'low', 'medium', 'high'].map(v => `<option value="${v}" ${(L.reasoning || '') === v ? 'selected' : ''}>${esc(t('set.reasoning.' + (v || 'default')))}</option>`).join('')}</select></label>
          <p class="muted small">${esc(t('set.reasoningHint'))}</p>
          ${S.user.isAdmin ? `<div class="srv-reason"><label>${esc(t('admin.reasoning'))} ${esc(t('admin.onlyAdmin'))}<select id="srvReasoning">${['', 'none', 'low', 'medium', 'high'].map(v => `<option value="${v}" ${((S.serverLlm && S.serverLlm.reasoning) || '') === v ? 'selected' : ''}>${esc(t('set.reasoning.' + (v || 'model')))}</option>`).join('')}</select></label>
          <p class="muted small">${esc(t('admin.reasoningHint'))}</p>
          <label>${esc(t('admin.maxTokens'))} ${esc(t('admin.onlyAdmin'))}<input id="srvMaxTok" type="number" min="100" max="16000" step="50" value="${(S.serverLlm && S.serverLlm.maxTokens) || 4000}"></label>
          <p class="muted small">${esc(t('admin.maxTokensHint'))}</p></div>` : ''}
          <p class="hint">${esc(t('set.keyInfo'))}</p>
          <div class="row end"><button class="btn primary">${esc(t('save'))}</button></div>
        </form>
      </section>
      <section data-sp="ui" class="hidden">
        <form id="uiForm">
          <div class="grid2">
            <label>${esc(t('set.uiLang'))}<select id="uiLang"><option value="de">Deutsch</option><option value="en">English</option></select></label>
            <label>${esc(t('set.narrLang'))}<select id="narrLang"><option value="de">Deutsch</option><option value="en">English</option></select></label>
          </div>
          <label>${esc(t('set.fontSize'))} <input id="fontSize" type="range" min="14" max="22" value="${s.ui.fontSize || 17}"></label>
          <label class="check"><input type="checkbox" id="autoRoll" ${s.ui.autoRoll ? 'checked' : ''}> ${esc(t('set.autoRoll'))}</label>
          <label class="check"><input type="checkbox" id="dice3d" ${s.ui.dice3d !== false ? 'checked' : ''}> ${esc(t('set.dice3d'))}</label>
          <label class="check"><input type="checkbox" id="wording" ${passFlags().wording ? 'checked' : ''}> ${esc(t('set.wording'))}</label>
          <p class="hint">${esc(t('set.wordingHint'))}</p>
          <label class="narrate-pick">${esc(t('set.narrate'))}<select id="narrate"><option value="write" ${narrateOf(s.ui) === 'write' ? 'selected' : ''}>${esc(t('set.narrate.write'))}</option><option value="rewrite" ${narrateOf(s.ui) === 'rewrite' ? 'selected' : ''}>${esc(t('set.narrate.rewrite'))}</option></select></label>
          <p class="hint">${esc(t('set.narrateHint'))}</p>
          <label class="check"><input type="checkbox" id="proofread" ${passFlags().proof ? 'checked' : ''}> ${esc(t('set.proofread'))}</label>
          <p class="hint">${esc(t('set.proofreadHint'))}</p>
          <div class="row end"><button class="btn primary">${esc(t('save'))}</button></div>
        </form>
      </section>
      <section data-sp="acc" class="hidden">
        <p>${esc(t('set.loggedIn', { u: S.user.username }))}</p>
        <div class="row wrap"><button class="btn ghost" id="logoutBtn">${esc(t('set.logout'))}</button><button class="btn ghost" id="logoutAllBtn">${esc(t('set.logoutAll'))}</button></div>
        <h3>${esc(t('set.changePw'))}</h3>
        <form id="pwForm"><input type="text" name="username" value="${esc(S.user.username)}" autocomplete="username" hidden>
          <label>${esc(t('set.curPw'))}<input id="pwCur" type="password" autocomplete="current-password" required></label>
          <label>${esc(t('set.newPw'))}<input id="pwNew" type="password" autocomplete="new-password" minlength="8" required></label>
          <div class="row end"><button class="btn primary">${esc(t('save'))}</button></div></form>
        <details class="danger-zone"><summary>${esc(t('set.deleteAcc'))}</summary>
          <form id="delForm"><p class="small">${esc(t('set.deleteAccHint'))}</p><label>${esc(t('auth.password'))}<input id="delPw" type="password" autocomplete="current-password" required></label><div class="row end"><button class="btn danger">${esc(t('set.deleteAccGo'))}</button></div></form>
        </details>
      </section>
      ${S.user.isAdmin ? `<section data-sp="admin" class="hidden"><div id="adminBox"><p class="muted">${esc(t('loading'))}</p></div></section>` : ''}
      <p class="version-line muted small" id="versionLine">Splitterwelten ${esc((S.config && S.config.version) || '')}</p>
    `, { wide: true });
    API.version().then(v => {
      const el = $('#versionLine', m); if (!el) return;
      el.innerHTML = `Splitterwelten <b>${esc(v.version)}</b>` + (v.updateAvailable
        ? ` · <a href="https://github.com/${esc(v.repo)}/releases/latest" target="_blank" rel="noopener">${esc(t('set.updateAvail', { v: v.latest }))}</a>`
        : v.latest ? ` · ${esc(t('set.upToDate'))}` : '');
    }).catch(() => {});

    $('#uiLang', m).value = s.ui.lang; $('#narrLang', m).value = s.ui.narrLang;
    $$('[data-st]', m).forEach(b => (b.onclick = () => {
      $$('[data-st]', m).forEach(x => x.classList.toggle('on', x === b));
      $$('[data-sp]', m).forEach(x => x.classList.toggle('hidden', x.dataset.sp !== b.dataset.st));
      if (b.dataset.st === 'admin') renderAdmin();
    }));
    $$('input[name=mode]', m).forEach(r => (r.onchange = () => {
      const o = r.value === 'own' && r.checked;
      $('#ownBox', m).classList.toggle('hidden', !o);
      $$('.radio', m).forEach(x => x.classList.toggle('on', x.querySelector('input').checked));
      $('#modelHint', m).textContent = o ? '' : t('set.modelServerHint');
    }));
    $('#preset', m).onchange = e => { if (e.target.value) $('#baseUrl', m).value = e.target.value; };
    const collectAi = () => {
      let headers = {};
      const h = $('#headers', m).value.trim();
      if (h) { try { headers = JSON.parse(h); } catch (e) { throw new Error('bad_headers'); } }
      return {
        mode: $('input[name=mode]:checked', m).value,
        baseUrl: $('#baseUrl', m).value.trim(), apiKey: $('#apiKey', m).value, clearKey: $('#clearKey', m) ? $('#clearKey', m).checked : false,
        extraHeaders: headers, model: $('#model', m).value.trim(), roles: rolesValue('r', m),
        temperature: +$('#temp', m).value, maxTokens: +$('#maxTok', m).value || 0, stream: $('#stream', m).checked, reasoning: $('#reasoning', m).value,
      };
    };
    $('#loadModels', m).onclick = async () => {
      const btn = $('#loadModels', m); btn.disabled = true;
      try {
        await API.saveSettings({ llm: collectAi() });
        $('#apiKey', m).value = '';
        const { models } = await API.models();
        $('#modelList', m).innerHTML = models.map(x => `<option value="${esc(x)}">`).join('');
        toast(t('set.modelsLoaded', { n: models.length }));
        $('#model', m).focus();
      } catch (e) { toast(errText(e), 'bad'); }
      btn.disabled = false;
    };
    $('#aiForm', m).onsubmit = async e => {
      e.preventDefault();
      try {
        await API.saveSettings(Object.assign({ llm: collectAi() }, $('#srvReasoning', m) ? { server: { reasoning: $('#srvReasoning', m).value, maxTokens: +$('#srvMaxTok', m).value || 0 } } : {}));
        S.settings = await API.getSettings();
        if (S.user.isAdmin) { const me = await API.me(); S.serverLlm = me.serverLlm; }
        toast(t('saved')); closeModal(); if (S.view === 'home') showHome();
      } catch (err) { toast(errText(err), 'bad'); }
    };
    $('#uiForm', m).onsubmit = async e => {
      e.preventDefault();
      const ui = { lang: $('#uiLang', m).value, narrLang: $('#narrLang', m).value, fontSize: +$('#fontSize', m).value, autoRoll: $('#autoRoll', m).checked, dice3d: $('#dice3d', m).checked, proofread: $('#proofread', m).checked, wording: $('#wording', m).checked, narrate: $('#narrate', m).value };
      try {
        await API.saveSettings({ ui });
        Object.assign(S.settings.ui, ui); syncPasses();
        if (S.campaign && S.campaign.settings.narrLang !== ui.narrLang && S.campaign.messages.length) {
          if (await confirmBox(t('set.narrChangeQ'), t('ok'))) { S.campaign.settings.narrLang = ui.narrLang; markDirty(); }
        }
        if (S.view === 'new' && window._keepNew) window._keepNew();
        applyUi(); closeModal(); render(); if (S.view === 'home') showHome();
      } catch (err) { toast(errText(err), 'bad'); }
    };
    $('#logoutBtn', m).onclick = async () => { if (window.Sound) window.Sound.stop(); disconnectLive(); await flushSave(); await API.logout().catch(() => {}); location.hash = ''; location.reload(); };
    $('#logoutAllBtn', m).onclick = async () => { try { await API.logoutAll(); toast(t('set.loggedOutOthers')); } catch (e) { toast(errText(e), 'bad'); } };
    $('#pwForm', m).onsubmit = async e => {
      e.preventDefault();
      try { await API.changePassword($('#pwCur', m).value, $('#pwNew', m).value); toast(t('set.pwChanged')); closeModal(); } catch (err) { toast(errText(err), 'bad'); }
    };
    $('#delForm', m).onsubmit = async e => {
      e.preventDefault();
      const pw = $('#delPw', m).value; // die Rückfrage ersetzt dieses Fenster
      if (!(await confirmBox(t('set.deleteAccQ'), t('set.deleteAccGo'), true))) return;
      try { await API.deleteAccount(pw); location.reload(); } catch (err) { toast(errText(err), 'bad'); }
    };
  }

  /** Eingabefelder für die Modelle der KI-Rollen (leer = Hauptmodell, bei der Spracheingabe automatisch) */
  const ROLE_IDS = ['logic', 'story', 'wording', 'proof', 'speech'];
  function rolesFields(prefix, vals, ph, list) {
    return '<div class="roles-grid">' + ROLE_IDS.map(r => `<label><span class="role-name">${esc(t('roles.' + r))}</span><small class="muted">${esc(t('roles.' + r + 'Desc'))}</small>
      <input id="${prefix}Role-${r}" value="${esc(vals[r] || '')}" list="${list}" placeholder="${esc(ph(r) || t('roles.main'))}" autocapitalize="none" spellcheck="false"></label>`).join('') + '</div>';
  }
  function rolesValue(prefix, root) {
    const o = {}; ROLE_IDS.forEach(r => { const el = $(`#${prefix}Role-${r}`, root); if (el && el.value.trim()) o[r] = el.value.trim(); }); return o;
  }
  async function renderAdmin() {
    const box = $('#adminBox'); if (!box) return;
    try {
      const [{ users, registration }, st] = await Promise.all([API.adminUsers(), API.getSettings()]);
      const srv = st.server || {};
      box.innerHTML = `
        <h3>${esc(t('admin.serverAi'))}</h3>
        <p class="hint">${esc(t('admin.serverAiHint'))}</p>
        <form id="srvForm">
          <label>${esc(t('set.preset'))}<select id="sPreset"><option value="">${esc(t('set.choose'))}</option>${PRESETS.map(p => `<option value="${p[2]}">${esc(p[1])}</option>`).join('')}</select></label>
          <label>${esc(t('set.baseUrl'))}<input id="sBase" value="${esc(srv.baseUrl || '')}" autocapitalize="none" spellcheck="false"></label>
          <label>${esc(t('set.apiKey'))}<input id="sKey" type="password" autocomplete="off" placeholder="${esc(srv.hasKey ? t('set.keySaved') : t('set.keyNone'))}"></label>
          <label>${esc(t('set.model'))}<input id="sModel" value="${esc(srv.model || '')}" list="sModelList" autocapitalize="none" spellcheck="false"></label><datalist id="sModelList"></datalist>
          <label>${esc(t('admin.reasoning'))}<select id="sReasoning">${['', 'none', 'low', 'medium', 'high'].map(v => `<option value="${v}" ${(srv.reasoning || '') === v ? 'selected' : ''}>${esc(t('set.reasoning.' + (v || 'model')))}</option>`).join('')}</select></label>
          <p class="muted small">${esc(t('admin.reasoningHint'))}</p>
          <label>${esc(t('admin.maxTokens'))}<input id="sMaxTok" type="number" min="100" max="16000" step="50" value="${srv.maxTokens || 4000}"></label>
          <p class="muted small">${esc(t('admin.maxTokensHint'))}</p>
          <details class="roles-box" ${Object.keys(srv.roles || {}).length ? 'open' : ''}><summary>${esc(t('roles.head'))}</summary>
            <p class="muted small">${esc(t('roles.leadServer'))}</p>
            ${rolesFields('s', srv.roles || {}, role => (srv.envRoles || {})[role] || (role === 'speech' ? t('roles.auto') : srv.model || ''), 'sModelList')}
          </details>
          <label class="check"><input type="checkbox" id="sShared" ${srv.shared ? 'checked' : ''}> ${esc(t('admin.shared'))}</label>
          ${srv.fromEnv ? `<p class="muted small">${esc(t('admin.fromEnv'))}</p>` : ''}
          <div class="row end"><button class="btn primary">${esc(t('save'))}</button></div>
        </form>
        <h3>${esc(t('admin.sound'))}</h3>
        <form id="sndKeyForm">
          <label>${esc(t('admin.ytKey'))}<input id="ytKey" type="password" autocomplete="off" placeholder="${esc(st.sound && st.sound.youtube ? t('set.keySaved') : t('set.keyNone'))}"></label>
          <p class="hint">${esc(t('admin.ytKeyHint'))}</p>
          ${st.sound && st.sound.youtube && !st.sound.youtubeKeyFromEnv ? `<label class="check"><input type="checkbox" id="ytClear"> ${esc(t('set.clearKey'))}</label>` : ''}
          <div class="row end"><button class="btn primary">${esc(t('save'))}</button></div>
        </form>
        <h3>${esc(t('admin.users'))} <span class="count">${users.length}</span></h3>
        <p class="muted small">${esc(t('admin.registration'))}: <b>${esc(registration)}</b> · ${esc(t('admin.regHint'))}</p>
        <table class="users stack"><thead><tr><th>${esc(t('auth.username'))}</th><th>${esc(t('admin.campaigns'))}</th><th>${esc(t('admin.lastLogin'))}</th><th></th></tr></thead><tbody>
        ${users.map(u => `<tr><td>${esc(u.username)}${u.isAdmin ? ' <span class="chip">Admin</span>' : ''}</td><td>${u.campaigns}</td><td>${u.lastLogin ? esc(new Date(u.lastLogin).toLocaleString(lang(), { dateStyle: 'short', timeStyle: 'short' })) : '—'}</td>
          <td class="actions">${u.id !== S.user.id ? `<button class="btn ghost small" data-reset="${u.id}">${esc(t('admin.resetPw'))}</button><button class="btn danger small" data-deluser="${u.id}" data-name="${esc(u.username)}">${esc(t('delete'))}</button>` : ''}</td></tr>`).join('')}
        </tbody></table>`;
      $('#sPreset').onchange = e => { if (e.target.value) $('#sBase').value = e.target.value; };
      if (S.settings.llm.mode !== 'own') API.models().then(r => { const dl = $('#sModelList'); if (dl) dl.innerHTML = (r.models || []).map(x => `<option value="${esc(x)}">`).join(''); }).catch(() => {});
      $('#sndKeyForm').onsubmit = async e => {
        e.preventDefault();
        try {
          await API.saveSettings({ sound: { youtubeKey: $('#ytKey').value, clearYoutubeKey: $('#ytClear') ? $('#ytClear').checked : false } });
          S.settings = await API.getSettings(); if (window.Sound) window.Sound.configure(S.settings.sound || {});
          toast(t('saved')); renderAdmin();
        } catch (err) { toast(errText(err), 'bad'); }
      };
      $('#srvForm').onsubmit = async e => {
        e.preventDefault();
        try {
          await API.saveSettings({ server: { baseUrl: $('#sBase').value.trim(), apiKey: $('#sKey').value, model: $('#sModel').value.trim(), roles: rolesValue('s', box), reasoning: $('#sReasoning').value, maxTokens: +$('#sMaxTok').value || 0, shared: $('#sShared').checked } });
          const me = await API.me(); S.serverLlm = me.serverLlm;
          // dieselben Felder im Reiter „KI“ nachziehen, sonst überschreibt dessen Speichern den neuen Wert
          if ($('#srvReasoning')) { $('#srvReasoning').value = S.serverLlm.reasoning || ''; $('#srvMaxTok').value = S.serverLlm.maxTokens || 4000; }
          toast(t('saved')); renderAdmin();
        } catch (err) { toast(errText(err), 'bad'); }
      };
      $$('[data-deluser]', box).forEach(b => (b.onclick = async () => {
        if (!(await confirmBox(t('admin.delUserQ', { u: b.dataset.name }), t('delete'), true))) return openSettings();
        try { await API.adminDeleteUser(b.dataset.deluser); toast(t('saved')); } catch (e) { toast(errText(e), 'bad'); }
        openSettings();
      }));
      $$('[data-reset]', box).forEach(b => (b.onclick = async () => {
        const pw = Array.from(crypto.getRandomValues(new Uint8Array(9))).map(x => 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]).join('');
        try {
          await API.adminResetPassword(b.dataset.reset, pw);
          modal(t('admin.resetPw'), `<p>${esc(t('admin.newPw'))}</p><p class="pw-show"><code>${esc(pw)}</code></p><div class="row end"><button class="btn primary" data-close>${esc(t('ok'))}</button></div>`);
        } catch (e) { toast(errText(e), 'bad'); }
      }));
    } catch (e) { box.innerHTML = `<p class="form-err">${esc(errText(e))}</p>`; }
  }

  // ---------------------------------------------------------------- Symbole & Grafiken
  const ICON_GEAR = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
  const ICON_DIE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" class="ic"><path d="M12 2 21 7v10l-9 5-9-5V7z"/><path d="M12 22V12M21 7l-9 5-9-5"/><circle cx="12" cy="7" r="1" fill="currentColor"/><circle cx="7.5" cy="14" r="1" fill="currentColor"/><circle cx="16.5" cy="14" r="1" fill="currentColor"/></svg>';
  const ICON_BOOK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z"/></svg>';
  const ICON_USER = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>';
  const ICON_FOLDER = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M8 12h8M8 15h5"/></svg>';
  const ICON_USERS = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" class="ic"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.3-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.8"/><path d="M16.5 14.6c2.6.1 4.4 1.8 5 4.9"/></svg>';
  const ICON_SPARK = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><path d="M19 3v4M17 5h4"/></svg>';
  const ICON_CHAT = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/></svg>';
  const ICON_MIC = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>';
  const ICON_NOTE = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>';
  const ICON_TRASH = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>';
  const ICON_DOWN = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/></svg>';
  // ---------------------------------------------------------------- los
  const stored = localStorage.getItem('sw_lang');
  if (stored) S.settings = { ui: { lang: stored }, llm: {} };
  boot();
})();
