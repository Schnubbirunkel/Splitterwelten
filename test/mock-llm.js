'use strict';
/* Einfacher OpenAI-kompatibler Mock-Server zum Testen (Streaming + nicht-Streaming). */
const http = require('node:http');
const PORT = +(process.env.MOCK_PORT || 9911);

function reply(messages) {
  const last = messages[messages.length - 1].content;
  const sys = messages[0].content;
  if (/<chronicle>|CHRONIK-AUFGABE|CHRONICLE TASK/.test(last)) return 'Die Ermittlerin kam in Kingsport an und befragte den Wirt der „Grauen Möwe“. Sie fand Hinweise auf den verschwundenen Fischer.';
  if (/SZENARIO-AUFGABE|SCENARIO TASK/.test(last)) {
    return `<title>Das Schweigen von Kingsport</title>
<secret>Der verschwundene Fischer Elias Marsh hat in der Bucht ein Relikt geborgen. Ein Kult im Leuchtturm will es zurück. Das Relikt ruft etwas aus der Tiefe.</secret>
Nebel liegt schwer über dem Hafen von Kingsport, als der Bus Sie am Kai absetzt. Es ist Oktober 1925, und die Möwen schreien, als wüssten sie etwas, das Sie nicht wissen.

Das Telegramm in Ihrer Manteltasche ist knapp: *Elias verschwunden. Bitte kommen. – M.* Die Gaststätte „Graue Möwe“ leuchtet trüb am Ende der Straße. Daneben steht ein Wagen der Polizei, die Türen offen, der Motor kalt.

Was tun Sie?
<engine>[{"cmd":"scene","title":"Hafen von Kingsport","time":"Abend, Oktober 1925"},{"cmd":"npc","name":"Martha Marsh","note":"Schwester des Verschwundenen, schickte das Telegramm"}]</engine>`;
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
<engine>[{"cmd":"check","skill":"Verborgenes erkennen","difficulty":"regular","reason":"Was verbirgt der Wirt an der Theke?"}]</engine>`;
}

http.createServer((req, res) => {
  if (req.url.endsWith('/models')) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ data: [{ id: 'mock-keeper' }, { id: 'mock-small' }] }));
  }
  let b = '';
  req.on('data', c => (b += c));
  req.on('end', async () => {
    const j = JSON.parse(b || '{}');
    const text = reply(j.messages || [{ content: '' }]);
    if (!j.stream) {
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
