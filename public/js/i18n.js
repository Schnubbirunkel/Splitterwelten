/* Splitterwelten – Übersetzungen (Deutsch / English) */
(function (root) {
  'use strict';
  const de = {
    ok: 'OK', cancel: 'Abbrechen', close: 'Schließen', confirm: 'Bestätigen', delete: 'Löschen', remove: 'Entfernen', save: 'Speichern', saved: 'Gespeichert',
    loading: 'Lädt …', retry: 'Erneut versuchen', home: 'Übersicht', settings: 'Einstellungen',

    'auth.tagline': 'Solo-Horrorrollenspiel mit KI-Spielleitung und echter Regel-Engine.',
    'auth.first': 'Noch kein Konto auf diesem Server. Das erste Konto wird Administrator.',
    'auth.login': 'Anmelden', 'auth.register': 'Registrieren', 'auth.username': 'Benutzername', 'auth.password': 'Passwort',
    'auth.invite': 'Einladungscode', 'auth.create': 'Konto erstellen', 'auth.enter': 'Anmelden',
    'auth.pwhint': 'Mindestens 8 Zeichen. Erlaubte Namen: Buchstaben, Ziffern, Punkt, Unter- und Bindestrich.',
    'auth.closed': 'Die Registrierung ist auf diesem Server geschlossen. Frag den Betreiber nach einem Konto.',

    'home.title': 'Ihre Akten', 'home.lead': 'Jede Kampagne liegt auf dem Server. Melden Sie sich auf einem anderen Gerät an und spielen Sie genau dort weiter, wo Sie aufgehört haben.',
    'home.new': 'Neue Kampagne', 'home.campaigns': 'Kampagnen', 'home.empty': 'Noch keine Kampagnen. Zeit für die erste Akte.',
    'home.import': 'Importieren', 'home.export': 'Als Datei exportieren', 'home.imported': 'Kampagne importiert',
    'home.confirmDel': '„{title}“ endgültig löschen?',
    'home.nollm': 'Es ist noch keine KI eingerichtet.', 'home.setup': 'Jetzt einrichten',

    'new.title': 'Neue Kampagne', 'new.system': 'Regelsystem', 'new.setting': 'Schauplatz', 'new.investigator': 'Ermittler/in', 'new.agent': 'Agent/in',
    'new.desc.coc': 'Klassische Ermittlungen im Schatten des Mythos. Erfolgsgrade, Bonus- und Maluswürfel, Proben pushen, Glück einsetzen.',
    'new.desc.dg': 'Bundesagenten im verdeckten Kampf gegen das Unnatürliche. ±20/±40-Modifikatoren, Pasch-Kritische, Breaking Points und Bindungen.',
    'new.era': 'Epoche', 'new.tone': 'Stimmung', 'new.custom': 'Eigene …', 'new.eraCustom': 'Eigene Epoche / eigener Ort',
    'new.idea': 'Szenario-Wunsch (optional)', 'new.ideaPh.coc': 'z. B. Ein Professor verschwindet nach einer Expedition in die Antarktis …', 'new.ideaPh.dg': 'z. B. Eine Kleinstadt in Nevada meldet seltsame Funkstörungen …',
    'new.narr': 'Erzählsprache', 'new.name': 'Name', 'new.namePh.coc': 'z. B. Agnes Whitmore', 'new.namePh.dg': 'z. B. Special Agent Dana Reyes',
    'new.occupation': 'Beruf', 'new.age': 'Alter', 'new.reroll': 'Neu würfeln', 'new.topSkills': 'Stärkste Fertigkeiten',
    'new.bond': 'Bindung', 'new.bondPh': 'z. B. Schwester Maria', 'new.begin': 'Akte öffnen',
    'era.coc1': '1920er Jahre, Neuengland (USA)', 'era.coc2': '1890er Jahre, viktorianisches London', 'era.coc3': '1920er Jahre, Berlin der Weimarer Republik', 'era.coc4': 'Gegenwart',
    'era.dg1': 'Gegenwart, USA', 'era.dg2': '1990er Jahre, USA', 'era.dg3': 'Gegenwart, Europa', 'era.dg4': 'Kalter Krieg, 1960er Jahre',
    'tone.coc1': 'Klassisch: langsam, unheimlich, ermittelnd', 'tone.coc2': 'Pulp: abenteuerlicher, mehr Action', 'tone.coc3': 'Purer Horror: gnadenlos und tödlich',
    'tone.dg1': 'Düster, paranoid, prozedural', 'tone.dg2': 'Taktisch: Einsatz mit klaren Zielen', 'tone.dg3': 'Persönlich: Bindungen und Vertuschung im Fokus',

    'tab.story': 'Geschichte', 'tab.sheet': 'Bogen', 'tab.file': 'Akte', 'tab.dice': 'Würfel',
    'game.input': 'Ihre Handlung', 'game.inputPh': 'Was tun Sie? Der {gm} hört zu …', 'game.send': 'Senden', 'game.stop': 'Stopp', 'game.retry': 'Nochmal versuchen',
    'game.aborted': 'Antwort abgebrochen.', 'game.older': '{n} ältere Einträge ausgeblendet',

    'roll.requested': 'Der {gm} verlangt eine Probe', 'roll.roll': 'Würfeln', 'roll.accept': 'Übernehmen', 'roll.push': 'Probe pushen', 'roll.pushPh': 'Wie erzwingen Sie es? (optional)',
    'roll.pushGo': 'Pushen', 'roll.useLuck': 'Glück einsetzen (−{n})', 'roll.useWp': 'Willenskraft (−1W4) für neuen Wurf', 'roll.luckUsed': '{n} Glück eingesetzt',
    'roll.sanity': 'Stabilitätsprobe', 'roll.loss': 'Verlust', 'roll.vs': 'gegen', 'roll.bonus': 'Bonuswürfel', 'roll.penalty': 'Maluswürfel', 'roll.tens': 'Zehner',
    'roll.unknown': 'Unbekannte Fertigkeit', 'roll.pick': 'Fertigkeit wählen:', 'roll.badLoss': 'Die KI hat einen ungültigen Verlust angegeben.',
    'roll.win.player': 'Sie gewinnen', 'roll.win.npc': 'Gegner gewinnt', 'roll.win.none': 'Niemand gewinnt',

    'sheet.edit': 'Bearbeiten', 'sheet.done': 'Fertig', 'sheet.hp': 'Trefferpunkte', 'sheet.san': 'Stabilität', 'sheet.luck': 'Glück', 'sheet.wp': 'Willenskraft',
    'sheet.stats': 'Eigenschaften', 'sheet.skills': 'Fertigkeiten', 'sheet.clickRoll': 'antippen = freie Probe', 'sheet.marked': 'zur Steigerung markiert',
    'sheet.db': 'Schadensbonus', 'sheet.build': 'Statur', 'sheet.move': 'Bewegung', 'sheet.bonds': 'Bindungen', 'sheet.inventory': 'Ausrüstung', 'sheet.addItem': 'Gegenstand hinzufügen',
    'sheet.sessionEnd': 'Sitzung beenden & steigern', 'sheet.sessionEndQ': 'Sitzung beenden? Markierte Fertigkeiten werden gesteigert und der Tagesverlust an Stabilität zurückgesetzt.', 'sheet.sessionEndGo': 'Steigern',

    'cond.permanent_insanity': 'dauerhaft wahnsinnig', 'cond.temporary_insanity': 'zeitweiliger Wahnsinn', 'cond.indefinite_insanity': 'unbestimmter Wahnsinn', 'cond.disorder': 'Störung',
    'cond.major_wound': 'schwere Verletzung', 'cond.unconscious': 'bewusstlos', 'cond.dying': 'im Sterben', 'cond.dead': 'tot',

    'file.scene': 'Schauplatz', 'file.clues': 'Hinweise', 'file.noClues': 'Noch keine Hinweise.', 'file.addClue': 'Eigene Notiz hinzufügen', 'file.npcs': 'Personen',
    'file.chronicle': 'Chronik', 'file.noChronicle': 'Die Chronik entsteht automatisch, sobald die Geschichte länger wird.', 'file.setup': 'Rahmen',
    'file.secret': 'Geheimnis des Spielleiters', 'file.notes': 'Notizen des Spielleiters', 'file.reveal': 'Geheimnis aufdecken', 'file.hide': 'Wieder verbergen',
    'file.revealHint': 'Spoiler: Die verborgene Wahrheit hinter dem Fall.', 'file.revealQ': 'Wirklich die verborgene Wahrheit lesen? Das verdirbt die Spannung.', 'file.revealGo': 'Aufdecken',

    'dice.expr': 'Würfelausdruck', 'dice.private': 'Diese Würfe gehen nicht an die KI. Proben über den Bogen dagegen schon.', 'dice.log': 'Würfelprotokoll', 'dice.manual': 'Freier Wurf', 'dice.bad': 'Ungültige Würfelnotation',

    'sys.clue': 'Neuer Hinweis: {x}', 'sys.item': 'Ausrüstung: {x}',

    'sync.saved': 'Gespeichert', 'sync.saving': 'Speichert …', 'sync.unsaved': 'Ungespeichert', 'sync.offline': 'Nicht gespeichert – erneuter Versuch', 'sync.conflict': 'Konflikt',
    'sync.conflictTitle': 'Auf anderem Gerät weitergespielt',
    'sync.conflict': 'Diese Kampagne wurde inzwischen auf einem anderen Gerät verändert. Welche Fassung soll gelten?',
    'sync.loadServer': 'Andere Fassung laden', 'sync.keepMine': 'Meine Fassung behalten', 'sync.updated': 'Neuer Stand von einem anderen Gerät geladen',

    'set.ai': 'KI', 'set.ui': 'Oberfläche', 'set.account': 'Konto', 'set.admin': 'Server',
    'set.serverAi': 'KI des Servers', 'set.serverAiOn': 'Vom Betreiber bereitgestellt ({m})', 'set.serverAiOff': 'Nicht verfügbar',
    'set.ownAi': 'Eigene KI', 'set.ownAiHint': 'Beliebige OpenAI-kompatible Schnittstelle mit eigenem Key',
    'set.preset': 'Vorlage', 'set.choose': '– wählen –', 'set.baseUrl': 'Basis-URL', 'set.apiKey': 'API-Key', 'set.keySaved': '•••••• gespeichert (leer lassen = behalten)', 'set.keyNone': 'kein Key (z. B. für lokale Modelle)',
    'set.clearKey': 'Gespeicherten Key löschen', 'set.headers': 'Zusätzliche Header (JSON, optional)', 'set.model': 'Modell', 'set.loadModels': 'Modelle laden', 'set.modelsLoaded': '{n} Modelle gefunden',
    'set.modelServerHint': 'Leer lassen für das Standardmodell des Servers.', 'set.temp': 'Temperatur', 'set.maxTokens': 'Max. Antwortlänge (Tokens)', 'set.stream': 'Streaming',
    'set.keyInfo': 'Der Key wird verschlüsselt auf dem Server gespeichert und nie an den Browser zurückgegeben. Alle KI-Anfragen laufen über den Server.',
    'set.uiLang': 'Sprache der Oberfläche', 'set.narrLang': 'Erzählsprache (neue Kampagnen)', 'set.fontSize': 'Schriftgröße der Geschichte', 'set.autoRoll': 'Proben automatisch würfeln (ohne Pushen/Glück)',
    'set.narrChangeQ': 'Auch die Erzählsprache der laufenden Kampagne umstellen?',
    'set.loggedIn': 'Angemeldet als {u}.', 'set.logout': 'Abmelden', 'set.logoutAll': 'Auf allen anderen Geräten abmelden', 'set.loggedOutOthers': 'Andere Geräte abgemeldet',
    'set.changePw': 'Passwort ändern', 'set.curPw': 'Aktuelles Passwort', 'set.newPw': 'Neues Passwort', 'set.pwChanged': 'Passwort geändert',
    'set.deleteAcc': 'Konto löschen', 'set.deleteAccHint': 'Löscht Ihr Konto mit allen Kampagnen endgültig.', 'set.deleteAccGo': 'Konto endgültig löschen', 'set.deleteAccQ': 'Wirklich alles löschen? Das lässt sich nicht rückgängig machen.',

    'admin.serverAi': 'KI des Servers', 'admin.serverAiHint': 'Diese Verbindung können alle Nutzer verwenden, die keine eigene KI eintragen. Lokale Adressen (Ollama, LM Studio) sind hier erlaubt.',
    'admin.shared': 'Für alle Nutzer freigeben', 'admin.fromEnv': 'Aktuell aus Umgebungsvariablen. Speichern hier überschreibt sie.',
    'admin.users': 'Nutzer', 'admin.registration': 'Registrierung', 'admin.regHint': 'Steuerbar über REGISTRATION und INVITE_CODE.', 'admin.campaigns': 'Kampagnen', 'admin.lastLogin': 'Letzte Anmeldung',
    'admin.resetPw': 'Passwort zurücksetzen', 'admin.newPw': 'Neues Passwort (jetzt notieren und weitergeben):', 'admin.delUserQ': '{u} mit allen Kampagnen löschen?',

    'err.generic': 'Fehler: {code}', 'err.offline': 'Server nicht erreichbar.', 'err.unauthorized': 'Bitte erneut anmelden.', 'err.bad_credentials': 'Benutzername oder Passwort falsch.',
    'err.rate_limited': 'Zu viele Versuche. Bitte kurz warten.', 'err.bad_invite': 'Einladungscode ungültig.', 'err.registration_closed': 'Registrierung geschlossen.',
    'err.bad_username': 'Benutzername: 3–32 Zeichen, nur Buchstaben, Ziffern, . _ -', 'err.weak_password': 'Passwort zu kurz (mind. 8 Zeichen).', 'err.username_taken': 'Benutzername ist vergeben.',
    'err.no_llm': 'Keine KI eingerichtet. Öffnen Sie die Einstellungen.', 'err.no_model': 'Kein Modell gewählt. Bitte in den Einstellungen ein Modell eintragen.',
    'err.upstream': 'Die KI hat einen Fehler gemeldet.', 'err.upstream_unreachable': 'Die KI ist nicht erreichbar.', 'err.upstream_json': 'Unerwartete Antwort der KI.',
    'err.private_host': 'Interne Netzwerkadressen darf nur der Administrator als KI eintragen.', 'err.bad_url': 'Ungültige Basis-URL.', 'err.dns_failed': 'Adresse der KI nicht auflösbar.',
    'set.updateAvail': 'Version {v} verfügbar – im App-Store aktualisieren', 'set.upToDate': 'aktuell',
    'err.thinking_limit': 'Das Modell hat seine ganze Antwortlänge zum Nachdenken verbraucht. Stell unter Einstellungen → KI „Nachdenken“ auf „Aus“ oder „Wenig“ oder erhöhe die maximale Antwortlänge.',
    'game.thinking': 'Die KI denkt nach … (~{n} Tokens)',
    'set.reasoning': 'Nachdenken (Reasoning-Modelle)', 'set.reasoning.default': 'Standard des Modells', 'set.reasoning.none': 'Aus', 'set.reasoning.low': 'Wenig', 'set.reasoning.medium': 'Mittel', 'set.reasoning.high': 'Viel',
    'set.reasoningHint': 'Für DeepSeek, Qwen & Co. Nachdenken kostet Zeit und Tokens. „Aus“ oder „Wenig“ ist fürs Erzählen meist am besten. Wenn ein Anbieter das Feld ablehnt, „Standard“ wählen.',
    'err.empty_reply': 'Die KI hat eine leere Antwort geliefert.', 'err.bad_headers': 'Zusätzliche Header müssen gültiges JSON sein.', 'err.bad_import': 'Datei ist keine gültige Splitterwelten-Kampagne.',
    'err.version_conflict': 'Speicherkonflikt.', 'err.last_admin': 'Der letzte Administrator kann sich nicht löschen, solange es andere Nutzer gibt.', 'err.server_error': 'Serverfehler.',
    'err.not_found': 'Nicht gefunden.', 'err.too_many_campaigns': 'Zu viele Kampagnen.', 'err.csrf': 'Anfrage abgelehnt.',
  };

  const en = {
    ok: 'OK', cancel: 'Cancel', close: 'Close', confirm: 'Confirm', delete: 'Delete', remove: 'Remove', save: 'Save', saved: 'Saved',
    loading: 'Loading …', retry: 'Try again', home: 'Overview', settings: 'Settings',

    'auth.tagline': 'Solo horror roleplaying with an AI game master and a real rules engine.',
    'auth.first': 'No accounts on this server yet. The first account becomes administrator.',
    'auth.login': 'Sign in', 'auth.register': 'Register', 'auth.username': 'Username', 'auth.password': 'Password',
    'auth.invite': 'Invite code', 'auth.create': 'Create account', 'auth.enter': 'Sign in',
    'auth.pwhint': 'At least 8 characters. Usernames: letters, digits, dot, underscore, hyphen.',
    'auth.closed': 'Registration is closed on this server. Ask the operator for an account.',

    'home.title': 'Your case files', 'home.lead': 'Every campaign lives on the server. Sign in on another device and continue exactly where you left off.',
    'home.new': 'New campaign', 'home.campaigns': 'Campaigns', 'home.empty': 'No campaigns yet. Time to open the first file.',
    'home.import': 'Import', 'home.export': 'Export as file', 'home.imported': 'Campaign imported',
    'home.confirmDel': 'Delete “{title}” permanently?',
    'home.nollm': 'No AI configured yet.', 'home.setup': 'Set it up',

    'new.title': 'New campaign', 'new.system': 'Rules system', 'new.setting': 'Setting', 'new.investigator': 'Investigator', 'new.agent': 'Agent',
    'new.desc.coc': 'Classic investigations in the shadow of the Mythos. Success levels, bonus and penalty dice, pushed rolls, spending Luck.',
    'new.desc.dg': 'Federal agents secretly fighting the unnatural. ±20/±40 modifiers, matching-digit criticals, breaking points and bonds.',
    'new.era': 'Era', 'new.tone': 'Tone', 'new.custom': 'Custom …', 'new.eraCustom': 'Custom era / place',
    'new.idea': 'Scenario wish (optional)', 'new.ideaPh.coc': 'e.g. A professor vanishes after an expedition to Antarctica …', 'new.ideaPh.dg': 'e.g. A small town in Nevada reports strange radio interference …',
    'new.narr': 'Narration language', 'new.name': 'Name', 'new.namePh.coc': 'e.g. Agnes Whitmore', 'new.namePh.dg': 'e.g. Special Agent Dana Reyes',
    'new.occupation': 'Occupation', 'new.age': 'Age', 'new.reroll': 'Reroll', 'new.topSkills': 'Best skills',
    'new.bond': 'Bond', 'new.bondPh': 'e.g. sister Maria', 'new.begin': 'Open the file',
    'era.coc1': '1920s, New England (USA)', 'era.coc2': '1890s, Victorian London', 'era.coc3': '1920s, Weimar Berlin', 'era.coc4': 'Present day',
    'era.dg1': 'Present day, USA', 'era.dg2': '1990s, USA', 'era.dg3': 'Present day, Europe', 'era.dg4': 'Cold War, 1960s',
    'tone.coc1': 'Classic: slow, eerie, investigative', 'tone.coc2': 'Pulp: adventurous, more action', 'tone.coc3': 'Pure horror: merciless and deadly',
    'tone.dg1': 'Grim, paranoid, procedural', 'tone.dg2': 'Tactical: an operation with clear objectives', 'tone.dg3': 'Personal: bonds and cover-ups in focus',

    'tab.story': 'Story', 'tab.sheet': 'Sheet', 'tab.file': 'File', 'tab.dice': 'Dice',
    'game.input': 'Your action', 'game.inputPh': 'What do you do? The {gm} is listening …', 'game.send': 'Send', 'game.stop': 'Stop', 'game.retry': 'Try again',
    'game.aborted': 'Response cancelled.', 'game.older': '{n} older entries hidden',

    'roll.requested': 'The {gm} calls for a roll', 'roll.roll': 'Roll', 'roll.accept': 'Accept', 'roll.push': 'Push the roll', 'roll.pushPh': 'How do you force it? (optional)',
    'roll.pushGo': 'Push', 'roll.useLuck': 'Spend Luck (−{n})', 'roll.useWp': 'Willpower (−1d4) for a reroll', 'roll.luckUsed': '{n} Luck spent',
    'roll.sanity': 'Sanity roll', 'roll.loss': 'Loss', 'roll.vs': 'vs', 'roll.bonus': 'bonus die', 'roll.penalty': 'penalty die', 'roll.tens': 'Tens',
    'roll.unknown': 'Unknown skill', 'roll.pick': 'Choose skill:', 'roll.badLoss': 'The AI gave an invalid sanity loss.',
    'roll.win.player': 'You win', 'roll.win.npc': 'Opponent wins', 'roll.win.none': 'Nobody wins',

    'sheet.edit': 'Edit', 'sheet.done': 'Done', 'sheet.hp': 'Hit points', 'sheet.san': 'Sanity', 'sheet.luck': 'Luck', 'sheet.wp': 'Willpower',
    'sheet.stats': 'Characteristics', 'sheet.skills': 'Skills', 'sheet.clickRoll': 'tap = free roll', 'sheet.marked': 'marked for improvement',
    'sheet.db': 'Damage bonus', 'sheet.build': 'Build', 'sheet.move': 'Move', 'sheet.bonds': 'Bonds', 'sheet.inventory': 'Equipment', 'sheet.addItem': 'Add item',
    'sheet.sessionEnd': 'End session & improve', 'sheet.sessionEndQ': 'End the session? Marked skills improve and the daily sanity loss resets.', 'sheet.sessionEndGo': 'Improve',

    'cond.permanent_insanity': 'permanently insane', 'cond.temporary_insanity': 'temporary insanity', 'cond.indefinite_insanity': 'indefinite insanity', 'cond.disorder': 'disorder',
    'cond.major_wound': 'major wound', 'cond.unconscious': 'unconscious', 'cond.dying': 'dying', 'cond.dead': 'dead',

    'file.scene': 'Location', 'file.clues': 'Clues', 'file.noClues': 'No clues yet.', 'file.addClue': 'Add your own note', 'file.npcs': 'People',
    'file.chronicle': 'Chronicle', 'file.noChronicle': 'The chronicle is written automatically once the story grows longer.', 'file.setup': 'Framework',
    'file.secret': 'The game master’s secret', 'file.notes': 'Game master notes', 'file.reveal': 'Reveal the secret', 'file.hide': 'Hide again',
    'file.revealHint': 'Spoiler: the hidden truth behind the case.', 'file.revealQ': 'Really read the hidden truth? It spoils the suspense.', 'file.revealGo': 'Reveal',

    'dice.expr': 'Dice expression', 'dice.private': 'These rolls are not sent to the AI. Rolls from the sheet are.', 'dice.log': 'Roll log', 'dice.manual': 'Free roll', 'dice.bad': 'Invalid dice notation',

    'sys.clue': 'New clue: {x}', 'sys.item': 'Equipment: {x}',

    'sync.saved': 'Saved', 'sync.saving': 'Saving …', 'sync.unsaved': 'Unsaved', 'sync.offline': 'Not saved – retrying', 'sync.conflict': 'Conflict',
    'sync.conflictTitle': 'Continued on another device',
    'sync.conflict': 'This campaign was changed on another device in the meantime. Which version should win?',
    'sync.loadServer': 'Load the other version', 'sync.keepMine': 'Keep my version', 'sync.updated': 'Loaded newer state from another device',

    'set.ai': 'AI', 'set.ui': 'Interface', 'set.account': 'Account', 'set.admin': 'Server',
    'set.serverAi': 'Server AI', 'set.serverAiOn': 'Provided by the operator ({m})', 'set.serverAiOff': 'Not available',
    'set.ownAi': 'My own AI', 'set.ownAiHint': 'Any OpenAI-compatible endpoint with your own key',
    'set.preset': 'Preset', 'set.choose': '– choose –', 'set.baseUrl': 'Base URL', 'set.apiKey': 'API key', 'set.keySaved': '•••••• saved (leave empty to keep)', 'set.keyNone': 'no key (e.g. for local models)',
    'set.clearKey': 'Delete saved key', 'set.headers': 'Extra headers (JSON, optional)', 'set.model': 'Model', 'set.loadModels': 'Load models', 'set.modelsLoaded': '{n} models found',
    'set.modelServerHint': 'Leave empty for the server’s default model.', 'set.temp': 'Temperature', 'set.maxTokens': 'Max. reply length (tokens)', 'set.stream': 'Streaming',
    'set.keyInfo': 'The key is stored encrypted on the server and never sent back to the browser. All AI requests go through the server.',
    'set.uiLang': 'Interface language', 'set.narrLang': 'Narration language (new campaigns)', 'set.fontSize': 'Story font size', 'set.autoRoll': 'Roll automatically (no pushing/Luck)',
    'set.narrChangeQ': 'Also switch the narration language of the current campaign?',
    'set.loggedIn': 'Signed in as {u}.', 'set.logout': 'Sign out', 'set.logoutAll': 'Sign out on all other devices', 'set.loggedOutOthers': 'Other devices signed out',
    'set.changePw': 'Change password', 'set.curPw': 'Current password', 'set.newPw': 'New password', 'set.pwChanged': 'Password changed',
    'set.deleteAcc': 'Delete account', 'set.deleteAccHint': 'Permanently deletes your account and all campaigns.', 'set.deleteAccGo': 'Delete account permanently', 'set.deleteAccQ': 'Really delete everything? This cannot be undone.',

    'admin.serverAi': 'Server AI', 'admin.serverAiHint': 'Every user without their own AI can use this connection. Local addresses (Ollama, LM Studio) are allowed here.',
    'admin.shared': 'Share with all users', 'admin.fromEnv': 'Currently set by environment variables. Saving here overrides them.',
    'admin.users': 'Users', 'admin.registration': 'Registration', 'admin.regHint': 'Controlled via REGISTRATION and INVITE_CODE.', 'admin.campaigns': 'Campaigns', 'admin.lastLogin': 'Last sign-in',
    'admin.resetPw': 'Reset password', 'admin.newPw': 'New password (write it down and pass it on now):', 'admin.delUserQ': 'Delete {u} and all their campaigns?',

    'err.generic': 'Error: {code}', 'err.offline': 'Server unreachable.', 'err.unauthorized': 'Please sign in again.', 'err.bad_credentials': 'Wrong username or password.',
    'err.rate_limited': 'Too many attempts. Please wait a moment.', 'err.bad_invite': 'Invalid invite code.', 'err.registration_closed': 'Registration closed.',
    'err.bad_username': 'Username: 3–32 characters, letters, digits, . _ - only', 'err.weak_password': 'Password too short (min. 8 characters).', 'err.username_taken': 'Username is taken.',
    'err.no_llm': 'No AI configured. Open the settings.', 'err.no_model': 'No model selected. Enter a model in the settings.',
    'err.upstream': 'The AI reported an error.', 'err.upstream_unreachable': 'The AI is unreachable.', 'err.upstream_json': 'Unexpected response from the AI.',
    'err.private_host': 'Only the administrator may use internal network addresses as AI.', 'err.bad_url': 'Invalid base URL.', 'err.dns_failed': 'Could not resolve the AI address.',
    'set.updateAvail': 'Version {v} available – update in the app store', 'set.upToDate': 'up to date',
    'err.thinking_limit': 'The model used its whole reply length for thinking. Set “Thinking” to “Off” or “Low” under Settings → AI, or raise the max. reply length.',
    'game.thinking': 'The AI is thinking … (~{n} tokens)',
    'set.reasoning': 'Thinking (reasoning models)', 'set.reasoning.default': 'Model default', 'set.reasoning.none': 'Off', 'set.reasoning.low': 'Low', 'set.reasoning.medium': 'Medium', 'set.reasoning.high': 'High',
    'set.reasoningHint': 'For DeepSeek, Qwen and the like. Thinking costs time and tokens; “Off” or “Low” usually works best for storytelling. If a provider rejects the field, choose “Model default”.',
    'err.empty_reply': 'The AI returned an empty reply.', 'err.bad_headers': 'Extra headers must be valid JSON.', 'err.bad_import': 'Not a valid Splitterwelten campaign file.',
    'err.version_conflict': 'Save conflict.', 'err.last_admin': 'The last administrator cannot delete themselves while other users exist.', 'err.server_error': 'Server error.',
    'err.not_found': 'Not found.', 'err.too_many_campaigns': 'Too many campaigns.', 'err.csrf': 'Request rejected.',
  };

  const dict = { de, en };
  function t(lang, key, vars) {
    let s = (dict[lang] && dict[lang][key]) || de[key] || key;
    if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : ''));
    return s;
  }
  function has(lang, key) { return !!((dict[lang] && dict[lang][key]) || de[key]); }
  root.I18N = { t, has, dict };
})(window);
