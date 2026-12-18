/* Splitterwelten – Musik, Ambience und Geräusche
 * Quellen: Internet Archive (frei, ohne Schlüssel, Suche über den eigenen Server) und YouTube
 * (Link einfügen oder – mit API-Schlüssel des Admins – direkt suchen; Wiedergabe über youtube-nocookie).
 * Der Player lebt außerhalb der Seitenansichten und spielt beim Wechseln der Tabs weiter.
 */
(function (root) {
  'use strict';
  const { I18N } = root;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------------------------------------------------------------- Voreinstellungen
  // [Schlüssel, englische Suchanfrage für das Archiv] – englische Begriffe liefern dort die besten Treffer
  const GENRES = {
    horror: [['g.darkambient', 'dark ambient'], ['g.horror', 'horror ambience'], ['g.suspense', 'suspense music'], ['g.jazz20', '1920s jazz'], ['g.noir', 'film noir music'], ['g.ritual', 'ritual chant'], ['g.storm', 'thunderstorm'], ['g.rain', 'rain ambience']],
    fantasy: [['g.medieval', 'medieval music'], ['g.celtic', 'celtic music'], ['g.tavern', 'tavern music'], ['g.fantasy', 'fantasy ambient'], ['g.battle', 'epic battle music'], ['g.forest', 'forest ambience'], ['g.dungeon', 'cave ambience'], ['g.rain', 'rain ambience']],
  };
  GENRES.scifi = [['g.synthwave', 'synthwave'], ['g.darksynth', 'dark synth'], ['g.cyber', 'cyberpunk ambient'], ['g.raincity', 'rain city night ambience'], ['g.noirjazz', 'noir jazz saxophone'], ['g.drone', 'dark ambient drone'], ['g.electronic', 'electronic ambient'], ['g.rain', 'rain ambience']];
  const SFX = {
    horror: [['s.thunder', 'thunder'], ['s.door', 'door creak'], ['s.steps', 'footsteps'], ['s.scream', 'scream'], ['s.heart', 'heartbeat'], ['s.bell', 'church bell'], ['s.gun', 'gunshot'], ['s.phone', 'old telephone ring']],
    fantasy: [['s.thunder', 'thunder'], ['s.door', 'door creak'], ['s.sword', 'sword clash'], ['s.wolf', 'wolf howl'], ['s.fire', 'fire crackling'], ['s.magic', 'magic spell'], ['s.horse', 'horse gallop'], ['s.crowd', 'crowd medieval']],
  };
  SFX.scifi = [['s.rain', 'rain on window'], ['s.siren', 'police siren'], ['s.hover', 'futuristic vehicle flyby'], ['s.hum', 'electrical hum'], ['s.gun', 'laser gun'], ['s.crowd', 'city crowd'], ['s.steps', 'footsteps'], ['s.heart', 'heartbeat']];
  const MOODS = {
    eerie: 'dark ambient drone', tension: 'suspense music', calm: 'calm ambient', rain: 'rain ambience', night: 'night ambience crickets',
    town: 'city ambience', nature: 'forest ambience', forest: 'forest ambience birds', underground: 'cave dripping ambience', dungeon: 'dungeon ambience',
    combat: 'battle music', battle: 'epic battle music', ritual: 'ritual chant dark', tavern: 'tavern medieval music', mystery: 'mystery ambient',
  };
  const FANTASY_MOOD_OVERRIDE = { town: 'medieval town ambience', calm: 'medieval lute music', night: 'night forest ambience' };
  const SCIFI_MOOD_OVERRIDE = { town: 'cyberpunk city ambience', calm: 'ambient synth', night: 'rain city night ambience', tension: 'dark synth', eerie: 'dark ambient drone', combat: 'darksynth', battle: 'darksynth', mystery: 'noir jazz' };

  const TXT = {
    de: {
      title: 'Musik & Geräusche', show: 'Musikplayer zeigen', now: 'Läuft gerade', nothing: 'Nichts ausgewählt', play: 'Abspielen', pause: 'Pause', stop: 'Stopp', next: 'Nächster Titel',
      vol: 'Lautstärke', sfxVol: 'Geräusche', loop: 'Wiederholen', auto: 'Stimmung automatisch an die Szene anpassen',
      autoHint: 'Wechselt die Musik, wenn die KI einen neuen Schauplatz mit Stimmung meldet. Funktioniert, nachdem du einmal selbst etwas abgespielt hast.',
      archive: 'Internet Archive', youtube: 'YouTube', search: 'Suchen …', go: 'Suchen', genres: 'Musik nach Genre', sfx: 'Geräusche', results: 'Ergebnisse',
      tracks: 'Titel', noResults: 'Nichts gefunden.', loading: 'Lädt …', fav: 'Merken', unfav: 'Entfernen', favs: 'Gemerkt',
      ytPaste: 'YouTube-Link einfügen', ytPlay: 'Abspielen', ytSearchWeb: 'Auf YouTube suchen', ytNoKey: 'Für die Suche direkt in der App braucht der Admin einen YouTube-API-Schlüssel (Einstellungen → Server). Ohne Schlüssel: Video oder Playlist auf YouTube suchen und den Link hier einfügen.',
      ytBadLink: 'Das ist kein gültiger YouTube-Link.', license: 'Lizenz', srcHint: 'Musik und Geräusche aus dem Internet Archive. Achte bei Aufnahmen ohne Lizenzangabe auf die Rechte, wenn du öffentlich streamst.',
      err: 'Die Suche ist gerade nicht erreichbar.', blocked: 'Der Browser hat die automatische Wiedergabe blockiert. Tippe auf Abspielen.',
      'g.darkambient': 'Dark Ambient', 'g.horror': 'Horror-Atmosphäre', 'g.suspense': 'Spannung', 'g.jazz20': '1920er Jazz', 'g.noir': 'Film noir', 'g.ritual': 'Ritualgesang', 'g.storm': 'Gewitter', 'g.rain': 'Regen',
      'g.medieval': 'Mittelalter', 'g.celtic': 'Keltisch', 'g.tavern': 'Taverne', 'g.fantasy': 'Fantasy-Ambient', 'g.battle': 'Schlacht', 'g.forest': 'Wald', 'g.dungeon': 'Höhle & Verlies',
      's.thunder': 'Donner', 's.door': 'Knarrende Tür', 's.steps': 'Schritte', 's.scream': 'Schrei', 's.heart': 'Herzschlag', 's.bell': 'Kirchenglocke', 's.gun': 'Schuss', 's.phone': 'Altes Telefon',
      'g.synthwave': 'Synthwave', 'g.darksynth': 'Dark Synth', 'g.cyber': 'Cyberpunk-Ambient', 'g.raincity': 'Regen in der Stadt', 'g.noirjazz': 'Noir-Jazz', 'g.drone': 'Drone', 'g.electronic': 'Elektronisch',
      's.rain': 'Regen am Fenster', 's.siren': 'Sirene', 's.hover': 'Schwebewagen', 's.hum': 'Neonbrummen',
      's.sword': 'Schwertklirren', 's.wolf': 'Wolfsgeheul', 's.fire': 'Lagerfeuer', 's.magic': 'Zauber', 's.horse': 'Pferdegalopp', 's.crowd': 'Menschenmenge',
    },
    en: {
      show: 'Show music player', title: 'Music & sounds', now: 'Now playing', nothing: 'Nothing selected', play: 'Play', pause: 'Pause', stop: 'Stop', next: 'Next track',
      vol: 'Volume', sfxVol: 'Sounds', loop: 'Repeat', auto: 'Match the mood to the scene automatically',
      autoHint: 'Changes the music when the AI reports a new location with a mood. Works after you have started playback once yourself.',
      archive: 'Internet Archive', youtube: 'YouTube', search: 'Search …', go: 'Search', genres: 'Music by genre', sfx: 'Sound effects', results: 'Results',
      tracks: 'Tracks', noResults: 'Nothing found.', loading: 'Loading …', fav: 'Save', unfav: 'Remove', favs: 'Saved',
      ytPaste: 'Paste a YouTube link', ytPlay: 'Play', ytSearchWeb: 'Search on YouTube', ytNoKey: 'To search inside the app the admin needs a YouTube API key (Settings → Server). Without a key: find a video or playlist on YouTube and paste the link here.',
      ytBadLink: 'That is not a valid YouTube link.', license: 'Licence', srcHint: 'Music and sounds from the Internet Archive. Check the rights of recordings without a licence before streaming publicly.',
      err: 'Search is not reachable right now.', blocked: 'The browser blocked autoplay. Tap play.',
      'g.darkambient': 'Dark ambient', 'g.horror': 'Horror atmosphere', 'g.suspense': 'Suspense', 'g.jazz20': '1920s jazz', 'g.noir': 'Film noir', 'g.ritual': 'Ritual chant', 'g.storm': 'Thunderstorm', 'g.rain': 'Rain',
      'g.medieval': 'Medieval', 'g.celtic': 'Celtic', 'g.tavern': 'Tavern', 'g.fantasy': 'Fantasy ambient', 'g.battle': 'Battle', 'g.forest': 'Forest', 'g.dungeon': 'Cave & dungeon',
      's.thunder': 'Thunder', 's.door': 'Creaking door', 's.steps': 'Footsteps', 's.scream': 'Scream', 's.heart': 'Heartbeat', 's.bell': 'Church bell', 's.gun': 'Gunshot', 's.phone': 'Old telephone',
      'g.synthwave': 'Synthwave', 'g.darksynth': 'Dark synth', 'g.cyber': 'Cyberpunk ambient', 'g.raincity': 'Rain in the city', 'g.noirjazz': 'Noir jazz', 'g.drone': 'Drone', 'g.electronic': 'Electronic',
      's.rain': 'Rain on glass', 's.siren': 'Siren', 's.hover': 'Hover car', 's.hum': 'Neon hum',
      's.sword': 'Sword clash', 's.wolf': 'Wolf howl', 's.fire': 'Campfire', 's.magic': 'Spell', 's.horse': 'Horse gallop', 's.crowd': 'Crowd',
    },
  };

  // ---------------------------------------------------------------- Zustand
  const store = JSON.parse(localStorage.getItem('sw_sound') || '{}');
  const st = Object.assign({ vol: 0.5, sfxVol: 0.8, loop: true, auto: true, src: 'archive', favs: [] }, store);
  const save = () => localStorage.setItem('sw_sound', JSON.stringify({ vol: st.vol, sfxVol: st.sfxVol, loop: st.loop, auto: st.auto, src: st.src, favs: st.favs.slice(0, 40) }));

  const music = new Audio(); music.preload = 'none'; music.volume = st.vol;
  const sfx = new Audio(); sfx.preload = 'none'; sfx.volume = st.sfxVol;
  let current = null;          // { kind:'archive'|'youtube', title, url | ytId | ytList, item, files, index }
  let userStarted = false;     // Autoplay ist erst nach einer Nutzeraktion erlaubt
  let lastMood = '';
  let ctx = { lang: 'de', system: 'coc' };
  let view = { el: null, results: null, query: '', opened: null, files: null, error: '', busy: false, ytNote: '' };
  let serverHasYoutube = false;

  const L = () => (ctx.lang === 'en' ? 'en' : 'de');
  const T = k => (TXT[L()][k] || TXT.de[k] || k);
  const flavour = () => (ctx.system === 'dsa' || ctx.system === 'dnd' ? 'fantasy' : ctx.system === 'br' || ctx.system === 'cp' ? 'scifi' : 'horror');

  async function api(path) {
    const r = await fetch(path, { credentials: 'same-origin', headers: { 'X-Splitterwelten': '1' } });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || 'http_' + r.status); e.data = j; throw e; }
    return j;
  }

  // ---------------------------------------------------------------- Mini-Player (immer sichtbar, solange etwas läuft)
  function bar() {
    let b = $('#sndbar');
    if (!b) {
      b = document.createElement('div'); b.id = 'sndbar'; b.className = 'sndbar'; b.hidden = true;
      b.innerHTML = `<div class="sb-yt" id="sbYt"></div><div class="sb-row"><button class="sb-btn" id="sbToggle"></button><span class="sb-title" id="sbTitle"></span><button class="sb-btn" id="sbStop" aria-label="Stop">■</button></div>`;
      document.body.appendChild(b);
      $('#sbToggle', b).onclick = () => toggle();
      $('#sbStop', b).onclick = () => stop();
      // Solange die Maus auf dem Player liegt, bleibt er sichtbar
      b.addEventListener('mouseenter', () => clearTimeout(tuckTimer));
      b.addEventListener('mouseleave', () => tuckLater());
      // Kleines Symbol oben links: holt den weggeschobenen Player zurück (Maus darüber oder antippen)
      const pk = document.createElement('button');
      pk.id = 'sndPeek'; pk.className = 'snd-peek'; pk.type = 'button'; pk.hidden = true; pk.textContent = '♪';
      pk.setAttribute('aria-label', T('show'));
      const peek = e => { if (e) e.preventDefault(); showBar(); };
      pk.addEventListener('mouseenter', () => showBar());
      pk.addEventListener('click', peek);
      pk.addEventListener('touchstart', peek, { passive: false });
      document.body.appendChild(pk);
    }
    return b;
  }
  function tuckLater() { clearTimeout(tuckTimer); tuckTimer = setTimeout(() => { const b = $('#sndbar'); if (b && !b.matches(':hover')) { b.classList.add('tucked'); peekState(); } }, 5000); }
  function showBar() { const b = $('#sndbar'); if (!b || !current) return; b.classList.remove('tucked'); peekState(); tuckLater(); }
  function peekState() { const b = $('#sndbar'); const pk = $('#sndPeek'); if (pk) pk.hidden = !(b && current && !b.hidden && b.classList.contains('tucked')); }
  let shownKey = '', tuckTimer = null;
  function updateBar() {
    const b = bar();
    b.hidden = !current;
    if (!current) { shownKey = ''; clearTimeout(tuckTimer); b.classList.remove('tucked'); peekState(); return; }
    const playing = current.kind === 'youtube' ? true : !music.paused;
    $('#sbToggle', b).textContent = playing ? '❚❚' : '▶';
    $('#sbToggle', b).setAttribute('aria-label', playing ? T('pause') : T('play'));
    $('#sbToggle', b).hidden = current.kind === 'youtube';
    $('#sbTitle', b).textContent = current.title || '';
    b.classList.toggle('yt', current.kind === 'youtube');
    // nur kurz einblenden, wenn etwas Neues startet, dann wegschieben (Steuerung bleibt im Klang-Tab)
    const key = current.kind + '|' + (current.url || current.ytId || current.ytList || '') + '|' + (current.title || '');
    if (key !== shownKey) {
      shownKey = key; b.classList.remove('tucked');
      tuckLater();
    }
    peekState();
    if (view.el && view.el.isConnected) renderNow();
  }
  music.addEventListener('play', updateBar);
  music.addEventListener('pause', updateBar);
  music.addEventListener('ended', () => { if (current && current.files && !st.loop) next(); else if (current && st.loop) { music.currentTime = 0; music.play().catch(() => {}); } });

  // ---------------------------------------------------------------- Wiedergabe
  function clearYoutube() { const y = $('#sbYt'); if (y) y.innerHTML = ''; }

  async function playUrl(url, title, extra) {
    clearYoutube();
    current = Object.assign({ kind: 'archive', url, title }, extra || {});
    music.src = url; music.loop = false; music.volume = st.vol;
    try { await music.play(); userStarted = true; } catch (e) { if (ctx.toast) ctx.toast(T('blocked')); }
    updateBar();
  }

  function playYoutube(id, list, title) {
    music.pause(); music.removeAttribute('src');
    const y = $('#sbYt', bar());
    const src = list
      ? `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(list)}&autoplay=1&loop=1&rel=0`
      : `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&loop=${st.loop ? 1 : 0}&playlist=${encodeURIComponent(id)}&rel=0&modestbranding=1`;
    y.innerHTML = `<iframe src="${esc(src)}" title="YouTube" allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    current = { kind: 'youtube', ytId: id, ytList: list, title: title || 'YouTube' };
    userStarted = true;
    updateBar();
  }

  function parseYoutube(s) {
    s = String(s || '').trim();
    let m = s.match(/[?&]list=([A-Za-z0-9_-]{10,})/);
    const list = m ? m[1] : null;
    m = s.match(/(?:youtu\.be\/|v=|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{11})/) || s.match(/^([A-Za-z0-9_-]{11})$/);
    const id = m ? m[1] : null;
    return id || list ? { id, list } : null;
  }

  function toggle() {
    if (!current || current.kind === 'youtube') return;
    if (music.paused) music.play().catch(() => {}); else music.pause();
  }
  function stop() { music.pause(); music.removeAttribute('src'); clearYoutube(); current = null; updateBar(); }
  function next() {
    if (!current || !current.files || !current.files.length) return;
    const i = (current.index + 1) % current.files.length;
    const f = current.files[i];
    playUrl(f.url, `${f.title} – ${current.item.title}`, { item: current.item, files: current.files, index: i });
  }

  async function openItem(item, autoplayFirst) {
    view.opened = item; view.files = null; view.busy = true; renderResults();
    try {
      const j = await api('/api/sound/files?id=' + encodeURIComponent(item.id));
      view.files = j.files; item.license = item.license || j.license;
      if (autoplayFirst && j.files.length) {
        const i = j.files.length > 1 ? Math.floor(Math.random() * Math.min(j.files.length, 6)) : 0;
        await playUrl(j.files[i].url, `${j.files[i].title} – ${item.title}`, { item, files: j.files, index: i });
      }
    } catch (e) { view.error = T('err'); }
    view.busy = false; renderResults();
  }

  async function playSfx(query) {
    try {
      const j = await api('/api/sound/search?src=archive&q=' + encodeURIComponent(query + ' sound effect'));
      for (const item of j.items.slice(0, 4)) {
        const f = await api('/api/sound/files?id=' + encodeURIComponent(item.id));
        const short = f.files.filter(x => !x.length || x.length < 40);
        const pick = (short.length ? short : f.files)[0];
        if (pick) { sfx.src = pick.url; sfx.volume = st.sfxVol; await sfx.play(); return; }
      }
      if (ctx.toast) ctx.toast(T('noResults'));
    } catch (e) { if (ctx.toast) ctx.toast(T('err')); }
  }

  async function search(q, src) {
    view.query = q; view.error = ''; view.opened = null; view.files = null; view.busy = true; view.results = null;
    st.src = src || st.src; save();
    renderResults();
    try {
      const j = await api(`/api/sound/search?src=${st.src}&q=${encodeURIComponent(q)}`);
      view.results = j.items;
    } catch (e) {
      view.error = e.message === 'no_youtube_key' ? T('ytNoKey') : T('err');
      view.results = [];
    }
    view.busy = false; renderResults();
  }

  /** Stimmung der Szene (von der KI). Spielt passende Musik, wenn erlaubt. */
  async function mood(m, system) {
    if (system) ctx.system = system;
    m = String(m || '').toLowerCase().trim();
    if (!m || m === lastMood || !st.auto || !userStarted) return;
    if (current && current.kind === 'youtube') return; // eigene YouTube-Auswahl nicht überschreiben
    lastMood = m;
    const fl = flavour();
    const q = (fl === 'fantasy' && FANTASY_MOOD_OVERRIDE[m]) || (fl === 'scifi' && SCIFI_MOOD_OVERRIDE[m]) || MOODS[m] || m;
    try {
      const j = await api('/api/sound/search?src=archive&q=' + encodeURIComponent(q));
      const item = j.items[Math.floor(Math.random() * Math.min(5, j.items.length))];
      if (item) await openItem(item, true);
    } catch (e) { /* still bleiben */ }
  }

  // ---------------------------------------------------------------- Kleine Würfelgeräusche (synthetisch, ohne Dateien)
  let actx = null;
  function dice() {
    if (!st.sfxVol) return;
    try {
      actx = actx || new (root.AudioContext || root.webkitAudioContext)();
      const t0 = actx.currentTime;
      for (let i = 0; i < 7; i++) {
        const t = t0 + i * 0.045 + Math.random() * 0.03;
        const len = 0.03;
        const buf = actx.createBuffer(1, Math.floor(actx.sampleRate * len), actx.sampleRate);
        const d = buf.getChannelData(0);
        for (let k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / d.length, 3);
        const src = actx.createBufferSource(); src.buffer = buf;
        const f = actx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1800 + Math.random() * 2200; f.Q.value = 2.5;
        const g = actx.createGain(); g.gain.value = st.sfxVol * (0.5 - i * 0.05);
        src.connect(f).connect(g).connect(actx.destination);
        src.start(t);
      }
    } catch (e) { /* kein Audio */ }
  }

  // ---------------------------------------------------------------- Oberfläche im Seitentab
  function fmtLen(s) { if (!s) return ''; const m = Math.floor(s / 60); return `${m}:${String(s % 60).padStart(2, '0')}`; }

  function renderNow() {
    const box = $('#sndNow', view.el); if (!box) return;
    const fav = current && st.favs.some(f => f.key === favKey(current));
    box.innerHTML = current ? `
      <div class="snd-title">${esc(current.title)}</div>
      <div class="row snd-ctl">
        ${current.kind === 'youtube' ? '' : `<button class="btn ghost small" id="sPlay">${esc(music.paused ? T('play') : T('pause'))}</button>`}
        ${current.files && current.files.length > 1 ? `<button class="btn ghost small" id="sNext">${esc(T('next'))}</button>` : ''}
        <button class="btn ghost small" id="sStop">${esc(T('stop'))}</button>
        <button class="btn ghost small" id="sFav">${esc(fav ? T('unfav') : T('fav'))}</button>
      </div>` : `<p class="muted small">${esc(T('nothing'))}</p>`;
    if ($('#sPlay', box)) $('#sPlay', box).onclick = toggle;
    if ($('#sNext', box)) $('#sNext', box).onclick = next;
    if ($('#sStop', box)) $('#sStop', box).onclick = stop;
    if ($('#sFav', box)) $('#sFav', box).onclick = () => { toggleFav(); renderNow(); renderFavs(); };
  }

  function favKey(c) { return c.kind === 'youtube' ? 'yt:' + (c.ytList || c.ytId) : 'ia:' + c.url; }
  function toggleFav() {
    if (!current) return;
    const key = favKey(current);
    const i = st.favs.findIndex(f => f.key === key);
    if (i >= 0) st.favs.splice(i, 1);
    else st.favs.unshift({ key, kind: current.kind, title: current.title, url: current.url, ytId: current.ytId, ytList: current.ytList });
    save();
  }
  function renderFavs() {
    const box = $('#sndFavs', view.el); if (!box) return;
    box.innerHTML = st.favs.length ? `<h3>${esc(T('favs'))}</h3><ul class="snd-list">${st.favs.map((f, i) => `<li><button class="link" data-fav="${i}">${f.kind === 'youtube' ? '▶ ' : '♪ '}${esc(f.title)}</button></li>`).join('')}</ul>` : '';
    $$('[data-fav]', box).forEach(b => (b.onclick = () => {
      const f = st.favs[+b.dataset.fav];
      if (f.kind === 'youtube') playYoutube(f.ytId, f.ytList, f.title); else playUrl(f.url, f.title);
    }));
  }

  function renderResults() {
    const box = $('#sndResults', view.el); if (!box) return;
    if (view.busy && !view.results && !view.opened) { box.innerHTML = `<p class="muted small">${esc(T('loading'))}</p>`; return; }
    let html = '';
    if (view.error) html += `<p class="muted small">${esc(view.error)}</p>`;
    if (view.opened) {
      const it = view.opened;
      html += `<div class="snd-item-head"><button class="link" id="sBack">←</button> <b>${esc(it.title)}</b>${it.license ? ` · <a href="${esc(it.license)}" target="_blank" rel="noopener">${esc(T('license'))}</a>` : ''}</div>`;
      if (!view.files) html += `<p class="muted small">${esc(T('loading'))}</p>`;
      else if (!view.files.length) html += `<p class="muted small">${esc(T('noResults'))}</p>`;
      else html += `<ul class="snd-list">${view.files.map((f, i) => `<li><button class="link" data-file="${i}">♪ ${esc(f.title)}</button> <span class="muted small">${esc(fmtLen(f.length))}</span></li>`).join('')}</ul>`;
    } else if (view.results) {
      if (!view.results.length && !view.error) html += `<p class="muted small">${esc(T('noResults'))}</p>`;
      html += `<ul class="snd-list">${view.results.map((r, i) => `<li><button class="link" data-res="${i}">${st.src === 'youtube' ? '▶' : '♫'} ${esc(r.title)}</button>${r.creator ? ` <span class="muted small">${esc(r.creator)}</span>` : ''}</li>`).join('')}</ul>`;
    }
    box.innerHTML = html;
    if ($('#sBack', box)) $('#sBack', box).onclick = () => { view.opened = null; view.files = null; renderResults(); };
    $$('[data-file]', box).forEach(b => (b.onclick = () => { const i = +b.dataset.file; const f = view.files[i]; playUrl(f.url, `${f.title} – ${view.opened.title}`, { item: view.opened, files: view.files, index: i }); }));
    $$('[data-res]', box).forEach(b => (b.onclick = () => {
      const r = view.results[+b.dataset.res];
      if (st.src === 'youtube') playYoutube(r.id, null, r.title); else openItem(r, false);
    }));
  }

  function render(el, c) {
    ctx = Object.assign(ctx, c || {});
    view.el = el;
    const fl = flavour();
    el.innerHTML = `<div class="soundtab">
      <h3>${esc(T('now'))}</h3>
      <div id="sndNow" class="snd-now"></div>
      <div class="grid2 snd-vols">
        <label>${esc(T('vol'))}<input type="range" id="sVol" min="0" max="1" step="0.05" value="${st.vol}"></label>
        <label>${esc(T('sfxVol'))}<input type="range" id="sSfx" min="0" max="1" step="0.05" value="${st.sfxVol}"></label>
      </div>
      <label class="check"><input type="checkbox" id="sLoop" ${st.loop ? 'checked' : ''}> ${esc(T('loop'))}</label>
      <label class="check"><input type="checkbox" id="sAuto" ${st.auto ? 'checked' : ''}> ${esc(T('auto'))}</label>
      <p class="muted small">${esc(T('autoHint'))}</p>
      <div class="seg snd-src" role="tablist">
        <button data-src="archive" class="${st.src === 'archive' ? 'on' : ''}">${esc(T('archive'))}</button>
        <button data-src="youtube" class="${st.src === 'youtube' ? 'on' : ''}">${esc(T('youtube'))}</button>
      </div>
      ${st.src === 'youtube' ? `
        <form id="ytForm" class="row"><input id="ytIn" placeholder="${esc(T('ytPaste'))}" autocapitalize="none" spellcheck="false"><button class="btn primary small">${esc(T('ytPlay'))}</button></form>
        ${serverHasYoutube ? '' : `<p class="muted small">${esc(T('ytNoKey'))}</p>`}` : ''}
      <form id="sndForm" class="row"><input id="sndQ" value="${esc(view.query)}" placeholder="${esc(T('search'))}"><button class="btn ${st.src === 'youtube' && !serverHasYoutube ? 'ghost' : 'primary'} small">${esc(st.src === 'youtube' && !serverHasYoutube ? T('ytSearchWeb') : T('go'))}</button></form>
      <h3>${esc(T('genres'))}</h3>
      <div class="quick">${GENRES[fl].map(([k, q]) => `<button class="chip" data-genre="${esc(q)}">${esc(T(k))}</button>`).join('')}</div>
      <div id="sndResults" class="snd-results"></div>
      <h3>${esc(T('sfx'))}</h3>
      <div class="quick">${SFX[fl].map(([k, q]) => `<button class="chip sfx" data-sfx="${esc(q)}">${esc(T(k))}</button>`).join('')}</div>
      <div id="sndFavs"></div>
      <p class="muted small snd-hint">${esc(T('srcHint'))}</p>
    </div>`;
    renderNow(); renderResults(); renderFavs();
    $('#sVol', el).oninput = e => { st.vol = +e.target.value; music.volume = st.vol; save(); };
    $('#sSfx', el).oninput = e => { st.sfxVol = +e.target.value; sfx.volume = st.sfxVol; save(); };
    $('#sLoop', el).onchange = e => { st.loop = e.target.checked; save(); };
    $('#sAuto', el).onchange = e => { st.auto = e.target.checked; save(); };
    $$('[data-src]', el).forEach(b => (b.onclick = () => { st.src = b.dataset.src; view.results = null; view.opened = null; view.error = ''; save(); render(el); }));
    const doSearch = q => {
      if (!q) return;
      if (st.src === 'youtube' && !serverHasYoutube) { root.open('https://www.youtube.com/results?search_query=' + encodeURIComponent(q), '_blank', 'noopener'); return; }
      search(q, st.src);
    };
    $('#sndForm', el).onsubmit = e => { e.preventDefault(); doSearch($('#sndQ', el).value.trim()); };
    $$('[data-genre]', el).forEach(b => (b.onclick = () => { $('#sndQ', el).value = b.dataset.genre; userStarted = true; doSearch(b.dataset.genre); }));
    $$('[data-sfx]', el).forEach(b => (b.onclick = () => { userStarted = true; playSfx(b.dataset.sfx); }));
    if ($('#ytForm', el)) $('#ytForm', el).onsubmit = e => {
      e.preventDefault();
      const y = parseYoutube($('#ytIn', el).value);
      if (!y) { if (ctx.toast) ctx.toast(T('ytBadLink'), 'bad'); return; }
      playYoutube(y.id, y.list, y.list ? 'YouTube-Playlist' : 'YouTube');
    };
  }

  function configure(o) { if (o && o.youtube !== undefined) serverHasYoutube = !!o.youtube; }
  function setLang(l) { ctx.lang = l; }

  root.Sound = { render, mood, dice, stop, configure, setLang, parseYoutube, _state: st };
})(window);
