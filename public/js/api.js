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
    const body = { messages };
    if (opts.stream !== undefined) body.stream = opts.stream;
    if (opts.temperature !== undefined) body.temperature = opts.temperature;
    if (opts.max_tokens !== undefined) body.max_tokens = opts.max_tokens;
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
    let full = '';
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
          } catch (e) { if (e.message === 'upstream') throw e; }
        }
      }
    } else {
      const j = await r.json();
      const m = j.choices && j.choices[0] && j.choices[0].message;
      full = (m && m.content) || '';
      if (opts.onDelta) opts.onDelta(full);
    }
    return full;
  }

  root.API = {
    config: () => req('GET', '/api/config'),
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
    deleteCampaign: id => req('DELETE', '/api/campaigns/' + encodeURIComponent(id), {}),
    models: () => req('GET', '/api/llm/models'),
    adminUsers: () => req('GET', '/api/admin/users'),
    adminDeleteUser: id => req('DELETE', '/api/admin/users/' + id, {}),
    adminResetPassword: (id, password) => req('POST', '/api/admin/users/' + id + '/password', { password }),
    chat,
  };
})(window);
