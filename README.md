# Splitterwelten

**Solo-Horrorrollenspiel im Stil von *Call of Cthulhu* und *Delta Green*: eine KI erzählt, eine echte d100-Regel-Engine entscheidet.** Mit Konten, damit du auf jedem Gerät weiterspielst, und deiner eigenen KI über jede OpenAI-kompatible Schnittstelle (Ollama, LM Studio, OpenRouter, Gemini, OpenAI, Claude, Mistral …).

*English version below.*

![Spielansicht](docs/screenshot-spiel.png)

| Übersicht | Neue Kampagne | Handy: Probe | Handy: Bogen |
|---|---|---|---|
| ![](docs/screenshot-uebersicht.png) | ![](docs/screenshot-neue-kampagne.png) | ![](docs/screenshot-handy-probe.png) | ![](docs/screenshot-handy-bogen.png) |

## Was es kann

- **Zwei Regelsysteme**
  - **Cthulhu-Stil (1920er):** acht Eigenschaften, Erfolgsgrade (normal/schwierig/extrem, kritisch, Patzer), Bonus- und Maluswürfel, Proben pushen, Glück einsetzen, Stabilität mit zeitweiligem und unbestimmtem Wahnsinn, schwere Verletzungen, Steigerung am Sitzungsende.
  - **Delta-Green-Stil (Gegenwart):** sechs Eigenschaften (×5 als Probe), ±20/±40-Modifikatoren, Pasch-Kritische und -Patzer, Willenskraft, Breaking Point mit Störungen, Bindungen, Steigerung fehlgeschlagener Fertigkeiten.
- **Die KI würfelt nie selbst.** Sie verlangt Proben, Stabilitätswürfe, Schaden, Hinweise oder Gegenstände über einen `<engine>`-Block. Die Engine würfelt und meldet das Ergebnis zurück, erst dann erzählt die KI weiter.
- **Konten & Geräte-Sync:** Kampagnen liegen auf dem Server. Bei gleichzeitigem Spiel auf zwei Geräten erkennt die App Konflikte und fragt nach. Nach dem Zurückwechseln lädt sie den neuen Stand automatisch.
- **Eigene oder gemeinsame KI:** Jeder Nutzer kann eine eigene KI eintragen. Der Admin kann eine Server-KI für alle freigeben. API-Keys liegen AES-verschlüsselt auf dem Server und erreichen nie den Browser.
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
| `LLM_SHARED` | `true` | Server-KI für alle Nutzer freigeben |
| `SECRET_KEY` | zufällig, in `DATA_DIR/secret.key` | Schlüssel für die Verschlüsselung der API-Keys |
| `SESSION_DAYS` | `60` | Gültigkeit einer Anmeldung |
| `COOKIE_SECURE` | automatisch | `true`/`false` erzwingen |
| `TRUST_PROXY` | `true` | `X-Forwarded-For`/`CF-Connecting-IP` für Ratenlimits nutzen |
| `ALLOW_PRIVATE_HOSTS` | `false` | Normale Nutzer dürfen interne KI-Adressen nutzen |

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

Splitterwelten ist ein Fanprojekt und steht in keiner Verbindung zu Chaosium Inc. (*Call of Cthulhu*) oder Arc Dream Publishing (*Delta Green*). Die Namen sind Marken ihrer Inhaber. Das Projekt enthält keine Regeltexte aus deren Büchern. Die Mechaniken sind eigenständig nachgebaut, alle Beschreibungen sind eigene Texte. Code unter MIT-Lizenz, Schriften unter SIL Open Font License.

---

## English

**Solo horror roleplaying in the style of *Call of Cthulhu* and *Delta Green*: an AI narrates, a real d100 rules engine decides.** Accounts let you continue on any device. Bring your own AI via any OpenAI-compatible API (Ollama, LM Studio, OpenRouter, Gemini, OpenAI, Claude, Mistral …).

- Two rules systems: Cthulhu style (success levels, bonus/penalty dice, pushed rolls, Luck, sanity with temporary/indefinite insanity) and Delta Green style (±20/±40 modifiers, matching-digit criticals, Willpower, breaking points, bonds).
- The AI never rolls: it requests checks, sanity rolls, damage, clues and items through an `<engine>` block; the engine rolls and reports back.
- Accounts with server-side campaigns, conflict detection between devices, auto-refresh when you switch back.
- Per-user AI or a shared server AI set by the admin; API keys are encrypted at rest and never sent to the browser.
- Case file with clues, people, an automatic chronicle and the hidden truth (spoiler).
- German and English UI and narration, mobile-friendly, installable, self-hosted fonts.

**ZimaOS/CasaOS app store:** add the source `https://cdn.jsdelivr.net/gh/Schnubbirunkel/Splitterwelten@gh-pages/store.json` and install Splitterwelten; updates arrive through the store.

**Quick start:** `docker compose up -d`, open port 8080, register. The first account becomes administrator. Configure an AI under *Settings → Server* or *Settings → AI*. Without Docker: Node ≥ 22.13, `npm start`. See the configuration table above.

Fan project, not affiliated with Chaosium Inc. or Arc Dream Publishing; no rules text from their books is included. MIT licensed.
