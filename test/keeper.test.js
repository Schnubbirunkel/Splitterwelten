const assert = require('node:assert/strict');
const test = require('node:test');
const K = require('../public/js/keeper.js');
const R = require('../public/js/rules.js');

test('Antwort mit Engine-Block, Think, Titel, Secret', () => {
  const raw = '<think>plan</think><title>Titel</title><secret>Geheim</secret>Text hier.\n<engine>[{"cmd":"check","skill":"Spot Hidden","difficulty":"hard"},{"cmd":"Roll","skill":"x"},{"cmd":"unbekannt"}]</engine>';
  const p = K.parse(raw);
  assert.equal(p.title, 'Titel'); assert.equal(p.secret, 'Geheim'); assert.equal(p.narration, 'Text hier.');
  assert.equal(p.commands.length, 2); assert.equal(p.commands[1].cmd, 'check');
});
test('Kaputtes JSON wird gerettet, ungeschlossener Block', () => {
  const p = K.parse('Hallo <engine>[{"cmd":"clue","text":"a"}, {"cmd":"npc","name":"B",},');
  assert.equal(p.commands.length, 2);
});
test('Fenced JSON als Fallback', () => {
  const p = K.parse('Erzählung\n```json\n[{"cmd":"sanity","loss":"0/1d3"}]\n```');
  assert.equal(p.commands[0].cmd, 'sanity'); assert.equal(p.narration, 'Erzählung');
});
test('Sichtbarer Text beim Streamen', () => {
  assert.equal(K.visible('<think>bla'), '');
  assert.equal(K.visible('Abc <eng'), 'Abc');
  assert.equal(K.visible('<title>T</title><secret>geheim noch'), '');
  assert.equal(K.visible('Text<engine>[{'), 'Text');
  assert.equal(K.visible('reasoning...</think>Antwort'), 'Antwort');
});
test('Nachrichten bauen', () => {
  const c = { system: 'dg', settings: { narrLang: 'de' }, character: R.createCharacter('dg', { name: 'X' }), scene: {}, clues: [], npcs: [], notes: [], secret: 's', chronicle: '',
    messages: [{ role: 'gm', raw: 'a<engine>[]</engine>' }, { role: 'engine', text: 'r1' }, { role: 'player', text: 'p' }] };
  const m = K.buildMessages(c);
  assert.equal(m[0].role, 'system'); assert.equal(m.filter(x => x.role === 'system').length, 1);
  assert.equal(m[2].content, '[ENGINE] r1\np');
});

test('Plan wird gelesen und nie angezeigt', () => {
  const raw = 'Erzählung.\n<plan>\n1. A\n2. B\n</plan>\n<engine>[{"cmd":"clue","text":"x"}]</engine>';
  const p = K.parse(raw);
  assert.equal(p.narration, 'Erzählung.'); assert.equal(p.plan, '1. A\n2. B'); assert.equal(p.commands.length, 1);
  assert.equal(K.visible('Text <plan>1. geheim'), 'Text');
  assert.equal(K.visible(raw), 'Erzählung.');
});

test('Welt-KI: Antwort lesen und Wiki-Kontext', () => {
  const w = K.parseWorld('```json\n{"title":"T","pages":[{"title":"Merle","kind":"person","summary":"Botin","body":"Sucht den Bruder.","tags":["Botin Merle"]},{"title":"Ansgar","kind":"PERSON","body":"geheim","secret":true},{"kind":"place"}],"directives":"Ein Fremder kommt."}\n```');
  assert.equal(w.pages.length, 2); assert.equal(w.pages[1].kind, 'person'); assert.equal(w.pages[0].slug, 'merle');
  assert.deepEqual(w.directives, ['Ein Fremder kommt.']);
  assert.equal(K.parseWorld('kein json'), null);
  const c = { system: 'dnd', settings: { narrLang: 'de' }, character: R.createCharacter('dnd', { name: 'X' }), scene: { title: 'Taverne' }, clues: [], npcs: [], notes: [], secret: '', chronicle: '', plan: '1. weiter',
    world: { directives: ['Ein Fremder kommt.'] }, messages: [{ role: 'gm', text: 'Merle winkt dir zu.' }] };
  const pages = [{ title: 'Welt', kind: 'world', body: 'Überblick' }, { title: 'Merle', kind: 'person', summary: 'Botin', body: 'Sucht den Bruder.' }, { title: 'Hafen', kind: 'place', summary: 'Kai', body: 'LANGTEXT' }];
  const ctx = K.wikiContext(c, pages);
  assert.match(ctx, /### Merle/); assert.match(ctx, /### Welt/); assert.doesNotMatch(ctx, /LANGTEXT/); assert.match(ctx, /- Hafen \[place\]: Kai/);
  const m = K.buildMessages(c, { wiki: pages });
  assert.match(m[0].content, /<plan>/); assert.match(m[0].content, /WORLD MASTER DIRECTIVES/); assert.match(m[0].content, /YOUR PLAN/);
});

test('Stilregeln, Wiederholungen und Lektorat', () => {
  const c = { system: 'dg', settings: { narrLang: 'de' }, character: R.createCharacter('dg', { name: 'X' }), scene: {}, clues: [], npcs: [], notes: [], secret: 's', chronicle: '',
    messages: [{ role: 'gm', text: 'Der Wirt sagt: „Hier kommt niemand nach Einbruch der Dunkelheit her, Fremder.“' }, { role: 'player', text: 'Ich frage nach.' }] };
  const m = K.buildMessages(c);
  assert.ok(m[0].content.includes('DEUTSCHER STIL')); assert.ok(m[0].content.includes('NO REPETITION'));
  assert.ok(m[m.length - 1].content.includes('Hier kommt niemand nach Einbruch der Dunkelheit her, Fremder.'));
  c.settings.narrLang = 'en';
  assert.ok(!K.buildMessages(c)[0].content.includes('DEUTSCHER STIL'));
  // Wiederholte Sätze erkennen und streichen
  const prev = ['Der Wirt wischt über den Tresen. „Hier kommt niemand nach Einbruch der Dunkelheit her, Fremder.“ Draußen heult der Wind.'];
  const t = 'Der Alte sieht dich an und schweigt lange. „Hier kommt niemand nach Einbruch der Dunkelheit her, Fremder.“ Dann wendet er sich ab und geht zur Tür hinaus.';
  assert.deepEqual(K.repeatedSentences(t, prev), ['„Hier kommt niemand nach Einbruch der Dunkelheit her, Fremder.“']);
  assert.equal(K.dropRepeats(t, prev), 'Der Alte sieht dich an und schweigt lange. Dann wendet er sich ab und geht zur Tür hinaus.');
  assert.deepEqual(K.repeatedSentences('Ganz neuer Text ohne jede Wiederholung hier drin.', prev), []);
  // Lektorat: Kontext und Wiederholungen im Auftrag, Antwort wird gesäubert
  const task = K.proofTask(t, 'de', { prev: prev[0], repeats: ['x y z'] });
  assert.ok(task[0].content.includes('Lektorin')); assert.ok(task[1].content.includes('ZU ÜBERARBEITENDER TEXT')); assert.ok(task[1].content.includes('- x y z'));
  assert.equal(K.cleanProof('```\n' + t + '\n```', t), t);
  assert.equal(K.cleanProof('kurz', t), t);
  // abgeschnittene Fassung (mitten im Satz oder viel zu kurz) → Original bleibt
  const long = 'Der Regen trommelt auf das Blechdach. Du stehst im Hauseingang und wartest. Gegenüber geht ein Licht an, dann ein zweites. Ein Mann tritt ans Fenster und sieht genau zu dir herüber.';
  assert.equal(K.cleanProof('Der Regen trommelt auf das Blechdach. Du stehst im Hauseingang und wartest. Gegenüber geht ein Licht an, dann ein zweites. Ein Mann tritt ans Fenster und sieht', long), long);
  assert.equal(K.cleanProof('Der Regen trommelt auf das Blechdach. Du wartest im Hauseingang.', long), long);
  const ok = 'Regen trommelt aufs Blechdach. Du wartest im Hauseingang. Gegenüber geht ein Licht an, dann noch eins. Ein Mann tritt ans Fenster und blickt genau zu dir herüber.';
  assert.equal(K.cleanProof(ok, long), ok);
});

test('Spielleitung: Ende planen, nicht im Kreis drehen, echte Konsequenzen', () => {
  for (const system of ['coc', 'dg', 'dnd', 'dsa', 'br', 'cp']) {
    const c = { system, settings: { narrLang: 'de' }, character: R.createCharacter(system, { name: 'X' }), scene: {}, clues: [], npcs: [], notes: [], secret: 's', chronicle: '', messages: [{ role: 'player', text: 'p' }] };
    const m = K.buildMessages(c);
    const all = m.map(x => x.content).join('\n');
    assert.ok(all.includes('STORY, PACE AND CONSEQUENCES'), system);
    assert.ok(all.includes('ENDING:') && all.includes('STORY PROGRESS'), system);
  }
  assert.ok(/yes-man/.test(K.storyRules()) && /three turns/.test(K.storyRules()));
});

test('Spielart: One-Shot und Kampagne', () => {
  const base = system => ({ system, settings: { narrLang: 'de' }, character: R.createCharacter(system, { name: 'X' }), scene: {}, clues: [], npcs: [], notes: [], secret: 's', chronicle: '', messages: [{ role: 'gm', text: 'a' }, { role: 'player', text: 'p' }] });
  const one = base('coc'); one.ending = 'Finale im Leuchtturm';
  let all = K.buildMessages(one).map(x => x.content).join('\n');
  assert.ok(all.includes('ONE-SHOT') && all.includes('30–50') && all.includes('Finale im Leuchtturm') && all.includes('ENDING:'));
  const camp = base('dnd'); camp.settings.mode = 'campaign'; camp.chapter = { n: 2, start: 1, ending: 'Drachenhort', done: ['Die Mine'] }; camp.campaignEnding = 'Der Lich erwacht';
  all = K.buildMessages(camp).map(x => x.content).join('\n');
  assert.ok(all.includes('CAMPAIGN') && all.includes('chapter 2') && all.includes('Drachenhort') && all.includes('Der Lich erwacht') && all.includes('1. Die Mine') && all.includes('CHAPTER ENDING:'));
  assert.equal(K.modeOf({ settings: {} }), 'oneshot');
  const p = K.parse('Text.\n<engine>[{"cmd":"chapter_end","title":"Die Mine"},{"cmd":"story_end"}]</engine>');
  assert.deepEqual(p.commands.map(x => x.cmd), ['chapter_end', 'story_end']);
});

test('Befehle mit deutschen Anführungszeichen, Zeilenumbrüchen und Abbruch gehen nicht verloren', () => {
  const cmds = x => K.parse('Text.\n' + x).commands;
  let c = cmds('<engine>[{"cmd":"clue","text":"Zettel: „Leuchtturm. Mitternacht.“"},{"cmd":"options","choices":[{"text":"Ich frage: „Wer bist du?“"},{"text":"Gehen"}]}]</engine>');
  assert.deepEqual(c.map(x => x.cmd), ['clue', 'options']);
  assert.equal(c[0].text, 'Zettel: „Leuchtturm. Mitternacht.“');
  assert.equal(c[1].choices.length, 2);
  // deutsch geöffnet, mit geradem Zeichen geschlossen
  c = cmds('<engine>[{"cmd":"options","choices":[{"text":"Ich frage „Wer?" laut"},{"text":"Gehen"}]}]</engine>');
  assert.equal(c[0].choices[0].text, 'Ich frage „Wer?“ laut');
  // typografische Zeichen als JSON-Begrenzer
  assert.equal(cmds('<engine>[{“cmd”:“clue”,“text”:“a”}]</engine>')[0].text, 'a');
  // echter Zeilenumbruch in einer Zeichenkette
  assert.equal(cmds('<engine>[{"cmd":"clue","text":"a\nb"}]</engine>')[0].text, 'a\nb');
  // am Tokenlimit abgeschnitten: fertige Vorschläge bleiben
  c = cmds('<engine>[{"cmd":"clue","text":"a"},{"cmd":"options","choices":[{"text":"A"},{"text":"B"},{"te');
  assert.deepEqual(c.map(x => x.cmd), ['clue', 'options']);
  assert.equal(c[1].choices.length, 2);
  const w = K.parseWorld('{"title":"T","secret":"Er sagt „Nein“.","pages":[{"title":"Turm „Alt“","kind":"place","body":"x\ny"}]}');
  assert.equal(w.secret, 'Er sagt „Nein“.');
  assert.equal(w.pages.length, 1);
});

test('Abgebrochenes Nachdenken landet nicht in der Geschichte', () => {
  assert.equal(K.parse('<think>Ich überlege noch').narration, '');
  assert.equal(K.cleanProof('<think>Ich überlege noch lange genug für die Längenprüfung.', 'Der Originaltext bleibt hier stehen, ganz sicher.'), 'Der Originaltext bleibt hier stehen, ganz sicher.');
});

test('Erzählweise „Neu schreiben“: Notizen-Regel und Schreibauftrag', () => {
  const c = { system: 'coc', settings: { narrLang: 'de' }, character: R.createCharacter('coc', { name: 'Ada Brandt' }), scene: {}, clues: [], npcs: [], notes: [], secret: 's', chronicle: '', messages: [{ role: 'gm', text: 'a' }, { role: 'player', text: 'p' }] };
  const withBeats = K.buildMessages(c, { beats: true })[0].content;
  const without = K.buildMessages(c, {})[0].content;
  assert.ok(withBeats.includes('NARRATION AS NOTES'));
  assert.ok(!without.includes('NARRATION AS NOTES'));
  const w = K.writeTask('- Ada findet einen Schlüssel', 'de', { prev: 'Vorher.', formal: true, missing: ['Ada Brandt'] });
  assert.ok(w[0].content.includes('„Sie“'));
  assert.ok(w[1].content.includes('Ada Brandt') && w[1].content.includes('NOTIZEN DER SPIELLEITUNG'));
});

test('Unverständliche Muster werden ohne KI erkannt', () => {
  const flags = K.styleFlags('Sie gibt dir das Buch. Kein Dank, kein Kommentar. Er geht, als hätte ihn jemand gerufen. „Keine Sorge“, sagt sie. Keiner antwortet.', 'de');
  assert.equal(flags.length, 2);
  assert.deepEqual(K.styleFlags('Der Wirt stellt dir einen Krug hin. Draußen hält ein Wagen.', 'de'), []);
});

test('Szenenstand geht an die Spielleitung zurück', () => {
  const c = { system: 'coc', settings: { narrLang: 'de' }, character: R.createCharacter('coc', { name: 'Ada' }), scene: {}, clues: [], npcs: [], notes: [], secret: 's', chronicle: '', messages: [{ role: 'gm', text: 'a' }, { role: 'player', text: 'p' }], sceneState: 'Aussichtspunkt; Morgendämmerung; present: Nita' };
  assert.ok(K.buildMessages(c, { beats: true }).map(x => x.content).join('\n').includes('SCENE STATE after your last reply'));
  assert.ok(K.writeTask('- x', 'de', { state: 'Aussichtspunkt; Morgen' })[1].content.includes('Szenenstand'));
});

test('Gespräche zählen als ein Zug', () => {
  const gm = (t, cmds) => ({ role: 'gm', text: t, raw: t + (cmds ? '\n<engine>' + JSON.stringify(cmds) + '</engine>' : '') });
  const c = { messages: [
    gm('Ankunft', [{ cmd: 'scene', title: 'Dorf' }]),
    { role: 'player', text: 'Hallo' }, gm('Die Wirtin grüßt.'),
    { role: 'player', text: 'Frage 1' }, gm('Antwort 1', [{ cmd: 'npc', name: 'Wirtin' }]),
    { role: 'player', text: 'Frage 2' }, gm('Antwort 2', [{ cmd: 'options', list: [] }]),
    { role: 'player', text: 'Ich suche' }, gm('Probe', [{ cmd: 'check', skill: 'Suchen' }]),
    { role: 'engine', text: 'Erfolg' }, gm('Du findest etwas.'),
    { role: 'player', text: 'Weiter reden' }, gm('Sie erzählt mehr.'),
  ] };
  assert.equal(K.storyTurns(c, 0), 5); // Ankunft · Gespräch · Probe · Ergebnis · Gespräch
  assert.equal(K.storyTurns(c, 4), 3);
});
