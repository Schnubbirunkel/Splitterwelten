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
