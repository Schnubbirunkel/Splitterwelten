/* Splitterwelten – Spracheingabe: Mikrofon aufnehmen, Aufnahme als kleine Datei (oder WAV) bereitstellen */
(function (root) {
  'use strict';
  const MAX_MS = 120e3;      // längere Aufnahmen enden von selbst
  const SILENCE = 0.004;     // lauter wurde es nie → niemand hat gesprochen (Whisper erfindet bei Stille Text)
  const TYPES = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm'];
  const err = code => new Error(code);

  /** Grund, warum die Spracheingabe hier nicht geht (oder null) */
  function blocked() {
    if (!root.isSecureContext) return 'mic_insecure';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !root.MediaRecorder) return 'mic_unsupported';
    return null;
  }

  /**
   * Aufnahme starten. Rückgabe: { stop, cancel, done }; done liefert die Aufnahme (Blob) oder null nach cancel.
   * onLevel(0..1) meldet laufend die Lautstärke.
   */
  async function record(onLevel) {
    const why = blocked(); if (why) throw err(why);
    // vor dem ersten await anlegen: iOS lässt Audio nur direkt nach dem Antippen starten
    const Ctx = root.AudioContext || root.webkitAudioContext;
    let ctx = null; try { ctx = Ctx && new Ctx(); } catch (e) { /* ohne Pegelanzeige */ }
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    } catch (e) {
      if (ctx) ctx.close();
      throw err(e.name === 'NotAllowedError' || e.name === 'SecurityError' ? 'mic_denied' : e.name === 'NotFoundError' || e.name === 'OverconstrainedError' ? 'mic_missing' : 'mic_busy');
    }
    let timer = 0, limit = 0;
    const release = () => { clearInterval(timer); clearTimeout(limit); stream.getTracks().forEach(tr => tr.stop()); if (ctx && ctx.state !== 'closed') ctx.close(); };
    try {
      const type = TYPES.find(x => MediaRecorder.isTypeSupported(x));
      const rec = new MediaRecorder(stream, Object.assign({ audioBitsPerSecond: 32000 }, type ? { mimeType: type } : {}));
      const chunks = []; let cancelled = false, peak = 0, measured = false;
      if (ctx) {
        const an = ctx.createAnalyser(); an.fftSize = 2048;
        ctx.createMediaStreamSource(stream).connect(an);
        const buf = new Float32Array(an.fftSize);
        timer = setInterval(() => {
          if (ctx.state !== 'running') return;
          measured = true;
          an.getFloatTimeDomainData(buf);
          let sum = 0; for (const x of buf) sum += x * x;
          const rms = Math.sqrt(sum / buf.length);
          peak = Math.max(peak, rms);
          if (onLevel) onLevel(Math.min(1, rms * 8));
        }, 40);
      }
      const done = new Promise((ok, bad) => {
        rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
        rec.onerror = () => { release(); bad(err('mic_busy')); };
        rec.onstop = () => {
          release();
          if (cancelled) return ok(null);
          if (!chunks.length || (measured && peak < SILENCE)) return bad(err('mic_silent'));
          ok(new Blob(chunks, { type: (rec.mimeType || type || 'audio/webm').split(';')[0] }));
        };
      });
      const stop = () => { if (rec.state !== 'inactive') rec.stop(); };
      rec.start();
      limit = setTimeout(stop, MAX_MS);
      return { stop, cancel: () => { cancelled = true; stop(); }, done };
    } catch (e) { release(); throw err('mic_unsupported'); }
  }

  /** In WAV (16 kHz, mono, 16 Bit) umwandeln – für Sprachserver, die webm/mp4 nicht lesen */
  async function toWav(blob) {
    const RATE = 16000;
    const Off = root.OfflineAudioContext || root.webkitOfflineAudioContext;
    const src = await new Off(1, 1, RATE).decodeAudioData(await blob.arrayBuffer());
    const off = new Off(1, Math.max(1, Math.ceil(src.duration * RATE)), RATE);
    const node = off.createBufferSource(); node.buffer = src; node.connect(off.destination); node.start();
    const pcm = (await off.startRendering()).getChannelData(0);
    const v = new DataView(new ArrayBuffer(44 + pcm.length * 2));
    const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    str(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    str(36, 'data'); v.setUint32(40, pcm.length * 2, true);
    for (let i = 0; i < pcm.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, pcm[i])) * 32767, true);
    return new Blob([v.buffer], { type: 'audio/wav' });
  }

  let wavOnly = false; // der Sprachserver hat das kleine Format schon einmal abgelehnt
  /** Aufnahme in Text umwandeln; lehnt der Server das kleine Format ab, einmal als WAV versuchen */
  async function transcribe(blob, opts) {
    if (!wavOnly) {
      try { return await root.API.transcribe(blob, opts); }
      catch (e) { if (e.message !== 'upstream' || ![400, 415, 422, 500].includes(e.data && e.data.status)) throw e; }
    }
    const text = await root.API.transcribe(await toWav(blob), opts);
    wavOnly = true;
    return text;
  }

  root.Voice = { record, transcribe, toWav };
})(window);
