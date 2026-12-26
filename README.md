# Splitterwelten

**Solo-Rollenspiel mit KI-Spielleitung und echter Regel-Engine: Horror im Stil von *Call of Cthulhu* und *Delta Green*, Fantasy im Stil von *Das Schwarze Auge* und *D&D*, Neo-Noir im Stil von *Blade Runner* und Cyberpunk im Stil von *Cyberpunk RED*. Die KI erzählt, die Engine würfelt.** Mit Konten, damit du auf jedem Gerät weiterspielst, und deiner eigenen KI über jede OpenAI-kompatible Schnittstelle (Ollama, LM Studio, OpenRouter, Gemini, OpenAI, Claude, Mistral …).

*English version below.*

![Spielansicht](docs/screenshot-spiel.png)

| Übersicht | Neue Kampagne | Handy: Probe | Handy: Bogen |
|---|---|---|---|
| ![](docs/screenshot-uebersicht.png) | ![](docs/screenshot-neue-kampagne.png) | ![](docs/screenshot-handy-probe.png) | ![](docs/screenshot-handy-bogen.png) |

## Was es kann

- **Fünf Regelsysteme, jedes mit eigenem Theme**
  - **Cthulhu-Stil (1920er):** acht Eigenschaften, Erfolgsgrade (normal/schwierig/extrem, kritisch, Patzer), Bonus- und Maluswürfel, Proben pushen, Glück einsetzen, Stabilität mit zeitweiligem und unbestimmtem Wahnsinn, schwere Verletzungen, Steigerung am Sitzungsende.
  - **Delta-Green-Stil (Gegenwart):** sechs Eigenschaften (×5 als Probe), ±20/±40-Modifikatoren, Pasch-Kritische und -Patzer, Willenskraft, Breaking Point mit Störungen, Bindungen, Steigerung fehlgeschlagener Fertigkeiten.
  - **DSA-Stil (Aventurien-Fantasy):** 3W20-Proben gegen drei Eigenschaften, Fertigkeitswert als Puffer, Qualitätsstufen, Schicksalspunkte zum Neuwürfeln, LeP mit Schmerzstufen, AsP/KaP.
  - **D&D-Stil (5e-Fantasy):** W20 + Modifikator gegen Schwierigkeitsgrad, Vorteil/Nachteil, Übungsbonus, Rettungswürfe, Inspiration, Rüstungsklasse, Stufenaufstieg.
  - **Neo-Noir im Stil von Blade Runner:** Würfelpool aus Eigenschafts- und Fertigkeitswürfel (W6 bis W12), 6+ ist ein Erfolg, 10+ zwei. Proben pushen kostet bei jeder 1 Gesundheit oder Willenskraft. Neon-Theme in Orange und Cyan.
  - **Cyberpunk im Stil von Cyberpunk RED:** Attribut + Fertigkeit + W10 gegen einen Schwierigkeitswert, die 10 explodiert, die 1 geht nach hinten los. Zehn Rollen, Panzerung (SP), Glück und Menschlichkeit. Theme in Schwarz, Warngelb und Cyan mit Glitches.
- **Mehrspieler:** Über „Einladen“ in der Kampagne entsteht ein Link. Freunde registrieren sich damit (auch wenn die Registrierung sonst nur mit Einladungscode geht), erstellen eine eigene Figur und spielen mit, bis zu acht Spieler. Die Geschichte erscheint live bei allen, jeder würfelt seine eigenen Proben, und die KI erzählt weiter, wenn alle gehandelt haben. Eingeladene nutzen die KI des Kampagnen-Erstellers. Im Tab „Chat“ sprecht ihr euch untereinander ab, die KI liest dort nicht mit. Jede Figur bekommt eigene Vorschläge. Gemeinsame Entscheidungen werden abgestimmt (bei Gleichstand entscheidet der Zufall), und bei Proben wählt ihr, wer würfelt: der beste Wert ist markiert. Mit @Name sprechen sich die Figuren in der Geschichte direkt an: Die KI wartet, bis das Gespräch vorbei ist, und lässt das Gesagte dann einfließen. Der Link lässt sich jederzeit zurückziehen, Mitspieler können entfernt werden.
- **3D-Würfel** mit Wurfanimation (W4 bis W20) im Farbschema des Regelwerks, abschaltbar.
- **Eigene Klassen (DSA, D&D):** Klasse oder Profession frei beschreiben, die KI erstellt daraus Werte, Fertigkeiten und Ausrüstung innerhalb der Regeln.
- **Themes:** Jedes Regelwerk hat ein eigenes Aussehen mit eigenen Schriften, bis in Menüs und Dialoge: Cthulhu mit Nebel und Tentakel, Delta Green als Ermittlungsakte mit Schreibmaschinenschrift, Neo-Noir mit Regen und Neon, DSA mit Pergament und Landkarte, D&D mit Buchseite, Eisen und Leder.
- **Drei Handlungsoptionen pro Zug** oder eigener Text. Optionen, die eine Probe brauchen, sind farbig markiert und zeigen den Wert, auf den gewürfelt wird.
- **Spracheingabe:** Mikrofon neben dem Eingabefeld antippen, sprechen, nochmal antippen. Der Text erscheint zum Prüfen im Feld. Umgewandelt wird er vom Sprachmodell derselben KI-Verbindung (`/audio/transcriptions`, z. B. `whisper-1`, automatisch gefunden). Der Browser gibt das Mikrofon nur über https oder localhost frei (siehe [HTTPS im Heimnetz](#https-im-heimnetz)).
- **Musik & Geräusche:** Player mit Suche nach Genre und Ambience im Internet Archive (frei, ohne Schlüssel) und YouTube (Link einfügen oder mit API-Schlüssel direkt suchen). Die Musik passt sich auf Wunsch der Stimmung der Szene an.
- **Die KI würfelt nie selbst.** Sie verlangt Proben, Stabilitätswürfe, Schaden, Hinweise oder Gegenstände über einen `<engine>`-Block. Die Engine würfelt und meldet das Ergebnis zurück, erst dann erzählt die KI weiter.
- **Konten & Geräte-Sync:** Kampagnen liegen auf dem Server. Bei gleichzeitigem Spiel auf zwei Geräten erkennt die App Konflikte und fragt nach. Nach dem Zurückwechseln lädt sie den neuen Stand automatisch.
- **Eigene oder gemeinsame KI:** Jeder Nutzer kann eine eigene KI eintragen. Der Admin kann eine Server-KI für alle freigeben. API-Keys liegen AES-verschlüsselt auf dem Server und erreichen nie den Browser.
- **Inventar:** Gegenstände mit Werten (Schaden, Trefferbonus, Abwehr, Menge), dauerhaft gespeichert. Die KI verbessert oder verändert sie über Befehle (z. B. Schmied schleift Waffe → Trefferbonus +1), ausgerüstete Waffen und Rüstungen wirken direkt in Proben, Schaden und Abwehr.
- **Zwei KIs:** Der *Weltenlenker* erschafft vor der ersten Szene die Welt (Orte, Personen, Gruppen, Geheimnisse, offene Fäden, Zeitleiste) und legt dafür auf dem Server ein Wiki pro Kampagne an. Nach jedem Zug pflegt er es im Hintergrund, lässt die Welt abseits der Szene weiterlaufen und gibt der Spielleitung Anweisungen. Die Spielleitung konzentriert sich auf die aktuelle Szene, plant dabei immer mindestens zwei Schritte voraus (unsichtbar für die Spieler) und bekommt die passenden Wiki-Seiten in den Kontext. Das Wiki steht im Journal (Geheimes nur mit Spoiler), die Welt-KI lässt sich dort pro Kampagne abschalten.
- **Akte:** Schauplatz, Hinweise, Personen, eine automatische Chronik (fasst alte Züge zusammen, damit das Kontextfenster klein bleibt) und das verborgene Geheimnis des Spielleiters (als Spoiler).
- **Mehrsprachig:** Oberfläche und Erzählung auf Deutsch oder Englisch.
- **Handy-tauglich**, als App installierbar (PWA-Manifest), Schriften lokal (keine Anfragen an Google).

## Installation

### ZimaOS / CasaOS – App-Store (mit Updates)

1. Im ZimaOS-App-Store eine neue App-Quelle hinzufügen („Quelle hinzufügen“ bzw. Quellen-Einstellungen neben der Store-Liste) mit der URL  
   `https://cdn.jsdelivr.net/gh/Schnubbirunkel/Splitterwelten@gh-pages/store.json`
2. **Splitterwelten** aus dem neuen Store installieren. Im Installationsfenster vorher `INVITE_CODE` ändern.
3. `http://<zima-ip>:8090` öffnen. **Das erste Konto wird Administrator.**

Neue Versionen erscheinen danach als Update im App-Store. Die Daten liegen in `/DATA/AppData/splitterwelten/data` und bleiben bei Updates erhalten.

### ZimaOS / CasaOS – eigene App

**App-Store → ⋯ → Benutzerdefinierte App → Import** und den Inhalt von [`appstore/Apps/Splitterwelten/docker-compose.yml`](appstore/Apps/Splitterwelten/docker-compose.yml) einfügen.

### Jeder Docker-Host

```bash
git clone https://github.com/Schnubbirunkel/Splitterwelten.git && cd Splitterwelten
# docker-compose.yml öffnen und INVITE_CODE ändern
docker compose up -d
```

Dann `http://<server>:8080` öffnen. Danach unter *Einstellungen → Server* eine KI eintragen, oder in *Einstellungen → KI* eine eigene. Images gibt es für `linux/amd64` und `linux/arm64` (`ghcr.io/schnubbirunkel/splitterwelten`).

Ohne Docker: Node ≥ 22.13, keine Abhängigkeiten.

```bash
npm start            # Port 8080, Daten in ./data
```

### HTTPS im Heimnetz

Geht ohne Einrichtung: `https://<zima-ip>:8090` öffnen, derselbe Port nimmt HTTP und HTTPS an. In ZimaOS lässt sich dafür in den App-Einstellungen `https` statt `http` wählen. Das Zertifikat ist selbst ausgestellt (liegt in `DATA_DIR/tls`), deshalb warnt der Browser. „Erweitert“ und „Weiter“ wählen; Chrome und Brave merken sich das etwa eine Woche. Ohne Docker muss dafür `openssl` installiert sein, sonst läuft nur HTTP.

### Hinter Cloudflare / Reverse Proxy

Läuft problemlos hinter Cloudflare Tunnel, Caddy, Traefik oder nginx. Das Session-Cookie wird automatisch `Secure`, wenn der Proxy `X-Forwarded-Proto: https` setzt. Bei nginx für Streaming `proxy_buffering off;` setzen.

### Lokale KI (Ollama)

Im Container erreichst du den Host über `http://host.docker.internal:11434/v1`. Diese Adresse ist bereits in der `docker-compose.yml` vorbereitet. Lokale/interne Adressen darf nur der Admin eintragen (Schutz vor SSRF), außer `ALLOW_PRIVATE_HOSTS=true`. Empfehlung: ein Modell ab ~14B Parametern, das zuverlässig JSON am Ende der Antwort schreibt.

## Konfiguration

| Variable | Standard | Bedeutung |
|---|---|---|
| `PORT` | `8080` | Port |
| `DATA_DIR` | `./data` | SQLite-Datenbank und Schlüssel |
| `REGISTRATION` | `invite` wenn `INVITE_CODE` gesetzt, sonst `open` | `open`, `invite` oder `closed` |
| `INVITE_CODE` | – | Code für die Registrierung |
| `LLM_BASE_URL` / `LLM_API_KEY` / `LLM_MODEL` | – | Standard-KI (alternativ in der Oberfläche) |
| `LLM_MODEL_SPEECH` | automatisch | Modell für die Spracheingabe, z. B. `whisper-1` |
| `LLM_SHARED` | `true` | Server-KI für alle Nutzer freigeben |
| `SECRET_KEY` | zufällig, in `DATA_DIR/secret.key` | Schlüssel für die Verschlüsselung der API-Keys |
| `SESSION_DAYS` | `60` | Gültigkeit einer Anmeldung |
| `COOKIE_SECURE` | automatisch | `true`/`false` erzwingen |
| `TRUST_PROXY` | `true` | `X-Forwarded-For`/`CF-Connecting-IP` für Ratenlimits nutzen |
| `ALLOW_PRIVATE_HOSTS` | `false` | Normale Nutzer dürfen interne KI-Adressen nutzen |
| `YOUTUBE_API_KEY` | – | YouTube-Suche im Musik-Player (alternativ in Einstellungen → Server) |
| `UPDATE_CHECK` | `true` | Auf neue Versionen auf GitHub prüfen (Hinweis in den Einstellungen) |

## Sicherheit

Passwörter mit scrypt, Sitzungen als HttpOnly-Cookie (nur Hash in der DB), Login-Sperre nach Fehlversuchen, CSRF-Schutz per eigenem Header, strenge Content-Security-Policy, „Auf allen anderen Geräten abmelden“, SSRF-Schutz für eigene KI-Adressen.

## Entwicklung

```bash
npm test             # Regel-Engine und Antwort-Parser
npm run mock-llm     # Test-KI auf Port 9911
LLM_BASE_URL=http://127.0.0.1:9911/v1 LLM_MODEL=mock npm start
```

**Neue Version veröffentlichen:** `version` in `package.json` erhöhen, `RELEASE_NOTES.md` anpassen und auf `main` pushen. GitHub Actions testet, baut das Multi-Arch-Image (`ghcr.io/schnubbirunkel/splitterwelten:<version>` und `:latest`), veröffentlicht den App-Store im Branch `gh-pages` und legt das Release `v<version>` an.

Aufbau: `public/js/dice.js` (Würfel), `rules.js` (Regel-Engine), `keeper.js` (Prompts & Parser), `app.js` (Oberfläche), `i18n.js` (Texte). Der Server liegt in `server/` (eingebautes `node:sqlite`, kein Framework).

**Ideen für später:** Mehrspieler-Sitzungen per Einladungslink (die Datenstruktur ist darauf vorbereitet), Kampfrunden mit Initiative, Szenario-Import.

## Rechtliches

Splitterwelten ist ein Fanprojekt und steht in keiner Verbindung zu Chaosium Inc. (*Call of Cthulhu*), Arc Dream Publishing (*Delta Green*), Ulisses Spiele (*Das Schwarze Auge*), Wizards of the Coast (*Dungeons & Dragons*), Fria Ligan oder Alcon Entertainment (*Blade Runner*), R. Talsorian Games oder CD Projekt (*Cyberpunk*). Die Namen sind Marken ihrer Inhaber. Das Projekt enthält keine Regeltexte aus deren Büchern. Die Mechaniken sind eigenständig nachgebaut, alle Beschreibungen sind eigene Texte. Code unter MIT-Lizenz, Schriften unter SIL Open Font License.

---

## English

**Solo roleplaying with an AI game master and a real rules engine: horror in the style of *Call of Cthulhu* and *Delta Green*, fantasy in the style of *The Dark Eye* and *D&D*, neo-noir in the style of *Blade Runner* and cyberpunk in the style of *Cyberpunk RED*.** Accounts let you continue on any device. Bring your own AI via any OpenAI-compatible API (Ollama, LM Studio, OpenRouter, Gemini, OpenAI, Claude, Mistral …).

- Six rules systems, each with its own theme: Cthulhu style, Delta Green style, The Dark Eye style (3d20 checks, quality levels, fate points), D&D 5e style (d20 + modifier vs DC, advantage, proficiency, levels) Blade Runner style neo-noir (d6–d12 dice pools, pushing) and Cyberpunk RED style (stat + skill + d10 vs DV, exploding 10s, armor SP, luck, humanity).
- Multiplayer: invite friends with a link; everyone plays their own character, rolls their own checks and sees the story live. The AI continues once everyone has acted.
- Animated 3D dice, custom classes for The Dark Eye and D&D created by the AI, and a distinct themed look with its own fonts for every rules system.
- Three suggested actions every turn, or type your own; actions that need a roll are highlighted with the target value.
- Music and sound player: search the Internet Archive by genre or ambience, or play YouTube (paste a link, or search with an API key).
- The AI never rolls: it requests checks, sanity rolls, damage, clues and items through an `<engine>` block; the engine rolls and reports back.
- Accounts with server-side campaigns, conflict detection between devices, auto-refresh when you switch back.
- Per-user AI or a shared server AI set by the admin; API keys are encrypted at rest and never sent to the browser.
- Two AIs: a world master creates the world and keeps a per-campaign wiki on the server; the game master plans at least two steps ahead.
- Case file with clues, people, an automatic chronicle and the hidden truth (spoiler).
- German and English UI and narration, mobile-friendly, installable, self-hosted fonts.

**ZimaOS/CasaOS app store:** add the source `https://cdn.jsdelivr.net/gh/Schnubbirunkel/Splitterwelten@gh-pages/store.json` and install Splitterwelten; updates arrive through the store.

**HTTPS in your home network** works without any setup: open `https://<server-ip>:8090`, the same port accepts HTTP and HTTPS. The certificate is self-signed, so choose “Advanced” and “Proceed” when the browser warns. The microphone needs this.

**Quick start:** `docker compose up -d`, open port 8080, register. The first account becomes administrator. Configure an AI under *Settings → Server* or *Settings → AI*. Without Docker: Node ≥ 22.13, `npm start`. See the configuration table above.

Fan project, not affiliated with Chaosium Inc., Arc Dream Publishing, Ulisses Spiele, Wizards of the Coast, Fria Ligan or Alcon Entertainment; no rules text from their books is included. MIT licensed.
