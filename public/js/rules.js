/* Splitterwelten – Regel-Engine
 * Prozentsystem (d100) in zwei Varianten:
 *   'coc' – Cthulhu-Stil (1920er): Erfolgsgrade, Bonus-/Maluswürfel, Pushen, Glück, Stabilität.
 *   'dg'  – Delta-Green-Stil (Gegenwart): ±20/±40-Modifikatoren, Pasch-Kritische, Breaking Point.
 * Eigene Texte, keine Regeltexte aus Verlagsbüchern. Spielmechaniken sind nachgebildet.
 */
(function (root) {
  'use strict';
  const Dice = (typeof module !== 'undefined' && module.exports) ? require('./dice.js') : root.Dice;

  // ---------------------------------------------------------------- Fertigkeiten
  // [id, en, de, base]  base: Zahl oder Funktion(stats)
  const COC_SKILLS = [
    ['accounting', 'Accounting', 'Buchführung', 5],
    ['anthropology', 'Anthropology', 'Anthropologie', 1],
    ['appraise', 'Appraise', 'Schätzen', 5],
    ['archaeology', 'Archaeology', 'Archäologie', 1],
    ['art', 'Art/Craft', 'Kunst/Handwerk', 5],
    ['charm', 'Charm', 'Charme', 15],
    ['climb', 'Climb', 'Klettern', 20],
    ['credit', 'Credit Rating', 'Finanzkraft', 0],
    ['mythos', 'Cthulhu Mythos', 'Cthulhu-Mythos', 0],
    ['disguise', 'Disguise', 'Verkleiden', 5],
    ['dodge', 'Dodge', 'Ausweichen', s => Math.floor(s.DEX / 2)],
    ['drive', 'Drive Auto', 'Autofahren', 20],
    ['elecrepair', 'Electrical Repair', 'Elektrische Reparaturen', 10],
    ['fasttalk', 'Fast Talk', 'Überreden', 5],
    ['brawl', 'Fighting (Brawl)', 'Nahkampf (Handgemenge)', 25],
    ['handgun', 'Firearms (Handgun)', 'Schusswaffen (Faustfeuerwaffe)', 20],
    ['rifle', 'Firearms (Rifle/Shotgun)', 'Schusswaffen (Gewehr/Flinte)', 25],
    ['firstaid', 'First Aid', 'Erste Hilfe', 30],
    ['history', 'History', 'Geschichtswissen', 5],
    ['intimidate', 'Intimidate', 'Einschüchtern', 15],
    ['jump', 'Jump', 'Springen', 20],
    ['otherlang', 'Language (Other)', 'Fremdsprache', 1],
    ['ownlang', 'Language (Own)', 'Muttersprache', s => s.EDU],
    ['law', 'Law', 'Rechtswesen', 5],
    ['library', 'Library Use', 'Bibliotheksnutzung', 20],
    ['listen', 'Listen', 'Horchen', 20],
    ['locksmith', 'Locksmith', 'Schlosserei', 1],
    ['mechrepair', 'Mechanical Repair', 'Mechanische Reparaturen', 10],
    ['medicine', 'Medicine', 'Medizin', 1],
    ['natural', 'Natural World', 'Naturkunde', 10],
    ['navigate', 'Navigate', 'Orientierung', 10],
    ['occult', 'Occult', 'Okkultismus', 5],
    ['persuade', 'Persuade', 'Überzeugen', 10],
    ['pilot', 'Pilot', 'Steuern (Boot/Flugzeug)', 1],
    ['psychology', 'Psychology', 'Psychologie', 10],
    ['psychoanalysis', 'Psychoanalysis', 'Psychoanalyse', 1],
    ['ride', 'Ride', 'Reiten', 5],
    ['science', 'Science', 'Naturwissenschaft', 1],
    ['sleight', 'Sleight of Hand', 'Fingerfertigkeit', 10],
    ['spot', 'Spot Hidden', 'Verborgenes erkennen', 25],
    ['stealth', 'Stealth', 'Heimlichkeit', 20],
    ['survival', 'Survival', 'Überleben', 10],
    ['swim', 'Swim', 'Schwimmen', 20],
    ['throw', 'Throw', 'Werfen', 20],
    ['track', 'Track', 'Spurensuche', 10],
  ];

  const DG_SKILLS = [
    ['accounting', 'Accounting', 'Buchführung', 10],
    ['alertness', 'Alertness', 'Wachsamkeit', 20],
    ['anthropology', 'Anthropology', 'Anthropologie', 0],
    ['archaeology', 'Archeology', 'Archäologie', 0],
    ['art', 'Art', 'Kunst', 0],
    ['artillery', 'Artillery', 'Artillerie', 0],
    ['athletics', 'Athletics', 'Athletik', 30],
    ['bureaucracy', 'Bureaucracy', 'Bürokratie', 10],
    ['computer', 'Computer Science', 'Informatik', 0],
    ['craft', 'Craft', 'Handwerk', 0],
    ['criminology', 'Criminology', 'Kriminologie', 10],
    ['demolitions', 'Demolitions', 'Sprengstoffe', 0],
    ['disguise', 'Disguise', 'Verkleiden', 10],
    ['dodge', 'Dodge', 'Ausweichen', 30],
    ['drive', 'Drive', 'Fahren', 20],
    ['firearms', 'Firearms', 'Schusswaffen', 20],
    ['firstaid', 'First Aid', 'Erste Hilfe', 10],
    ['forensics', 'Forensics', 'Forensik', 0],
    ['heavymach', 'Heavy Machinery', 'Schwere Maschinen', 10],
    ['heavyweap', 'Heavy Weapons', 'Schwere Waffen', 0],
    ['history', 'History', 'Geschichte', 10],
    ['humint', 'HUMINT', 'HUMINT', 10],
    ['law', 'Law', 'Recht', 0],
    ['medicine', 'Medicine', 'Medizin', 0],
    ['melee', 'Melee Weapons', 'Nahkampfwaffen', 30],
    ['milsci', 'Military Science', 'Militärwissenschaft', 0],
    ['navigate', 'Navigate', 'Navigation', 10],
    ['occult', 'Occult', 'Okkultismus', 10],
    ['persuade', 'Persuade', 'Überzeugen', 20],
    ['pharmacy', 'Pharmacy', 'Pharmazie', 0],
    ['pilot', 'Pilot', 'Steuern', 0],
    ['psychotherapy', 'Psychotherapy', 'Psychotherapie', 10],
    ['ride', 'Ride', 'Reiten', 10],
    ['science', 'Science', 'Naturwissenschaft', 0],
    ['search', 'Search', 'Durchsuchen', 20],
    ['sigint', 'SIGINT', 'SIGINT', 0],
    ['stealth', 'Stealth', 'Heimlichkeit', 10],
    ['surgery', 'Surgery', 'Chirurgie', 0],
    ['survival', 'Survival', 'Überleben', 10],
    ['swim', 'Swim', 'Schwimmen', 20],
    ['unarmed', 'Unarmed Combat', 'Waffenloser Kampf', 40],
    ['unnatural', 'Unnatural', 'Das Unnatürliche', 0],
  ];

  // ---------------------------------------------------------------- Berufe
  // bonus: Punkte, die auf den Grundwert addiert werden
  const COC_OCCUPATIONS = [
    { id: 'professor', en: 'Professor', de: 'Professor/in', credit: 30,
      bonus: { library: 50, history: 35, otherlang: 40, psychology: 25, archaeology: 30, occult: 15, persuade: 20 } },
    { id: 'journalist', en: 'Journalist', de: 'Journalist/in', credit: 15,
      bonus: { fasttalk: 40, library: 40, history: 25, psychology: 25, spot: 20, persuade: 25, art: 30 } },
    { id: 'pi', en: 'Private Investigator', de: 'Privatdetektiv/in', credit: 15,
      bonus: { spot: 35, listen: 30, psychology: 30, law: 25, locksmith: 30, handgun: 30, stealth: 20, disguise: 15 } },
    { id: 'doctor', en: 'Physician', de: 'Arzt/Ärztin', credit: 40,
      bonus: { medicine: 55, firstaid: 30, psychology: 30, science: 40, otherlang: 15, persuade: 15 } },
    { id: 'antiquarian', en: 'Antiquarian', de: 'Antiquar/in', credit: 35,
      bonus: { appraise: 45, history: 40, library: 40, otherlang: 30, occult: 20, spot: 15, charm: 10 } },
    { id: 'police', en: 'Police Detective', de: 'Kriminalbeamter/in', credit: 15,
      bonus: { spot: 30, psychology: 30, law: 30, handgun: 35, brawl: 20, intimidate: 25, listen: 15 } },
    { id: 'occultist', en: 'Occultist', de: 'Okkultist/in', credit: 25,
      bonus: { occult: 55, library: 35, history: 35, otherlang: 30, anthropology: 25, psychology: 10 } },
    { id: 'drifter', en: 'Drifter', de: 'Landstreicher/in', credit: 0,
      bonus: { climb: 25, jump: 20, listen: 25, stealth: 35, survival: 30, fasttalk: 30, brawl: 15, sleight: 15 } },
  ];

  const DG_OCCUPATIONS = [
    { id: 'fbi', en: 'Federal Agent', de: 'Bundesagent/in', bonus: { alertness: 30, bureaucracy: 30, criminology: 40, firearms: 30, humint: 50, law: 25, persuade: 30, search: 30, unarmed: 20 } },
    { id: 'cdc', en: 'Epidemiologist', de: 'Epidemiologe/in', bonus: { medicine: 50, science: 60, firstaid: 30, bureaucracy: 30, computer: 20, forensics: 30, pharmacy: 30, search: 20 } },
    { id: 'soldier', en: 'Special Operator', de: 'Spezialkräfte', bonus: { alertness: 40, athletics: 30, demolitions: 30, firearms: 50, heavyweap: 30, milsci: 40, navigate: 30, stealth: 30, survival: 30, swim: 20 } },
    { id: 'police', en: 'Police Officer', de: 'Polizist/in', bonus: { alertness: 40, bureaucracy: 30, criminology: 30, drive: 30, firearms: 20, humint: 40, law: 30, melee: 20, unarmed: 20, search: 20 } },
    { id: 'hacker', en: 'Computer Scientist', de: 'Informatiker/in', bonus: { computer: 60, sigint: 40, science: 30, craft: 30, accounting: 20, search: 20, bureaucracy: 10 } },
    { id: 'anthro', en: 'Anthropologist', de: 'Anthropologe/in', bonus: { anthropology: 50, archaeology: 30, history: 40, occult: 20, persuade: 20, navigate: 20, survival: 20, humint: 20 } },
    { id: 'physician', en: 'Physician', de: 'Arzt/Ärztin', bonus: { medicine: 60, firstaid: 30, pharmacy: 50, science: 30, surgery: 40, psychotherapy: 20, bureaucracy: 20 } },
    { id: 'analyst', en: 'Intelligence Analyst', de: 'Nachrichtenanalyst/in', bonus: { bureaucracy: 40, computer: 30, criminology: 20, history: 30, humint: 40, sigint: 30, persuade: 20, search: 20 } },
  ];

  // ---------------------------------------------------------------- Systeme
  const SYSTEMS = {
    coc: {
      id: 'coc',
      name: { de: 'Cthulhu-Stil (1920er)', en: 'Cthulhu style (1920s)' },
      gm: { de: 'Spielleiter', en: 'Keeper' },
      stats: ['STR', 'CON', 'SIZ', 'DEX', 'APP', 'INT', 'POW', 'EDU'],
      statNames: {
        de: { STR: 'Stärke', CON: 'Konstitution', SIZ: 'Größe', DEX: 'Geschicklichkeit', APP: 'Erscheinung', INT: 'Intelligenz', POW: 'Mana', EDU: 'Bildung' },
        en: { STR: 'Strength', CON: 'Constitution', SIZ: 'Size', DEX: 'Dexterity', APP: 'Appearance', INT: 'Intelligence', POW: 'Power', EDU: 'Education' },
      },
      skills: COC_SKILLS,
      occupations: COC_OCCUPATIONS,
      difficulties: ['regular', 'hard', 'extreme'],
      mythosSkill: 'mythos',
    },
    dg: {
      id: 'dg',
      name: { de: 'Delta-Green-Stil (Gegenwart)', en: 'Delta Green style (modern)' },
      gm: { de: 'Handler', en: 'Handler' },
      stats: ['STR', 'CON', 'DEX', 'INT', 'POW', 'CHA'],
      statNames: {
        de: { STR: 'Stärke', CON: 'Konstitution', DEX: 'Geschicklichkeit', INT: 'Intelligenz', POW: 'Willenskraft', CHA: 'Charisma' },
        en: { STR: 'Strength', CON: 'Constitution', DEX: 'Dexterity', INT: 'Intelligence', POW: 'Power', CHA: 'Charisma' },
      },
      skills: DG_SKILLS,
      occupations: DG_OCCUPATIONS,
      difficulties: ['easy', 'regular', 'hard', 'veryhard'],
      mythosSkill: 'unnatural',
    },
  };

  const DG_MODS = { veryeasy: 40, easy: 20, regular: 0, hard: -20, veryhard: -40 };
  const LEVEL_RANK = { fumble: 0, fail: 1, regular: 2, hard: 3, extreme: 4, crit: 5 };

  function system(id) { const s = SYSTEMS[id]; if (!s) throw new Error('Unbekanntes Regelsystem: ' + id); return s; }

  // ---------------------------------------------------------------- Abgeleitete Werte
  function cocDamageBonus(str, siz) {
    const t = str + siz;
    if (t <= 64) return { db: '-2', build: -2 };
    if (t <= 84) return { db: '-1', build: -1 };
    if (t <= 124) return { db: '0', build: 0 };
    if (t <= 164) return { db: '1d4', build: 1 };
    if (t <= 204) return { db: '1d6', build: 2 };
    const extra = Math.floor((t - 205) / 80) + 2;
    return { db: extra + 'd6', build: extra + 1 };
  }

  function dgDamageBonus(str) {
    if (str <= 4) return '-2';
    if (str <= 8) return '-1';
    if (str <= 12) return '0';
    if (str <= 16) return '1';
    return '2';
  }

  function derive(ch) {
    const s = ch.stats;
    if (ch.system === 'coc') {
      const hpMax = Math.floor((s.CON + s.SIZ) / 10);
      const mythos = ch.skills.mythos || 0;
      const d = cocDamageBonus(s.STR, s.SIZ);
      ch.hp.max = hpMax;
      ch.mp = ch.mp || { cur: Math.floor(s.POW / 5), max: Math.floor(s.POW / 5) };
      ch.mp.max = Math.floor(s.POW / 5);
      ch.san.max = 99 - mythos;
      ch.damageBonus = d.db;
      ch.build = d.build;
      ch.move = (s.DEX < s.SIZ && s.STR < s.SIZ) ? 7 : (s.DEX > s.SIZ && s.STR > s.SIZ) ? 9 : 8;
    } else {
      ch.hp.max = Math.ceil((s.STR + s.CON) / 2);
      ch.wp = ch.wp || { cur: s.POW, max: s.POW };
      ch.wp.max = s.POW;
      ch.san.max = 99 - (ch.skills.unnatural || 0);
      ch.damageBonus = dgDamageBonus(s.STR);
      if (ch.san.bp === undefined || ch.san.bp === null) ch.san.bp = Math.max(0, ch.san.cur - s.POW);
    }
    ch.hp.cur = Math.min(ch.hp.cur, ch.hp.max);
    ch.san.cur = Math.min(ch.san.cur, ch.san.max);
    return ch;
  }

  // ---------------------------------------------------------------- Charaktererschaffung
  function rollStats(sysId) {
    const s = {};
    if (sysId === 'coc') {
      for (const k of ['STR', 'CON', 'DEX', 'APP', 'POW']) s[k] = Dice.roll('3d6').total * 5;
      for (const k of ['SIZ', 'INT', 'EDU']) s[k] = (Dice.roll('2d6').total + 6) * 5;
    } else {
      // 4W6, niedrigsten streichen
      for (const k of SYSTEMS.dg.stats) {
        const r = [Dice.die(6), Dice.die(6), Dice.die(6), Dice.die(6)].sort((a, b) => a - b);
        s[k] = r[1] + r[2] + r[3];
      }
    }
    return s;
  }

  function baseSkills(sysId, stats) {
    const out = {};
    for (const [id, , , base] of system(sysId).skills) out[id] = typeof base === 'function' ? base(stats) : base;
    return out;
  }

  /** Neuen Charakter erzeugen. opts: { name, occupation, stats (optional), lang } */
  function createCharacter(sysId, opts) {
    opts = opts || {};
    const sys = system(sysId);
    const stats = opts.stats || rollStats(sysId);
    const skills = baseSkills(sysId, stats);
    const occ = sys.occupations.find(o => o.id === opts.occupation) || sys.occupations[0];
    for (const [k, v] of Object.entries(occ.bonus)) if (k in skills) skills[k] = Math.min(skills[k] + v, sysId === 'coc' ? 90 : 80);
    if (sysId === 'coc' && occ.credit !== undefined) skills.credit = occ.credit;

    const ch = {
      system: sysId,
      name: opts.name || '',
      occupation: occ.id,
      age: opts.age || (sysId === 'coc' ? 30 : 35),
      stats,
      skills,
      hp: { cur: 0, max: 0 },
      san: { cur: sysId === 'coc' ? stats.POW : stats.POW * 5, max: 99, start: 0 },
      luck: sysId === 'coc' ? Dice.roll('3d6').total * 5 : 50,
      marks: {},
      conditions: [],
      inventory: [],
      sanLostToday: 0,
      bonds: [],
      notes: '',
    };
    ch.san.start = ch.san.cur;
    ch.sanDayStart = ch.san.cur;
    derive(ch);
    ch.hp.cur = ch.hp.max;
    if (ch.mp) ch.mp.cur = ch.mp.max;
    if (ch.wp) ch.wp.cur = ch.wp.max;
    if (sysId === 'dg') {
      ch.san.bp = Math.max(0, ch.san.cur - stats.POW);
      ch.bonds = [{ name: '', score: stats.CHA }];
    }
    return ch;
  }

  // ---------------------------------------------------------------- Namensauflösung
  function norm(x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, ''); }

  const STAT_ALIASES = {
    STR: ['str', 'strength', 'staerke', 'starke', 'st'],
    CON: ['con', 'constitution', 'konstitution', 'ko'],
    SIZ: ['siz', 'size', 'groesse', 'grosse', 'gr'],
    DEX: ['dex', 'dexterity', 'geschicklichkeit', 'ge', 'gewandtheit'],
    APP: ['app', 'appearance', 'erscheinung', 'er', 'aussehen'],
    INT: ['int', 'intelligence', 'intelligenz', 'idea', 'idee', 'in'],
    POW: ['pow', 'power', 'mana', 'willenskraft', 'ma', 'wille'],
    EDU: ['edu', 'education', 'bildung', 'bi', 'know', 'wissen'],
    CHA: ['cha', 'charisma'],
  };

  /**
   * Löst einen von der KI oder dem Spieler genannten Namen auf.
   * Rückgabe: { kind:'skill'|'stat'|'luck'|'san', id, value, label } oder null
   */
  function resolve(ch, name, lang) {
    lang = lang || 'de';
    const n = norm(name);
    if (!n) return null;
    const sys = system(ch.system);
    if (['luck', 'glueck', 'gluck'].includes(n)) return { kind: 'luck', id: 'luck', value: ch.luck, label: lang === 'de' ? 'Glück' : 'Luck' };
    if (['san', 'sanity', 'stabilitaet', 'stabilitat', 'geistigestabilitaet', 'sanitaet'].includes(n)) return { kind: 'san', id: 'san', value: ch.san.cur, label: lang === 'de' ? 'Stabilität' : 'Sanity' };
    for (const st of sys.stats) {
      const aliases = (STAT_ALIASES[st] || []).concat([norm(sys.statNames.de[st]), norm(sys.statNames.en[st])]);
      if (n === norm(st) || aliases.includes(n) || aliases.some(a => a.length > 3 && n === a + 'probe') || aliases.some(a => a.length > 3 && n === a + 'x5')) {
        const value = ch.system === 'coc' ? ch.stats[st] : ch.stats[st] * 5;
        return { kind: 'stat', id: st, value, label: sys.statNames[lang][st] + (ch.system === 'dg' ? ' ×5' : '') };
      }
    }
    // Fertigkeiten: exakt, dann Präfix, dann Teilstring
    const list = sys.skills.map(([id, en, de]) => ({ id, en, de, keys: [norm(id), norm(en), norm(de)] }));
    let hit = list.find(s => s.keys.includes(n));
    if (!hit) hit = list.find(s => s.keys.some(k => k.startsWith(n) || n.startsWith(k)));
    if (!hit) hit = list.find(s => s.keys.some(k => k.length > 3 && (k.includes(n) || n.includes(k))));
    // eigene Spezialisierungen (z. B. "Kunst (Malerei)")
    if (!hit && ch.custom) {
      const c = Object.keys(ch.custom).find(k => norm(k) === n || norm(k).includes(n));
      if (c) return { kind: 'skill', id: 'custom:' + c, value: ch.custom[c], label: c };
    }
    if (!hit) return null;
    return { kind: 'skill', id: hit.id, value: ch.skills[hit.id] || 0, label: lang === 'de' ? hit.de : hit.en };
  }

  function skillLabel(sysId, id, lang) {
    const s = system(sysId).skills.find(x => x[0] === id);
    if (!s) return id.startsWith('custom:') ? id.slice(7) : id;
    return lang === 'en' ? s[1] : s[2];
  }

  // ---------------------------------------------------------------- Proben
  function cocLevel(roll, target) {
    if (roll === 1) return 'crit';
    if (roll === 100 || (target < 50 && roll >= 96)) return 'fumble';
    if (roll <= Math.floor(target / 5)) return 'extreme';
    if (roll <= Math.floor(target / 2)) return 'hard';
    if (roll <= target) return 'regular';
    return 'fail';
  }

  function dgLevel(roll, target) {
    const doubles = roll < 100 && roll % 11 === 0;
    if (roll === 1) return 'crit';
    if (roll === 100) return 'fumble';
    if (roll <= target) return doubles ? 'crit' : 'regular';
    return doubles ? 'fumble' : 'fail';
  }

  /** Mindest-Erfolgsgrad für Schwierigkeit (CoC) */
  function cocRequired(diff) { return diff === 'extreme' ? 'extreme' : diff === 'hard' ? 'hard' : 'regular'; }
  function cocThreshold(target, diff) { return diff === 'extreme' ? Math.floor(target / 5) : diff === 'hard' ? Math.floor(target / 2) : target; }

  /**
   * Probe ablegen.
   * spec: { name | ref, difficulty, bonus, penalty, modifier, pushed }
   * Rückgabe enthält alles, was UI und KI-Bericht brauchen.
   */
  function check(ch, spec, lang) {
    lang = lang || 'de';
    const ref = spec.ref || resolve(ch, spec.name, lang);
    if (!ref) return { error: 'unknown_skill', name: spec.name };
    const base = Math.max(0, ref.value | 0);
    let res;
    if (ch.system === 'coc') {
      const diff = ['regular', 'hard', 'extreme'].includes(spec.difficulty) ? spec.difficulty : 'regular';
      const net = (spec.bonus | 0) - (spec.penalty | 0);
      const d = Dice.d100(net);
      const level = cocLevel(d.value, base);
      const success = LEVEL_RANK[level] >= LEVEL_RANK[cocRequired(diff)];
      const threshold = cocThreshold(base, diff);
      // Glück: nicht bei Glück/Stabilität/Patzer/gepushten Proben, nur wenn genug Glück vorhanden
      let luckCost = 0;
      const luckAllowed = !success && level !== 'fumble' && !spec.pushed && ref.kind !== 'luck' && ref.kind !== 'san';
      if (luckAllowed) luckCost = d.value - threshold;
      res = {
        system: 'coc', ref, base, target: threshold, difficulty: diff, net, dice: d, roll: d.value, level, success,
        canPush: !success && level !== 'fumble' && !spec.pushed && ref.kind !== 'luck' && ref.kind !== 'san',
        canLuck: luckAllowed && luckCost > 0 && luckCost <= ch.luck, luckCost,
        pushed: !!spec.pushed,
      };
    } else {
      const diff = spec.difficulty in DG_MODS ? spec.difficulty : 'regular';
      const mod = (spec.modifier !== undefined ? spec.modifier | 0 : DG_MODS[diff]);
      const target = Math.max(0, Math.min(99, base + mod));
      const d = Dice.d100(0);
      const level = dgLevel(d.value, target);
      const success = level === 'crit' || level === 'regular';
      res = {
        system: 'dg', ref, base, target, difficulty: diff, modifier: mod, dice: d, roll: d.value, level, success,
        canPush: false, canLuck: false, luckCost: 0, pushed: false,
        // Willenskraft: 1W4 WP für einen Wiederholungswurf (Hausregel-Variante, nicht bei Stabilität)
        canWillpower: !success && ref.kind === 'skill' && ch.wp && ch.wp.cur >= 4,
      };
    }
    // Steigerungsmarkierung: CoC bei Erfolg, DG bei Misserfolg
    if (ref.kind === 'skill' && !ref.id.startsWith('custom:')) {
      if ((ch.system === 'coc' && res.success && ref.id !== 'mythos' && ref.id !== 'credit') ||
          (ch.system === 'dg' && !res.success && ref.id !== 'unnatural')) ch.marks[ref.id] = true;
    }
    return res;
  }

  /** Glück ausgeben, um einen CoC-Misserfolg in einen Erfolg zu verwandeln */
  function spendLuck(ch, res) {
    if (!res.canLuck) return false;
    ch.luck -= res.luckCost;
    res.luckSpent = res.luckCost;
    res.roll = res.target;
    res.level = cocLevel(res.target, res.base);
    if (LEVEL_RANK[res.level] < LEVEL_RANK[cocRequired(res.difficulty)]) res.level = cocRequired(res.difficulty);
    res.success = true;
    res.canLuck = false;
    res.canPush = false;
    return true;
  }

  /** DG: Willenskraft für Wiederholung ausgeben */
  function spendWillpower(ch, res) {
    if (!res.canWillpower) return null;
    const cost = Dice.roll('1d4').total;
    ch.wp.cur = Math.max(0, ch.wp.cur - cost);
    const again = check(ch, { ref: res.ref, difficulty: res.difficulty, modifier: res.modifier }, 'de');
    again.canWillpower = false;
    again.willpowerSpent = cost;
    return again;
  }

  /** Vergleichende Probe: Spieler gegen Wert eines NSC */
  function opposed(ch, spec, lang) {
    const mine = check(ch, { name: spec.name, ref: spec.ref, bonus: spec.bonus, penalty: spec.penalty }, lang);
    if (mine.error) return mine;
    const npcVal = Math.max(1, Math.min(99, spec.npcValue | 0 || 50));
    const d = Dice.d100(0);
    const npcLevel = ch.system === 'coc' ? cocLevel(d.value, npcVal) : dgLevel(d.value, npcVal);
    let winner;
    if (ch.system === 'coc') {
      const a = LEVEL_RANK[mine.level], b = LEVEL_RANK[npcLevel];
      if (a < 2 && b < 2) winner = 'none';
      else if (a !== b) winner = a > b ? 'player' : 'npc';
      else winner = mine.base >= npcVal ? 'player' : 'npc';
    } else {
      const ms = mine.success, ns = npcLevel === 'crit' || npcLevel === 'regular';
      if (ms && !ns) winner = 'player';
      else if (!ms && ns) winner = 'npc';
      else if (!ms && !ns) winner = 'none';
      else if (mine.level === 'crit' && npcLevel !== 'crit') winner = 'player';
      else if (npcLevel === 'crit' && mine.level !== 'crit') winner = 'npc';
      else winner = mine.roll >= d.value ? 'player' : 'npc'; // höherer erfolgreicher Wurf gewinnt
    }
    mine.canPush = false; mine.canLuck = false; mine.canWillpower = false;
    return Object.assign(mine, { opposed: true, npc: { name: spec.npcName || 'NSC', skill: spec.vs || '', value: npcVal, roll: d.value, level: npcLevel }, winner });
  }

  // ---------------------------------------------------------------- Stabilität
  /** Verlust-Notation "1/1d6" -> {ok:'1', fail:'1d6'} */
  function parseLoss(s) {
    const str = String(s || '').replace(/\s+/g, '').replace(/[wW]/g, 'd');
    const m = str.split('/');
    const ok = m.length === 2 ? m[0] : '0';
    const fail = m.length === 2 ? m[1] : m[0];
    if (!Dice.isValid(ok) || !Dice.isValid(fail)) return null;
    return { ok, fail };
  }

  /**
   * Stabilitätsprobe mit Verlust "x/y".
   * Rückgabe: { roll, success, level, loss, before, after, effects:[...], int? }
   */
  function sanityCheck(ch, lossExpr, opts) {
    opts = opts || {};
    const loss = parseLoss(lossExpr);
    if (!loss) return { error: 'bad_loss', loss: lossExpr };
    const before = ch.san.cur;
    const d = Dice.d100(0);
    const level = ch.system === 'coc' ? cocLevel(d.value, before) : dgLevel(d.value, before);
    const success = level === 'crit' || level === 'regular' || level === 'hard' || level === 'extreme';
    let amount;
    if (level === 'fumble') amount = Dice.maxOf(loss.fail);
    else amount = Math.max(0, Dice.roll(success ? loss.ok : loss.fail).total);
    ch.san.cur = Math.max(0, before - amount);
    ch.sanLostToday = (ch.sanLostToday || 0) + amount;
    const effects = [];
    const out = { roll: d.value, level, success, loss: amount, lossExpr, before, after: ch.san.cur, effects, source: opts.source || '' };

    if (ch.san.cur === 0) { effects.push('permanent'); addCondition(ch, 'permanent_insanity'); return out; }
    if (ch.system === 'coc') {
      if (amount >= 5) {
        // Intelligenzprobe: Erfolg -> volle Erkenntnis -> zeitweiliger Wahnsinn
        const intRoll = Dice.d100(0).value;
        out.int = { roll: intRoll, target: ch.stats.INT, success: intRoll <= ch.stats.INT };
        if (out.int.success) { effects.push('temporary'); addCondition(ch, 'temporary_insanity'); }
        else effects.push('repressed');
      }
      // Ein Fünftel der Stabilität vom Tagesbeginn an einem Tag verloren -> unbestimmter Wahnsinn
      const dayStart = ch.sanDayStart || before + (ch.sanLostToday - amount);
      if (amount > 0 && !hasCondition(ch, 'indefinite_insanity') && ch.sanLostToday >= Math.max(1, Math.floor(dayStart / 5))) {
        effects.push('indefinite'); addCondition(ch, 'indefinite_insanity');
      }
    } else {
      if (amount >= 5) { effects.push('temporary'); addCondition(ch, 'temporary_insanity'); }
      if (ch.san.cur <= ch.san.bp) {
        effects.push('breaking_point'); addCondition(ch, 'disorder');
        ch.san.bp = Math.max(0, ch.san.cur - ch.stats.POW);
      }
    }
    return out;
  }

  // ---------------------------------------------------------------- Schaden & Heilung
  function hasCondition(ch, c) { return ch.conditions.includes(c); }
  function addCondition(ch, c) { if (!hasCondition(ch, c)) ch.conditions.push(c); }
  function removeCondition(ch, c) { ch.conditions = ch.conditions.filter(x => x !== c); }

  /**
   * Schaden anwenden. amount: Zahl oder Würfelausdruck. Option addDB: Schadensbonus addieren.
   */
  function damage(ch, amount, opts) {
    opts = opts || {};
    let expr = typeof amount === 'number' ? String(amount) : String(amount || '0').replace(/[wW]/g, 'd').replace(/\s+/g, '');
    if (opts.addDB && ch.damageBonus && ch.damageBonus !== '0') expr += (ch.damageBonus.startsWith('-') ? '' : '+') + ch.damageBonus;
    if (!Dice.isValid(expr)) return { error: 'bad_damage', amount };
    const r = Dice.roll(expr);
    const amt = Math.max(0, r.total);
    const before = ch.hp.cur;
    ch.hp.cur = Math.max(0, before - amt);
    const effects = [];
    if (ch.system === 'coc') {
      if (amt >= ch.hp.max) { effects.push('dead'); ch.hp.cur = 0; addCondition(ch, 'dead'); }
      else {
        if (amt >= Math.ceil(ch.hp.max / 2)) {
          effects.push('major_wound'); addCondition(ch, 'major_wound');
          const con = Dice.d100(0).value;
          if (con > ch.stats.CON) { effects.push('unconscious'); addCondition(ch, 'unconscious'); }
        }
        if (ch.hp.cur === 0) {
          if (hasCondition(ch, 'major_wound')) { effects.push('dying'); addCondition(ch, 'dying'); }
          else { effects.push('unconscious'); addCondition(ch, 'unconscious'); }
        }
      }
    } else {
      if (ch.hp.cur === 0) { effects.push('dead'); addCondition(ch, 'dead'); }
      else if (ch.hp.cur <= 2) { effects.push('unconscious'); addCondition(ch, 'unconscious'); }
    }
    return { roll: r, amount: amt, before, after: ch.hp.cur, effects, source: opts.source || '' };
  }

  function heal(ch, amount) {
    const expr = typeof amount === 'number' ? String(amount) : String(amount || '0').replace(/[wW]/g, 'd').replace(/\s+/g, '');
    if (!Dice.isValid(expr)) return { error: 'bad_heal', amount };
    const r = Dice.roll(expr);
    const before = ch.hp.cur;
    ch.hp.cur = Math.min(ch.hp.max, before + Math.max(0, r.total));
    if (ch.hp.cur > 0) { removeCondition(ch, 'dying'); }
    if (ch.system === 'dg' && ch.hp.cur > 2) removeCondition(ch, 'unconscious');
    return { roll: r, amount: ch.hp.cur - before, before, after: ch.hp.cur };
  }

  function gainSanity(ch, amount) {
    const r = Dice.roll(String(amount || '0').replace(/[wW]/g, 'd'));
    const before = ch.san.cur;
    ch.san.cur = Math.min(ch.san.max, before + Math.max(0, r.total));
    return { roll: r, amount: ch.san.cur - before, before, after: ch.san.cur };
  }

  /** Mythos-/Unnatürliches-Wissen erhöhen; senkt maximale Stabilität */
  function gainMythos(ch, amount) {
    const id = system(ch.system).mythosSkill;
    const n = Math.max(0, parseInt(amount, 10) || 0);
    ch.skills[id] = Math.min(99, (ch.skills[id] || 0) + n);
    derive(ch);
    return { skill: id, amount: n, value: ch.skills[id], sanMax: ch.san.max };
  }

  // ---------------------------------------------------------------- Entwicklung
  /** Sitzungsende: markierte Fertigkeiten steigern, Tagesverlust zurücksetzen */
  function improve(ch) {
    const results = [];
    for (const id of Object.keys(ch.marks)) {
      if (!ch.marks[id]) continue;
      const cur = ch.skills[id] || 0;
      if (ch.system === 'coc') {
        const r = Dice.d100(0).value;
        if (r > cur || r > 95) {
          const gain = Dice.roll('1d10').total;
          ch.skills[id] = Math.min(99, cur + gain);
          results.push({ id, roll: r, gain, from: cur, to: ch.skills[id] });
        } else results.push({ id, roll: r, gain: 0, from: cur, to: cur });
      } else {
        const gain = Dice.roll('1d4').total;
        ch.skills[id] = Math.min(99, cur + gain);
        results.push({ id, gain, from: cur, to: ch.skills[id] });
      }
    }
    ch.marks = {};
    ch.sanLostToday = 0;
    ch.sanDayStart = ch.san.cur;
    let sanGain = null;
    if (ch.system === 'coc') {
      // Fertigkeit über 90 gesteigert -> 2W6 Stabilität
      const over90 = results.filter(r => r.from < 90 && r.to >= 90).length;
      if (over90) sanGain = gainSanity(ch, over90 * 2 + 'd6');
    }
    removeCondition(ch, 'temporary_insanity');
    return { skills: results, sanGain };
  }

  // ---------------------------------------------------------------- Berichte für die KI
  const LEVEL_TEXT = {
    de: { crit: 'kritischer Erfolg', extreme: 'extremer Erfolg', hard: 'schwieriger Erfolg', regular: 'Erfolg', fail: 'Misserfolg', fumble: 'Patzer' },
    en: { crit: 'critical success', extreme: 'extreme success', hard: 'hard success', regular: 'success', fail: 'failure', fumble: 'fumble' },
  };
  const DIFF_TEXT = {
    de: { regular: 'normal', hard: 'schwierig', extreme: 'extrem', easy: 'leicht', veryhard: 'sehr schwierig', veryeasy: 'sehr leicht' },
    en: { regular: 'regular', hard: 'hard', extreme: 'extreme', easy: 'easy', veryhard: 'very hard', veryeasy: 'very easy' },
  };
  const EFFECT_TEXT = {
    de: {
      temporary: 'zeitweiliger Wahnsinn', indefinite: 'unbestimmter Wahnsinn', permanent: 'dauerhafter Wahnsinn (Stabilität 0)', repressed: 'verdrängt (kein Anfall)',
      breaking_point: 'Breaking Point erreicht – neue Störung', major_wound: 'schwere Verletzung', unconscious: 'bewusstlos', dying: 'im Sterben', dead: 'tot',
    },
    en: {
      temporary: 'temporary insanity', indefinite: 'indefinite insanity', permanent: 'permanent insanity (SAN 0)', repressed: 'repressed (no episode)',
      breaking_point: 'breaking point reached – new disorder', major_wound: 'major wound', unconscious: 'unconscious', dying: 'dying', dead: 'dead',
    },
  };

  function levelText(l, lang) { return (LEVEL_TEXT[lang] || LEVEL_TEXT.de)[l] || l; }
  function diffText(d, lang) { return (DIFF_TEXT[lang] || DIFF_TEXT.de)[d] || d; }
  function effectText(e, lang) { return (EFFECT_TEXT[lang] || EFFECT_TEXT.de)[e] || e; }

  function reportCheck(res, lang) {
    lang = lang || 'de';
    const de = lang === 'de';
    if (res.error) return (de ? 'Unbekannte Fertigkeit: ' : 'Unknown skill: ') + res.name;
    let s = `${res.ref.label} (${res.base}%, ${diffText(res.difficulty, lang)}`;
    if (res.system === 'coc' && res.net) s += res.net > 0 ? `, ${res.net} ${de ? 'Bonuswürfel' : 'bonus die'}` : `, ${-res.net} ${de ? 'Maluswürfel' : 'penalty die'}`;
    if (res.system === 'dg' && res.modifier) s += `, ${res.modifier > 0 ? '+' : ''}${res.modifier}% → ${res.target}%`;
    s += `): ${de ? 'gewürfelt' : 'rolled'} ${res.dice.value} → ${levelText(res.level, lang).toUpperCase()}`;
    if (res.pushed) s += de ? ' [GEPUSHTE Probe – bei Misserfolg folgt eine harte Konsequenz]' : ' [PUSHED roll – failure brings a harsh consequence]';
    if (res.luckSpent) s += de ? ` (Glück eingesetzt: −${res.luckSpent}, Wurf zählt als ${res.roll})` : ` (Luck spent: −${res.luckSpent}, counts as ${res.roll})`;
    if (res.willpowerSpent) s += de ? ` (Wiederholung mit ${res.willpowerSpent} WP)` : ` (re-roll for ${res.willpowerSpent} WP)`;
    if (res.opposed) {
      s += de ? ` | gegen ${res.npc.name} ${res.npc.skill} ${res.npc.value}%: ${res.npc.roll} → ${levelText(res.npc.level, lang)}` : ` | vs ${res.npc.name} ${res.npc.skill} ${res.npc.value}%: ${res.npc.roll} → ${levelText(res.npc.level, lang)}`;
      const w = { player: de ? 'Ermittler gewinnt' : 'investigator wins', npc: de ? 'NSC gewinnt' : 'NPC wins', none: de ? 'niemand gewinnt' : 'nobody wins' }[res.winner];
      s += ` ⇒ ${w}`;
    }
    return s;
  }

  function reportSanity(r, lang) {
    const de = lang !== 'en';
    if (r.error) return (de ? 'Ungültiger Stabilitätsverlust: ' : 'Invalid sanity loss: ') + r.loss;
    let s = `${de ? 'Stabilitätsprobe' : 'Sanity roll'} (${r.lossExpr}${r.source ? ', ' + r.source : ''}): ${r.roll} vs ${r.before} → ${levelText(r.level, lang)}, ${de ? 'Verlust' : 'loss'} ${r.loss} (${r.before} → ${r.after})`;
    if (r.int) s += de ? `; Intelligenzprobe ${r.int.roll}/${r.int.target} ${r.int.success ? 'gelungen' : 'misslungen'}` : `; INT roll ${r.int.roll}/${r.int.target} ${r.int.success ? 'passed' : 'failed'}`;
    if (r.effects.length) s += ' ⇒ ' + r.effects.map(e => effectText(e, lang).toUpperCase()).join(', ');
    return s;
  }

  function reportDamage(r, lang) {
    const de = lang !== 'en';
    if (r.error) return (de ? 'Ungültiger Schaden: ' : 'Invalid damage: ') + r.amount;
    let s = `${de ? 'Schaden' : 'Damage'}${r.source ? ' (' + r.source + ')' : ''}: ${Dice.describe(r.roll)} → TP ${r.before} → ${r.after}`;
    if (r.effects.length) s += ' ⇒ ' + r.effects.map(e => effectText(e, lang).toUpperCase()).join(', ');
    return s;
  }

  /** Kompakter Charakterzustand für den Systemprompt */
  function summary(ch, lang) {
    const sys = system(ch.system);
    const de = lang !== 'en';
    const stats = sys.stats.map(k => `${k} ${ch.stats[k]}${ch.system === 'dg' ? ' (' + ch.stats[k] * 5 + '%)' : ''}`).join(', ');
    const skills = sys.skills
      .map(([id]) => [id, ch.skills[id] || 0])
      .filter(([id, v]) => v >= (ch.system === 'coc' ? 30 : 30) || id === sys.mythosSkill)
      .map(([id, v]) => `${skillLabel(ch.system, id, lang)} ${v}`).join(', ');
    const occ = sys.occupations.find(o => o.id === ch.occupation);
    const lines = [
      `${de ? 'Name' : 'Name'}: ${ch.name || '?'} – ${occ ? occ[lang === 'en' ? 'en' : 'de'] : ch.occupation}, ${ch.age}`,
      `${de ? 'Eigenschaften' : 'Characteristics'}: ${stats}`,
      `TP/HP ${ch.hp.cur}/${ch.hp.max}, ${de ? 'Stabilität' : 'SAN'} ${ch.san.cur}/${ch.san.max}` +
        (ch.system === 'coc' ? `, ${de ? 'Glück' : 'Luck'} ${ch.luck}, MP ${ch.mp.cur}/${ch.mp.max}, ${de ? 'Schadensbonus' : 'DB'} ${ch.damageBonus}` :
          `, WP ${ch.wp.cur}/${ch.wp.max}, Breaking Point ${ch.san.bp}`),
      `${de ? 'Wichtige Fertigkeiten (≥30)' : 'Key skills (≥30)'}: ${skills}`,
    ];
    if (ch.conditions.length) lines.push(`${de ? 'Zustände' : 'Conditions'}: ${ch.conditions.join(', ')}`);
    if (ch.inventory.length) lines.push(`${de ? 'Ausrüstung' : 'Inventory'}: ${ch.inventory.join(', ')}`);
    if (ch.system === 'dg' && ch.bonds && ch.bonds.some(b => b.name)) lines.push(`${de ? 'Bindungen' : 'Bonds'}: ${ch.bonds.filter(b => b.name).map(b => b.name + ' ' + b.score).join(', ')}`);
    return lines.join('\n');
  }

  const api = {
    SYSTEMS, system, createCharacter, rollStats, baseSkills, derive, resolve, skillLabel,
    check, spendLuck, spendWillpower, opposed, sanityCheck, parseLoss, damage, heal, gainSanity, gainMythos, improve,
    addCondition, removeCondition, hasCondition,
    reportCheck, reportSanity, reportDamage, summary, levelText, diffText, effectText,
    cocLevel, dgLevel,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(typeof window !== 'undefined' ? window : globalThis);
