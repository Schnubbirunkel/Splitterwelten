const assert = require('node:assert/strict');
const test = require('node:test');
const Dice = require('../public/js/dice.js');
const R = require('../public/js/rules.js');

function seq(values) { // Werte 1..10 für d10 bzw. beliebige Würfel: liefert (v-1)/n passend
  let i = 0; return { next: () => values[i++ % values.length] };
}
function forceD100(tensDigits, unit) { // tens: Zehnerziffern 0..9, unit 0..9
  const q = [unit, ...tensDigits].map(d => (d + 0.5) / 10);
  let i = 0; Dice.setRng(() => q[i++]);
}

test('Würfelnotation', () => {
  Dice.setRng(null);
  for (let i = 0; i < 500; i++) {
    const r = Dice.roll('2d6+1d4-1');
    assert.ok(r.total >= 2 && r.total <= 15);
  }
  assert.equal(Dice.maxOf('1d6+1d4+2'), 12);
  assert.equal(Dice.isValid('1d6/2'), false);
  assert.equal(Dice.roll('3').total, 3);
  assert.equal(Dice.roll('1W6', { max: true }).total, 6);
});

test('d100: 00+0 = 100, Bonus nimmt niedrigsten', () => {
  forceD100([0], 0); assert.equal(Dice.d100(0).value, 100);
  forceD100([7, 2], 5); assert.equal(Dice.d100(1).value, 25);
  forceD100([7, 2], 5); assert.equal(Dice.d100(-1).value, 75);
  Dice.setRng(null);
});

test('CoC-Erfolgsgrade', () => {
  assert.equal(R.cocLevel(1, 50), 'crit');
  assert.equal(R.cocLevel(10, 50), 'extreme');
  assert.equal(R.cocLevel(25, 50), 'hard');
  assert.equal(R.cocLevel(50, 50), 'regular');
  assert.equal(R.cocLevel(51, 50), 'fail');
  assert.equal(R.cocLevel(96, 49), 'fumble');
  assert.equal(R.cocLevel(96, 50), 'fail');
  assert.equal(R.cocLevel(100, 99), 'fumble');
});

test('DG-Pasch-Kritische', () => {
  assert.equal(R.dgLevel(33, 50), 'crit');
  assert.equal(R.dgLevel(66, 50), 'fumble');
  assert.equal(R.dgLevel(45, 50), 'regular');
  assert.equal(R.dgLevel(100, 99), 'fumble');
  assert.equal(R.dgLevel(1, 5), 'crit');
});

test('Charaktererschaffung beider Systeme', () => {
  Dice.setRng(null);
  const c = R.createCharacter('coc', { name: 'Ada', occupation: 'journalist' });
  assert.equal(c.hp.max, Math.floor((c.stats.CON + c.stats.SIZ) / 10));
  assert.equal(c.san.cur, c.stats.POW);
  assert.equal(c.skills.dodge >= Math.floor(c.stats.DEX / 2), true);
  const d = R.createCharacter('dg', { name: 'Kim', occupation: 'fbi' });
  assert.equal(d.hp.max, Math.ceil((d.stats.STR + d.stats.CON) / 2));
  assert.equal(d.san.cur, d.stats.POW * 5);
  assert.equal(d.san.bp, d.san.cur - d.stats.POW);
  assert.equal(d.wp.max, d.stats.POW);
});

test('Namensauflösung', () => {
  const c = R.createCharacter('coc', { occupation: 'pi' });
  assert.equal(R.resolve(c, 'Spot Hidden').id, 'spot');
  assert.equal(R.resolve(c, 'verborgenes erkennen').id, 'spot');
  assert.equal(R.resolve(c, 'Bibliothek').id, 'library');
  assert.equal(R.resolve(c, 'Glück').kind, 'luck');
  assert.equal(R.resolve(c, 'INT').kind, 'stat');
  assert.equal(R.resolve(c, 'Intelligenz').value, c.stats.INT);
  const d = R.createCharacter('dg', {});
  assert.equal(R.resolve(d, 'HUMINT').id, 'humint');
  assert.equal(R.resolve(d, 'STR').value, d.stats.STR * 5);
  assert.equal(R.resolve(d, 'xyzzy'), null);
});

test('CoC-Probe, Glück, Pushen', () => {
  const c = R.createCharacter('coc', { occupation: 'pi' });
  c.skills.spot = 60; c.luck = 50;
  forceD100([6], 5); // 65 -> Misserfolg knapp
  const r = R.check(c, { name: 'spot' });
  assert.equal(r.level, 'fail');
  assert.equal(r.canPush, true);
  assert.equal(r.luckCost, 5);
  assert.equal(r.canLuck, true);
  R.spendLuck(c, r);
  assert.equal(c.luck, 45);
  assert.equal(r.success, true);
  forceD100([2], 5); // 25 bei schwierig (30) -> Erfolg
  const h = R.check(c, { name: 'spot', difficulty: 'hard' });
  assert.equal(h.success, true);
  assert.equal(c.marks.spot, true);
  forceD100([4], 0); // 40 bei schwierig -> Misserfolg
  const h2 = R.check(c, { name: 'spot', difficulty: 'hard' });
  assert.equal(h2.success, false);
  const p = R.check(c, { name: 'spot', pushed: true });
  assert.equal(p.canPush, false);
  assert.equal(p.canLuck, false);
  Dice.setRng(null);
});

test('DG-Probe mit Modifikator und Markierung bei Misserfolg', () => {
  const d = R.createCharacter('dg', {});
  d.skills.search = 50;
  forceD100([4], 5); // 45 bei 50-20=30 -> Misserfolg
  const r = R.check(d, { name: 'search', difficulty: 'hard' });
  assert.equal(r.target, 30);
  assert.equal(r.success, false);
  assert.equal(d.marks.search, true);
  Dice.setRng(null);
});

test('Stabilität CoC: 5+ Verlust -> INT-Probe', () => {
  const c = R.createCharacter('coc', {});
  c.san.cur = 50; c.sanDayStart = 50; c.stats.INT = 99;
  Dice.setRng(() => 0.999); // alles maximal -> Patzer -> Maximalverlust
  const r = R.sanityCheck(c, '1/1d10');
  assert.equal(r.loss, 10);
  assert.equal(r.after, 40);
  assert.ok(r.effects.includes('indefinite')); // 10 >= 50/5
  Dice.setRng(null);
});

test('Stabilität DG: Breaking Point', () => {
  const d = R.createCharacter('dg', {});
  d.stats.POW = 10; d.san.cur = 50; d.san.bp = 45;
  Dice.setRng(() => 0.999);
  const r = R.sanityCheck(d, '1/1d6');
  assert.equal(r.loss, 6);
  assert.ok(r.effects.includes('temporary'));
  assert.ok(r.effects.includes('breaking_point'));
  assert.equal(d.san.bp, 34);
  Dice.setRng(null);
});

test('Schaden: schwere Wunde, Tod', () => {
  const c = R.createCharacter('coc', {});
  c.stats.CON = 99; c.hp.max = 12; c.hp.cur = 12;
  Dice.setRng(() => 0.01);
  const r = R.damage(c, '6');
  assert.ok(r.effects.includes('major_wound'));
  assert.equal(r.after, 6);
  // Schaden gleich dem Maximum tötet nicht sofort: 0 TP mit Schwerer Wunde = im Sterben
  const k = R.damage(c, 12);
  assert.ok(!k.effects.includes('dead'));
  assert.ok(k.effects.includes('dying') && k.effects.includes('unconscious'));
  c.hp.cur = 12; c.conditions = [];
  const k2 = R.damage(c, 13);
  assert.ok(k2.effects.includes('dead'));
  Dice.setRng(null);
});

test('CoC Grundregelwerk: Alter, Berufspunkte, Verteilung', () => {
  const raw = { STR: 60, CON: 60, DEX: 60, APP: 60, POW: 60, SIZ: 60, INT: 70, EDU: 70 };
  Dice.setRng(() => 0.99);
  const a = R.cocAgeStats(raw, 45);
  assert.equal(a.loss.APP, 5);
  assert.equal((a.loss.STR || 0) + (a.loss.CON || 0) + (a.loss.DEX || 0), 5);
  assert.equal(a.edu.length, 2);
  assert.ok(a.stats.EDU > 70);
  const t = R.cocAgeStats(raw, 17);
  assert.equal(t.stats.EDU, 65);
  Dice.setRng(null);
  assert.equal(R.cocAgeMove(45), 1); assert.equal(R.cocAgeMove(85), 5); assert.equal(R.cocAgeMove(39), 0);
  const pi = R.cocOcc('pi');
  assert.equal(R.occPoints(pi, raw), 70 * 2 + 60 * 2);
  assert.equal(R.occPoints(R.cocOcc('professor'), raw), 280);
  const al = R.cocAutoAlloc(pi, raw);
  const chk = R.cocAllocCheck(pi, raw, al);
  assert.deepEqual(chk.errs, []);
  assert.equal(chk.used.occ, chk.pools.occ);
  assert.equal(chk.used.hobby, 140);
  assert.ok(al.occ.credit >= 9 && al.occ.credit <= 30);
  assert.ok(R.cocAllocCheck(pi, raw, { occ: { credit: 50 }, hobby: { mythos: 5 } }).errs.includes('credit_range'));
  assert.ok(R.cocAllocCheck(pi, raw, { occ: { credit: 10, mechrepair: 5, drive: 5, ride: 5 }, hobby: {} }).errs.includes('occ_skills'));
  const ch = R.createCharacter('coc', { occupation: 'pi', stats: raw, alloc: al, age: 45 });
  assert.equal(ch.skills.spot, 25 + (al.occ.spot | 0) + (al.hobby.spot | 0));
  assert.equal(ch.move, 8 - 1);
  assert.equal(R.resolve(ch, 'Heimlichkeit').id, 'stealth');
  assert.equal(R.resolve(ch, 'Schließtechnik').id, 'locksmith');
});

test('CoC Grundregelwerk: Haken, Steigerung über 99, Glück erholt sich', () => {
  const c = R.createCharacter('coc', {});
  c.skills.spot = 40; c.marks = {};
  Dice.setRng(() => 0.15);
  R.check(c, { name: 'spot', bonus: 1 });
  assert.ok(!c.marks.spot, 'kein Haken mit Bonuswürfel');
  R.check(c, { name: 'spot' });
  assert.ok(c.marks.spot);
  Dice.setRng(null);
  c.skills.spot = 98; c.marks = { spot: true }; c.luck = 20;
  Dice.setRng(() => 0.999);
  const r = R.improve(c);
  assert.ok(c.skills.spot > 99);
  assert.ok(r.luckGain && r.luckGain.after > 20 && r.luckGain.after <= 99);
  Dice.setRng(null);
});

test('CoC Grundregelwerk: Kräftemessen-Haken, Angriffe, Grauen', () => {
  const c = R.createCharacter('coc', {});
  c.skills.dodge = 50; c.skills.brawl = 50; c.marks = {};
  // Ausweichen: Gleichstand gewinnt der Ausweichende
  let seq = [0.3, 0.0, 0.3, 0.0];
  Dice.setRng(() => seq.length ? seq.shift() : 0.5);
  let r = R.npcAttack(c, { npc: 'Kultist', skill: 50, reaction: 'dodge' }, 'de');
  assert.equal(r.level, r.npcRoll.level);
  assert.equal(r.hit, false);
  // Gegenschlag: Gleichstand gewinnt der Angreifer
  seq = [0.3, 0.0, 0.3, 0.0];
  r = R.npcAttack(c, { npc: 'Kultist', skill: 50, reaction: 'fight' }, 'de');
  assert.equal(r.hit, true);
  assert.ok(!c.marks.brawl, 'kein Haken für verlorenes Kräftemessen');
  Dice.setRng(null);
  assert.equal(R.cocExtremeDamage('1d6', false), '6');
  assert.equal(R.cocExtremeDamage('1d10', true), '10+1d10');
  // Mit dem Grauen leben: höchstens Maximalverlust je Kreaturenart
  c.san.cur = 60; c.san.max = 99; c.sanDayStart = 1000; c.sanLostToday = 0;
  Dice.setRng(() => 0.999);
  const s1 = R.sanityCheck(c, '0/1d6', { creature: 'Ghul' });
  assert.equal(s1.loss, 6);
  const s2 = R.sanityCheck(c, '0/1d6', { creature: 'Ghul' });
  assert.equal(s2.loss, 0);
  assert.ok(s2.hardened);
  Dice.setRng(null);
});

test('Vergleichende Probe', () => {
  const c = R.createCharacter('coc', {});
  c.skills.stealth = 60;
  forceD100([1], 0, ); // Spieler 10 -> extrem; NSC danach
  const q = [0.05, 0.15, 0.95, 0.95]; let i = 0; Dice.setRng(() => q[i++]);
  const r = R.opposed(c, { name: 'stealth', npcValue: 50, vs: 'Listen' });
  assert.equal(r.winner, 'player');
  Dice.setRng(null);
});

test('Entwicklung', () => {
  const d = R.createCharacter('dg', {});
  d.skills.search = 20; d.marks = { search: true };
  const r = R.improve(d);
  assert.ok(d.skills.search > 20 && d.skills.search <= 24);
  assert.equal(r.skills.length, 1);
});

test('Berichte', () => {
  const c = R.createCharacter('coc', { name: 'Ada' });
  const r = R.check(c, { name: 'library' });
  assert.match(R.reportCheck(r, 'de'), /Bibliotheksnutzung/);
  assert.match(R.summary(c, 'de'), /Ada/);
});

test('DSA-Probe (3W20 gegen drei Eigenschaften)', () => {
  Dice.setRng(null);
  const c = R.createCharacter('dsa', { name: 'Alrik' });
  for (let i = 0; i < 200; i++) {
    const r = R.check(c, { name: 'Sinnesschärfe', difficulty: 'regular' }, 'de');
    assert.equal(r.system, 'dsa');
    assert.equal(r.dice.rolls.length, 3);
    if (r.success) assert.ok(r.qs >= 1 && r.qs <= 6);
    assert.equal(typeof r.success, 'boolean');
  }
});

test('D&D-Probe (W20 + Modifikator gegen SG)', () => {
  Dice.setRng(null);
  const c = R.createCharacter('dnd', { name: 'Mira' });
  for (let i = 0; i < 200; i++) {
    const r = R.check(c, { name: 'Wahrnehmung', dc: 15 }, 'de');
    assert.equal(r.system, 'dnd');
    assert.ok(r.total >= 1 - 10 && r.total <= 20 + 15);
    if (r.success) assert.ok(r.total >= 15 || r.level === 'crit');
  }
});

test('Neo-Noir-Würfelpool und Pushen', () => {
  Dice.setRng(null);
  const c = R.createCharacter('br', { name: 'Deck', occupation: 'inspector' });
  assert.equal(R.resolve(c, 'Beobachtung', 'de').id, 'observation');
  assert.equal(R.resolve(c, 'Überreden', 'de').id, 'manipulation');
  for (let i = 0; i < 200; i++) {
    const r = R.check(c, { name: 'Beobachten' }, 'de');
    assert.equal(r.system, 'br');
    const expected = r.rolls.reduce((a, d) => a + (d.v >= 10 ? 2 : d.v >= 6 ? 1 : 0), 0);
    assert.equal(r.successes, expected);
    assert.equal(r.success, expected > 0);
    if (r.canPush) {
      const hp = c.hp.cur, res = c.resolve.cur;
      const p = R.brPush(c, r);
      assert.equal(p.canPush, false);
      assert.ok(p.successes >= r.successes);
      assert.ok(c.hp.cur <= hp && c.resolve.cur <= res);
      c.hp.cur = c.hp.max; c.resolve.cur = c.resolve.max; c.conditions = [];
    }
  }
});

test('Gruppenspiel: Spielerfiguren werden nicht als NPC geführt', () => {
  const K = require('../public/js/keeper.js');
  const c = { character: { name: 'Thalion Eichenfels' }, players: { 2: { name: 'freund', character: { name: 'Mira' } } } };
  assert.equal(K.isPcName(c, 'Mira'), true);
  assert.equal(K.isPcName(c, 'Thalion'), true);
  assert.equal(K.isPcName(c, 'Merle'), false);
  const g = K.groupRules(c);
  assert.match(g, /PLAYER CHARACTERS, never NPCs/);
});

test('Zauber: Plätze, Kosten, Rast', () => {
  const wiz = R.createCharacter('dnd', { occupation: 'wizard', name: 'A' });
  assert.equal(R.isCaster(wiz), true);
  assert.deepEqual(R.slotState(wiz).map(x => [x.level, x.max]), [[1, 2]]);
  const mm = R.spellsOf(wiz, 'de').find(x => x.id === 'magic_missile');
  assert.ok(mm);
  assert.equal(R.castSpell(wiz, mm.id, 'de').ok, true);
  assert.equal(R.castSpell(wiz, mm.id, 'de').ok, true);
  assert.equal(R.castSpell(wiz, mm.id, 'de').error, 'no_slot');
  const cantrip = R.spellsOf(wiz, 'de').find(x => x.level === 0);
  assert.equal(R.castSpell(wiz, cantrip.id, 'de').ok, true);
  R.restSpells(wiz); assert.equal(R.slotState(wiz)[0].left, 2);
  wiz.level = 5; assert.deepEqual(R.slotState(wiz).map(x => x.max), [4, 3, 2]);
  const pal = R.createCharacter('dnd', { occupation: 'paladin' });
  assert.ok(R.spellsOf(pal, 'de').every(x => x.level > 0));
  assert.equal(R.isCaster(R.createCharacter('dnd', { occupation: 'fighter' })), false);
  const mage = R.createCharacter('dsa', { occupation: 'mage' });
  const sp = R.spellsOf(mage, 'de')[0];
  const before = mage.ap.cur; const cr = R.castSpell(mage, sp.id, 'de');
  assert.equal(mage.ap.cur, before - cr.paid); assert.equal(cr.paid, cr.success ? sp.cost : Math.ceil(sp.cost / 2));
  const ftr = R.createCharacter('dnd', { occupation: 'fighter' });
  assert.ok(R.learnSpell(ftr, { name: 'Funkenschlag', level: 1 }));
  assert.equal(R.isCaster(ftr), true);
  assert.equal(R.castSpell(ftr, ftr.extraSpells[0].id, 'de').ok, true);
  assert.equal(R.castSpell(ftr, ftr.extraSpells[0].id, 'de').ok, false);
  const occ = R.customOccupation('dnd', { name: 'Runenritter', cast: 'INT', half: true, spells: [{ name: 'Runenschild', level: 1 }] });
  const rk = R.createCharacter('dnd', { occupation: 'custom', customOcc: occ });
  assert.equal(R.spellsOf(rk, 'de')[0].name, 'Runenschild');
});

test('Cyberpunk 2020: Probe, Trefferzone, Panzerung, BTM, Glück, IP', () => {
  const ch = R.createCharacter('cp', { occupation: 'solo', name: 'V' });
  assert.equal(ch.hp.max, 40); assert.equal(ch.v2020, true);
  assert.equal(ch.skills.combatsense, 6);
  assert.equal(Object.values(ch.skills).reduce((a, b) => a + b, 0) >= 40, true);
  assert.equal(ch.armorLoc.torso, 18); assert.equal(ch.armorLoc.head, 14);
  const r = R.check(ch, { name: 'Pistole', difficulty: 'regular' }, 'de');
  assert.equal(r.system, 'cp'); assert.equal(r.base, ch.stats.REF + ch.skills.handgun); assert.equal(r.dv, 15);
  assert.equal(R.check(ch, { name: 'Pistole', range: 'long' }, 'de').dv, 25);
  ch.stats.BODY = 8; R.derive(ch); assert.equal(ch.btm, 3);
  const d = R.damage(ch, 18, { armor: true, location: 'torso' });
  assert.equal(d.amount, 0); assert.equal(ch.armorLoc.torso, 18);
  const d2 = R.damage(ch, 24, { armor: true, location: 'torso' });
  assert.equal(d2.amount, 24 - 18 - 3); assert.equal(ch.armorLoc.torso, 17); assert.equal(ch.hp.cur, 40 - 3);
  const d3 = R.damage(ch, 10, { armor: true, location: 'rleg' });
  assert.equal(d3.amount, 7); assert.match(R.reportDamage(d3, 'de'), /rechtes Bein/);
  const d4 = R.damage(ch, 20, { armor: true, location: 'head', ap: true });
  assert.equal(d4.armor.sp, 7); assert.equal(d4.amount, 6 - 3);
  const f = { system: 'cp', canLuck: true, luckCost: 2, total: 13, ref: { kind: 'skill', id: 'handgun' } };
  assert.equal(R.spendLuck(ch, f), true); assert.equal(f.success, true); assert.equal(ch.luckPool.cur, ch.luckPool.max - 2);
  ch.skills.handgun = 3; const ip = R.cpAddIP(ch, 'handgun', 30); assert.deepEqual(ip.ups, [4]); assert.equal(ip.ip, 0);
  assert.match(R.summary(ch, 'de'), /Kampfgespür/);
});
test('Cyberpunk 2020: tödliche Wunden, Kopftreffer, alte Figuren umwandeln', () => {
  const ch = R.createCharacter('cp', { occupation: 'netrunner', name: 'N' });
  ch.armorLoc.head = 0; ch.stats.BODY = 6; R.derive(ch);
  const h = R.damage(ch, 11, { armor: true, location: 'head' });
  assert.ok(h.effects.includes('dead'));
  const c2 = R.createCharacter('cp', { occupation: 'netrunner', name: 'M' });
  c2.stats.BODY = 10; R.derive(c2); c2.hp.cur = 28;
  const m = R.damage(c2, 8, { location: 'torso' });
  assert.equal(m.wound, 'mortal0'); assert.ok(m.death);
  const old = { system: 'cp', name: 'Alt', occupation: 'exec', age: 30, stats: { INT: 7, REF: 6, DEX: 8, TECH: 5, COOL: 6, WILL: 7, LUCK: 5, MOVE: 6, BODY: 6, EMP: 6 },
    skills: { evasion: 4, perception: 5, handgun: 3, concentration: 2 }, hp: { cur: 20, max: 40 }, armor: { sp: 7 }, marks: {}, conditions: [], inventory: [], notes: '' };
  R.derive(old);
  assert.equal(old.v2020, true); assert.equal(old.occupation, 'corp'); assert.equal(old.stats.REF, 8); assert.equal(old.stats.COOL, 7);
  assert.equal(old.skills.dodge, 4); assert.equal(old.skills.awareness, 5); assert.equal(old.skills.resisttorture, 2);
  assert.equal(old.hp.cur, 20); assert.equal(old.armorLoc.torso, 7); assert.ok(old.skills.resources >= 4);
  assert.equal(old.stats.DEX, undefined);
});
test('Inventar: alte Einträge, Waffe verbessern, Bonus in Probe und Schaden', () => {
  const ch = R.createCharacter('dnd', { name: 'X', occupation: 'fighter' });
  ch.inventory = ['Langschwert', '3 Heiltränke', 'Seil'];
  R.migrateInventory(ch);
  const sw = R.findItem(ch, 'langschwert');
  assert.equal(sw.type, 'weapon'); assert.equal(sw.damage, '1d8'); assert.equal(sw.skill, 'attack_melee'); assert.equal(sw.equipped, true);
  assert.equal(R.findItem(ch, 'Heiltränke').qty, 3); assert.equal(R.findItem(ch, 'Heiltränke').type, 'consumable');
  const id = sw.id; R.migrateInventory(ch); assert.equal(R.findItem(ch, 'Langschwert').id, id);
  const base = R.check(ch, { name: 'Nahkampfangriff' }, 'de').base;
  const up = R.updateItem(ch, { item: 'Langschwert', add_bonus: 1, add_damage: 1, note: 'geschliffen' });
  assert.equal(up.item.bonus, 1); assert.equal(up.item.dmgBonus, 1);
  const r = R.check(ch, { name: 'Nahkampfangriff' }, 'de');
  assert.equal(r.base, base + 1); assert.equal(r.gear.name, 'Langschwert');
  const wd = R.weaponDamage(ch, r.gear, r.ref); assert.ok(wd.total >= 1 + 1);
  R.removeItem(ch, 'Heiltränke', 1); assert.equal(R.findItem(ch, 'Heiltränke').qty, 2);
  R.addItem(ch, { name: 'Goldstücke', type: 'valuable', qty: 10 }); R.addItem(ch, { name: 'Goldstücke', qty: 5 });
  assert.equal(R.findItem(ch, 'Goldstücke').qty, 15);
  assert.match(R.inventoryText(ch, 'de'), /Langschwert \(Schaden 1W8\+1, Treffen \+1, ausgerüstet, geschliffen\)/);
  const ac = ch.ac; R.addItem(ch, { name: 'Schild', type: 'armor', defense: 2 });
  const a = R.npcAttack(ch, { npc: 'Ork', bonus: 3 }, 'de'); assert.equal(a.target, ac + 2);
});
test('Inventar: Prozentsystem skaliert ×5, Cyberpunk als Modifikator', () => {
  const ch = R.createCharacter('coc', { name: 'Y' }); ch.inventory = ['Revolver']; R.migrateInventory(ch);
  const b0 = R.check(ch, { name: 'handgun' }, 'de').base; R.updateItem(ch, { item: 'Revolver', add_bonus: 1 });
  assert.equal(R.check(ch, { name: 'handgun' }, 'de').base, b0 + 5);
  const cp = R.createCharacter('cp', { name: 'Z', occupation: 'solo' }); cp.inventory = []; R.addItem(cp, { name: 'Katana', type: 'weapon', skill: 'melee', bonus: 2 });
  const rc = R.check(cp, { name: 'melee' }, 'de'); assert.equal(rc.modifier, 2);
});

test('Blade Runner nach Regelbuch: Erschaffung, Angriff, Stress, Ruhe, Punkte', () => {
  Dice.setRng(null);
  const ch = R.createCharacter('br', { occupation: 'enforcer', years: 'rookie', replicant: false });
  assert.equal(ch.stats.STR >= 10, true);                                   // Schlüsselattribut mindestens B
  assert.ok(Object.values(ch.skills).every(v => v >= 6));                    // Fertigkeiten ab D
  assert.equal(ch.hp.max, Math.ceil((ch.stats.STR + ch.stats.AGI) / 4));
  assert.ok(ch.promotion >= 1 && ch.promotion <= 3);                        // Frischling: W3
  const rep = R.createCharacter('br', { occupation: 'doxie', years: 'seasoned' });
  assert.equal(rep.replicant, true);
  assert.equal(rep.hp.max, Math.ceil((rep.stats.STR + rep.stats.AGI) / 4) + 2);
  const city = R.createCharacter('br', { occupation: 'cityspeaker', replicant: true });
  assert.equal(city.replicant, false);
  // Fernkampf-Angriff: Gegner würfelt allein; 12 + 12 = 4 Erfolge → Schaden 2 + 3, kritisch
  Dice.setRng(() => 0.99);
  const a = R.npcAttack(ch, { npc: 'Schütze', ranged: true, npcAttr: 12, npcValue: 12, damage: 2 }, 'de');
  assert.equal(a.hit, true); assert.equal(a.brDmg.amount, 5); assert.equal(a.brDmg.crit, true); assert.equal(a.brDmg.extra, 2);
  const before = ch.hp.cur;
  const h = R.brApplyHit(ch, a.brDmg);
  assert.equal(h.amount, 5); assert.ok(ch.hp.cur <= Math.max(0, before - 5)); assert.ok(h.crit); assert.ok(R.hasCondition(ch, "dead")); // W8 mit 0.99 → 8: Kopfschuss
  assert.match(R.brHitReport(h, 'de'), /Kritische Verletzung/);
  // Nahkampf: Gleichstand → niemand getroffen
  Dice.setRng(() => 0.0);
  const m = R.npcAttack(ch, { npc: 'Schläger', npcAttr: 8, npcValue: 8, damage: 1 }, 'de');
  assert.equal(m.hit, false); assert.ok(!m.counter);
  // Schaden bei 0 Gesundheit: gebrochen, weiterer Schaden → automatisch kritische Verletzung
  Dice.setRng(null);
  const c2 = R.createCharacter('br', { occupation: 'analyst' });
  R.damage(c2, c2.hp.max, { lang: 'de' });
  assert.ok(R.hasCondition(c2, 'broken'));
  const n0 = c2.crits.length; const d2 = R.damage(c2, 1, { lang: 'de' });
  assert.equal(c2.crits.length, n0 + 1); assert.ok(d2.crit);
  // Stress bis 0 → seelisch gebrochen + kritischer Stresseffekt
  const s = R.damage(c2, c2.resolve.max, { type: 'stress', lang: 'de' });
  assert.ok(R.hasCondition(c2, 'broken_mind')); assert.ok(s.stressEffect);
  // Ruhephase
  const dt = R.brDowntime(c2, { shifts: 1, medical: true });
  assert.equal(dt.hp.after, Math.min(c2.hp.max, dt.hp.before + 2));
  assert.ok(!R.hasCondition(c2, 'broken'));
  // Punkte & Steigern
  c2.promotion = 3;
  R.brAward(c2, { humanity: 5, promotion: -10 });
  assert.equal(c2.promotion, 0); assert.equal(c2.humanityPts, 5);
  const id = Object.keys(c2.skills).find(k => c2.skills[k] === 6);
  const up = R.brBuySkill(c2, id);
  assert.equal(up.to, 8); assert.equal(c2.humanityPts, 0);
  assert.equal(R.brBuySkill(c2, id), null);
  Dice.setRng(null);
});

test('Delta Green nach Agent\'s Handbook: Beruf, WP, Stabilität, Kampf', () => {
  Dice.setRng(null);
  const stats = { STR: 10, CON: 12, DEX: 11, INT: 14, POW: 12, CHA: 10 };
  const ch = R.createCharacter('dg', { occupation: 'fbi', stats, picks: ['firearms', 'firearms', 'alertness', 'search', 'dodge', 'stealth', 'humint', 'unarmed'] });
  assert.equal(ch.skills.criminology, 50);                 // fester Berufswert
  assert.equal(ch.skills.firearms, 80);                    // 50 + 20 + 20, höchstens 80
  assert.equal(ch.skills.humint, 80);
  assert.equal(ch.bonds.length, 3);
  assert.equal(ch.hp.max, 11); assert.equal(ch.wp.max, 12); assert.equal(ch.san.cur, 60); assert.equal(ch.san.bp, 48);
  assert.equal(ch.dgChoice.length, 1);
  // WP 2: −20 %, WP 0: keine Probe gelingt
  ch.wp.cur = 2; Dice.setRng(() => 0.005);
  const a = R.check(ch, { name: 'Firearms' }, 'de'); assert.equal(a.modifier, -20);
  ch.wp.cur = 0; const b = R.check(ch, { name: 'Firearms' }, 'de'); assert.equal(b.success, false);
  ch.wp.cur = 12;
  // Gewalt: drei Verluste in Folge → angepasst, CHA und Bindungen sinken
  Dice.setRng(() => 0.99);  // Wurf 100 → Patzer → Höchstverlust
  for (let i = 0; i < 3; i++) R.sanityCheck(ch, '0/1', { kind: 'violence' });
  assert.equal(ch.adapt.violence, 'adapted'); assert.ok(ch.stats.CHA < 10); assert.ok(ch.bonds[0].score < 10);
  const s = R.sanityCheck(ch, '0/1d4', { kind: 'violence' }); assert.equal(s.success, true); assert.equal(s.loss, 0);
  // Projektion auf eine Bindung
  Dice.setRng(null);
  const c2 = R.createCharacter('dg', { occupation: 'physician', stats });
  Dice.setRng(() => 0.99);
  const r = R.sanityCheck(c2, '1/1d6', { kind: 'unnatural' });
  assert.equal(r.loss, 6); assert.ok(r.effects.includes('temporary'));
  const bond0 = c2.bonds[0].score; const wp0 = c2.wp.cur;
  const p = R.dgProject(c2, r, 0);                         // 1W4 bei 0.99 → 4
  assert.equal(p.roll, 4); assert.equal(c2.wp.cur, wp0 - 4); assert.equal(r.loss, 2); assert.equal(c2.san.cur, 58);
  assert.equal(c2.bonds[0].score, bond0 - 4); assert.ok(!r.effects.includes('temporary'));
  // Angriff: Ausweichen, Rüstung, Tod bei 0
  Dice.setRng(() => 0.15);                                 // alle W100 = 16
  const at = R.npcAttack(c2, { npc: 'Kultist', skill: 50, reaction: 'dodge' }, 'de');
  assert.equal(at.hit, true);                              // gleicher Grad, gleicher Wurf: Angreifer bleibt
  R.addItem(c2, { name: 'Kevlarweste', type: 'armor', defense: 3, equipped: true });
  const before = c2.hp.cur; const dm = R.damage(c2, 5, { armor: true, lang: 'de' });
  assert.equal(c2.hp.cur, before - 2); assert.equal(dm.armor.absorbed, 3);
  Dice.setRng(null);
});

test('D&D nach DM-Grundregeln: Monster, Begegnung, EP und Stufenaufstieg', () => {
  const g = R.dndMonster('Goblin'); assert.equal(g.ac, 15); assert.equal(g.hp, 7); assert.equal(g.xp, 50); assert.equal(g.atk, 4);
  assert.equal(R.dndMonster('Oger').cr, '2'); assert.equal(R.dndMonster('Goblin 3').id, 'goblin');
  const a = R.createCharacter('dnd', { name: 'A', occupation: 'fighter' }); a.level = 3; R.derive(a);
  const b = R.createCharacter('dnd', { name: 'B', occupation: 'wizard' }); b.level = 3; R.derive(b);
  const c = R.createCharacter('dnd', { name: 'C', occupation: 'rogue' }); c.level = 3; R.derive(c);
  const d = R.createCharacter('dnd', { name: 'D', occupation: 'cleric' }); d.level = 2; R.derive(d);
  assert.equal(a.xp, 900); assert.equal(d.xp, 300);
  // Beispiel der Grundregeln: ein Grottenschrat und drei Hobgoblins = 1000 angepasste EP → schwer
  const enc = R.dndEncounter([a, b, c, d], [{ name: 'Bugbear' }, { name: 'Hobgoblin', count: 3 }], 'de');
  assert.equal(enc.xp, 500); assert.equal(enc.mult, 2); assert.equal(enc.adjusted, 1000); assert.equal(enc.difficulty, 'hard');
  assert.deepEqual(enc.thresholds, [275, 550, 825, 1400]);
  assert.match(R.dndEncounterText(enc, 'de'), /3× Hobgoblin/);
  // Solo: ein Monster zählt wie zwei (×1,5)
  assert.equal(R.dndEncounter([a], [{ name: 'Ogre' }], 'de').mult, 1.5);
  const h = R.dndHitFoe(enc, 'Hobgoblin 2', 20); assert.equal(h.foe, 'Hobgoblin 2'); assert.equal(h.after, 0); assert.equal(h.down, true);
  const up = R.dndAwardXp([a, b, c, d], 4000);
  assert.equal(up[0].each, 1000); assert.equal(a.xp, 1900); assert.equal(a.level, 3); assert.equal(d.xp, 1300); assert.equal(d.level, 3);
  const hp0 = a.hp.max; R.dndAwardXp([a], 1000); assert.equal(a.level, 4); assert.ok(a.hp.max > hp0);
  const atk = R.npcAttack(a, { npc: 'Oger', monster: 'Ogre' }, 'de'); assert.equal(atk.roll - atk.d20, 6); assert.equal(atk.monsterDmg, '2d8+4');
  const lvl = a.level; R.improve(a); assert.equal(a.level, lvl);
});

test('DSA5 nach Regelwerk: Erschaffung, Probe, Kampf, Wunden, Zauber, Steigern, Umstellung', () => {
  const d20 = (...v) => { const q = v.map(x => (x - 0.5) / 20); Dice.setRng(() => (q.length ? q.shift() : 0.5)); };
  Dice.setRng(null);
  // Erschaffung: Krieger (Mensch) – Voraussetzungen, LeP = 5 + 2×KO, AT/PA aus Kampftechnik
  const w = R.createCharacter('dsa', { occupation: 'warrior', name: 'Alrik' });
  assert.equal(w.dsa5, true); assert.equal(w.species, 'human');
  assert.ok(w.stats.GE >= 13 && w.stats.KO >= 13 && w.stats.KK >= 13);
  assert.equal(Object.values(w.stats).reduce((a, b) => a + b, 0), 101);
  assert.equal(w.hp.max, 5 + 2 * w.stats.KO);
  assert.equal(w.fate.cur, 3); assert.equal(w.kt.brawling, 10); assert.equal(w.kt.swords, 12);
  assert.equal(w.skills.warfare, 7);
  assert.equal(w.skills.attack, w.kt[w.combat.melee] + Math.floor((w.stats.MU - 8) / 3));
  assert.equal(w.sk, -5 + Math.round((w.stats.MU + w.stats.KL + w.stats.IN) / 6));
  // Elfen: LeP-Grundwert 2, Kulturtalente
  const e = R.createCharacter('dsa', { occupation: 'hunter', species: 'elf' });
  assert.equal(e.hp.max, 2 + 2 * e.stats.KO); assert.ok(e.skills.sing >= 2);
  // Fertigkeitsprobe: FP und QS
  const c = R.createCharacter('dsa', { occupation: 'rogue', stats: { MU: 12, KL: 12, IN: 12, CH: 12, FF: 12, GE: 12, KO: 12, KK: 12 } });
  c.skills.stealth = 7; c.inventory = []; R.derive(c);
  d20(10, 14, 12); let r = R.check(c, { name: 'Verbergen' }, 'de');
  assert.equal(r.fp, 5); assert.equal(r.qs, 2); assert.equal(r.success, true);
  d20(1, 1, 20); r = R.check(c, { name: 'Verbergen' }, 'de');
  assert.equal(r.level, 'crit'); assert.equal(r.success, true);
  d20(20, 20, 5); r = R.check(c, { name: 'Verbergen' }, 'de');
  assert.equal(r.level, 'fumble'); assert.equal(r.canReroll, false);
  d20(19, 19, 3); r = R.check(c, { name: 'Verbergen', difficulty: 'hard' }, 'de');
  assert.equal(r.success, false); assert.equal(r.canReroll, true);
  d20(5, 5);  const again = R.spendReroll(c, r, {});
  assert.deepEqual(again.dice.rolls, [5, 5, 3]); assert.equal(c.fate.cur, 2);
  d20(3, 3, 3); r = R.check(c, { name: 'Verbergen' }, 'de');
  const q = R.spendQuality(c, r); assert.equal(q.qs, r.qs + 1); assert.equal(c.fate.cur, 1);
  // Zustände erschweren: Schmerz II = −2
  R.addCondition(c, 'pain2'); d20(10, 10, 10); r = R.check(c, { name: 'Verbergen' }, 'de');
  assert.equal(r.penalty, 2); assert.equal(r.target, '10/10/10');
  c.conditions = [];
  // NSC-Angriff: kritische AT halbiert die Verteidigung
  d20(1, 2, 10);
  const def = R.npcAttack(w, { npc: 'Ork', at: 12 }, 'de');
  assert.equal(def.critAt, true); assert.equal(def.target, Math.ceil((Math.max(w.skills.parry, w.skills.dodge) - R.dsaStatePenalty(w, { id: 'parry' })) / 2));
  d20(15); const miss = R.npcAttack(w, { npc: 'Ork', at: 12 }, 'de'); assert.equal(miss.npcMiss, true); assert.equal(miss.hit, false);
  // Rüstung und Schmerz
  R.migrateInventory(w); R.derive(w);
  assert.deepEqual([w.combat.rs, w.combat.be, w.combat.shield], [4, 2, 1]);                 // Kettenhemd RS 4 / BE 2, Holzschild +1
  const hp0 = w.hp.cur; const dm = R.damage(w, 10, { armor: true }); assert.equal(dm.armor.absorbed, 4); assert.equal(w.hp.cur, hp0 - 6);
  assert.equal(R.dsaStatePenalty(w, { id: 'attack' }), 2); assert.equal(R.dsaStatePenalty(w, { id: 'warfare' }), 0);
  w.hp.cur = w.hp.max; R.damage(w, Math.ceil(w.hp.max / 2), {}); assert.ok(R.hasCondition(w, 'pain2'));
  R.damage(w, w.hp.cur, {}); assert.ok(R.hasCondition(w, 'dying')); assert.equal(R.hasCondition(w, 'dead'), false);
  Dice.setRng(() => 0); const st = R.dsaStabilize(w, null, 'de'); assert.equal(st.success, true); assert.equal(w.hp.cur, 1);
  R.damage(w, 1 + w.stats.KO + 1, {}); assert.ok(R.hasCondition(w, 'dead'));
  Dice.setRng(null);
  // Zauber: Probe aufs Zauberlied, volle Kosten bei Erfolg, halbe bei Misslingen
  const m = R.createCharacter('dsa', { occupation: 'mage' });
  assert.equal(m.ap.kind, 'asp'); assert.equal(m.ap.max, 20 + m.stats.KL);
  assert.ok(m.spellFw.ignifaxius >= 1);
  const ig = R.resolve(m, 'Ignifaxius', 'de'); assert.equal(ig.kind, 'spell'); assert.deepEqual(ig.attrs, ['MU', 'KL', 'CH']);
  d20(1, 1, 1, 3, 3); const cast = R.castSpell(m, 'ignifaxius', 'de');
  assert.equal(cast.success, true); assert.ok(cast.damage.total > 0);
  d20(20, 20, 20); const ap0 = m.ap.cur; const fail = R.castSpell(m, 'ignifaxius', 'de');
  assert.equal(fail.success, false); assert.equal(m.ap.cur, ap0 - Math.ceil(8 / 2));
  Dice.setRng(null);
  // Steigern mit AP (Spalte B: bis 12 je 2 AP, danach 2×(Wert−11))
  assert.equal(R.dsaCost('B', 12), 2); assert.equal(R.dsaCost('B', 13), 4); assert.equal(R.dsaCost('E', 15), 30);
  R.dsaAwardAP(m, 20); const fw0 = m.skills.magiclore; const up = R.dsaRaise(m, 'skill', 'magiclore');
  assert.equal(up.to, fw0 + 1); assert.equal(m.advp.spent, up.cost);
  m.skills.climb = R.dsaMax(m, 'skill', 'climb'); assert.equal(R.dsaRaise(m, 'skill', 'climb').error, 'max');
  // Regeneration und Sitzungsende
  m.hp.cur = 5; const rg = R.dsaRegen(m, {}); assert.ok(rg.lep >= 1 && rg.lep <= 6);
  m.fate.cur = 1; R.improve(m); assert.equal(m.fate.cur, 2);
  // Kampftechnik beim Namen
  assert.equal(R.resolve(w, 'Schwerter', 'de').id, 'attack');
  // Eigene Profession
  const occ = R.customOccupation('dsa', { name: 'Runenschmied', attr: { KK: 2, FF: 2 }, ap: 'asp', bonus: { Metallbearbeitung: 8, Hiebwaffen: 4 }, spells: [{ name: 'Runenglut', cost: 6 }] });
  const rs = R.createCharacter('dsa', { occupation: 'custom', customOcc: occ });
  assert.equal(rs.skills.metal >= 8, true); assert.equal(rs.kt.impact, 10); assert.equal(rs.ap.kind, 'asp');
  assert.equal(R.spellsOf(rs, 'de')[0].name, 'Runenglut');
  // Alte Figur wird umgestellt
  const old = { system: 'dsa', name: 'Alt', occupation: 'warrior', age: 30, stats: { MU: 13, KL: 11, IN: 12, CH: 10, FF: 11, GE: 13, KO: 14, KK: 14 }, skills: { attack: 14, parry: 9, ranged: 8, stealth: 5 }, hp: { cur: 20, max: 33 }, marks: {}, conditions: [], inventory: [], fate: { cur: 2, max: 3 } };
  R.derive(old);
  assert.equal(old.dsa5, true); assert.equal(old.skills.stealth, 5); assert.ok(old.kt.swords >= 12); assert.equal(old.hp.max, 5 + 28);
  Dice.setRng(null);
});

test('D&D nach den Basic Rules: Völker, Hintergründe, Klassen, Rüstung, Zauber, Rasten, Todesrettungswürfe', () => {
  const raw = { STR: 15, DEX: 14, CON: 13, INT: 12, WIS: 10, CHA: 8 };
  // Kämpfer, Bergzwerg, Soldat: STÄ +2, KO +2, Kettenpanzer 16 + Schild 2 + Verteidigung 1
  const f = R.createCharacter('dnd', { occupation: 'fighter', rawStats: raw, race: 'mountain_dwarf', background: 'soldier', style: 'defense', skills: ['athletics', 'survival'] });
  assert.equal(f.stats.STR, 17); assert.equal(f.stats.CON, 16);
  assert.equal(f.ac, 19);
  assert.equal(f.hp.max, 10 + 3);
  assert.ok(f.prof.save_str && f.prof.save_con && f.prof.survival && f.prof.intimidation);
  // Athletik kommt schon vom Hintergrund: die Klasse wählt stattdessen eine andere Fertigkeit
  assert.equal(f.classSkills.length, 2); assert.ok(!f.classSkills.includes('athletics'));
  assert.equal(f.speed, 25);
  assert.ok(f.inventory.some(x => x.name === '10 Goldstücke' || (x.name === 'Goldstücke' && x.qty === 10)));
  // Champion: kritisch ab 19 ab Stufe 3, zwei Angriffe ab Stufe 5, Attributserhöhung bei 4
  f.xp = 6500; const up = R.dndAwardXp([f], 0)[0];
  assert.equal(f.level, 5); assert.equal(R.dndCritRange(f), 19); assert.equal(R.dndAttacks(f), 2);
  assert.deepEqual(up.asi, ['STR 17 → 19']);
  // Rüstungsklasse ohne Rüstung: 10 + GE
  const w = R.createCharacter('dnd', { occupation: 'wizard', rawStats: raw, race: 'high_elf', background: 'sage' });
  assert.equal(w.ac, 10 + R.abilityMod(w.stats.DEX));
  assert.equal(w.stats.INT, 16); assert.equal(w.stats.DEX, 15);
  assert.ok(w.prof.perception && w.prof.arcana && w.prof.history);
  // Zaubertricks 3 + Hochelfen-Zaubertrick, Zauberbuch 6, vorbereitet INT-Mod + Stufe
  assert.equal(w.cantrips.length, 3); assert.ok(w.raceCantrip && !w.cantrips.includes(w.raceCantrip));
  assert.equal(w.spellbook.length, 6); assert.equal(w.prepared.length, 3 + 1);
  assert.equal(R.dndSpellDC(w), 8 + 2 + 3);
  // Vorbereitung: voll → Fehler; Zauber nicht im Buch → Fehler
  const notInBook = R.DND_SPELLS.find(s => s[3] === 1 && s[4].split(' ').includes('wizard') && !w.spellbook.includes(s[0]))[0];
  assert.equal(R.dndToggleSpell(w, 'prep', notInBook).error, 'not_in_book');
  const inBookUnprepared = w.spellbook.find(id => !w.prepared.includes(id));
  assert.equal(R.dndToggleSpell(w, 'prep', inBookUnprepared).error, 'full');
  // Magisches Geschoss: 3 Pfeile 1W4+1, auf Grad 2 vier Pfeile
  Dice.setRng(() => 0.99);
  if (!w.prepared.includes('magic_missile')) { R.dndToggleSpell(w, 'prep', w.prepared[0]); R.dndToggleSpell(w, 'prep', 'magic_missile'); }
  const mm = R.castSpell(w, 'magic_missile', 'de', {});
  assert.equal(mm.damage.total, 15); assert.equal(mm.slot, 1);
  // Feuerpfeil: Zauberangriff gegen RK, Zaubertrick
  const fb = R.castSpell(w, 'fire_bolt', 'de', { ac: 30 });
  assert.equal(fb.attack.d20, 20); assert.ok(fb.attack.crit && fb.attack.hit); assert.equal(fb.damage.expr, '2d10');
  Dice.setRng(null);
  // Kleriker (Leben): Domänenzauber immer vorbereitet, Heilung + 2 + Grad
  const c = R.createCharacter('dnd', { occupation: 'cleric', rawStats: raw, race: 'hill_dwarf', background: 'acolyte' });
  assert.ok(R.spellsOf(c, 'de').some(s => s.id === 'bless' && s.domain));
  assert.equal(c.hp.max, 8 + R.abilityMod(c.stats.CON) + 1);
  Dice.setRng(() => 0); // jeder Würfel 1
  const cw = R.castSpell(c, 'cure_wounds', 'de', {});
  assert.equal(cw.heal.total, 1 + R.abilityMod(c.stats.WIS) + 3);
  Dice.setRng(null);
  // Schurke: Expertise, hinterhältiger Angriff bei Vorteil mit Finessewaffe
  const r = R.createCharacter('dnd', { occupation: 'rogue', rawStats: raw, race: 'lightfoot', background: 'criminal' });
  assert.equal(r.skills.stealth, R.abilityMod(r.stats.DEX) + 4);
  const sa = R.weaponDamage(r, { name: 'Rapier', damage: '1d8' }, { id: 'attack_melee' }, 'regular', { mode: 'adv' });
  assert.ok(sa.extra.includes('sneak')); assert.ok(/1d6/.test(sa.expr));
  // Glückspilz: natürliche 1 wird neu gewürfelt
  const q = [0, 0.5]; let i = 0; Dice.setRng(() => q[i++ % 2]);
  const lc = R.check(r, { name: 'perception', dc: 10 }, 'de');
  assert.equal(lc.lucky, true); assert.equal(lc.dice.d20, 11);
  // Natürliche 20 bei Fertigkeitswürfen ist kein automatischer Erfolg
  Dice.setRng(() => 0.99);
  const hard = R.check(r, { name: 'history', dc: 30 }, 'de');
  assert.equal(hard.success, false); assert.equal(hard.level, 'fail');
  Dice.setRng(null);
  // Zustände: vergiftet = Nachteil auf Angriffe
  R.addCondition(f, 'poisoned');
  assert.equal(R.check(f, { name: 'attack_melee', dc: 10 }, 'de').mode, 'dis');
  R.removeCondition(f, 'poisoned');
  // 0 TP: Todesrettungswürfe, Schaden bei 0 TP = Fehlschlag (kritisch: zwei), Heilung beendet das Sterben
  f.hp.cur = 5; R.damage(f, 10, {});
  assert.equal(f.hp.cur, 0); assert.ok(f.conditions.includes('dying'));
  Dice.setRng(() => 0.6); const ds = R.dndDeathSave(f); Dice.setRng(null);
  assert.equal(ds.outcome, 'success'); assert.equal(f.death.s, 1);
  R.damage(f, 3, { crit: true }); assert.equal(f.death.f, 2);
  R.heal(f, 4); assert.equal(f.hp.cur, 4); assert.deepEqual(f.death, { s: 0, f: 0 }); assert.ok(!f.conditions.includes('dying'));
  // Schaden ≥ TP-Maximum bei 0 TP tötet sofort
  f.hp.cur = 1; R.damage(f, 1 + f.hp.max, {}); assert.ok(f.conditions.includes('dead'));
  // Kurze Rast: Trefferwürfel + KO; lange Rast: volle TP, halbe Trefferwürfel zurück
  const f2 = R.createCharacter('dnd', { occupation: 'fighter', rawStats: raw, race: 'human' });
  f2.level = 4; R.derive(f2); f2.hp.cur = 1;
  R.dndUseFeature(f2, 'second_wind'); assert.equal(R.dndUseFeature(f2, 'second_wind').error, 'used');
  const sr = R.dndShortRest(f2, 2); assert.equal(sr.rolls.length, 2); assert.equal(sr.hdLeft, 2);
  assert.equal(R.dndResources(f2).find(x => x.id === 'second_wind').left, 1);
  const lr = R.dndLongRest(f2); assert.equal(f2.hp.cur, f2.hp.max); assert.equal(lr.hdBack, 2);
  // Alte Figur: Kettenhemd des Kämpfers wird zum Kettenpanzer
  const old = { system: 'dnd', name: 'Alt', occupation: 'fighter', level: 3, stats: raw, skills: {}, prof: { attack_melee: true }, hp: { cur: 20, max: 20 }, marks: {}, conditions: [], inventory: ['Langschwert', 'Schild', 'Kettenhemd'], fate: { cur: 1, max: 1 } };
  R.derive(old);
  assert.ok(old.inventory.some(x => x.name === 'Kettenpanzer')); assert.equal(old.ac, 16 + 2 + 1);
});

test('Eigene Werteverteilung nach den Regelwerken (D&D, DG, BR, CP, DSA)', () => {
  // D&D: Punktekauf 27, Standardwerte, gewürfelte Werte
  assert.deepEqual(R.dndGenCheck('buy', { STR: 15, DEX: 15, CON: 15, INT: 8, WIS: 8, CHA: 8 }).errs, []);
  assert.deepEqual(R.dndGenCheck('buy', { STR: 15, DEX: 15, CON: 15, INT: 9, WIS: 8, CHA: 8 }).errs, ['over']);
  assert.deepEqual(R.dndGenCheck('buy', { STR: 16, DEX: 8, CON: 8, INT: 8, WIS: 8, CHA: 8 }).errs, ['buy_range']);
  assert.deepEqual(R.dndGenCheck('array', { STR: 8, DEX: 15, CON: 14, INT: 13, WIS: 12, CHA: 10 }).errs, []);
  assert.deepEqual(R.dndGenCheck('array', { STR: 15, DEX: 15, CON: 14, INT: 13, WIS: 12, CHA: 10 }).errs, ['assign']);
  const fi = R.createCharacter('dnd', { occupation: 'fighter', race: 'human', stats: { STR: 15, DEX: 14, CON: 13, INT: 12, WIS: 10, CHA: 8 } });
  assert.equal(fi.stats.STR, 16); assert.equal(fi.stats.CHA, 9);
  // Delta Green: 72 Punkte, je 3–18
  assert.deepEqual(R.dgGenCheck('buy', { STR: 18, CON: 18, DEX: 18, INT: 6, POW: 6, CHA: 6 }).errs, []);
  assert.deepEqual(R.dgGenCheck('buy', { STR: 18, CON: 18, DEX: 18, INT: 18, POW: 2, CHA: 3 }).errs, ['range', 'over']);
  // Blade Runner: Erfahren = 3 Attribut- und 10 Fertigkeitssteigerungen, eine extra durch Absenken auf D
  const occ = R.system('br').occupations.find(o => o.id === 'analyst');
  const sk = {}; for (const [id] of R.system('br').skills) sk[id] = 6;
  for (const id of occ.keySkills) sk[id] = 8;
  sk.firearms = 12; sk.insight = 10; sk.stealth = 10; // 3 + 3 + 2 + 2 = 10
  assert.deepEqual(R.brGenCheck(occ, 'seasoned', false, { STR: 8, AGI: 8, INT: 12, EMP: 10 }, sk).errs, []);
  assert.deepEqual(R.brGenCheck(occ, 'seasoned', false, { STR: 6, AGI: 10, INT: 12, EMP: 10 }, sk).errs, []);
  assert.deepEqual(R.brGenCheck(occ, 'seasoned', false, { STR: 6, AGI: 6, INT: 12, EMP: 12 }, sk).errs, ['attr_down']);
  assert.deepEqual(R.brGenCheck(occ, 'seasoned', false, { STR: 10, AGI: 10, INT: 8, EMP: 10 }, sk).errs, ['key_attr']);
  assert.deepEqual(R.brGenCheck(occ, 'seasoned', true, { STR: 8, AGI: 8, INT: 12, EMP: 12 }, sk).errs, ['rep_attr']);
  assert.deepEqual(R.brGenCheck(occ, 'seasoned', false, { STR: 8, AGI: 8, INT: 12, EMP: 10 }, Object.assign({}, sk, { tech: 6, stamina: 12 })).errs, ['skill_over', 'key_skill']);
  // Cyberpunk 2020: Charakterpunkte, 40 Karrierepunkte, Freizeit = REF + INT
  const solo = R.system('cp').occupations.find(o => o.id === 'solo');
  const st = R.cpSpreadPoints(solo, 60); assert.equal(Object.values(st).reduce((a, b) => a + b, 0), 60);
  const csk = R.cpAutoSkills(solo, st); const c = R.cpGenCheck(solo, st, csk, 60);
  assert.deepEqual(c.errs, []); assert.equal(c.career.used, 40); assert.equal(c.pickup.pool, st.REF + st.INT);
  assert.ok(R.cpGenCheck(solo, st, Object.assign({}, csk, { netrun: 0, authority: 2 }), 60).errs.includes('foreign_special'));
  assert.ok(R.cpGenCheck(solo, Object.assign({}, st, { LUCK: 11 }), csk, 60).errs.includes('stat_range'));
  // DSA Erfahren: 1100 AP, Eigenschaften ≤ 14 und Summe ≤ 100, Rest bleibt als freie AP
  const base = { MU: 14, KL: 14, IN: 14, CH: 14, FF: 12, GE: 12, KO: 10, KK: 10 };
  const h = R.createCharacter('dsa', { occupation: 'warrior', species: 'human', baseStats: base, anyStat: 'KK' });
  assert.equal(h.stats.KK, 11); assert.equal(h.stats.MU, 14);
  const dc = R.dsaGenCheck(h); assert.deepEqual(dc.errs, []); assert.equal(dc.parts.stats, 540); assert.equal(h.advp.total, 1100 - dc.used);
  assert.equal(R.dsaRaiseCost('C', 7, 9), 6); assert.equal(R.dsaRaiseCost('E', 14, 15), 30);
  const h2 = R.createCharacter('dsa', { occupation: 'warrior', baseStats: Object.assign({}, base, { KK: 15 }) });
  assert.ok(R.dsaGenCheck(h2).errs.includes('attr_range')); assert.ok(R.dsaGenCheck(h2).errs.includes('attr_sum'));
});
