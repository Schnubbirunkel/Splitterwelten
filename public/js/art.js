/* Splitterwelten – Bilder für Anmeldung, Übersicht und Kampagnenkarten (SVG, keine Abhängigkeiten) */
(function (root) {
  'use strict';

  /** Kleine Welt-Szenen im Feld 200 × 140, ohne ids (mehrfach verwendbar) */
  const WORLDS = {
    // Cthulhu: Sturm über grüner See, Tentakel, kleines Boot
    coc: `<rect width="200" height="140" fill="#0c1f1c"/><rect y="0" width="200" height="70" fill="#123029"/>
      <circle cx="150" cy="34" r="14" fill="#cfe5d2" opacity=".75"/><path d="M0 40 q30-14 60-4 q30 10 60-6 q40-16 80 2 V0 H0z" fill="#0a1916" opacity=".8"/>
      <path d="M0 86 q25-6 50 0 t50 0 t50 0 t50 0 V140 H0z" fill="#081513"/>
      <path class="w-tent" d="M58 140 C52 112 70 100 62 80 C56 66 66 58 74 62 C68 66 66 74 72 84 C80 100 70 116 78 140z" fill="#1e4a3e"/>
      <path class="w-tent t2" d="M128 140 C134 118 118 104 126 88 C132 76 124 66 116 70 C122 74 122 80 118 90 C110 106 122 120 116 140z" fill="#1a4438"/>
      <path d="M92 92 l22 0 -4 6 -14 0z" fill="#2a2620"/><path d="M103 92 v-16 l8 12z" fill="#b9b49c"/>
      <g stroke="#2f6e5c" stroke-width="1.2" fill="none" opacity=".7"><path d="M10 104 q10-4 20 0M150 110 q10-4 20 0M84 122 q10-4 20 0"/></g>`,
    // Delta Green: Stadt bei Nacht, Funkturm, Suchscheinwerfer
    dg: `<rect width="200" height="140" fill="#11150f"/><path d="M0 0h200v80H0z" fill="#1a2016"/>
      <polygon class="w-search" points="40,140 18,0 52,0" fill="#e8dca0" opacity=".14"/>
      <g fill="#0b0e0a"><rect x="0" y="78" width="26" height="62"/><rect x="24" y="62" width="22" height="78"/><rect x="46" y="88" width="30" height="52"/><rect x="76" y="54" width="18" height="86"/><rect x="94" y="72" width="34" height="68"/><rect x="128" y="84" width="20" height="56"/><rect x="148" y="66" width="26" height="74"/><rect x="174" y="90" width="26" height="50"/></g>
      <path d="M84 54 l2-30 2 30" stroke="#0b0e0a" stroke-width="2" fill="none"/><circle class="w-blink" cx="86" cy="23" r="2" fill="#e04b3a"/>
      <g fill="#d9c47a" opacity=".85"><rect x="29" y="70" width="3" height="4"/><rect x="37" y="82" width="3" height="4"/><rect x="99" y="80" width="3" height="4"/><rect x="113" y="92" width="3" height="4"/><rect x="153" y="74" width="3" height="4"/><rect x="162" y="96" width="3" height="4"/><rect x="52" y="96" width="3" height="4"/></g>
      <g transform="translate(132 30)" fill="#c9b26a" opacity=".9"><rect x="-10" y="-6" width="26" height="18" fill="#d6cfb4"/><rect x="-10" y="-6" width="10" height="4" fill="#b8ae8c"/><text x="3" y="7" font-size="6" font-family="Special Elite, monospace" fill="#8c1f1f" text-anchor="middle">TOP</text></g>`,
    // Neo-Noir: Neonstadt im Regen, Gleiter
    br: `<rect width="200" height="140" fill="#0a0814"/><rect width="200" height="90" fill="#1a0b26"/><circle cx="160" cy="40" r="30" fill="#ff7a1a" opacity=".22"/>
      <g fill="#06050c"><rect x="6" y="40" width="22" height="100"/><rect x="34" y="20" width="18" height="120"/><rect x="58" y="56" width="28" height="84"/><rect x="92" y="10" width="20" height="130"/><rect x="118" y="46" width="26" height="94"/><rect x="150" y="28" width="16" height="112"/><rect x="172" y="60" width="28" height="80"/></g>
      <g class="w-neon"><rect x="60" y="66" width="22" height="8" fill="none" stroke="#ff3fa4" stroke-width="1.6"/><rect x="120" y="58" width="6" height="26" fill="none" stroke="#36d6e7" stroke-width="1.6"/><path d="M36 30h14M36 36h10" stroke="#36d6e7" stroke-width="1.4"/></g>
      <g fill="#36d6e7" opacity=".7"><rect x="10" y="50" width="2" height="3"/><rect x="18" y="70" width="2" height="3"/><rect x="96" y="30" width="2" height="3"/><rect x="104" y="60" width="2" height="3"/><rect x="154" y="50" width="2" height="3"/><rect x="178" y="80" width="2" height="3"/></g>
      <g class="w-car"><path d="M0 0 l14 0 4 3 -22 0z" fill="#d7e3ee"/><circle cx="-2" cy="2" r="1.2" fill="#ff7a1a"/></g>
      <g class="w-rain" stroke="#8fa3b6" stroke-width=".6" opacity=".45"><path d="M20 0l-6 30M60 10l-6 30M100 0l-6 30M140 14l-6 30M180 4l-6 30M40 60l-6 30M120 70l-6 30M170 80l-6 30"/></g>`,
    // Cyberpunk: Hochstraße, Motorrad mit Lichtspur, Holo-Werbung, gelbe Gefahrenfarbe
    cp: `<rect width="200" height="140" fill="#07060a"/><rect width="200" height="84" fill="#160c1c"/><rect y="60" width="200" height="30" fill="#fcee0a" opacity=".12"/>
      <g fill="#0b0a10"><rect x="4" y="30" width="24" height="110"/><rect x="30" y="8" width="26" height="132"/><rect x="60" y="44" width="18" height="96"/><rect x="132" y="18" width="30" height="122"/><rect x="166" y="38" width="22" height="102"/><rect x="186" y="56" width="14" height="84"/></g>
      <g class="w-holo"><path d="M84 18 h38 v40 h-38z" fill="#00f0ff" opacity=".18"/><circle cx="103" cy="32" r="8" fill="none" stroke="#00f0ff" stroke-width="1.5"/><path d="M92 54 q11-14 22 0" fill="none" stroke="#00f0ff" stroke-width="1.5"/><path d="M84 18 h38 v40 h-38z" fill="none" stroke="#00f0ff" stroke-width=".8"/></g>
      <g fill="#fcee0a" opacity=".85"><rect x="36" y="20" width="3" height="3"/><rect x="44" y="40" width="3" height="3"/><rect x="138" y="30" width="3" height="3"/><rect x="150" y="56" width="3" height="3"/><rect x="170" y="48" width="3" height="3"/><rect x="10" y="44" width="3" height="3"/></g>
      <rect x="136" y="70" width="22" height="7" fill="#ff003c" class="w-neon"/>
      <path d="M0 96 L200 88 L200 98 L0 106z" fill="#1d1b24"/><path d="M0 106 L200 98" stroke="#fcee0a" stroke-width="1.4" stroke-dasharray="8 6"/>
      <g fill="#0b0a10"><rect x="40" y="104" width="6" height="36"/><rect x="150" y="98" width="6" height="42"/></g>
      <g class="w-bike"><path d="M-60 0 L0 0" stroke="#ff003c" stroke-width="2.4" opacity=".8"/><path d="M-90 0 L-60 0" stroke="#ff003c" stroke-width="1.2" opacity=".4"/><path d="M0 -4 l10 0 4 4 -16 0z" fill="#e8e8f0"/><circle cx="1" cy="1" r="2.4" fill="#111"/><circle cx="13" cy="1" r="2.4" fill="#111"/><circle cx="16" cy="-1" r="1.4" fill="#fcee0a"/></g>
      <rect class="w-glitch" x="0" y="40" width="200" height="6" fill="#00f0ff" opacity="0"/>`,
    // Aventurien-Fantasy: Burg auf grünem Hügel, Abendgold
    dsa: `<rect width="200" height="140" fill="#2a3a22"/><rect width="200" height="80" fill="#c98a3c"/><rect width="200" height="40" fill="#7b4a2a"/>
      <circle cx="46" cy="58" r="16" fill="#f6d58a" opacity=".9"/>
      <path d="M0 96 q50-30 100-10 q50 20 100-8 V140 H0z" fill="#2f5a30"/><path d="M0 116 q60-20 120 0 t80 -6 V140 H0z" fill="#1f3f22"/>
      <g fill="#3b3226"><rect x="118" y="52" width="40" height="34"/><rect x="112" y="40" width="12" height="46"/><rect x="152" y="36" width="12" height="50"/><rect x="132" y="30" width="10" height="24"/>
      <path d="M110 40l8-10 8 10zM150 36l8-12 8 12zM130 30l7-10 7 10z"/></g>
      <rect x="134" y="66" width="8" height="20" fill="#1c160f"/>
      <path class="w-flag" d="M158 24 v-10 l10 3 -10 3" fill="#2f6b45" stroke="#3b3226" stroke-width="1"/>
      <g fill="#183218"><path d="M10 110 l6-18 6 18zM24 112 l7-22 7 22zM40 114 l6-16 6 16zM176 112 l6-18 6 18z"/></g>`,
    // 5e-Fantasy: Berge, Drache vor glühendem Himmel
    dnd: `<rect width="200" height="140" fill="#2a0d10"/><rect width="200" height="90" fill="#5c1a16"/><rect width="200" height="44" fill="#8a2c1a"/>
      <circle cx="100" cy="86" r="34" fill="#f0a050" opacity=".35"/>
      <path d="M0 110 L34 62 L52 84 L80 40 L108 86 L126 66 L160 104 L180 80 L200 96 V140 H0z" fill="#1c0a0b"/>
      <path d="M80 40 L72 52 L80 50 L88 54z" fill="#e6d6c8" opacity=".6"/>
      <g class="w-dragon" fill="#140608"><path d="M0 0 C8 -4 14 -2 18 2 C24 -8 36 -12 46 -8 C38 -6 30 0 26 6 C32 6 38 8 40 12 C32 10 24 10 20 12 C16 16 10 16 6 14 C2 12 -4 10 -10 12 C-6 8 -4 4 0 0z"/></g>
      <rect x="150" y="60" width="8" height="44" fill="#1c0a0b"/><path d="M147 60l7-12 7 12z" fill="#1c0a0b"/><rect x="152" y="66" width="3" height="4" fill="#f0a050"/>`,
  };
  const COLORS = { cp: '#fcee0a', coc: '#46c7a0', dg: '#d4b764', br: '#ff3fa4', dsa: '#e3b45a', dnd: '#ef5a3c' };
  const world = sys => WORLDS[sys] || WORLDS.coc;

  /** Splitter: Umriss (Punkte im eigenen 200×140-Feld) */
  const SHARDS = [
    '8,18 120,0 196,40 172,126 60,140 0,92',
    '20,0 200,22 186,110 110,140 0,118 12,52',
    '0,30 92,0 200,10 178,140 24,124',
    '30,0 168,6 200,70 150,140 10,132 0,48',
    '0,10 140,0 200,60 190,132 70,140 14,104',
  ];

  function shard(sys, i, x, y, s, rot, uid) {
    const pts = SHARDS[i % SHARDS.length];
    const c = COLORS[sys];
    return `<g class="sw-shard sh${i}" transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><g class="sw-float">
      <clipPath id="swc-${uid}"><polygon points="${pts}"/></clipPath>
      <polygon points="${pts}" fill="${c}" opacity=".35" class="sw-halo"/>
      <g clip-path="url(#swc-${uid})">${world(sys)}<polygon points="${pts}" class="sw-sheen" fill="url(#swSheen)"/></g>
      <polygon points="${pts}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round" class="sw-edge"/>
    </g></g>`;
  }

  const DEFS = `<defs>
    <linearGradient id="swSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070912"/><stop offset=".55" stop-color="#0d1622"/><stop offset="1" stop-color="#101c1d"/></linearGradient>
    <radialGradient id="swNeb1" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#3d2a6e" stop-opacity=".55"/><stop offset="1" stop-color="#3d2a6e" stop-opacity="0"/></radialGradient>
    <radialGradient id="swNeb2" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#1f6b5c" stop-opacity=".45"/><stop offset="1" stop-color="#1f6b5c" stop-opacity="0"/></radialGradient>
    <linearGradient id="swBeam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff1c4" stop-opacity=".6"/><stop offset="1" stop-color="#fff1c4" stop-opacity="0"/></linearGradient>
    <linearGradient id="swSheen" x1="0" y1="0" x2="1" y2="1"><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".35"/><stop offset=".7" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <radialGradient id="swLamp" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff3c8" stop-opacity=".9"/><stop offset="1" stop-color="#fff3c8" stop-opacity="0"/></radialGradient>
  </defs>`;

  function stars(n, w, h, seed) {
    let s = seed || 7; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    let out = '';
    for (let i = 0; i < n; i++) out += `<circle class="sw-star st${i % 4}" cx="${(rnd() * w).toFixed(1)}" cy="${(rnd() * h).toFixed(1)}" r="${(0.5 + rnd() * 1.3).toFixed(1)}"/>`;
    return `<g fill="#e8eefc">${out}</g>`;
  }

  /** Leuchtturm auf einer schwebenden Felsscholle; (cx, top) = Fuß des Turms */
  function lighthouse(cx, base, k) {
    k = k || 1;
    const X = v => (cx + v * k).toFixed(1), Y = v => (base + v * k).toFixed(1);
    const lampY = base - 168 * k;
    const bl = k < 1 ? 128 : 900, bw = k < 1 ? 34 : 120; // Lichtkegel: Länge, halbe Breite
    return `<g class="sw-island">
      <path d="M${X(-120)} ${Y(0)} C${X(-80)} ${Y(-14)} ${X(70)} ${Y(-16)} ${X(124)} ${Y(0)} L${X(96)} ${Y(30)} L${X(70)} ${Y(42)} L${X(40)} ${Y(86)} L${X(14)} ${Y(70)} L${X(-4)} ${Y(118)} L${X(-26)} ${Y(66)} L${X(-60)} ${Y(56)} L${X(-92)} ${Y(26)}Z" fill="#141a1e"/>
      <path d="M${X(-120)} ${Y(0)} C${X(-80)} ${Y(-14)} ${X(70)} ${Y(-16)} ${X(124)} ${Y(0)} L${X(110)} ${Y(8)} C${X(60)} ${Y(-2)} ${X(-60)} ${Y(-2)} ${X(-108)} ${Y(10)}Z" fill="#26302f"/>
      <path class="sw-crack" d="M${X(-70)} ${Y(8)} L${X(-50)} ${Y(30)} L${X(-30)} ${Y(26)} L${X(-12)} ${Y(64)} M${X(30)} ${Y(6)} L${X(44)} ${Y(30)} L${X(62)} ${Y(34)} M${X(-4)} ${Y(14)} L${X(6)} ${Y(44)}" stroke="#7ff0d8" stroke-width="${(1.6 * k).toFixed(1)}" fill="none" stroke-linecap="round"/>
      <g fill="#141a1e"><polygon class="sw-debris d1" points="${X(-40)},${Y(96)} ${X(-30)},${Y(92)} ${X(-34)},${Y(106)}"/><polygon class="sw-debris d2" points="${X(30)},${Y(100)} ${X(42)},${Y(98)} ${X(36)},${Y(112)}"/><polygon class="sw-debris d3" points="${X(4)},${Y(132)} ${X(12)},${Y(130)} ${X(8)},${Y(140)}"/></g>
      <path d="M${X(-60)} ${Y(-4)} q4-16 8 0M${X(70)} ${Y(-4)} q3-12 6 0" stroke="#0e1416" stroke-width="${(3 * k).toFixed(1)}" fill="none"/>
    </g>
    <g class="sw-beams" style="transform-origin:${cx}px ${lampY}px"><polygon points="${cx},${lampY} ${cx + bl},${lampY - bw} ${cx + bl},${lampY + bw}" fill="url(#swBeam)"/><polygon points="${cx},${lampY} ${cx - bl},${lampY - bw} ${cx - bl},${lampY + bw}" fill="url(#swBeam)" opacity=".7"/></g>
    <g class="sw-tower">
      <path d="M${X(-15)} ${Y(-4)} L${X(-9)} ${Y(-150)} L${X(9)} ${Y(-150)} L${X(15)} ${Y(-4)}Z" fill="#d9d1b9"/>
      <path d="M${X(-13)} ${Y(-40)}h${26 * k}M${X(-11)} ${Y(-80)}h${22 * k}M${X(-10)} ${Y(-118)}h${20 * k}" stroke="#8a2a2a" stroke-width="${(9 * k).toFixed(1)}"/>
      <rect x="${X(-16)}" y="${Y(-176)}" width="${32 * k}" height="${26 * k}" fill="#24262a"/>
      <rect class="sw-lampglass" x="${X(-10)}" y="${Y(-172)}" width="${20 * k}" height="${18 * k}" fill="#ffe9a6"/>
      <path d="M${X(-20)} ${Y(-176)} L${X(0)} ${Y(-196)} L${X(20)} ${Y(-176)}Z" fill="#24262a"/>
      <circle class="sw-lamp" cx="${cx}" cy="${lampY}" r="${40 * k}" fill="url(#swLamp)"/>
    </g>`;
  }

  /** Großes Bild für die Anmeldung (600 × 900, mittig wichtig) */
  function authArt() {
    return `<svg viewBox="0 0 600 900" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" class="sw-art">${DEFS}
      <rect width="600" height="900" fill="url(#swSky)"/>
      <ellipse cx="140" cy="260" rx="260" ry="180" fill="url(#swNeb1)" class="sw-neb"/><ellipse cx="470" cy="620" rx="240" ry="200" fill="url(#swNeb2)" class="sw-neb n2"/>
      ${stars(90, 600, 900, 11)}
      <g class="sw-moon"><circle cx="470" cy="190" r="44" fill="#d9d3bd"/><path d="M448 152 L466 186 L458 206 L476 232" stroke="#0d1622" stroke-width="3" fill="none"/>
        <path class="sw-moonbit" d="M500 160 L514 176 L506 190 L492 178Z" fill="#d9d3bd"/></g>
      ${lighthouse(300, 560, 1)}
      ${shard('dnd', 0, 60, 120, .9, -12, 'a1')}
      ${shard('br', 1, 360, 300, .78, 10, 'a2')}
      ${shard('coc', 2, 30, 360, .82, 8, 'a3')}
      ${shard('dsa', 3, 400, 520, .8, -8, 'a4')}
      ${shard('dg', 4, 70, 610, .7, 14, 'a5')}
      ${shard('cp', 1, 410, 680, .66, -10, 'a6')}
      <g class="sw-motes" fill="#bfeee2">${[[120, 820], [210, 860], [330, 840], [420, 880], [520, 830], [260, 760], [470, 760]].map(([x, y], i) => `<circle class="sw-mote m${i}" cx="${x}" cy="${y}" r="${1.2 + (i % 3) * 0.6}"/>`).join('')}</g>
    </svg>`;
  }

  /** Bild für die Übersicht (Splitter kreisen um den Leuchtturm) */
  function homeArt() {
    return `<svg viewBox="0 0 400 300" width="100%" height="100%" class="sw-art home-art">${DEFS}
      <ellipse cx="200" cy="150" rx="190" ry="130" fill="url(#swNeb1)" class="sw-neb"/>
      ${stars(30, 400, 300, 5)}
      ${lighthouse(200, 230, .55)}
      ${shard('coc', 2, 20, 40, .42, -10, 'h1')}
      ${shard('dnd', 0, 300, 20, .4, 12, 'h2')}
      ${shard('br', 1, 290, 160, .38, -6, 'h3')}
      ${shard('dsa', 3, 30, 175, .38, 8, 'h4')}
      ${shard('dg', 4, 150, 6, .3, 4, 'h5')}
      ${shard('cp', 3, 296, 236, .3, -8, 'h6')}
    </svg>`;
  }

  /** Hintergrund einer Kampagnenkarte */
  function cardArt(sys) {
    return `<svg viewBox="0 0 200 140" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">${world(sys)}</svg>`;
  }

  root.Art = { authArt, homeArt, cardArt, COLORS };
})(typeof window !== 'undefined' ? window : globalThis);
