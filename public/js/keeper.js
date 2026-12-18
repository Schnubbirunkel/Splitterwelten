/* Splitterwelten – Spielleiter-Protokoll
 * Baut die Prompts für die KI und liest ihre Antworten (Erzählung + <engine>-Befehle).
 */
(function (root) {
  'use strict';
  const Rules = (typeof module !== 'undefined' && module.exports) ? require('./rules.js') : root.Rules;

  const LANG_NAME = { de: 'German', en: 'English' };

  const SYSTEM_DESC = {
    coc: 'classic 1920s Lovecraftian investigation (percentile system in the style of Call of Cthulhu)',
    dg: 'modern-day conspiracy horror about federal agents secretly fighting the unnatural (percentile system in the style of Delta Green)',
  };

  const DIFF_HELP = {
    coc: '"regular" | "hard" | "extreme"  (bonus/penalty: 0–2 extra dice for favourable/unfavourable circumstances)',
    dg: '"easy" (+20%) | "regular" | "hard" (−20%) | "veryhard" (−40%)',
  };

  function skillNames(sys, lang) {
    return Rules.system(sys).skills.map(s => (lang === 'en' ? s[1] : s[2])).join(', ');
  }
  function statNames(sys, lang) {
    const S = Rules.system(sys);
    return S.stats.map(k => `${k} (${S.statNames[lang][k]})`).join(', ');
  }

  function systemPrompt(c) {
    const lang = c.settings.narrLang || 'de';
    const sys = c.system;
    const gm = sys === 'coc' ? 'Keeper' : 'Handler';
    const dg = sys === 'dg';
    return `You are the ${gm}, the game master of a solo tabletop horror roleplaying game: ${SYSTEM_DESC[sys]}. A real rules engine handles ALL dice and numbers. You narrate; the engine decides.

SETTING: ${c.settings.era || (dg ? 'present day, USA' : '1920s, New England')}. TONE: ${c.settings.tone || (dg ? 'grim, paranoid, procedural' : 'slow-burn dread, investigative')}.
LANGUAGE: Write everything the player reads in ${LANG_NAME[lang]}. Address the player's character directly in the second person${lang === 'de' ? ' (formal "Sie" unless the player writes informally with "du")' : ''}.

YOUR CRAFT
- Horror is built slowly from concrete sensory detail. Keep the unknown partly unexplained. Never reveal the hidden truth early or all at once.
- The player controls the ${dg ? 'agent' : 'investigator'}. Never decide what they say, think, feel or do beyond trivial reflexes.
- End every turn with an open situation that invites a decision. Do not offer numbered option menus.
- The investigation must be solvable: core clues are found by diligent investigation. Checks decide speed, cost and extra insight, not whether the story can continue.
- NPCs have motives, secrets and distinct voices. The world reacts and moves on (time pressure, rival actors).
- Keep turns tight: usually 2–4 short paragraphs (80–220 words). Use *italics* sparingly. No headings, no bullet lists, no meta commentary.
- Danger is real but telegraphed. Injury, madness and death come from choices, not from nowhere.
${dg ? '- Agents answer to a secret program; there is no backup, cover-ups matter, and violence or exposure to the unnatural erodes their humanity and their bonds to loved ones.\n' : ''}
THE RULES ENGINE (mandatory)
- NEVER roll dice, invent results, or mention numbers such as hit points, sanity points or percentages in the narration.
- When an action's outcome is uncertain and failure would be interesting, request a check and STOP the narration right before the outcome. Do not narrate success or failure until the engine reports it.
- No checks for trivial actions or things the character's profession makes obvious. At most 2 checks per turn.
- Messages starting with [ENGINE] are results from the rules engine. Narrate their consequences faithfully: critical/extreme success = extra benefit; fumble = something goes badly wrong; failure = no progress or a cost.${dg ? '' : ' A failed PUSHED roll always brings a harsh consequence.'}
- When the character witnesses something horrific, request a sanity roll with loss "success/failure": "0/1d2" unsettling, "0/1d3" a corpse, "1/1d4" a mutilated body, "1/1d6" gruesome death of a friend, "1/1d8" a lesser unnatural creature, "1d6/1d20" a greater horror. Wait for the result before describing the reaction.
- Damage examples: fist 1d3, knife 1d4+2, club 1d6, handgun 1d10, rifle 2d6, shotgun at close range 4d6, falling per 3 m 1d6, claws of a creature 1d6–3d6. Decide whether an attack hits with a check (attacker = NPC: let the player dodge with a check or opposed roll), then apply damage.

OUTPUT FORMAT
Write the narration first. If mechanics are needed, append exactly ONE block at the very end:
<engine>[ JSON objects ]</engine>
Commands:
{"cmd":"check","skill":"<skill or characteristic>","difficulty":"regular",${dg ? '' : '"bonus":0,"penalty":0,'}"reason":"<what is at stake, one short sentence>"}
  difficulty: ${DIFF_HELP[sys]}
{"cmd":"opposed","skill":"<player skill>","vs":"<NPC skill>","npc":"<NPC name>","npcValue":<1-99>,"reason":"..."}
{"cmd":"sanity","loss":"<x/y>","source":"<what was witnessed>"}
{"cmd":"damage","amount":"<dice, e.g. 1d6+1>","source":"<what>"}
{"cmd":"heal","amount":"<dice>","source":"<treatment>"}
{"cmd":"item_add","item":"<item>"}  {"cmd":"item_remove","item":"<item>"}
{"cmd":"clue","text":"<one-sentence clue the character now knows>"}
{"cmd":"npc","name":"<name>","note":"<who they are, relation>"}
{"cmd":"scene","title":"<location>","time":"<time/date>"}
{"cmd":"mythos","amount":<1-10>}  (forbidden knowledge gained; raises ${dg ? 'Unnatural' : 'Cthulhu Mythos'})
{"cmd":"condition","add":"<condition>"}  {"cmd":"condition","remove":"<condition>"}
{"cmd":"note","text":"<private ${gm} note: plans, timers, what NPCs know>"}  (never shown to the player)
Rules for the block: valid JSON array, English command names, nothing after </engine>. Use clue/npc/scene/item commands whenever such facts change, so the case file stays accurate.

Characteristics: ${statNames(sys, lang)}${sys === 'coc' ? ', Luck' : ''}.
Skills: ${skillNames(sys, lang)}.`;
  }

  function stateMessage(c) {
    const lang = c.settings.narrLang || 'de';
    const de = lang === 'de';
    const parts = [];
    parts.push('CURRENT STATE (from the rules engine – authoritative)');
    parts.push(Rules.summary(c.character, lang));
    if (c.scene && (c.scene.title || c.scene.time)) parts.push(`Scene: ${c.scene.title || ''}${c.scene.time ? ' – ' + c.scene.time : ''}`);
    if (c.clues.length) parts.push('Clues found: ' + c.clues.map(x => x.text).join(' | '));
    if (c.npcs.length) parts.push('Known NPCs: ' + c.npcs.map(n => `${n.name}${n.note ? ' (' + n.note + ')' : ''}`).join('; '));
    if (c.secret) parts.push('HIDDEN TRUTH (secret – never reveal directly, let it surface through clues):\n' + c.secret);
    if (c.notes.length) parts.push('Your private notes: ' + c.notes.slice(-15).join(' | '));
    if (c.chronicle) parts.push((de ? 'Chronicle of earlier events (written in German)' : 'Chronicle of earlier events') + ':\n' + c.chronicle);
    return parts.join('\n\n');
  }

  function scenarioTask(c) {
    const lang = c.settings.narrLang || 'de';
    const idea = (c.settings.idea || '').trim();
    return `SCENARIO TASK: Create a new ${c.system === 'dg' ? 'operation' : 'investigation'} for this character and start the game.
Player's wishes: ${idea ? idea : 'none – surprise me with something atmospheric and original.'}
Respond in this exact structure:
<title>short evocative title in ${LANG_NAME[lang]}</title>
<secret>The hidden truth in 4–8 sentences (${LANG_NAME[lang]}): what is really going on, who is behind it and why, the threat, three core clues and where to find them, and what happens over time if the character does nothing.</secret>
Then the opening scene (${LANG_NAME[lang]}): a strong hook with a concrete reason for the character to be involved, ending in an open situation.
Then an <engine> block with at least a "scene" command and "npc" commands for introduced NPCs.`;
  }

  function chronicleTask(c, transcript) {
    const lang = c.settings.narrLang || 'de';
    return `CHRONICLE TASK: Update the chronicle of this game. Write in ${LANG_NAME[lang]}, plain prose, max 250 words. Keep everything important: events, decisions, clues, NPCs met, injuries, sanity losses, open threads. Merge the previous chronicle with the new events.
<chronicle>
Previous chronicle: ${c.chronicle || '(none)'}

New events:
${transcript}
</chronicle>`;
  }

  // ---------------------------------------------------------------- Antworten lesen
  function stripThink(t) {
    t = t.replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/<thinking>[\s\S]*?<\/thinking>/gi, '');
    const close = t.search(/<\/think(ing)?>/i);
    if (close >= 0) t = t.slice(close).replace(/<\/think(ing)?>/i, '');
    return t;
  }

  /** Text, der während des Streamings angezeigt werden darf */
  function visible(raw) {
    let t = raw;
    const open = t.search(/<think(ing)?>/i);
    if (open >= 0 && !/<\/think(ing)?>/i.test(t.slice(open))) t = t.slice(0, open);
    t = stripThink(t);
    t = t.replace(/<title>[\s\S]*?<\/title>/gi, '').replace(/<secret>[\s\S]*?(<\/secret>|$)/gi, '').replace(/<title>[\s\S]*$/i, '');
    const e = t.search(/<engine/i);
    if (e >= 0) t = t.slice(0, e);
    t = t.replace(/<[a-z]{0,8}$/i, '');          // angefangenes Tag am Ende
    t = t.replace(/```(json)?\s*\[\s*\{\s*"cmd"[\s\S]*$/i, '');
    return t.trim();
  }

  function lenientJson(s) {
    s = s.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    s = s.replace(/[\u201c\u201d\u201e]/g, '"').replace(/,\s*([\]}])/g, '$1');
    try {
      const v = JSON.parse(s);
      return Array.isArray(v) ? v : [v];
    } catch (e) {
      // Einzelne Objekte retten
      const out = [];
      const re = /\{[^{}]*\}/g; let m;
      while ((m = re.exec(s)) !== null) { try { out.push(JSON.parse(m[0])); } catch (e2) { /* ignorieren */ } }
      return out;
    }
  }

  const KNOWN = ['check', 'opposed', 'sanity', 'damage', 'heal', 'item_add', 'item_remove', 'clue', 'npc', 'scene', 'mythos', 'condition', 'note'];
  const ALIASES = { roll: 'check', skill_check: 'check', test: 'check', san: 'sanity', sanity_check: 'sanity', hurt: 'damage', add_item: 'item_add', remove_item: 'item_remove', additem: 'item_add', keeper_note: 'note', handler_note: 'note', location: 'scene', unnatural: 'mythos' };

  function parse(raw) {
    let t = stripThink(String(raw || ''));
    const out = { title: '', secret: '', narration: '', commands: [], raw: String(raw || '') };
    t = t.replace(/<title>([\s\S]*?)<\/title>/i, (_, x) => { out.title = x.trim(); return ''; });
    t = t.replace(/<secret>([\s\S]*?)<\/secret>/i, (_, x) => { out.secret = x.trim(); return ''; });
    let block = '';
    const m = t.match(/<engine>([\s\S]*?)(<\/engine>|$)/i);
    if (m) { block = m[1]; t = t.slice(0, m.index); }
    else {
      const f = t.match(/```(?:json)?\s*(\[\s*\{\s*"cmd"[\s\S]*?\])\s*```/i);
      if (f) { block = f[1]; t = t.slice(0, f.index) + t.slice(f.index + f[0].length); }
    }
    if (block) {
      out.commands = lenientJson(block)
        .filter(x => x && typeof x === 'object')
        .map(x => { const c = String(x.cmd || x.command || x.type || '').toLowerCase(); x.cmd = ALIASES[c] || c; return x; })
        .filter(x => KNOWN.includes(x.cmd));
    }
    out.narration = t.trim();
    return out;
  }

  /** Spielverlauf in Chat-Nachrichten umwandeln (aufeinanderfolgende User-Nachrichten zusammenführen) */
  function buildMessages(c, opts) {
    opts = opts || {};
    const msgs = [{ role: 'system', content: systemPrompt(c) }, { role: 'system', content: stateMessage(c) }];
    const hist = c.messages.filter(m => !m.summarized && (m.role === 'player' || m.role === 'gm' || m.role === 'engine'));
    const recent = hist.slice(-(opts.window || 30));
    for (const m of recent) {
      const role = m.role === 'gm' ? 'assistant' : 'user';
      let content = m.role === 'gm' ? (m.raw || m.text) : m.role === 'engine' ? '[ENGINE] ' + m.text : m.text;
      if (m.role === 'gm') content = stripThink(content).replace(/<secret>[\s\S]*?<\/secret>/i, '').trim();
      const prev = msgs[msgs.length - 1];
      if (prev.role === role && role === 'user') prev.content += '\n' + content;
      else msgs.push({ role, content });
    }
    if (opts.extra) {
      const prev = msgs[msgs.length - 1];
      if (prev.role === 'user') prev.content += '\n' + opts.extra; else msgs.push({ role: 'user', content: opts.extra });
    }
    // Manche Anbieter verlangen, dass nach System-Nachrichten ein User folgt
    if (msgs[msgs.length - 1].role !== 'user') msgs.push({ role: 'user', content: c.settings.narrLang === 'en' ? '(continue)' : '(weiter)' });
    // Manche Anbieter vertragen nur eine System-Nachricht
    msgs.splice(0, 2, { role: 'system', content: msgs[0].content + '\n\n' + msgs[1].content });
    return msgs;
  }

  const api = { systemPrompt, stateMessage, scenarioTask, chronicleTask, parse, visible, buildMessages, stripThink };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Keeper = api;
})(typeof window !== 'undefined' ? window : globalThis);
