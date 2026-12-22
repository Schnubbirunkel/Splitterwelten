/* Splitterwelten – Server-API und KI-Streaming */
(function (root) {
  'use strict';

  async function req(method, url, body) {
    const headers = { 'X-Splitterwelten': '1' };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    let r;
    try {
      r = await fetch(url, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, credentials: 'same-origin' });
    } catch (e) {
      const err = new Error('offline'); err.status = 0; throw err;
    }
    let j = null;
    try { j = await r.json(); } catch (e) { /* leer */ }
    if (!r.ok) {
      const err = new Error((j && j.error) || 'http_' + r.status);
      err.status = r.status; err.data = j; throw err;
    }
    return j;
  }

  /**
   * KI-Anfrage über den Server-Proxy. onDelta(fullText) wird bei jedem Stück aufgerufen.
   */
  async function chat(messages, opts) {
    opts = opts || {};
    try { return await chatOnce(messages, opts, false); }
    catch (e) {
      // Reasoning-Modell hat das ganze Tokenbudget zum Nachdenken verbraucht → einmal mit deutlich mehr Platz nachfassen
      if (e.message !== 'thinking_limit') throw e;
      return chatOnce(messages, opts, true);
    }
  }
  async function chatOnce(messages, opts, thinkRetry) {
    const body = { messages };
    if (thinkRetry) body.think_retry = true;
    if (opts.stream !== undefined) body.stream = opts.stream;
    if (opts.temperature !== undefined) body.temperature = opts.temperature;
    if (opts.max_tokens !== undefined) body.max_tokens = opts.max_tokens;
    if (opts.presence_penalty !== undefined) body.presence_penalty = opts.presence_penalty;
    if (opts.frequency_penalty !== undefined) body.frequency_penalty = opts.frequency_penalty;
    if (opts.campaignId) body.campaignId = opts.campaignId;
    if (opts.role) body.role = opts.role;
    let r;
    try {
      r = await fetch('/api/llm/chat', {
        method: 'POST', credentials: 'same-origin', signal: opts.signal,
        headers: { 'Content-Type': 'application/json', 'X-Splitterwelten': '1' },
        body: JSON.stringify(body),
      });
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      const err = new Error('offline'); err.status = 0; throw err;
    }
    if (!r.ok) {
      let j = null; try { j = await r.json(); } catch (e) { /* leer */ }
      const err = new Error((j && j.error) || 'http_' + r.status);
      err.status = r.status; err.data = j; throw err;
    }
    const ct = r.headers.get('content-type') || '';
    let full = '', thinking = 0, finish = '';
    if (ct.includes('event-stream') && r.body) {
      const reader = r.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl;
        while ((nl = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!line.startsWith('data:')) continue;
          const data = line.slice(5).trim();
          if (data === '[DONE]') continue;
          try {
            const j = JSON.parse(data);
            if (j.error) { const err = new Error('upstream'); err.data = { detail: JSON.stringify(j.error) }; throw err; }
            const d = j.choices && j.choices[0] && (j.choices[0].delta || j.choices[0].message);
            const piece = d && typeof d.content === 'string' ? d.content : '';
            if (piece) { full += piece; if (opts.onDelta) opts.onDelta(full); }
            // Reasoning-Modelle liefern ihr Nachdenken in einem eigenen Feld (Ollama: reasoning, DeepSeek/vLLM: reasoning_content)
            const think = d && (d.reasoning || d.reasoning_content || d.thinking);
            if (typeof think === 'string' && think) { thinking += think.length; if (opts.onThinking && !full) opts.onThinking(thinking); }
            const fr = j.choices && j.choices[0] && j.choices[0].finish_reason;
            if (fr) finish = fr;
          } catch (e) { if (e.message === 'upstream') throw e; }
        }
      }
    } else {
      const j = await r.json();
      const m = j.choices && j.choices[0] && j.choices[0].message;
      full = (m && m.content) || '';
      if (m && (m.reasoning || m.reasoning_content)) thinking = String(m.reasoning || m.reasoning_content).length;
      finish = (j.choices && j.choices[0] && j.choices[0].finish_reason) || '';
      if (opts.onDelta) opts.onDelta(full);
    }
    // Nur nachgedacht und dann am Tokenlimit abgebrochen → verständliche Fehlermeldung statt leerer Antwort
    if (opts.meta) { opts.meta.finish = finish; try { opts.meta.model = decodeURIComponent(r.headers.get('X-LLM-Model') || ''); } catch (e) { /* egal */ } }
    // (auch, wenn das Nachdenken als <think> im Text steckt oder der Anbieter es gar nicht mitschickt)
    if (finish === 'length' && !full.replace(/<think(ing)?>[\s\S]*?(<\/think(ing)?>|$)/gi, '').trim()) {
      const err = new Error('thinking_limit');
      let model = ''; try { model = decodeURIComponent(r.headers.get('X-LLM-Model') || ''); } catch (e) { /* egal */ }
      if (model) err.data = { detail: model };
      throw err;
    }
    return full;
  }

  /** Sprachaufnahme (Blob) in Text umwandeln. opts: { lang, names, campaignId } */
  async function transcribe(blob, opts) {
    const q = new URLSearchParams();
    for (const k of ['lang', 'names', 'campaignId']) if (opts && opts[k]) q.set(k, opts[k]);
    let r;
    try {
      r = await fetch('/api/llm/transcribe?' + q, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': blob.type, 'X-Splitterwelten': '1' }, body: blob });
    } catch (e) { const err = new Error('offline'); err.status = 0; throw err; }
    let j = null; try { j = await r.json(); } catch (e) { /* leer */ }
    if (!r.ok) { const err = new Error((j && j.error) || 'http_' + r.status); err.status = r.status; err.data = j; throw err; }
    return (j && j.text) || '';
  }

  root.API = {
    config: () => req('GET', '/api/config'),
    version: () => req('GET', '/api/version'),
    me: () => req('GET', '/api/auth/me'),
    login: (username, password) => req('POST', '/api/auth/login', { username, password }),
    register: (username, password, invite) => req('POST', '/api/auth/register', { username, password, invite }),
    logout: () => req('POST', '/api/auth/logout', {}),
    logoutAll: () => req('POST', '/api/auth/logout-all', {}),
    changePassword: (current, password) => req('POST', '/api/auth/password', { current, password }),
    deleteAccount: password => req('DELETE', '/api/auth/account', { password }),
    getSettings: () => req('GET', '/api/settings'),
    saveSettings: s => req('PUT', '/api/settings', s),
    listCampaigns: () => req('GET', '/api/campaigns'),
    getCampaign: id => req('GET', '/api/campaigns/' + encodeURIComponent(id)),
    createCampaign: (title, system, data) => req('POST', '/api/campaigns', { title, system, data }),
    saveCampaign: (id, version, data, title, force) => req('PUT', '/api/campaigns/' + encodeURIComponent(id), { version, data, title, force }),
    veterans: () => req('GET', '/api/veterans'),
    deleteCampaign: id => req('DELETE', '/api/campaigns/' + encodeURIComponent(id), {}),
    invite: (id, renew) => req('POST', '/api/campaigns/' + encodeURIComponent(id) + '/invite', { renew: !!renew }),
    stopInvite: id => req('DELETE', '/api/campaigns/' + encodeURIComponent(id) + '/invite', {}),
    kick: (id, uid) => req('DELETE', '/api/campaigns/' + encodeURIComponent(id) + '/members/' + uid, {}),
    joinInfo: token => req('GET', '/api/join/' + encodeURIComponent(token)),
    join: token => req('POST', '/api/join/' + encodeURIComponent(token), {}),
    live: (id, text, done) => req('POST', '/api/campaigns/' + encodeURIComponent(id) + '/live', { text, done }),
    chatList: id => req('GET', '/api/campaigns/' + encodeURIComponent(id) + '/chat'),
    chatSend: (id, text, name) => req('POST', '/api/campaigns/' + encodeURIComponent(id) + '/chat', { text, name }),
    lock: (id, release, device) => req('POST', '/api/campaigns/' + encodeURIComponent(id) + '/lock', { release: !!release, device }),
    wiki: id => req('GET', '/api/campaigns/' + encodeURIComponent(id) + '/wiki'),
    wikiSave: (id, pages, remove, replace) => req('POST', '/api/campaigns/' + encodeURIComponent(id) + '/wiki', { pages: pages || [], remove: remove || [], replace: !!replace }),
    models: () => req('GET', '/api/llm/models'),
    adminUsers: () => req('GET', '/api/admin/users'),
    adminDeleteUser: id => req('DELETE', '/api/admin/users/' + id, {}),
    adminResetPassword: (id, password) => req('POST', '/api/admin/users/' + id + '/password', { password }),
    chat, transcribe,
  };
})(window);
