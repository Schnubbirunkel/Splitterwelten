/* Splitterwelten – Würfel
 * Kryptografisch sichere Würfel, Würfelnotation (2d6+1d4-1) und d100 mit Bonus-/Maluswürfeln.
 * Läuft im Browser (window.Dice) und in Node (module.exports).
 */
(function (root) {
  'use strict';

  let customRng = null;

  /** Ganzzahl 1..n */
  function die(n) {
    if (customRng) return Math.floor(customRng() * n) + 1;
    const c = (typeof crypto !== 'undefined') ? crypto : null;
    if (c && c.getRandomValues) {
      // Rejection Sampling gegen Modulo-Bias
      const max = Math.floor(0x100000000 / n) * n;
      const a = new Uint32Array(1);
      do { c.getRandomValues(a); } while (a[0] >= max);
      return (a[0] % n) + 1;
    }
    return Math.floor(Math.random() * n) + 1;
  }

  /** Für Tests: deterministische Zufallsquelle setzen (Funktion -> [0,1)) oder null */
  function setRng(fn) { customRng = fn; }

  const TERM = /([+-]?)\s*(\d*)\s*[dDwW]\s*(\d+)|([+-]?)\s*(\d+)/g;

  /** Prüft, ob ein Ausdruck gültige Würfelnotation ist */
  function isValid(expr) {
    if (expr === null || expr === undefined) return false;
    const s = String(expr).replace(/\s+/g, '');
    if (!s) return false;
    return /^[+-]?(\d*[dDwW]\d+|\d+)([+-](\d*[dDwW]\d+|\d+))*$/.test(s);
  }

  /**
   * Würfelt einen Ausdruck wie "1d6+1d4+2" oder "2W6-1".
   * opts.max = true -> alle Würfel zeigen das Maximum (z. B. extremer Erfolg mit Stichwaffe).
   * Rückgabe: { expr, total, parts:[{type:'dice'|'mod', sign, count, sides, rolls, sum}] }
   */
  function roll(expr, opts) {
    opts = opts || {};
    if (typeof expr === 'number') return { expr: String(expr), total: expr, parts: [{ type: 'mod', sign: 1, sum: expr }] };
    const s = String(expr || '0').replace(/\s+/g, '');
    if (!isValid(s)) throw new Error('Ungültige Würfelnotation: ' + expr);
    const parts = [];
    let total = 0;
    TERM.lastIndex = 0;
    let m;
    while ((m = TERM.exec(s)) !== null) {
      if (m[3] !== undefined) {
        const sign = m[1] === '-' ? -1 : 1;
        const count = Math.min(parseInt(m[2] || '1', 10), 100);
        const sides = Math.max(1, Math.min(parseInt(m[3], 10), 1000));
        const rolls = [];
        for (let i = 0; i < count; i++) rolls.push(opts.max ? sides : die(sides));
        const sum = rolls.reduce((a, b) => a + b, 0) * sign;
        parts.push({ type: 'dice', sign, count, sides, rolls, sum });
        total += sum;
      } else if (m[5] !== undefined) {
        const sign = m[4] === '-' ? -1 : 1;
        const sum = parseInt(m[5], 10) * sign;
        parts.push({ type: 'mod', sign, sum });
        total += sum;
      }
    }
    return { expr: s, total, parts };
  }

  /** Maximalwert eines Ausdrucks */
  function maxOf(expr) { return roll(expr, { max: true }).total; }

  /** Lesbare Darstellung, z. B. "1d6[4] + 2 = 6" */
  function describe(r) {
    const segs = r.parts.map((p, i) => {
      const sign = p.sign < 0 ? '−' : (i === 0 ? '' : '+');
      if (p.type === 'dice') return `${sign}${p.count}d${p.sides}[${p.rolls.join(',')}]`;
      return `${sign}${Math.abs(p.sum)}`;
    });
    return segs.join(' ') + ' = ' + r.total;
  }

  /**
   * d100 mit Bonus-/Maluswürfeln (Zehnerwürfel). net > 0 Bonus, net < 0 Malus.
   * 00 + 0 ergibt 100. Rückgabe: { value, units, tens:[...], chosenTens, net }
   */
  function d100(net) {
    net = Math.max(-2, Math.min(2, net | 0));
    const units = die(10) - 1;               // 0..9
    const n = 1 + Math.abs(net);
    const tens = [];
    for (let i = 0; i < n; i++) tens.push((die(10) - 1) * 10); // 0..90
    const val = t => { const v = t + units; return v === 0 ? 100 : v; };
    let chosen = tens[0];
    if (net > 0) chosen = tens.reduce((a, b) => (val(b) < val(a) ? b : a));
    if (net < 0) chosen = tens.reduce((a, b) => (val(b) > val(a) ? b : a));
    return { value: val(chosen), units, tens, chosenTens: chosen, net };
  }

  const api = { die, roll, d100, isValid, maxOf, describe, setRng };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Dice = api;
})(typeof window !== 'undefined' ? window : globalThis);
