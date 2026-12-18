/* Splitterwelten – 3D-Würfel
 * Echte Polyeder (W4, W6, W8, W10, W12, W20), über die Seite geworfen, mit Licht, Schatten und Abprallen.
 * Gezeichnet auf einem Canvas ohne Bibliotheken. Die Würfel landen immer auf dem Wert, den die Regel-Engine
 * bereits gewürfelt hat – die Animation zeigt das Ergebnis, sie bestimmt es nicht.
 */
(function (root) {
  'use strict';

  // ---------------------------------------------------------------- Vektoren
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.hypot(a[0], a[1], a[2]);
  const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const avg = pts => mul(pts.reduce(add, [0, 0, 0]), 1 / pts.length);

  // 3×3-Matrizen als Zeilen-Arrays
  const mmul = (A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
  const mvec = (M, v) => [dot(M[0], v), dot(M[1], v), dot(M[2], v)];
  function axisAngle(ax, th) {
    const [x, y, z] = norm(ax), c = Math.cos(th), s = Math.sin(th), t = 1 - c;
    return [[t * x * x + c, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + c, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + c]];
  }
  const rotZ = th => axisAngle([0, 0, 1], th);

  // ---------------------------------------------------------------- Körper
  const PHI = (1 + Math.sqrt(5)) / 2, IP = 1 / PHI;
  const signs = (pts) => {
    const out = [];
    pts.forEach(p => {
      const opts = p.map(v => (v === 0 ? [0] : [v, -v]));
      opts[0].forEach(a => opts[1].forEach(b => opts[2].forEach(c => out.push([a, b, c]))));
    });
    return out;
  };
  const cyc = p => [p, [p[1], p[2], p[0]], [p[2], p[0], p[1]]];

  /** Flächen = Ecken mit größtem Skalarprodukt zur Flächennormalen, im Kreis sortiert */
  function fromNormals(verts, normals) {
    return normals.map(n0 => {
      const n = norm(n0);
      const ds = verts.map(v => dot(v, n)); const mx = Math.max(...ds);
      const idx = ds.map((d, i) => [d, i]).filter(([d]) => d > mx - 1e-4).map(x => x[1]);
      return { idx: sortAround(verts, idx, n), n };
    });
  }
  function sortAround(verts, idx, n) {
    const c = avg(idx.map(i => verts[i]));
    const a = norm(sub(verts[idx[0]], c)), b = cross(n, a);
    return idx.slice().sort((i, j) => {
      const p = sub(verts[i], c), q = sub(verts[j], c);
      return Math.atan2(dot(p, b), dot(p, a)) - Math.atan2(dot(q, b), dot(q, a));
    });
  }

  function d10Geometry() {
    const c = Math.cos(Math.PI / 5), H = 1, h = H * (1 - c) / (1 + c);
    const verts = [[0, 0, H], [0, 0, -H]];
    for (let k = 0; k < 10; k++) {
      const a = k * Math.PI / 5;
      verts.push([Math.cos(a), Math.sin(a), k % 2 ? -h : h]);
    }
    const U = k => 2 + ((2 * k) % 10), L = k => 2 + ((2 * k + 1) % 10);
    const faces = [];
    for (let k = 0; k < 5; k++) {
      faces.push([0, U(k), L(k), U(k + 1)]);
      faces.push([1, L(k), U(k + 1), L(k + 1)]);
    }
    return { verts, faces: faces.map(f => { const pts = f.map(i => verts[i]); let n = norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))); if (dot(n, avg(pts)) < 0) n = mul(n, -1); return { idx: sortAround(verts, f, n), n }; }) };
  }

  const GEO = {};
  function geometry(sides) {
    if (GEO[sides]) return GEO[sides];
    let g;
    if (sides === 4) { const v = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]; g = { verts: v, faces: fromNormals(v, v.map(p => mul(p, -1))) }; }
    else if (sides === 6) { const v = signs([[1, 1, 1]]); g = { verts: v, faces: fromNormals(v, [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) }; }
    else if (sides === 8) { const v = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]; g = { verts: v, faces: fromNormals(v, signs([[1, 1, 1]])) }; }
    else if (sides === 10) g = d10Geometry();
    else if (sides === 12) { const v = signs([[1, 1, 1]]).concat(...cyc([0, PHI, IP]).map(p => signs([p]))); g = { verts: v, faces: fromNormals(v, [].concat(...cyc([0, 1, PHI]).map(p => signs([p])))) }; }
    else { const v = [].concat(...cyc([0, 1, PHI]).map(p => signs([p]))); g = { verts: v, faces: fromNormals(v, signs([[1, 1, 1]]).concat(...cyc([0, PHI, IP]).map(p => signs([p])))) }; sides = 20; }
    // auf Radius 1 bringen
    const r = Math.max(...g.verts.map(len));
    g.verts = g.verts.map(v => mul(v, 1 / r));
    // Zahlen: gegenüberliegende Flächen ergeben zusammen n+1 (beim W10: 9)
    const n = g.faces.length, lo = sides === 10 ? 0 : 1, hi = sides === 10 ? 9 : n;
    let k = lo;
    g.faces.forEach(f => { f.value = undefined; });
    g.faces.forEach(f => {
      if (f.value !== undefined) return;
      f.value = k;
      const opp = g.faces.find(o => o !== f && o.value === undefined && dot(o.n, f.n) < -0.999);
      if (opp) opp.value = hi + lo - k;
      k++;
    });
    if (sides === 4) g.faces.forEach((f, i) => { f.value = i + 1; });
    // Mittelpunkt und "oben"-Richtung je Fläche (für die Zahl)
    g.faces.forEach(f => {
      const pts = f.idx.map(i => g.verts[i]);
      f.c = avg(pts);
      let up;
      if (pts.length === 4 && sides !== 10) up = sub(avg([pts[0], pts[1]]), f.c);
      else { let best = pts[0]; pts.forEach(p => { if (len(sub(p, f.c)) > len(sub(best, f.c)) + 1e-6) best = p; }); up = sub(best, f.c); }
      f.up = norm(sub(up, mul(f.n, dot(up, f.n))));
      f.right = cross(f.up, f.n);
      f.size = Math.min(...pts.map(p => len(sub(p, f.c))));
      if (sides === 10) f.c = add(f.c, mul(f.up, f.size * 0.25));
    });
    g.sides = sides;
    GEO[sides] = g;
    return g;
  }

  /** Drehung, bei der die Fläche mit dem Wert nach vorn zeigt und die Zahl aufrecht steht */
  function restingMatrix(g, value) {
    const f = g.faces.find(x => x.value === value) || g.faces[0];
    const base = [f.right, f.up, f.n];
    // leicht von oben betrachtet, damit die Seitenflächen sichtbar sind
    const tilt = mmul(axisAngle([1, 0, 0], -0.42 - Math.random() * 0.12), axisAngle([0, 1, 0], (Math.random() - 0.5) * 0.5));
    return mmul(tilt, mmul(rotZ((Math.random() - 0.5) * 0.6), base));
  }

  // ---------------------------------------------------------------- Zeichnen
  const LIGHT = norm([-0.45, 0.65, 0.9]);
  let canvas = null, ctx2 = null, anim = null, dpr = 1;

  function ensureCanvas() {
    if (canvas && canvas.isConnected) return;
    canvas = document.createElement('canvas');
    canvas.className = 'dice3d';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    ctx2 = canvas.getContext('2d');
    canvas.addEventListener('pointerdown', () => finish());
  }
  function resize() {
    dpr = Math.min(2, root.devicePixelRatio || 1);
    canvas.width = Math.round(innerWidth * dpr); canvas.height = Math.round(innerHeight * dpr);
  }

  function parseColor(c, fallback) {
    c = String(c || '').trim();
    let m = c.match(/^#([0-9a-f]{3})$/i);
    if (m) return m[1].split('').map(x => parseInt(x + x, 16));
    m = c.match(/^#([0-9a-f]{6})$/i);
    if (m) return [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16));
    m = c.match(/rgba?\(([^)]+)\)/);
    if (m) return m[1].split(',').slice(0, 3).map(x => +x);
    return fallback;
  }
  const shade = (rgb, k) => `rgb(${rgb.map(v => Math.max(0, Math.min(255, Math.round(v * k)))).join(',')})`;
  function palette() {
    const cs = getComputedStyle(document.body);
    const a = parseColor(cs.getPropertyValue('--accent'), [160, 40, 40]);
    const ai = parseColor(cs.getPropertyValue('--accent-ink'), [255, 255, 255]);
    const b = parseColor(cs.getPropertyValue('--brass'), [200, 170, 90]);
    const bi = parseColor(cs.getPropertyValue('--bg'), [20, 20, 20]);
    const p = parseColor(cs.getPropertyValue('--paper'), [230, 220, 200]);
    const pi = parseColor(cs.getPropertyValue('--paper-ink'), [30, 25, 20]);
    return { a: { body: a, ink: ai }, b: { body: b, ink: bi }, c: { body: p, ink: pi } };
  }

  function drawDie(d, M, x, y, s, alpha, pal) {
    const g = d.geo, col = pal[d.color] || pal.a;
    const pv = g.verts.map(v => mvec(M, v));
    const P = v => [x + v[0] * s, y - v[1] * s];
    ctx2.globalAlpha = alpha;
    ctx2.lineJoin = 'round';
    for (const f of g.faces) {
      const n = mvec(M, f.n);
      if (n[2] <= 0.001) continue;
      const lit = 0.42 + 0.58 * Math.max(0, dot(n, LIGHT));
      const spec = Math.pow(Math.max(0, dot(n, norm(add(LIGHT, [0, 0, 1])))), 24) * 0.35;
      ctx2.beginPath();
      f.idx.forEach((i, j) => { const p = P(pv[i]); if (j) ctx2.lineTo(p[0], p[1]); else ctx2.moveTo(p[0], p[1]); });
      ctx2.closePath();
      ctx2.fillStyle = shade(col.body, lit + spec);
      ctx2.fill();
      ctx2.strokeStyle = shade(col.body, lit * 0.62);
      ctx2.lineWidth = Math.max(1, s * 0.025);
      ctx2.stroke();
      // Zahl auf der Fläche (affin projiziert, daher perspektivisch korrekt verkürzt)
      if (n[2] > 0.12) {
        const c = P(mvec(M, f.c)), r = mvec(M, f.right), u = mvec(M, f.up);
        const k = (f.size * TEXT[g.sides] * s) / 100;
        ctx2.save();
        ctx2.globalAlpha = alpha * Math.min(1, (n[2] - 0.12) * 2.2);
        ctx2.setTransform(dpr * r[0] * k, dpr * -r[1] * k, dpr * -u[0] * k, dpr * u[1] * k, dpr * c[0], dpr * c[1]);
        ctx2.fillStyle = shade(col.ink, 1);
        ctx2.textAlign = 'center'; ctx2.textBaseline = 'middle';
        ctx2.font = '700 100px "Special Elite", "Courier New", monospace';
        const label = d.labels ? d.labels(f.value) : String(f.value);
        ctx2.fillText(label, 0, 6);
        if ((label === '6' || label === '9') && g.sides > 6) ctx2.fillRect(-26, 52, 52, 8);
        ctx2.restore();
        ctx2.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
    ctx2.globalAlpha = 1;
  }
  const TEXT = { 4: 0.6, 6: 0.95, 8: 0.85, 10: 0.75, 12: 0.85, 20: 0.78 };

  // ---------------------------------------------------------------- Wurf
  const ease = t => 1 - Math.pow(1 - t, 3);

  /**
   * Würfel werfen. dice: [{ sides, value, color?: 'a'|'b'|'c', tens?: true, hit?: bool }]
   * Gibt ein Promise zurück, das erfüllt wird, sobald alle Würfel liegen.
   */
  function roll(dice, opts) {
    opts = opts || {};
    dice = (dice || []).filter(d => d && [4, 6, 8, 10, 12, 20].includes(d.sides)).slice(0, 12);
    if (!dice.length || reduced()) return Promise.resolve();
    ensureCanvas(); resize();
    finish(true);
    const pal = palette();
    const W = innerWidth, H = innerHeight;
    const n = dice.length;
    const s = Math.max(26, Math.min(72, W / (n * 3.2 + 1), H * 0.1));
    const gap = s * 2.6;
    const cx = W / 2, cy = Math.min(H * 0.42, H / 2);
    const rows = n > 6 ? 2 : 1, perRow = Math.ceil(n / rows);
    const items = dice.map((d, i) => {
      const geo = geometry(d.sides);
      let face = d.value, labels = null;
      if (geo.sides === 10) {
        if (d.tens) { face = Math.round(d.value / 10) % 10; labels = v => (v === 0 ? '00' : String(v * 10)); }
        else { face = d.value % 10; if (!d.zero) labels = v => (v === 0 ? '10' : String(v)); }
      }
      const row = Math.floor(i / perRow), col = i % perRow, inRow = row === rows - 1 ? n - row * perRow : perRow;
      const tx = cx + (col - (inRow - 1) / 2) * gap + (Math.random() - 0.5) * s * 0.5;
      const ty = cy + (row - (rows - 1) / 2) * gap + (Math.random() - 0.5) * s * 0.4;
      const fromLeft = Math.random() < 0.5;
      return {
        geo, color: d.color || 'a', labels,
        Mf: restingMatrix(geo, face),
        axis: norm([Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5]),
        spin: (3 + Math.random() * 2.5) * Math.PI * 2,
        sx: fromLeft ? -s * 2 : W + s * 2, sy: ty + (Math.random() - 0.5) * H * 0.25,
        tx, ty, delay: i * 70, dur: 1050 + Math.random() * 250, hit: d.hit,
      };
    });
    if (opts.sound !== false && root.Sound) root.Sound.dice();
    const total = Math.max(...items.map(it => it.delay + it.dur));
    const HOLD = opts.hold || 1100, FADE = 380;
    return new Promise(resolve => {
      const t0 = performance.now();
      anim = { raf: 0, resolve, landed: false, items };
      canvas.classList.add('on');
      const frame = now => {
        const el = now - t0;
        ctx2.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx2.clearRect(0, 0, W, H);
        const fade = el > total + HOLD ? Math.max(0, 1 - (el - total - HOLD) / FADE) : 1;
        const dim = Math.min(1, el / 200) * fade;
        ctx2.fillStyle = `rgba(0,0,0,${0.32 * dim})`;
        ctx2.fillRect(0, 0, W, H);
        for (const it of items) {
          const t = Math.max(0, Math.min(1, (el - it.delay) / it.dur));
          const e = ease(t);
          const x = it.sx + (it.tx - it.sx) * e;
          const bounce = Math.abs(Math.sin(t * Math.PI * 3.2)) * Math.pow(1 - t, 2) * s * 2.4;
          const y = it.sy + (it.ty - it.sy) * e - bounce;
          const M = mmul(it.Mf, axisAngle(it.axis, it.spin * (1 - e)));
          // Schatten
          const sh = 1 - Math.min(1, bounce / (s * 2.6));
          ctx2.globalAlpha = 0.35 * fade * sh;
          ctx2.fillStyle = '#000';
          ctx2.beginPath(); ctx2.ellipse(x + s * 0.18, it.ty + s * 0.95, s * (0.75 + 0.2 * sh), s * 0.22, 0, 0, Math.PI * 2); ctx2.fill();
          drawDie(it, M, x, y, s, fade, pal);
          // Ergebnis-Markierung nach der Landung (z. B. Erfolg im Würfelpool)
          if (t >= 1 && it.hit !== undefined && el > total) {
            const a = Math.min(1, (el - total) / 250) * fade;
            ctx2.globalAlpha = a;
            ctx2.strokeStyle = it.hit ? 'rgba(110,220,160,.95)' : 'rgba(255,90,90,.75)';
            ctx2.lineWidth = 3;
            ctx2.beginPath(); ctx2.arc(x, it.ty, s * 1.22, 0, Math.PI * 2); ctx2.stroke();
            ctx2.globalAlpha = 1;
          }
        }
        if (!anim.landed && el >= total) { anim.landed = true; resolve(); }
        if (el < total + HOLD + FADE) anim.raf = requestAnimationFrame(frame);
        else finish(true);
      };
      anim.raf = requestAnimationFrame(frame);
    });
  }

  function finish(silent) {
    if (!anim) return;
    cancelAnimationFrame(anim.raf);
    if (!anim.landed) anim.resolve();
    anim = null;
    if (canvas) { canvas.classList.remove('on'); ctx2.setTransform(1, 0, 0, 1, 0, 0); ctx2.clearRect(0, 0, canvas.width, canvas.height); }
  }

  let enabled = true;
  const reduced = () => !enabled || (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ---------------------------------------------------------------- Aus Ergebnissen der Regel-Engine
  /** Würfel aus einem Proben-Ergebnis ableiten */
  function fromResult(r) {
    if (!r) return [];
    if (r.system === 'br' && Array.isArray(r.rolls)) return r.rolls.map((d, i) => ({ sides: d.n, value: d.v, color: i === 0 ? 'a' : 'b', hit: d.v >= 6 }));
    if (r.kind === 'npcattack') return [{ sides: 20, value: r.d20, color: 'c' }];
    if (r.system === 'cp' && r.d10) { const out = [{ sides: 10, value: r.d10.d % 10, color: 'a', hit: r.success }]; if (r.d10.extra) out.push({ sides: 10, value: Math.abs(r.d10.extra) % 10, color: r.d10.extra > 0 ? 'b' : 'c' }); if (r.npcD10) out.push({ sides: 10, value: r.npcD10.d % 10, color: 'c' }); return out; }
    if (r.system === 'dsa' && r.dice && r.dice.rolls) return r.dice.rolls.map((v, i) => ({ sides: 20, value: v, hit: r.dice.targets ? v <= r.dice.targets[i] : undefined }));
    if (r.system === 'dnd' && r.dice && r.dice.rolls) return r.dice.rolls.map(v => ({ sides: 20, value: v }));
    const d = r.dice && r.dice.tens ? r.dice : null;
    if (d) return d.tens.map((t, i) => ({ sides: 10, value: t, tens: true, color: i === 0 ? 'a' : 'b' })).concat([{ sides: 10, value: d.units, zero: true, color: 'c' }]);
    const v = +r.roll;
    if (v >= 1 && v <= 100 && Number.isInteger(v)) return [{ sides: 10, value: v === 100 ? 0 : Math.floor(v / 10) * 10, tens: true }, { sides: 10, value: v % 10, zero: true, color: 'c' }];
    return [];
  }
  /** Würfel aus einem Würfelausdruck (Dice.roll) ableiten */
  function fromExpr(r) {
    const out = [];
    (r && r.parts || []).forEach(p => {
      if (p.type !== 'dice') return;
      p.rolls.forEach(v => {
        if (p.sides === 100) out.push({ sides: 10, value: v === 100 ? 0 : Math.floor(v / 10) * 10, tens: true }, { sides: 10, value: v % 10, zero: true, color: 'c' });
        else out.push({ sides: p.sides, value: v, color: 'a' });
      });
    });
    return out;
  }

  root.Dice3D = { roll, fromResult, fromExpr, finish, setEnabled: v => { enabled = v !== false; }, geometry };
})(typeof window !== 'undefined' ? window : globalThis);
