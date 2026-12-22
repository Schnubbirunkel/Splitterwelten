'use strict';
/* Einfacher OpenAI-kompatibler Mock-Server zum Testen (Streaming + nicht-Streaming). */
const http = require('node:http');
const PORT = +(process.env.MOCK_PORT || 9911);

function reply(messages) {
  const last = messages[messages.length - 1].content;
  const sys = messages[0].content;
  // Korrekturdurchgang: Text zurückgeben, mit erkennbarer Korrektur
  if (/Korrektorin für deutschsprachige|proofreader for English tabletop/.test(sys)) return last.replace(/^[\s\S]*(ZU ÜBERARBEITENDER TEXT|TEXT TO EDIT):\n/, '') + (/(GEPRÜFT)/.test(last) ? '' : ' (GEPRÜFT)');
  if (/Erzählstimme eines Pen|narrating voice of a tabletop/.test(sys)) return last.replace(/^[\s\S]*(NOTIZEN DER SPIELLEITUNG|GAME MASTER NOTES):\n/, '').replace(/^- /gm, '') + (process.env.MOCK_FLAG && !/Schreib ihn noch einmal/.test(last) ? ' Kein Laut, als wäre die Welt stehen geblieben.' : '') + ' (GESCHRIEBEN)';
  if (/Lektorin für deutschsprachige|editor for English tabletop/.test(sys)) return last.replace(/^[\s\S]*(ZU ÜBERARBEITENDER TEXT|TEXT TO EDIT):\n/, "").replace(/\bdas Tür\b/g, 'die Tür').replace(/\.\s*$/, '.') + (/(KORRIGIERT)/.test(last) ? '' : ' (KORRIGIERT)');
  if (/WORLD GENESIS/.test(last)) return JSON.stringify({ title: 'Die Welt der Scherben', secret: 'Der Leuchtturmwärter Ansgar hütet einen Splitter, der Seelen frisst. Der Orden der Ebbe will ihn bei Neumond öffnen.', pages: [
    { title: 'Die Bucht von Grauwasser', kind: 'world', summary: 'Ein nebliges Fischernest am Rand der Welt.', body: 'Grauwasser lebt vom Fang und vom Schweigen. Seit Wochen verschwinden Fischer.', tags: ['Grauwasser'] },
    { title: 'Leuchtturm', kind: 'place', summary: 'Alter Turm auf den Klippen.', body: 'Das Licht brennt nachts grün.', tags: [] },
    { title: 'Merle', kind: 'person', summary: 'Botin des Vogts.', body: 'Merle sucht ihren Bruder.', tags: [] },
    { title: 'Ansgar', kind: 'person', summary: 'Leuchtturmwärter.', body: 'Ansgar hütet den Splitter.', tags: [], secret: true },
    { title: 'Orden der Ebbe', kind: 'faction', summary: 'Geheimbund.', body: 'Will den Splitter öffnen.', tags: [], secret: true },
    { title: 'Die verschwundenen Fischer', kind: 'thread', summary: 'Drei Männer fehlen.', body: 'Spuren führen zum Turm.', tags: [] },
    { title: 'Zeitleiste', kind: 'timeline', summary: 'Neumond in drei Tagen.', body: 'Tag 3: Ritual.', tags: [], secret: true } ] });
  if (/WORLD UPDATE/.test(last)) return '```json\n' + JSON.stringify({ pages: [
    { title: 'Merle', kind: 'person', summary: 'Botin des Vogts, vertraut den Helden.', body: 'Merle sucht ihren Bruder und hat den Helden von den Holzfällern erzählt.', tags: [] },
    { title: 'Krummer Kessel', kind: 'place', summary: 'Taverne in Eichenfurt.', body: 'Hier trafen die Helden Merle.', tags: ['Zum Krummen Kessel'] } ],
    events: ['Der Orden schickt einen Späher in die Taverne.'], directives: ['Ein Fremder in der Taverne beobachtet die Gruppe.'] }) + '\n```';
  if (/Schmied/.test(last) && !/WORLD/.test(last)) return 'Der Schmied wiegt die Klinge in der Hand, nickt und setzt sie an den Schleifstein. Funken stieben. Als er sie dir zurückgibt, gleitet der Daumen über eine Schneide, scharf wie Glas.\n<engine>[{"cmd":"item_remove","item":"Goldstücke","qty":3},{"cmd":"item_update","item":"Langschwert","add_bonus":1,"add_damage":1,"note":"vom Schmied geschliffen"},{"cmd":"item_add","item":"Wetzstein","type":"gear"},{"cmd":"options","choices":[{"text":"Ich teste die Klinge an einem Strohballen.","skill":"Nahkampfangriff"},{"text":"Ich gehe zurück in die Taverne."}]}]</engine>';
  if (/OUT-OF-CHARACTER MESSAGE/.test(last)) return 'Gute Idee! Ich lasse den Drachen in den nächsten Szenen auftauchen, erst als Gerücht, dann als Schatten am Himmel.';
  if (/CLASS TASK/.test(last)) {
    if (/Attribute ids: MU/.test(last)) return '{"name":"Sumpfhexe","description":"Eine Hexe aus den Sümpfen.","features":"Spricht mit Tieren.","attr":{"KL":1,"IN":2,"CH":1},"ap":"asp","bonus":{"spellcasting":8,"plants":7,"animals":6,"healing":5,"perception":4},"equipment":["Dolch","Kräuterbeutel"],"spells":[{"name":"Hexenblick","cost":4,"description":"Erkennt Gefühle."},{"name":"Balsam Salabunde","cost":4}]}';
    return 'Hier ist deine Klasse:\n```json\n{"name":"Runenschmied","description":"Brennt Runen in Waffen.","features":"Runen verstärken Schläge.","hd":10,"ac":16,"dexAc":false,"cast":"INT","prio":["STR","INT","CON","DEX","WIS","CHA"],"saves":["STR","INT"],"skills":["arcana","athletics","history"],"equipment":["Schmiedehammer","Runensteine"]}\n```';
  }
  if (/high-tech, low-life cyberpunk/.test(sys)) {
    if (/SZENARIO-AUFGABE|SCENARIO TASK|OPENING TASK/.test(last)) {
      return `<title>Chrom und Asche</title>
<secret>Der Fixer Dex Moreau verkauft die Crew an den Konzern Halvorsen Dynamics. Der Datenchip enthält Beweise für illegale Menschenversuche.</secret>
Neonlicht flackert über dem Nudelstand unter der Hochstraße. Dein Fixer Dex Moreau schiebt dir einen Datenchip über die Theke. „Einfacher Job, Choom. Abholen, abliefern, fünftausend Eddies.“ Hinter ihm parkt ein schwarzer Van ohne Kennzeichen.
<engine>[{"cmd":"scene","title":"Nudelstand unter der Hochstraße","time":"Nacht, Smog","mood":"night"},{"cmd":"npc","name":"Dex Moreau","note":"Fixer, hat den Job vermittelt"},{"cmd":"options","choices":[{"text":"Ich frage Dex, wer der Auftraggeber ist."},{"text":"Ich scanne den Van unauffällig.","skill":"Wahrnehmung","difficulty":"hard"},{"text":"Ich nehme den Chip und gehe sofort."}]}]</engine>`;
    }
    if (/\[ENGINE\]/.test(last) && !/greift an|greift im Nahkampf an|attacks|attacks in melee|schießt|shoots|Nahkampf gegen|Close combat vs/.test(last)) {
      return `Im Van sitzen zwei Konzernschläger mit Smartguns. Einer springt heraus und legt auf dich an.
<engine>[{"cmd":"clue","text":"Der Van gehört Halvorsen Dynamics."},{"cmd":"attack","npc":"Konzernschläger","bonus":13,"damage":"3d6","ranged":true,"range":"close","reason":"Feuerstoß aus der Smartgun."},{"cmd":"ip","skill":"Wahrnehmung","amount":2}]</engine>`;
    }
    return `Dex grinst schief. „Frag nicht so viel. Das Geld ist echt.“
<engine>[{"cmd":"options","choices":[{"text":"Ich lehne den Job ab."},{"text":"Ich drohe Dex.","skill":"Einschüchtern"},{"text":"Ich hacke den Chip.","skill":"Interface","difficulty":"hard"}]}]</engine>`;
  }
  if (/neo-noir science fiction/.test(sys)) {
    if (/SZENARIO-AUFGABE|SCENARIO TASK|OPENING TASK/.test(last)) {
      return `<title>Tränen im Regen</title>
<secret>Ein Nexus-Modell versteckt sich als Barkeeperin im Sektor 4. Ihr Erinnerungsimplantat stammt von der Tochter des Polizeichefs.</secret>
Säureregen läuft in Schlieren über die Frontscheibe deines Spinners. Unter dir flackert der Sektor 4 in Pink und Cyan. Dein Funkgerät knackt: „Inspektor, Leiche im Nudelmarkt. Augen entfernt. Sieht nach Replikantenarbeit aus.“
<engine>[{"cmd":"scene","title":"Nudelmarkt, Sektor 4","time":"Nacht, Regen","mood":"rain"},{"cmd":"npc","name":"Sgt. Okafor","note":"Streifenpolizist am Tatort"},{"cmd":"options","choices":[{"text":"Ich befrage Sergeant Okafor."},{"text":"Ich untersuche die Leiche genauer.","skill":"Beobachtung","difficulty":"hard"},{"text":"Ich zapfe die Überwachungskameras an.","skill":"Technik","difficulty":"regular"}]}]</engine>`;
    }
    if (/\[ENGINE\]/.test(last) && !/greift an|greift im Nahkampf an|attacks|attacks in melee|schießt|shoots|Nahkampf gegen|Close combat vs/.test(last)) {
      return `In den Kameradaten flackert ein Gesicht. Hinter dir löst sich ein Schatten aus dem Neonlicht und hebt eine Waffe.
<engine>[{"cmd":"clue","text":"Die Täterin trägt eine Barkeeper-Uniform."},{"cmd":"attack","npc":"Unbekannte","npcAttr":10,"npcValue":10,"damage":"2","ranged":true,"reason":"Ein Schuss aus dem Dunkel."},{"cmd":"attack","npc":"Schläger","npcAttr":10,"npcValue":8,"damage":"1","reason":"Ein Faustschlag."},{"cmd":"stress","factor":2,"source":"Leiche ohne Augen"}]</engine>`;
    }
    return `Okafor zündet sich eine Zigarette an. „Die Kleine aus der Bar war's. Hab sie rennen sehen.“
<engine>[{"cmd":"options","choices":[{"text":"Ich fahre zur Bar."},{"text":"Ich setze Okafor unter Druck.","skill":"Manipulation"},{"text":"Ich rufe die Zentrale an."}]}]</engine>`;
  }
  if (/fantasy roleplaying/.test(sys)) {
    const dsa = /Schwarze Auge/.test(sys);
    const sneak = dsa ? 'Verbergen' : 'Heimlichkeit', climb = dsa ? 'Klettern' : 'Athletik';
    if (/SZENARIO-AUFGABE|SCENARIO TASK|OPENING TASK/.test(last)) {
      return `<title>Der Schatten über Eichenfurt</title>
<secret>Ein verbannter Magier hat im alten Wachturm einen Pakt mit einem Waldgeist geschlossen. Die verschwundenen Holzfäller sind in seinem Bann.</secret>
Regen trommelt auf das Schindeldach der Taverne „Zum Krummen Kessel“. Am Kamin sitzt eine Frau in nassem Reisemantel und mustert dich. „Du siehst aus, als könntest du ein Schwert halten“, sagt sie. „Drei Holzfäller sind im Grauwald verschwunden. Der Vogt zahlt gut.“
<engine>[{"cmd":"scene","title":"Taverne Zum Krummen Kessel","time":"Abend","mood":"tavern"},{"cmd":"npc","name":"Merle","note":"Botin des Vogts"},{"cmd":"options","choices":[{"text":"Ich frage Merle nach den Holzfällern."},{"text":"Ich schleiche mich hinter den Tresen und belausche den Wirt.","skill":"${sneak}","difficulty":"hard"},{"text":"Ich klettere aufs Dach, um den Grauwald zu sehen.","skill":"${climb}","difficulty":"regular"}]}]</engine>`;
    }
    if (/\[ENGINE\]/.test(last) && !/greift an|greift im Nahkampf an|attacks|attacks in melee|schießt|shoots|Nahkampf gegen|Close combat vs/.test(last)) {
      return `Der Wirt flüstert mit einem Fremden über „den Turm“. Plötzlich springt der Fremde auf und zieht ein Messer.
<engine>[{"cmd":"clue","text":"Im Grauwald steht ein alter Wachturm."},{"cmd":"encounter","monsters":[{"name":"Bandit","count":2}]},{"cmd":"attack","npc":"Fremder",${dsa ? '"at":12,"damage":"1d6+1"' : '"bonus":4,"damage":"1d4+2"'},"reason":"Der Fremde sticht zu."},${dsa ? '{"cmd":"ap","amount":3,"source":"Hinterhalt erkannt"},' : ''}{"cmd":"note","text":"-"}]</engine>`;
    }
    return (/NARRATION AS NOTES/.test(sys) ? 'STATE: Taverne Zum Krummen Kessel; Abend; present: Merle am Tresen\n' : '') + `Merle senkt die Stimme. „Man sagt, im Turm brennt nachts Licht.“
<engine>[{"cmd":"options","choices":[{"text":"Ich breche sofort zum Turm auf."},{"text":"Ich bitte Merle, mich zu begleiten.","skill":"${dsa ? 'Überreden' : 'Überzeugen'}"},{"text":"Ich schlage nach dem zweiten Banditen.","skill":"${dsa ? 'Nahkampf' : 'Nahkampfangriff'}","target":"Bandit 2"}]}]</engine>`;
  }
  if (/<chronicle>|CHRONIK-AUFGABE|CHRONICLE TASK/.test(last)) return 'Die Ermittlerin kam in Kingsport an und befragte den Wirt der „Grauen Möwe“. Sie fand Hinweise auf den verschwundenen Fischer.';
  if (/SZENARIO-AUFGABE|SCENARIO TASK|OPENING TASK/.test(last)) {
    return `<title>Das Schweigen von Kingsport</title>
<secret>Der verschwundene Fischer Elias Marsh hat in der Bucht ein Relikt geborgen. Ein Kult im Leuchtturm will es zurück. Das Relikt ruft etwas aus der Tiefe.</secret>
Nebel liegt schwer über dem Hafen von Kingsport, als der Bus Sie am Kai absetzt. Es ist Oktober 1925, und die Möwen schreien, als wüssten sie etwas, das Sie nicht wissen.

Das Telegramm in Ihrer Manteltasche ist knapp: *Elias verschwunden. Bitte kommen. – M.* Die Gaststätte „Graue Möwe“ leuchtet trüb am Ende der Straße. Daneben steht ein Wagen der Polizei, die Türen offen, der Motor kalt.

Was tun Sie?
<engine>[{"cmd":"scene","title":"Hafen von Kingsport","time":"Abend, Oktober 1925"},{"cmd":"npc","name":"Martha Marsh","note":"Schwester des Verschwundenen, schickte das Telegramm"}]</engine>`;
  }
  if (/Kultist|Leuchtturm stürmen/.test(last) && !/^\[(ENGINE|REGELENGINE)\]/.test(last)) {
    return `Aus dem Schatten des Leuchtturms stürzt ein Kultist mit erhobenem Messer auf Sie zu, ein zweiter legt mit einem Revolver an.
<engine>[{"cmd":"attack","npc":"Kultist","skill":45,"damage":"1d4+2","impale":true,"reason":"Der Kultist sticht zu."},{"cmd":"attack","npc":"Schütze","skill":40,"damage":"1d10","ranged":true,"reason":"Ein Schuss aus dem Revolver."},{"cmd":"sanity","loss":"0/1d6","source":"Tiefes Wesen","creature":"Tiefes Wesen","mythos":true}]</engine>`;
  }
  if (last.startsWith('[ENGINE]') || last.startsWith('[REGELENGINE]')) {
    if (/erfolg|success/i.test(last.split('\n').pop()) && !/misserfolg|patzer|failure|fumble/i.test(last.split('\n').pop())) {
      return `Ihr Blick bleibt an der Theke hängen: Unter dem Rand klebt ein Zettel, mit zittriger Hand beschrieben. *Leuchtturm. Mitternacht. Bring es nicht mit.*

Der Wirt bemerkt Ihren Blick und wird blass. „Das war nicht für Sie bestimmt“, murmelt er.
<engine>[{"cmd":"clue","text":"Zettel unter der Theke: „Leuchtturm. Mitternacht. Bring es nicht mit.“"}]</engine>`;
    }
    return `Sie sehen sich um, doch die Schatten der Gaststube geben nichts preis. Der Wirt poliert weiter sein Glas, ohne Sie aus den Augen zu lassen. Irgendwo draußen schlägt eine Tür im Wind.

Durch das beschlagene Fenster sehen Sie für einen Herzschlag eine Gestalt am Kai – zu groß, zu krumm. Dann ist sie fort.
<engine>[{"cmd":"sanity","loss":"0/1d4","source":"Gestalt am Kai"}]</engine>`;
  }
  return `<think>Der Spieler sucht nach Hinweisen, ich fordere eine Probe an.</think>Die Gaststube der „Grauen Möwe“ riecht nach Teer und kaltem Tabak. Drei Fischer verstummen, als Sie eintreten. Hinter der Theke steht ein bulliger Mann mit Narbe über der Lippe.

„Wir haben geschlossen“, sagt er, obwohl die Lampen brennen. Seine Augen wandern immer wieder zum Rand der Theke.
<plan>
1. Der Wirt versteckt einen Zettel.
2. Danach erscheint eine Gestalt am Kai.
ENDING: Finale im Leuchtturm gegen den Kultführer; das Relikt zerstören oder die Tiefe erwacht.
</plan>
<engine>[{"cmd":"check","skill":"Verborgenes erkennen","difficulty":"regular","reason":"Was verbirgt der Wirt an der Theke?"}]</engine>`;
}

http.createServer((req, res) => {
  if (req.url.endsWith('/models')) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ data: [{ id: 'mock-keeper' }, { id: 'mock-small' }, { id: 'whisper-1' }] }));
  }
  // Spracheingabe; MOCK_WAVONLY: nur WAV annehmen
  if (req.url.endsWith('/audio/transcriptions')) {
    const parts = []; req.on('data', c => parts.push(c));
    return req.on('end', async () => {
      const f = await new Response(Buffer.concat(parts), { headers: { 'content-type': req.headers['content-type'] } }).formData();
      const file = f.get('file');
      if (process.env.MOCK_LOG) require('fs').appendFileSync(process.env.MOCK_LOG, `stt ${f.get('model')} ${file.name} ${file.size} ${f.get('language')} ${f.get('prompt')}\n`);
      const bad = process.env.MOCK_WAVONLY && !file.name.endsWith('.wav');
      res.writeHead(bad ? 400 : 200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(bad ? { error: { message: 'unsupported format' } } : { text: ' Ich sehe mich vorsichtig in der Gaststube um.' }));
    });
  }
  let b = '';
  req.on('data', c => (b += c));
  req.on('end', async () => {
    const j = JSON.parse(b || '{}');
    if (process.env.MOCK_LOG) require('fs').appendFileSync(process.env.MOCK_LOG, (j.model || '-') + ' [' + (j.reasoning_effort || '') + '] :: ' + String((j.messages || [{}])[0].content || '').slice(0, 50).replace(/\n/g, ' ') + '\n');
    // MOCK_WORDFAIL: die Lektorin (Formulierung) antwortet mit einem Serverfehler
    if (process.env.MOCK_WORDFAIL && /Lektorin für deutschsprachige|editor for English tabletop/.test(String((j.messages || [{}])[0].content || ''))) { res.writeHead(500, { 'Content-Type': 'application/json' }); return res.end('{"error":{"message":"model overloaded"}}'); }
    let text = reply(j.messages || [{ content: '' }]);
    // MOCK_THINK=n: unterhalb von n max_tokens nur nachdenken und am Limit abbrechen (Reasoning-Modell mit zu knappem Budget)
    if (+process.env.MOCK_THINK && (j.max_tokens | 0) < +process.env.MOCK_THINK) {
      if (process.env.MOCK_LOG) require('fs').appendFileSync(process.env.MOCK_LOG, 'think-limit max_tokens=' + j.max_tokens + '\n');
      if (!j.stream) { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ choices: [{ message: { role: 'assistant', content: '', reasoning_content: 'hmm '.repeat(50) }, finish_reason: 'length' }] })); }
      res.writeHead(200, { 'Content-Type': 'text/event-stream' });
      res.write('data: ' + JSON.stringify({ choices: [{ delta: { reasoning_content: 'hmm '.repeat(50) } }] }) + '\n\n');
      res.write('data: ' + JSON.stringify({ choices: [{ delta: {}, finish_reason: 'length' }] }) + '\n\n');
      res.write('data: [DONE]\n\n'); return res.end();
    }
    if (process.env.MOCK_LOG && +process.env.MOCK_THINK) require('fs').appendFileSync(process.env.MOCK_LOG, 'ok max_tokens=' + j.max_tokens + '\n');
    // MOCK_LONG: lange Antworten (länger als ein Handybildschirm) für Scrolltests
    if (process.env.MOCK_LONG && j.stream) text = text.replace(/^([^<\n][^\n]{40,})$/m, m => Array.from({ length: 6 }, (_, i) => m + ' (' + (i + 1) + ')').join('\n\n'));
    if (!j.stream) {
      if (process.env.MOCK_LONG) await new Promise(r => setTimeout(r, 1500));
      res.writeHead(200, { 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({ choices: [{ message: { role: 'assistant', content: text } }] }));
    }
    res.writeHead(200, { 'Content-Type': 'text/event-stream' });
    const parts = text.match(/[\s\S]{1,12}/g);
    for (const p of parts) {
      res.write('data: ' + JSON.stringify({ choices: [{ delta: { content: p } }] }) + '\n\n');
      await new Promise(r => setTimeout(r, +(process.env.MOCK_DELAY || 4)));
    }
    res.write('data: [DONE]\n\n');
    res.end();
  });
}).listen(PORT, () => console.log('Mock-LLM auf ' + PORT));
