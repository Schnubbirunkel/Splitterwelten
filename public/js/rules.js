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
  // Fertigkeitsliste nach dem Grundregelwerk (Grundchancen). 5. Feld: { rare } = nur auf dem Bogen, wenn gesteigert;
  // { modern } = nur in der Gegenwart üblich.
  const COC_SKILLS = [
    ['accounting', 'Accounting', 'Buchführung', 5],
    ['anthropology', 'Anthropology', 'Anthropologie', 1],
    ['appraise', 'Appraise', 'Werte schätzen', 5],
    ['archaeology', 'Archaeology', 'Archäologie', 1],
    ['art', 'Art/Craft', 'Handwerk/Kunst', 5],
    ['artillery', 'Artillery', 'Artillerie', 1, { rare: true }],
    ['charm', 'Charm', 'Charme', 15],
    ['climb', 'Climb', 'Klettern', 20],
    ['computer', 'Computer Use', 'Computernutzung', 5, { modern: true }],
    ['credit', 'Credit Rating', 'Finanzkraft', 0],
    ['mythos', 'Cthulhu Mythos', 'Cthulhu-Mythos', 0],
    ['demolitions', 'Demolitions', 'Sprengen', 1, { rare: true }],
    ['disguise', 'Disguise', 'Verkleiden', 5],
    ['diving', 'Diving', 'Gerätetauchen', 1, { rare: true }],
    ['dodge', 'Dodge', 'Ausweichen', s => Math.floor(s.DEX / 2)],
    ['drive', 'Drive Auto', 'Autofahren', 20],
    ['elecrepair', 'Electrical Repair', 'Elektrische Reparaturen', 10],
    ['electronics', 'Electronics', 'Elektronik', 1, { modern: true }],
    ['fasttalk', 'Fast Talk', 'Überreden', 5],
    ['brawl', 'Fighting (Brawl)', 'Nahkampf (Handgemenge)', 25],
    ['axe', 'Fighting (Axe)', 'Nahkampf (Axt)', 15, { rare: true }],
    ['chainsaw', 'Fighting (Chainsaw)', 'Nahkampf (Kettensäge)', 10, { rare: true }],
    ['flail', 'Fighting (Flail)', 'Nahkampf (Flegelwaffe)', 10, { rare: true }],
    ['garrote', 'Fighting (Garrote)', 'Nahkampf (Garotte)', 15, { rare: true }],
    ['spear', 'Fighting (Spear)', 'Nahkampf (Speer)', 20, { rare: true }],
    ['sword', 'Fighting (Sword)', 'Nahkampf (Schwert)', 20, { rare: true }],
    ['whip', 'Fighting (Whip)', 'Nahkampf (Peitsche)', 5, { rare: true }],
    ['handgun', 'Firearms (Handgun)', 'Fernkampf (Faustfeuerwaffe)', 20],
    ['rifle', 'Firearms (Rifle/Shotgun)', 'Fernkampf (Gewehr/Flinte)', 25],
    ['bow', 'Firearms (Bow)', 'Fernkampf (Bogen)', 15, { rare: true }],
    ['smg', 'Firearms (Submachine Gun)', 'Fernkampf (Maschinenpistole)', 15, { rare: true }],
    ['mg', 'Firearms (Machine Gun)', 'Fernkampf (Maschinengewehr)', 10, { rare: true }],
    ['heavyweap', 'Firearms (Heavy Weapons)', 'Fernkampf (Schwere Waffen)', 10, { rare: true }],
    ['flamethrower', 'Firearms (Flamethrower)', 'Fernkampf (Flammenwerfer)', 10, { rare: true }],
    ['firstaid', 'First Aid', 'Erste Hilfe', 30],
    ['history', 'History', 'Geschichte', 5],
    ['hypnosis', 'Hypnosis', 'Hypnose', 1, { rare: true }],
    ['intimidate', 'Intimidate', 'Einschüchtern', 15],
    ['jump', 'Jump', 'Springen', 20],
    ['otherlang', 'Language (Other)', 'Fremdsprache', 1],
    ['ownlang', 'Language (Own)', 'Muttersprache', s => s.EDU],
    ['law', 'Law', 'Rechtswesen', 5],
    ['library', 'Library Use', 'Bibliotheksnutzung', 20],
    ['lipread', 'Read Lips', 'Lippenlesen', 1, { rare: true }],
    ['listen', 'Listen', 'Horchen', 20],
    ['locksmith', 'Locksmith', 'Schließtechnik', 1],
    ['lore', 'Lore', 'Überlieferungen', 1, { rare: true }],
    ['heavymach', 'Operate Heavy Machinery', 'Schweres Gerät', 1],
    ['mechrepair', 'Mechanical Repair', 'Mechanische Reparaturen', 10],
    ['medicine', 'Medicine', 'Medizin', 1],
    ['natural', 'Natural World', 'Naturkunde', 10],
    ['navigate', 'Navigate', 'Orientierung', 10],
    ['occult', 'Occult', 'Okkultismus', 5],
    ['persuade', 'Persuade', 'Überzeugen', 10],
    ['pilot', 'Pilot', 'Steuern', 1],
    ['psychology', 'Psychology', 'Psychologie', 10],
    ['psychoanalysis', 'Psychoanalysis', 'Psychoanalyse', 1],
    ['ride', 'Ride', 'Reiten', 5],
    ['science', 'Science', 'Naturwissenschaft', 1],
    ['sleight', 'Sleight of Hand', 'Kaschieren', 10],
    ['spot', 'Spot Hidden', 'Verborgenes erkennen', 25],
    ['stealth', 'Stealth', 'Verborgen bleiben', 20],
    ['survival', 'Survival', 'Überlebenskunst', 10],
    ['swim', 'Swim', 'Schwimmen', 20],
    ['throw', 'Throw', 'Werfen', 20],
    ['track', 'Track', 'Spurensuche', 10],
    ['animal', 'Animal Handling', 'Tierdressur', 5, { rare: true }],
  ];
  // Frühere/alternative Bezeichnungen, damit alte Kampagnen und KI-Antworten weiter funktionieren
  const COC_ALIASES = {
    appraise: ['Schätzen'], history: ['Geschichtswissen'], locksmith: ['Schlosserei', 'Schlösser knacken'], sleight: ['Fingerfertigkeit', 'Taschendiebstahl'],
    stealth: ['Heimlichkeit', 'Schleichen'], survival: ['Überleben'], pilot: ['Steuern (Boot/Flugzeug)', 'Fliegen'], handgun: ['Schusswaffen (Faustfeuerwaffe)', 'Pistole', 'Revolver', 'Faustfeuerwaffe'],
    rifle: ['Schusswaffen (Gewehr/Flinte)', 'Gewehr', 'Flinte', 'Schrotflinte'], brawl: ['Handgemenge', 'Faustkampf', 'Nahkampf'], art: ['Kunst/Handwerk', 'Kunst', 'Handwerk', 'Fotografie', 'Schauspielerei'],
    credit: ['Credit', 'Kreditwürdigkeit'], heavymach: ['Schwere Maschinen'], computer: ['Computer'], sword: ['Schwert', 'Säbel', 'Degen'], axe: ['Axt'], spear: ['Speer'], whip: ['Peitsche'],
    bow: ['Bogen', 'Armbrust'], smg: ['Maschinenpistole', 'MP'], mg: ['Maschinengewehr'], dodge: ['Ausweichen'], spot: ['Wahrnehmung', 'Entdecken', 'Suchen'], science: ['Wissenschaft', 'Chemie', 'Biologie', 'Pharmazie', 'Physik', 'Astronomie'],
    occult: ['Okkultes'], library: ['Bibliothek', 'Recherche'], firstaid: ['Erste-Hilfe'], natural: ['Naturwissen'], navigate: ['Navigation'], track: ['Fährtenlesen'],
  };
  const SOCIAL = ['charm', 'fasttalk', 'intimidate', 'persuade'];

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
    ['language', 'Foreign Language', 'Fremdsprache', 0],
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
  // Cthulhu: Beispielberufe aus dem Grundregelwerk. skills = Berufsfertigkeiten, social = Anzahl frei wählbarer
  // zwischenmenschlicher Fertigkeiten, extra = Vorschläge für die "weiteren" Fertigkeiten, credit = Finanzkraft-Spanne,
  // pts = Berufsfertigkeitspunkte (BI×edu + bestes der Attribute in any ×2).
  const COC_OCCUPATIONS = [
    { id: 'professor', en: 'Academic', de: 'Akademiker/in', credit: [20, 70], pts: { edu: 4 }, skills: ['library', 'otherlang', 'ownlang', 'psychology'], extra: ['history', 'archaeology', 'anthropology', 'science'] },
    { id: 'antiquarian', en: 'Antiquarian', de: 'Altertumsforscher/in', credit: [30, 70], pts: { edu: 4 }, skills: ['library', 'otherlang', 'history', 'art', 'spot', 'appraise'], social: 1, extra: ['occult'] },
    { id: 'doctor', en: 'Physician', de: 'Arzt/Ärztin', credit: [30, 80], pts: { edu: 4 }, skills: ['firstaid', 'otherlang', 'medicine', 'science', 'psychology'], extra: ['psychoanalysis', 'persuade'] },
    { id: 'athlete', en: 'Athlete', de: 'Berufssportler/in', credit: [9, 70], pts: { edu: 2, any: ['DEX', 'STR'] }, skills: ['climb', 'brawl', 'ride', 'swim', 'jump', 'throw'], social: 1, extra: ['dodge'] },
    { id: 'librarian', en: 'Librarian', de: 'Bibliothekar/in', credit: [9, 35], pts: { edu: 4 }, skills: ['accounting', 'library', 'otherlang', 'ownlang'], extra: ['history', 'occult', 'spot', 'archaeology'] },
    { id: 'entertainer', en: 'Entertainer', de: 'Bühnenkünstler/in', credit: [9, 70], pts: { edu: 2, any: ['APP'] }, skills: ['art', 'listen', 'psychology', 'disguise'], social: 2, extra: ['sleight', 'jump'] },
    { id: 'farmer', en: 'Farmer', de: 'Farmer/in', credit: [9, 30], pts: { edu: 2, any: ['DEX', 'STR'] }, skills: ['drive', 'art', 'mechrepair', 'natural', 'heavymach', 'track'], social: 1, extra: ['rifle'] },
    { id: 'clergy', en: 'Clergy', de: 'Geistliche/r', credit: [9, 60], pts: { edu: 4 }, skills: ['library', 'accounting', 'otherlang', 'history', 'listen', 'psychology'], social: 1, extra: ['occult'] },
    { id: 'hacker', en: 'Hacker', de: 'Hacker/in', credit: [10, 70], pts: { edu: 4 }, skills: ['library', 'computer', 'elecrepair', 'electronics', 'spot'], social: 1, extra: ['locksmith', 'stealth'], modern: true },
    { id: 'engineer', en: 'Engineer', de: 'Ingenieur/in', credit: [30, 60], pts: { edu: 4 }, skills: ['library', 'elecrepair', 'art', 'mechrepair', 'science', 'heavymach'], extra: ['drive'] },
    { id: 'lawyer', en: 'Lawyer', de: 'Jurist/in', credit: [30, 80], pts: { edu: 4 }, skills: ['library', 'accounting', 'psychology', 'law'], social: 2, extra: ['history', 'otherlang'] },
    { id: 'police', en: 'Police Detective', de: 'Kriminalbeamter/in', credit: [20, 50], pts: { edu: 2, any: ['DEX', 'STR'] }, skills: ['handgun', 'disguise', 'listen', 'psychology', 'law', 'spot'], social: 1, extra: ['brawl'] },
    { id: 'artist', en: 'Artist', de: 'Künstler/in', credit: [9, 50], pts: { edu: 2, any: ['POW', 'DEX'] }, skills: ['otherlang', 'history', 'art', 'psychology', 'spot'], social: 1, extra: ['natural', 'occult'] },
    { id: 'drifter', en: 'Drifter', de: 'Landstreicher/in', credit: [0, 5], pts: { edu: 2, any: ['APP', 'DEX', 'STR'] }, skills: ['listen', 'climb', 'navigate', 'jump', 'stealth'], social: 1, extra: ['survival', 'brawl'] },
    { id: 'missionary', en: 'Missionary', de: 'Missionar/in', credit: [0, 30], pts: { edu: 4 }, skills: ['firstaid', 'art', 'mechrepair', 'medicine', 'natural'], social: 1, extra: ['otherlang', 'survival'] },
    { id: 'dilettante', en: 'Dilettante', de: 'Müßiggänger/in', credit: [50, 99], pts: { edu: 2, any: ['APP'] }, skills: ['handgun', 'otherlang', 'art', 'ride'], social: 1, extra: ['history', 'drive', 'occult'] },
    { id: 'musician', en: 'Musician', de: 'Musiker/in', credit: [9, 30], pts: { edu: 2, any: ['DEX', 'POW'] }, skills: ['art', 'listen', 'psychology'], social: 1, extra: ['otherlang', 'history', 'spot', 'stealth'] },
    { id: 'officer', en: 'Military Officer', de: 'Offizier/in', credit: [20, 70], pts: { edu: 2, any: ['DEX', 'STR'] }, skills: ['accounting', 'handgun', 'navigate', 'psychology', 'survival'], social: 2, extra: ['firstaid'] },
    { id: 'parapsych', en: 'Parapsychologist', de: 'Parapsycholog/in', credit: [9, 30], pts: { edu: 4 }, skills: ['anthropology', 'library', 'otherlang', 'history', 'art', 'occult', 'psychology'], extra: ['spot'] },
    { id: 'pilot', en: 'Pilot', de: 'Pilot/in', credit: [20, 70], pts: { edu: 2, any: ['DEX'] }, skills: ['elecrepair', 'mechrepair', 'science', 'navigate', 'heavymach', 'pilot'], extra: ['spot', 'drive'] },
    { id: 'patrol', en: 'Police Officer', de: 'Polizeibeamter/in', credit: [9, 30], pts: { edu: 2, any: ['DEX', 'STR'] }, skills: ['firstaid', 'handgun', 'brawl', 'psychology', 'law', 'spot'], social: 1, extra: ['drive'] },
    { id: 'pi', en: 'Private Investigator', de: 'Privatermittler/in', credit: [9, 30], pts: { edu: 2, any: ['DEX', 'STR'] }, skills: ['library', 'art', 'psychology', 'law', 'spot', 'disguise'], social: 1, extra: ['locksmith'] },
    { id: 'zealot', en: 'Zealot', de: 'Religiöse/r Eiferer/in', credit: [0, 30], pts: { edu: 2, any: ['APP', 'POW'] }, skills: ['history', 'psychology', 'stealth'], social: 2, extra: ['occult', 'brawl', 'listen'] },
    { id: 'journalist', en: 'Journalist', de: 'Reporter/in', credit: [9, 30], pts: { edu: 4 }, skills: ['library', 'history', 'art', 'ownlang', 'psychology'], social: 1, extra: ['spot', 'listen'] },
    { id: 'author', en: 'Author', de: 'Schriftsteller/in', credit: [9, 30], pts: { edu: 4 }, skills: ['library', 'otherlang', 'history', 'art', 'ownlang', 'occult', 'psychology'], extra: ['natural'] },
    { id: 'soldier', en: 'Soldier', de: 'Soldat/in', credit: [9, 30], pts: { edu: 2, any: ['DEX', 'STR'] }, skills: ['dodge', 'rifle', 'climb', 'brawl', 'survival', 'stealth'], extra: ['firstaid', 'mechrepair'] },
    { id: 'tribe', en: 'Tribe Member', de: 'Stammesmitglied', credit: [0, 15], pts: { edu: 2, any: ['DEX', 'STR'] }, skills: ['listen', 'climb', 'brawl', 'natural', 'occult', 'swim', 'survival', 'spot'] },
    { id: 'criminal', en: 'Criminal', de: 'Verbrecher/in', credit: [5, 65], pts: { edu: 2, any: ['DEX', 'STR'] }, skills: ['psychology', 'stealth', 'spot'], social: 1, extra: ['handgun', 'sleight', 'locksmith', 'appraise'] },
  ];
  // Berufe früherer Versionen (nur noch für Anzeige alter Charaktere)
  const COC_LEGACY_OCC = { occultist: { en: 'Occultist', de: 'Okkultist/in' } };

  // Berufe aus dem Agent's Handbook: skills = feste Berufswerte (ersetzen den Grundwert), choose/options = n weitere
  // aus der Liste, bonds = Anzahl Bindungen, rec = empfohlene Attribute, picks = Vorschlag für die 8 Bonusfertigkeiten (+20).
  // Mehrfachnennungen (z. B. zwei Fremdsprachen) sind zu einem Wert zusammengefasst (höchster Wert).
  const DG_OCCUPATIONS = [
    { id: 'anthro', en: 'Anthropologist or Historian', de: 'Anthropologe/in oder Historiker/in', rec: ['INT'], bonds: 4,
      skills: { anthropology: 50, bureaucracy: 40, language: 50, history: 60, occult: 40, persuade: 40 }, choose: 2, options: { archaeology: 40, humint: 50, navigate: 50, ride: 50, search: 60, survival: 50 },
      picks: ['history', 'occult', 'anthropology', 'search', 'alertness', 'persuade', 'humint', 'dodge'] },
    { id: 'hacker', en: 'Computer Scientist or Engineer', de: 'Informatiker/in oder Ingenieur/in', rec: ['INT'], bonds: 3,
      skills: { computer: 60, craft: 40, science: 40, sigint: 40 }, choose: 4, options: { accounting: 50, bureaucracy: 50, language: 40, heavymach: 50, law: 40 },
      picks: ['computer', 'sigint', 'search', 'alertness', 'craft', 'science', 'firearms', 'dodge'] },
    { id: 'fbi', en: 'Federal Agent', de: 'Bundesagent/in', rec: ['CON', 'POW', 'CHA'], bonds: 3,
      skills: { alertness: 50, bureaucracy: 40, criminology: 50, drive: 50, firearms: 50, forensics: 30, humint: 60, law: 30, persuade: 50, search: 50, unarmed: 60 }, choose: 1, options: { accounting: 60, computer: 50, language: 50, heavyweap: 50, pharmacy: 50 },
      picks: ['firearms', 'alertness', 'search', 'humint', 'criminology', 'dodge', 'stealth', 'firstaid'] },
    { id: 'physician', en: 'Physician', de: 'Arzt/Ärztin', rec: ['INT', 'POW', 'DEX'], bonds: 3,
      skills: { bureaucracy: 50, firstaid: 60, medicine: 60, persuade: 40, pharmacy: 50, science: 60, search: 40 }, choose: 2, options: { forensics: 50, psychotherapy: 60, surgery: 50 },
      picks: ['medicine', 'firstaid', 'surgery', 'alertness', 'search', 'forensics', 'dodge', 'firearms'] },
    { id: 'scientist', en: 'Scientist', de: 'Wissenschaftler/in', rec: ['INT'], bonds: 4,
      skills: { bureaucracy: 40, computer: 40, science: 60 }, choose: 3, options: { accounting: 50, craft: 40, language: 40, forensics: 40, law: 40, pharmacy: 40 },
      picks: ['science', 'computer', 'search', 'alertness', 'occult', 'firstaid', 'dodge', 'firearms'] },
    { id: 'soldier', en: 'Special Operator', de: 'Spezialeinsatzkraft', rec: ['STR', 'CON', 'POW'], bonds: 2,
      skills: { alertness: 60, athletics: 60, demolitions: 40, firearms: 60, heavyweap: 50, melee: 50, milsci: 60, navigate: 50, stealth: 50, survival: 50, swim: 50, unarmed: 60 }, choose: 0, options: {},
      picks: ['firearms', 'alertness', 'stealth', 'dodge', 'firstaid', 'athletics', 'search', 'unarmed'] },
    { id: 'criminal', en: 'Criminal', de: 'Kriminelle/r', rec: ['STR', 'DEX'], bonds: 4, extra: true,
      skills: { alertness: 50, criminology: 60, dodge: 40, drive: 50, firearms: 40, law: 40, melee: 40, persuade: 50, stealth: 50, unarmed: 50 }, choose: 2, options: { craft: 40, demolitions: 40, disguise: 50, language: 40, forensics: 40, humint: 50, navigate: 50, occult: 50, pharmacy: 40 },
      picks: ['stealth', 'alertness', 'firearms', 'dodge', 'persuade', 'unarmed', 'search', 'drive'] },
    { id: 'firefighter', en: 'Firefighter', de: 'Feuerwehrmann/-frau', rec: ['STR', 'DEX', 'CON'], bonds: 3, extra: true,
      skills: { alertness: 50, athletics: 60, craft: 40, demolitions: 50, drive: 50, firstaid: 50, forensics: 40, heavymach: 50, navigate: 50, search: 40 }, choose: 0, options: {},
      picks: ['firstaid', 'athletics', 'alertness', 'search', 'dodge', 'drive', 'heavymach', 'swim'] },
    { id: 'diplomat', en: 'Foreign Service Officer', de: 'Diplomat/in im Auswärtigen Dienst', rec: ['INT', 'CHA'], bonds: 3, extra: true,
      skills: { accounting: 40, anthropology: 40, bureaucracy: 60, language: 50, history: 40, humint: 50, law: 40, persuade: 50 }, choose: 0, options: {},
      picks: ['persuade', 'humint', 'language', 'bureaucracy', 'alertness', 'history', 'search', 'dodge'] },
    { id: 'analyst', en: 'Intelligence Analyst', de: 'Nachrichtenanalyst/in', rec: ['INT'], bonds: 3, extra: true,
      skills: { anthropology: 40, bureaucracy: 50, computer: 40, criminology: 40, language: 50, history: 40, humint: 50, sigint: 40 }, choose: 0, options: {},
      picks: ['sigint', 'humint', 'computer', 'search', 'alertness', 'criminology', 'bureaucracy', 'dodge'] },
    { id: 'caseofficer', en: 'Intelligence Case Officer', de: 'Führungsoffizier/in (Geheimdienst)', rec: ['INT', 'POW', 'CHA'], bonds: 2, extra: true,
      skills: { alertness: 50, bureaucracy: 40, criminology: 50, disguise: 50, drive: 40, firearms: 40, language: 50, humint: 60, persuade: 60, sigint: 40, stealth: 50, unarmed: 50 }, choose: 0, options: {},
      picks: ['humint', 'persuade', 'stealth', 'alertness', 'firearms', 'disguise', 'dodge', 'search'] },
    { id: 'lawyer', en: 'Lawyer or Business Executive', de: 'Jurist/in oder Führungskraft', rec: ['INT', 'CHA'], bonds: 4, extra: true,
      skills: { accounting: 50, bureaucracy: 50, humint: 40, persuade: 60 }, choose: 4, options: { computer: 50, criminology: 60, language: 50, law: 50, pharmacy: 50 },
      picks: ['law', 'persuade', 'bureaucracy', 'humint', 'accounting', 'alertness', 'search', 'dodge'] },
    { id: 'media', en: 'Media Specialist', de: 'Medienschaffende/r', rec: ['INT', 'CHA'], bonds: 4, extra: true,
      skills: { art: 60, history: 40, humint: 40, persuade: 50 }, choose: 5, options: { anthropology: 40, archaeology: 40, bureaucracy: 50, computer: 40, criminology: 50, language: 40, law: 40, milsci: 40, occult: 50, science: 40 },
      picks: ['art', 'humint', 'persuade', 'search', 'alertness', 'occult', 'computer', 'dodge'] },
    { id: 'nurse', en: 'Nurse or Paramedic', de: 'Pflegekraft oder Notfallsanitäter/in', rec: ['INT', 'POW', 'CHA'], bonds: 4, extra: true,
      skills: { alertness: 40, bureaucracy: 40, firstaid: 60, humint: 40, medicine: 40, persuade: 40, pharmacy: 40, science: 40 }, choose: 2, options: { drive: 60, forensics: 40, navigate: 50, psychotherapy: 50, search: 60 },
      picks: ['firstaid', 'medicine', 'alertness', 'search', 'pharmacy', 'dodge', 'drive', 'humint'] },
    { id: 'pilot', en: 'Pilot or Sailor', de: 'Pilot/in oder Seefahrer/in', rec: ['DEX', 'INT'], bonds: 3, extra: true,
      skills: { alertness: 60, bureaucracy: 30, craft: 40, navigate: 50, pilot: 60, science: 40, swim: 40 }, choose: 2, options: { language: 50, heavyweap: 50, milsci: 50 },
      picks: ['pilot', 'navigate', 'alertness', 'firearms', 'swim', 'search', 'dodge', 'firstaid'] },
    { id: 'police', en: 'Police Officer', de: 'Polizist/in', rec: ['STR', 'CON', 'POW'], bonds: 3, extra: true,
      skills: { alertness: 60, bureaucracy: 40, criminology: 40, drive: 50, firearms: 40, firstaid: 30, humint: 50, law: 30, melee: 50, navigate: 40, persuade: 40, search: 40, unarmed: 60 }, choose: 1, options: { forensics: 50, heavymach: 60, heavyweap: 50, ride: 60 },
      picks: ['firearms', 'alertness', 'search', 'humint', 'criminology', 'dodge', 'drive', 'stealth'] },
    { id: 'manager', en: 'Program Manager', de: 'Programmleiter/in', rec: ['INT', 'CHA'], bonds: 4, extra: true,
      skills: { accounting: 60, bureaucracy: 60, computer: 50, criminology: 30, language: 50, history: 40, law: 40, persuade: 50 }, choose: 1, options: { anthropology: 30, art: 30, craft: 30, science: 30 },
      picks: ['bureaucracy', 'persuade', 'accounting', 'humint', 'alertness', 'search', 'law', 'dodge'] },
    { id: 'marine', en: 'Soldier or Marine', de: 'Soldat/in oder Marineinfanterist/in', rec: ['STR', 'CON'], bonds: 4, extra: true,
      skills: { alertness: 50, athletics: 50, bureaucracy: 30, drive: 40, firearms: 40, firstaid: 40, milsci: 40, navigate: 40, persuade: 30, unarmed: 50 }, choose: 3, options: { artillery: 40, computer: 40, craft: 40, demolitions: 40, language: 40, heavymach: 50, heavyweap: 40, search: 60, sigint: 40, swim: 60 },
      picks: ['firearms', 'alertness', 'athletics', 'dodge', 'firstaid', 'stealth', 'search', 'unarmed'] },
  ];
  // frühere Berufs-IDs → neue
  const DG_LEGACY_OCC = { cdc: 'physician' };
  /** Berufswerte, gewählte Zusatzfertigkeiten und 8 Bonusfertigkeiten (+20, höchstens 80 %) auf die Grundwerte anwenden */
  function dgApplyProfession(skills, occ, choice, picks) {
    for (const [k, v] of Object.entries(occ.skills)) if (k in skills) skills[k] = Math.max(skills[k], v);
    const opts = Object.keys(occ.options || {});
    const chosen = (Array.isArray(choice) ? choice.filter(id => opts.includes(id) && !(id in occ.skills && skills[id] >= occ.options[id])) : []).slice(0, occ.choose | 0);
    for (const id of opts) { if (chosen.length >= (occ.choose | 0)) break; if (!chosen.includes(id) && !(id in occ.skills)) chosen.push(id); }
    for (const id of chosen) if (id in skills) skills[id] = Math.max(skills[id], occ.options[id]);
    const p = (Array.isArray(picks) && picks.length ? picks : occ.picks || []).filter(id => id in skills && id !== 'unnatural').slice(0, 8);
    for (const id of p) skills[id] = Math.min(80, skills[id] + 20);
    return { choice: chosen, picks: p };
  }

  // ================================================================ Fantasy-Systeme
  // 'dsa' – im Stil von Das Schwarze Auge 5: Talentprobe mit 3W20 gegen drei Eigenschaften, Fertigkeitswert (FW) als Ausgleich, Qualitätsstufen (QS).
  // 'dnd' – im Stil von D&D 5e (SRD): W20 + Modifikator gegen Schwierigkeitsgrad (SG), Vorteil/Nachteil, Übungsbonus.

  // [id, en, de, Grund-FW, [Eigenschaften] | null (= einfacher W20-Kampfwert)]
  const DSA_SKILLS = [
    ['climb', 'Climbing', 'Klettern', 0, ['MU', 'GE', 'KK']],
    ['body', 'Body Control', 'Körperbeherrschung', 2, ['GE', 'GE', 'KO']],
    ['strength', 'Feat of Strength', 'Kraftakt', 2, ['KO', 'KK', 'KK']],
    ['swim', 'Swimming', 'Schwimmen', 0, ['GE', 'KO', 'KK']],
    ['selfcontrol', 'Self-Control', 'Selbstbeherrschung', 2, ['MU', 'MU', 'KO']],
    ['perception', 'Perception', 'Sinnesschärfe', 3, ['KL', 'IN', 'IN']],
    ['stealth', 'Stealth', 'Verbergen', 2, ['MU', 'IN', 'GE']],
    ['carousing', 'Carousing', 'Zechen', 0, ['KL', 'KO', 'KK']],
    ['persuade', 'Persuasion', 'Überreden', 1, ['MU', 'IN', 'CH']],
    ['seduce', 'Seduction', 'Betören', 0, ['MU', 'CH', 'CH']],
    ['intimidate', 'Intimidation', 'Einschüchtern', 0, ['MU', 'IN', 'CH']],
    ['etiquette', 'Etiquette', 'Etikette', 0, ['KL', 'IN', 'CH']],
    ['empathy', 'Empathy', 'Menschenkenntnis', 2, ['KL', 'IN', 'CH']],
    ['orientation', 'Orientation', 'Orientierung', 1, ['KL', 'IN', 'IN']],
    ['survival', 'Survival', 'Wildnisleben', 1, ['MU', 'GE', 'KO']],
    ['tracking', 'Tracking', 'Fährtensuchen', 0, ['MU', 'IN', 'GE']],
    ['animals', 'Animal Lore', 'Tierkunde', 0, ['MU', 'MU', 'CH']],
    ['plants', 'Plant Lore', 'Pflanzenkunde', 0, ['KL', 'FF', 'KO']],
    ['healing', 'Treat Wounds', 'Heilkunde Wunden', 1, ['KL', 'FF', 'FF']],
    ['history', 'History', 'Geschichtswissen', 0, ['KL', 'KL', 'IN']],
    ['magiclore', 'Magical Lore', 'Magiekunde', 0, ['KL', 'KL', 'IN']],
    ['religion', 'Religions', 'Götter & Kulte', 0, ['KL', 'KL', 'IN']],
    ['locks', 'Pick Locks', 'Schlösserknacken', 0, ['IN', 'FF', 'FF']],
    ['pickpocket', 'Pickpocket', 'Taschendiebstahl', 0, ['MU', 'FF', 'GE']],
    ['commerce', 'Commerce', 'Handel', 0, ['KL', 'IN', 'CH']],
    ['riding', 'Riding', 'Reiten', 0, ['CH', 'GE', 'KK']],
    ['spellcasting', 'Spellcasting', 'Zaubern', 0, ['KL', 'IN', 'CH']],
    ['liturgy', 'Liturgy', 'Liturgie', 0, ['MU', 'IN', 'CH']],
    ['attack', 'Melee Attack', 'Nahkampf (Attacke)', 8, null],
    ['parry', 'Parry', 'Parade', 4, null],
    ['ranged', 'Ranged Attack', 'Fernkampf', 6, null],
    ['dodge', 'Dodge', 'Ausweichen', 0, null],
  ];

  const DSA_OCCUPATIONS = [
    { id: 'warrior', en: 'Warrior', de: 'Krieger/in', attr: { MU: 1, KK: 2, KO: 1 }, ap: null,
      bonus: { attack: 6, parry: 4, ranged: 2, body: 4, strength: 5, selfcontrol: 4, intimidate: 4, riding: 4, etiquette: 2, history: 2 } },
    { id: 'rogue', en: 'Rogue', de: 'Streuner/in', attr: { GE: 1, FF: 2, IN: 1 }, ap: null,
      bonus: { attack: 3, parry: 1, ranged: 3, stealth: 7, locks: 6, pickpocket: 6, persuade: 6, empathy: 4, climb: 4, carousing: 3, perception: 3 } },
    { id: 'mage', en: 'Mage', de: 'Magier/in', attr: { KL: 2, IN: 1, CH: 1 }, ap: { kind: 'asp', max: 30 },
      bonus: { spellcasting: 10, magiclore: 9, history: 6, etiquette: 4, religion: 3, plants: 3, attack: 1, empathy: 2 } },
    { id: 'priest', en: 'Priest', de: 'Geweihte/r', attr: { MU: 1, CH: 2, IN: 1 }, ap: { kind: 'kap', max: 20 },
      bonus: { liturgy: 9, religion: 9, healing: 5, empathy: 5, persuade: 4, etiquette: 3, selfcontrol: 3, attack: 2, parry: 2 } },
    { id: 'hunter', en: 'Hunter', de: 'Jäger/in', attr: { IN: 1, GE: 1, KO: 1, FF: 1 }, ap: null,
      bonus: { ranged: 7, attack: 2, parry: 1, survival: 8, tracking: 8, animals: 5, plants: 4, stealth: 5, perception: 5, orientation: 5, climb: 3 } },
    { id: 'merchant', en: 'Merchant', de: 'Händler/in', attr: { KL: 1, CH: 2, IN: 1 }, ap: null,
      bonus: { commerce: 10, persuade: 7, empathy: 6, etiquette: 5, orientation: 3, riding: 3, history: 3, carousing: 3, attack: 1 } },
  ];

  // [id, en, de, Eigenschaft]
  const DND_SKILLS = [
    ['athletics', 'Athletics', 'Athletik', 'STR'],
    ['acrobatics', 'Acrobatics', 'Akrobatik', 'DEX'],
    ['sleight', 'Sleight of Hand', 'Fingerfertigkeit', 'DEX'],
    ['stealth', 'Stealth', 'Heimlichkeit', 'DEX'],
    ['arcana', 'Arcana', 'Arkane Kunde', 'INT'],
    ['history', 'History', 'Geschichte', 'INT'],
    ['investigation', 'Investigation', 'Nachforschungen', 'INT'],
    ['nature', 'Nature', 'Naturkunde', 'INT'],
    ['religion', 'Religion', 'Religion', 'INT'],
    ['animal', 'Animal Handling', 'Mit Tieren umgehen', 'WIS'],
    ['insight', 'Insight', 'Motiv erkennen', 'WIS'],
    ['medicine', 'Medicine', 'Heilkunde', 'WIS'],
    ['perception', 'Perception', 'Wahrnehmung', 'WIS'],
    ['survival', 'Survival', 'Überlebenskunst', 'WIS'],
    ['deception', 'Deception', 'Täuschen', 'CHA'],
    ['intimidation', 'Intimidation', 'Einschüchtern', 'CHA'],
    ['performance', 'Performance', 'Auftreten', 'CHA'],
    ['persuasion', 'Persuasion', 'Überzeugen', 'CHA'],
    ['attack_melee', 'Melee Attack', 'Nahkampfangriff', 'STR'],
    ['attack_ranged', 'Ranged Attack', 'Fernkampfangriff', 'DEX'],
    ['spell_attack', 'Spell Attack', 'Zauberangriff', 'CAST'],
    ['save_str', 'Strength Save', 'Rettungswurf Stärke', 'STR'],
    ['save_dex', 'Dexterity Save', 'Rettungswurf Geschicklichkeit', 'DEX'],
    ['save_con', 'Constitution Save', 'Rettungswurf Konstitution', 'CON'],
    ['save_int', 'Intelligence Save', 'Rettungswurf Intelligenz', 'INT'],
    ['save_wis', 'Wisdom Save', 'Rettungswurf Weisheit', 'WIS'],
    ['save_cha', 'Charisma Save', 'Rettungswurf Charisma', 'CHA'],
  ];

  /** Startausrüstung der Standardklassen (Fantasy) */
  const STARTER = {
    dnd: {
      fighter: ['Langschwert', 'Schild', 'Kettenhemd', 'Leichte Armbrust', 'Rucksack mit Proviant', '10 Goldstücke'],
      rogue: ['Kurzschwert', 'Dolch', 'Kurzbogen', 'Lederrüstung', 'Diebeswerkzeug', '15 Goldstücke'],
      wizard: ['Kampfstab', 'Zauberbuch', 'Arkaner Fokus', 'Dolch', '10 Goldstücke'],
      cleric: ['Streitkolben', 'Schild', 'Schuppenpanzer', 'Heiliges Symbol', '10 Goldstücke'],
      ranger: ['Langbogen', 'Kurzschwert', 'Lederrüstung', '20 Pfeile', 'Rucksack mit Proviant', '10 Goldstücke'],
      bard: ['Rapier', 'Laute', 'Lederrüstung', 'Dolch', '15 Goldstücke'],
      paladin: ['Langschwert', 'Schild', 'Kettenhemd', 'Heiliges Symbol', '10 Goldstücke'],
      sorcerer: ['Dolch', 'Arkaner Fokus', 'Rucksack mit Proviant', '10 Goldstücke'],
    },
    dsa: {
      warrior: ['Schwert', 'Holzschild', 'Kettenhemd', 'Proviant', '20 Silbertaler'],
      rogue: ['Dolch', 'Wurfmesser', 'Dietriche', 'Dunkler Umhang', '15 Silbertaler'],
      mage: ['Magierstab', 'Dolch', 'Zauberbuch', 'Schreibzeug', '20 Silbertaler'],
      priest: ['Streitkolben', 'Heiltrank', 'Geweihtes Symbol', 'Verbandszeug', '15 Silbertaler'],
      hunter: ['Kurzbogen', '20 Pfeile', 'Jagdmesser', 'Lederrüstung', '10 Silbertaler'],
      merchant: ['Dolch', 'Waage', 'Geldkatze', '60 Silbertaler'],
    },
  };
  const DND_OCCUPATIONS = [
    { id: 'fighter', en: 'Fighter', de: 'Kämpfer/in', hd: 10, ac: 16, cast: null, prio: ['STR', 'CON', 'DEX', 'WIS', 'CHA', 'INT'],
      prof: ['save_str', 'save_con', 'athletics', 'perception', 'intimidation', 'attack_melee', 'attack_ranged'] },
    { id: 'rogue', en: 'Rogue', de: 'Schurke/Schurkin', hd: 8, ac: 14, cast: null, prio: ['DEX', 'INT', 'CON', 'WIS', 'CHA', 'STR'],
      prof: ['save_dex', 'save_int', 'stealth', 'sleight', 'acrobatics', 'deception', 'investigation', 'perception', 'attack_melee', 'attack_ranged'] },
    { id: 'wizard', en: 'Wizard', de: 'Magier/in', hd: 6, ac: 12, cast: 'INT', prio: ['INT', 'CON', 'DEX', 'WIS', 'CHA', 'STR'],
      prof: ['save_int', 'save_wis', 'arcana', 'history', 'investigation', 'spell_attack'] },
    { id: 'cleric', en: 'Cleric', de: 'Kleriker/in', hd: 8, ac: 18, cast: 'WIS', prio: ['WIS', 'CON', 'STR', 'CHA', 'DEX', 'INT'],
      prof: ['save_wis', 'save_cha', 'medicine', 'religion', 'insight', 'attack_melee', 'spell_attack'] },
    { id: 'ranger', en: 'Ranger', de: 'Waldläufer/in', hd: 10, ac: 14, cast: 'WIS', prio: ['DEX', 'WIS', 'CON', 'STR', 'INT', 'CHA'],
      prof: ['save_str', 'save_dex', 'survival', 'nature', 'perception', 'stealth', 'attack_melee', 'attack_ranged'] },
    { id: 'bard', en: 'Bard', de: 'Barde/Bardin', hd: 8, ac: 13, cast: 'CHA', prio: ['CHA', 'DEX', 'CON', 'WIS', 'INT', 'STR'],
      prof: ['save_dex', 'save_cha', 'performance', 'persuasion', 'deception', 'insight', 'attack_melee', 'spell_attack'] },
    { id: 'paladin', en: 'Paladin', de: 'Paladin/Paladina', hd: 10, ac: 18, cast: 'CHA', half: true, prio: ['STR', 'CHA', 'CON', 'WIS', 'DEX', 'INT'],
      prof: ['save_wis', 'save_cha', 'athletics', 'insight', 'religion', 'persuasion', 'attack_melee', 'attack_ranged', 'spell_attack'] },
    { id: 'sorcerer', en: 'Sorcerer', de: 'Zauberer/Zauberin', hd: 6, ac: 12, cast: 'CHA', prio: ['CHA', 'CON', 'DEX', 'WIS', 'INT', 'STR'],
      prof: ['save_con', 'save_cha', 'arcana', 'deception', 'persuasion', 'attack_ranged', 'spell_attack'] },
  ];

  // ================================================================ Zauber
  // D&D: Zauberplätze je Grad (SRD-Tabelle für Vollzauberer), Halbzauberer nutzen die Zeile der halben Stufe.
  const DND_SLOTS = [null,
    [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
    [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
    [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1]];
  // [id, en, de, Grad, Klassen, Beschreibung de, Beschreibung en]  (Namen aus dem SRD 5.1, Texte eigene Kurzfassungen)
  const DND_SPELLS = [
    ['fire_bolt', 'Fire Bolt', 'Feuerpfeil', 0, 'wizard sorcerer', 'Zauberangriff auf ein Ziel in Reichweite, 1W10 Feuerschaden.', 'Spell attack against one target, 1d10 fire damage.'],
    ['ray_of_frost', 'Ray of Frost', 'Froststrahl', 0, 'wizard sorcerer', 'Zauberangriff, 1W8 Kälteschaden, das Ziel wird langsamer.', 'Spell attack, 1d8 cold damage, the target slows down.'],
    ['light', 'Light', 'Licht', 0, 'wizard sorcerer cleric bard', 'Ein Gegenstand leuchtet eine Stunde lang wie eine Fackel.', 'An object sheds torchlight for an hour.'],
    ['mage_hand', 'Mage Hand', 'Magierhand', 0, 'wizard sorcerer bard', 'Eine geisterhafte Hand bewegt kleine Dinge auf Entfernung.', 'A spectral hand moves small objects at range.'],
    ['sacred_flame', 'Sacred Flame', 'Heilige Flamme', 0, 'cleric', 'Rettungswurf Geschicklichkeit des Ziels, sonst 1W8 gleißender Schaden.', 'Target makes a Dexterity save or takes 1d8 radiant damage.'],
    ['guidance', 'Guidance', 'Führung', 0, 'cleric', 'Eine verbündete Figur erhält +1W4 auf eine Probe.', 'An ally adds 1d4 to one check.'],
    ['vicious_mockery', 'Vicious Mockery', 'Gehässiger Spott', 0, 'bard', 'Verzauberte Beleidigung: Rettungswurf Weisheit, sonst 1W4 psychischer Schaden und Nachteil.', 'Enchanted insult: Wisdom save or 1d4 psychic damage and disadvantage.'],
    ['magic_missile', 'Magic Missile', 'Magisches Geschoss', 1, 'wizard sorcerer', 'Drei Geschosse treffen automatisch, je 1W4+1 Energieschaden.', 'Three darts hit automatically, 1d4+1 force damage each.'],
    ['shield', 'Shield', 'Schild', 1, 'wizard sorcerer', 'Als Reaktion: +5 auf die Rüstungsklasse bis zum nächsten Zug.', 'Reaction: +5 to AC until your next turn.'],
    ['burning_hands', 'Burning Hands', 'Brennende Hände', 1, 'wizard sorcerer', 'Flammenkegel: Rettungswurf Geschicklichkeit, sonst 3W6 Feuerschaden.', 'Cone of flame: Dexterity save or 3d6 fire damage.'],
    ['sleep', 'Sleep', 'Schlaf', 1, 'wizard sorcerer bard', 'Kreaturen mit zusammen bis zu 5W8 Trefferpunkten schlafen ein.', 'Creatures with up to 5d8 hit points in total fall asleep.'],
    ['charm_person', 'Charm Person', 'Person bezaubern', 1, 'wizard sorcerer bard', 'Rettungswurf Weisheit, sonst sieht dich das Ziel als Freund.', 'Wisdom save or the target regards you as a friend.'],
    ['detect_magic', 'Detect Magic', 'Magie entdecken', 1, 'wizard cleric bard paladin ranger', 'Du spürst Magie in deiner Nähe und ihre Schule.', 'You sense magic nearby and its school.'],
    ['cure_wounds', 'Cure Wounds', 'Wunden heilen', 1, 'cleric bard paladin ranger', 'Berührung heilt 1W8 + Zaubermodifikator Trefferpunkte.', 'A touch heals 1d8 + spellcasting modifier hit points.'],
    ['healing_word', 'Healing Word', 'Heilendes Wort', 1, 'cleric bard', 'Aus der Ferne: heilt 1W4 + Zaubermodifikator Trefferpunkte.', 'At range: heals 1d4 + spellcasting modifier hit points.'],
    ['bless', 'Bless', 'Segnen', 1, 'cleric paladin', 'Bis zu drei Verbündete erhalten +1W4 auf Angriffe und Rettungswürfe.', 'Up to three allies add 1d4 to attacks and saves.'],
    ['guiding_bolt', 'Guiding Bolt', 'Lenkendes Geschoss', 1, 'cleric', 'Zauberangriff, 4W6 gleißender Schaden, der nächste Angriff auf das Ziel hat Vorteil.', 'Spell attack, 4d6 radiant damage, next attack on the target has advantage.'],
    ['shield_of_faith', 'Shield of Faith', 'Schild des Glaubens', 1, 'cleric paladin', 'Eine Kreatur erhält +2 auf die Rüstungsklasse.', 'A creature gains +2 AC.'],
    ['divine_favor', 'Divine Favor', 'Göttliche Gunst', 1, 'paladin', 'Deine Waffenangriffe verursachen zusätzlich 1W4 gleißenden Schaden.', 'Your weapon attacks deal an extra 1d4 radiant damage.'],
    ['thunderous_smite', 'Thunderous Smite', 'Donnernder Schlag', 1, 'paladin', 'Dein nächster Treffer verursacht zusätzlich 2W6 Schallschaden und stößt das Ziel zurück.', 'Your next hit deals an extra 2d6 thunder damage and pushes the target.'],
    ['hunters_mark', "Hunter's Mark", 'Mal des Jägers', 1, 'ranger', 'Markiertes Ziel: deine Treffer verursachen +1W6 Schaden, du findest es leichter.', 'Marked target: your hits deal +1d6 damage and you track it more easily.'],
    ['fog_cloud', 'Fog Cloud', 'Nebelwolke', 1, 'wizard sorcerer ranger', 'Dichter Nebel füllt eine Kugel und versperrt die Sicht.', 'Thick fog fills a sphere and blocks vision.'],
    ['misty_step', 'Misty Step', 'Nebelschritt', 2, 'wizard sorcerer', 'Du teleportierst dich bis zu 9 m weit an einen sichtbaren Ort.', 'You teleport up to 30 feet to a place you can see.'],
    ['scorching_ray', 'Scorching Ray', 'Sengender Strahl', 2, 'wizard sorcerer', 'Drei Feuerstrahlen, je ein Zauberangriff mit 2W6 Feuerschaden.', 'Three rays of fire, each a spell attack for 2d6 fire damage.'],
    ['hold_person', 'Hold Person', 'Person festhalten', 2, 'wizard sorcerer cleric bard', 'Rettungswurf Weisheit, sonst ist ein Humanoider gelähmt.', 'Wisdom save or a humanoid is paralysed.'],
    ['invisibility', 'Invisibility', 'Unsichtbarkeit', 2, 'wizard sorcerer bard', 'Eine Kreatur wird unsichtbar, bis sie angreift oder zaubert.', 'A creature turns invisible until it attacks or casts a spell.'],
    ['spiritual_weapon', 'Spiritual Weapon', 'Spirituelle Waffe', 2, 'cleric', 'Eine schwebende Waffe greift für dich an, 1W8 + Zaubermodifikator.', 'A floating weapon attacks for you, 1d8 + modifier.'],
    ['lesser_restoration', 'Lesser Restoration', 'Schwache Genesung', 2, 'cleric bard paladin ranger', 'Beendet eine Krankheit oder einen Zustand wie Vergiftung oder Blindheit.', 'Ends a disease or a condition like poisoned or blinded.'],
    ['pass_without_trace', 'Pass without Trace', 'Spurloses Gehen', 2, 'ranger cleric', 'Die Gruppe bewegt sich fast unbemerkt und hinterlässt keine Spuren.', 'The group moves almost unseen and leaves no tracks.'],
    ['fireball', 'Fireball', 'Feuerball', 3, 'wizard sorcerer', 'Explosion: Rettungswurf Geschicklichkeit, sonst 8W6 Feuerschaden.', 'Explosion: Dexterity save or 8d6 fire damage.'],
    ['lightning_bolt', 'Lightning Bolt', 'Blitz', 3, 'wizard sorcerer', 'Blitzlinie: Rettungswurf Geschicklichkeit, sonst 8W6 Blitzschaden.', 'Line of lightning: Dexterity save or 8d6 lightning damage.'],
    ['counterspell', 'Counterspell', 'Gegenzauber', 3, 'wizard sorcerer', 'Als Reaktion unterbrichst du einen Zauber.', 'Reaction: you interrupt a spell being cast.'],
    ['hypnotic_pattern', 'Hypnotic Pattern', 'Hypnotisches Muster', 3, 'wizard sorcerer bard', 'Rettungswurf Weisheit, sonst sind Kreaturen gebannt.', 'Wisdom save or creatures are entranced.'],
    ['spirit_guardians', 'Spirit Guardians', 'Geisterwächter', 3, 'cleric', 'Geister umkreisen dich und schaden Feinden in der Nähe, 3W8.', 'Spirits circle you and harm nearby foes, 3d8.'],
    ['revivify', 'Revivify', 'Wiederbeleben', 3, 'cleric paladin ranger', 'Holt eine vor höchstens einer Minute gestorbene Kreatur zurück.', 'Returns a creature that died within the last minute.'],
  ];
  // DSA: eigene Zauber (AsP) und Liturgien (KaP) mit Kosten; gewirkt wird mit einer Probe auf Zaubern bzw. Liturgie
  // [id, en, de, Kosten, Art (asp|kap), Beschreibung de, Beschreibung en]
  const DSA_SPELLS = [
    ['flamebeam', 'Flame Beam', 'Flammenstrahl', 8, 'asp', 'Ein Feuerstrahl trifft ein Ziel: 2W6 + QS Schaden.', 'A beam of fire hits one target: 2d6 + QL damage.'],
    ['lightorb', 'Light Orb', 'Lichtkugel', 2, 'asp', 'Eine schwebende Kugel leuchtet eine Stunde lang.', 'A floating orb gives light for an hour.'],
    ['stiffen', 'Stiffen', 'Starre', 8, 'asp', 'Ein Ziel erstarrt für QS Kampfrunden, wenn es nicht widersteht.', 'A target freezes for QL rounds unless it resists.'],
    ['stoneskin', 'Stone Skin', 'Steinhaut', 6, 'asp', 'Deine Haut wird hart wie Stein: +2 Rüstung für eine Szene.', 'Your skin hardens: +2 armour for a scene.'],
    ['woundbalm', 'Wound Balm', 'Wundbalsam', 6, 'asp', 'Heilt eine Berührte Person um 1W6 + 2×QS LeP.', 'Heals a touched person by 1d6 + 2×QL LP.'],
    ['sensemagic', 'Sense Magic', 'Magie spüren', 4, 'asp', 'Du spürst Zauber und magische Gegenstände in der Nähe.', 'You sense spells and magic items nearby.'],
    ['mindglance', 'Mind Glance', 'Gedankenblick', 8, 'asp', 'Du erhaschst oberflächliche Gedanken eines Gegenübers.', 'You catch surface thoughts of someone nearby.'],
    ['levitate', 'Levitate', 'Schweben', 6, 'asp', 'Du schwebst langsam auf und ab, bis zu QS × 3 Schritt.', 'You float up or down slowly, up to QL × 3 paces.'],
    ['minorblessing', 'Minor Blessing', 'Kleiner Segen', 1, 'kap', 'Ein kleines Wunder: Licht, Trost oder ein reines Getränk.', 'A small miracle: light, comfort or a clean drink.'],
    ['healblessing', 'Healing Blessing', 'Heilsegen', 4, 'kap', 'Heilt eine Person um 1W6 + 2×QS LeP.', 'Heals a person by 1d6 + 2×QL LP.'],
    ['wardblessing', 'Warding Blessing', 'Schutzsegen', 4, 'kap', 'Ein Kreis hält Untote und Dämonen eine Weile fern.', 'A circle keeps undead and demons away for a while.'],
    ['banray', 'Banishing Ray', 'Bannstrahl', 8, 'kap', 'Göttliches Licht verletzt ein unheiliges Wesen: 3W6 + QS.', 'Divine light harms an unholy being: 3d6 + QL.'],
    ['truthsight', 'Truth Sight', 'Wahrheitsblick', 4, 'kap', 'Du erkennst, ob dein Gegenüber lügt.', 'You see whether someone lies to you.'],
    ['divinecourage', 'Divine Courage', 'Göttlicher Mut', 2, 'kap', 'Verbündete fassen Mut: Furcht endet, +1 auf die nächste Probe.', 'Allies take heart: fear ends, +1 to the next check.'],
  ];

  /** Kann die Figur zaubern? D&D: Zauberklasse, DSA: AsP oder KaP */
  function isCaster(ch) {
    if (!ch) return false;
    if (ch.system === 'dsa') return !!ch.ap || !!(ch.extraSpells && ch.extraSpells.length);
    if (ch.system === 'dnd') { const occ = occOf(ch); return !!(occ && occ.cast) || !!(ch.extraSpells && ch.extraSpells.length); }
    return false;
  }
  /** Maximale Zauberplätze je Grad (Index 1–9) */
  function slotMax(ch) {
    const occ = occOf(ch); if (!occ || !occ.cast) return [];
    const lvl = Math.max(1, Math.min(20, ch.level || 1));
    const row = DND_SLOTS[occ.half ? Math.max(1, Math.ceil(lvl / 2)) : lvl] || [];
    return [0].concat(row);
  }
  function slotState(ch) {
    const max = slotMax(ch);
    ch.slotsUsed = Array.isArray(ch.slotsUsed) ? ch.slotsUsed : [];
    return max.map((m, i) => ({ level: i, max: m, used: Math.min(m, ch.slotsUsed[i] || 0), left: Math.max(0, m - (ch.slotsUsed[i] || 0)) })).filter(x => x.level > 0 && x.max > 0);
  }
  function spellName(sp, lang) { return typeof sp.name === 'string' ? sp.name : (sp.name[lang === 'en' ? 'en' : 'de'] || sp.name.de); }
  /** Alle Zauber, die die Figur gerade kennt */
  function spellsOf(ch, lang) {
    if (!isCaster(ch)) return [];
    const de = lang !== 'en';
    const out = [];
    const occ = occOf(ch);
    if (ch.system === 'dnd') {
      const maxLvl = slotMax(ch).length - 1;
      if (occ && !occ.custom) for (const [id, en, dn, lvl, cls, dd, ed] of DND_SPELLS) if (cls.split(' ').includes(occ.id) && lvl <= maxLvl && !(occ.half && lvl === 0)) out.push({ id, name: { de: dn, en }, level: lvl, desc: de ? dd : ed });
    } else if (ch.ap && occ && !occ.custom) {
      for (const [id, en, dn, cost, kind, dd, ed] of DSA_SPELLS) if (kind === ch.ap.kind) out.push({ id, name: { de: dn, en }, cost, kind, desc: de ? dd : ed });
    }
    for (const x of ch.extraSpells || []) if (!out.some(o => norm(spellName(o, lang)) === norm(x.name))) out.push(Object.assign({ extra: true }, x, ch.system === 'dsa' ? { kind: x.kind || (ch.ap ? ch.ap.kind : 'asp') } : {}));
    return out.sort((a, b) => (a.level ?? a.cost ?? 0) - (b.level ?? b.cost ?? 0));
  }
  /** Einen Zauber neu lernen (von der KI oder einer eigenen Klasse) */
  function learnSpell(ch, raw) {
    const name = String((raw && (raw.name || raw.spell)) || '').replace(/[<>]/g, '').trim().slice(0, 50);
    if (!name) return null;
    ch.extraSpells = ch.extraSpells || [];
    if (spellsOf(ch, 'de').concat(spellsOf(ch, 'en')).some(o => norm(spellName(o, 'de')) === norm(name) || norm(spellName(o, 'en')) === norm(name))) return null;
    const sp = { id: 'x' + Math.random().toString(36).slice(2, 8), name, desc: String(raw.description || raw.desc || '').slice(0, 240) };
    if (ch.system === 'dsa') { sp.cost = Math.max(1, Math.min(32, parseInt(raw.cost, 10) || 4)); sp.kind = /kap|karma|lit/i.test(String(raw.kind || '')) ? 'kap' : (ch.ap ? ch.ap.kind : 'asp'); }
    else sp.level = Math.max(0, Math.min(9, parseInt(raw.level, 10) || 0));
    ch.extraSpells.push(sp);
    if (ch.system === 'dsa' && !ch.ap) ch.ap = { kind: sp.kind, cur: 10, max: 10, base: 10 };
    return sp;
  }
  /** Zauber wirken: Kosten bezahlen. Rückgabe { ok, paid, slot, error } */
  function castSpell(ch, spellId, lang) {
    const sp = spellsOf(ch, lang).find(x => x.id === spellId);
    if (!sp) return { ok: false, error: 'unknown' };
    if (ch.system === 'dsa') {
      if (!ch.ap || ch.ap.cur < sp.cost) return { ok: false, error: 'no_points', spell: sp };
      ch.ap.cur -= sp.cost;
      return { ok: true, spell: sp, paid: sp.cost, left: ch.ap.cur };
    }
    if (!sp.level) return { ok: true, spell: sp, slot: 0 };
    if (sp.extra && !slotMax(ch).length) {
      // Nicht-Zauberer mit gelerntem Zauber: einmal pro Rast
      ch.spellUses = ch.spellUses || {};
      if (ch.spellUses[sp.id]) return { ok: false, error: 'no_slot', spell: sp };
      ch.spellUses[sp.id] = 1;
      return { ok: true, spell: sp, slot: 0, once: true };
    }
    const st = slotState(ch).find(x => x.level >= sp.level && x.left > 0);
    if (!st) return { ok: false, error: 'no_slot', spell: sp };
    ch.slotsUsed[st.level] = (ch.slotsUsed[st.level] || 0) + 1;
    return { ok: true, spell: sp, slot: st.level, left: st.left - 1 };
  }
  /** Lange Rast: D&D alle Zauberplätze, DSA 1W6 + 2 AsP/KaP */
  function restSpells(ch) {
    if (ch.system === 'dnd') { ch.slotsUsed = []; ch.spellUses = {}; return { slots: true }; }
    if (ch.system === 'dsa' && ch.ap) { const g = Dice.die(6) + 2; const before = ch.ap.cur; ch.ap.cur = Math.min(ch.ap.max, ch.ap.cur + g); return { ap: ch.ap.cur - before }; }
    return {};
  }
  function spellSummary(ch, lang) {
    const de = lang !== 'en';
    const list = spellsOf(ch, lang); if (!list.length) return '';
    if (ch.system === 'dsa') return `${de ? 'Zauber/Liturgien' : 'Spells/liturgies'}: ` + list.map(x => `${spellName(x, lang)} (${x.cost} ${x.kind === 'kap' ? 'KaP' : 'AsP'})`).join(', ');
    const slots = slotState(ch).map(x => `${de ? 'Grad' : 'L'}${x.level} ${x.left}/${x.max}`).join(', ');
    return `${de ? 'Zauber' : 'Spells'}: ` + list.map(x => `${spellName(x, lang)} (${x.level ? (de ? 'Grad ' : 'L') + x.level : (de ? 'Zaubertrick' : 'cantrip')})`).join(', ') + (slots ? `\n${de ? 'Freie Zauberplätze' : 'Spell slots left'}: ${slots}` : '');
  }

  const DSA_MODS = { veryeasy: 3, easy: 1, regular: 0, hard: -2, veryhard: -4 };
  const DND_DC = { veryeasy: 5, easy: 10, regular: 15, hard: 20, veryhard: 25 };

  function abilityMod(v) { return Math.floor(((v | 0) - 10) / 2); }
  function profBonus(level) { return 2 + Math.floor(((level || 1) - 1) / 4); }
  function signed(n) { return (n >= 0 ? '+' : '−') + Math.abs(n); }
  /** Nicht-Prozent-Systeme (eigene Würfelmechanik): DSA, D&D, Neo-Noir */
  function isFantasy(sysId) { return sysId === 'dsa' || sysId === 'dnd' || sysId === 'br' || sysId === 'cp'; }

  // ---------------------------------------------------------------- D&D: Monster, Herausforderungsgrad, Begegnungen (DM-Grundregeln)
  // [id, en, de, Herausforderungsgrad, RK, TP, Angriffsbonus, Schaden, Angriffe pro Zug, Fernkampf]
  const DND_MONSTERS = [
    ['adult_red_dragon', 'Adult Red Dragon', 'Ausgewachsener roter Drache', '17', 19, 256, 14, '2d10+8', 3],
    ['air_elemental', 'Air Elemental', 'Luftelementar', '5', 15, 90, 8, '2d8+5', 2], ['allosaurus', 'Allosaurus', 'Allosaurus', '2', 13, 51, 6, '2d10+4', 1],
    ['animated_armor', 'Animated Armor', 'Belebte Rüstung', '1', 18, 33, 4, '1d6+2', 2], ['ankylosaurus', 'Ankylosaurus', 'Ankylosaurus', '3', 15, 68, 7, '4d6+4', 1],
    ['ape', 'Ape', 'Affe', '1/2', 12, 19, 5, '1d6+3', 2], ['awakened_shrub', 'Awakened Shrub', 'Erweckter Strauch', '0', 9, 10, 1, '1d4-1', 1],
    ['awakened_tree', 'Awakened Tree', 'Erweckter Baum', '2', 13, 59, 6, '3d6+4', 1], ['axe_beak', 'Axe Beak', 'Axtschnabel', '1/4', 11, 19, 4, '1d8+2', 1],
    ['baboon', 'Baboon', 'Pavian', '0', 12, 3, 1, '1d4-1', 1], ['badger', 'Badger', 'Dachs', '0', 10, 3, 2, '1', 1], ['banshee', 'Banshee', 'Banshee', '4', 12, 58, 4, '3d6+2', 1],
    ['bat', 'Bat', 'Fledermaus', '0', 12, 1, 0, '1', 1], ['basilisk', 'Basilisk', 'Basilisk', '3', 15, 52, 5, '2d6+3', 1],
    ['black_bear', 'Black Bear', 'Schwarzbär', '1/2', 11, 19, 3, '1d6+2', 2], ['blink_dog', 'Blink Dog', 'Blinkhund', '1/4', 13, 22, 3, '1d6+1', 1],
    ['blood_hawk', 'Blood Hawk', 'Blutfalke', '1/8', 12, 7, 4, '1d4+2', 1], ['boar', 'Boar', 'Keiler', '1/4', 11, 11, 3, '1d6+1', 1],
    ['brown_bear', 'Brown Bear', 'Braunbär', '1', 11, 34, 5, '1d8+4', 2], ['bugbear', 'Bugbear', 'Grottenschrat', '1', 16, 27, 4, '2d8+2', 1],
    ['camel', 'Camel', 'Kamel', '1/8', 9, 15, 5, '1d4', 1], ['cat', 'Cat', 'Katze', '0', 12, 2, 0, '1', 1], ['centaur', 'Centaur', 'Zentaur', '2', 12, 45, 6, '1d10+4', 2],
    ['chimera', 'Chimera', 'Chimäre', '6', 14, 114, 7, '2d6+4', 3], ['cockatrice', 'Cockatrice', 'Kokatrix', '1/2', 11, 27, 3, '1d4+1', 1],
    ['constrictor_snake', 'Constrictor Snake', 'Würgeschlange', '1/4', 12, 13, 4, '1d6+2', 1], ['crab', 'Crab', 'Krabbe', '0', 11, 2, 0, '1', 1],
    ['crocodile', 'Crocodile', 'Krokodil', '1/2', 12, 19, 4, '1d10+2', 1], ['cyclops', 'Cyclops', 'Zyklop', '6', 14, 138, 9, '3d8+6', 2],
    ['death_dog', 'Death Dog', 'Todeshund', '1', 12, 39, 4, '1d6+2', 2], ['deer', 'Deer', 'Hirsch', '0', 13, 4, 2, '1d4', 1],
    ['dire_wolf', 'Dire Wolf', 'Schreckenswolf', '1', 14, 37, 5, '2d6+3', 1], ['doppelganger', 'Doppelganger', 'Doppelgänger', '3', 14, 52, 6, '1d6+4', 2],
    ['draft_horse', 'Draft Horse', 'Zugpferd', '1/4', 10, 19, 6, '2d4+4', 1], ['eagle', 'Eagle', 'Adler', '0', 12, 3, 4, '1d4+2', 1],
    ['earth_elemental', 'Earth Elemental', 'Erdelementar', '5', 17, 126, 8, '2d8+5', 2], ['elephant', 'Elephant', 'Elefant', '4', 12, 76, 8, '3d8+5', 1],
    ['elk', 'Elk', 'Elch', '1/4', 10, 13, 5, '1d6+3', 1], ['fire_elemental', 'Fire Elemental', 'Feuerelementar', '5', 13, 102, 6, '2d6+3', 2],
    ['fire_giant', 'Fire Giant', 'Feuerriese', '9', 18, 162, 11, '6d6+7', 2], ['flameskull', 'Flameskull', 'Flammenschädel', '4', 13, 40, 5, '3d6', 2, 1],
    ['flesh_golem', 'Flesh Golem', 'Fleischgolem', '5', 9, 93, 7, '2d8+4', 2], ['flying_snake', 'Flying Snake', 'Fliegende Schlange', '1/8', 14, 5, 6, '1', 1],
    ['flying_sword', 'Flying Sword', 'Fliegendes Schwert', '1/4', 17, 17, 3, '1d8+1', 1], ['frog', 'Frog', 'Frosch', '0', 11, 1, 0, '', 1],
    ['frost_giant', 'Frost Giant', 'Frostriese', '8', 15, 138, 9, '3d12+6', 2], ['gargoyle', 'Gargoyle', 'Gargyl', '2', 15, 52, 4, '1d6+2', 2],
    ['ghost', 'Ghost', 'Geist', '4', 11, 45, 5, '4d6+3', 1], ['ghoul', 'Ghoul', 'Ghul', '1', 12, 22, 2, '2d6+2', 1],
    ['giant_ape', 'Giant Ape', 'Riesenaffe', '7', 12, 157, 9, '3d10+6', 2], ['giant_badger', 'Giant Badger', 'Riesendachs', '1/4', 10, 13, 3, '1d6+1', 2],
    ['giant_bat', 'Giant Bat', 'Riesenfledermaus', '1/4', 13, 22, 4, '1d6+2', 1], ['giant_boar', 'Giant Boar', 'Riesenkeiler', '2', 12, 42, 5, '2d6+3', 1],
    ['giant_centipede', 'Giant Centipede', 'Riesenhundertfüßer', '1/4', 13, 4, 4, '1d4+2', 1],
    ['giant_constrictor_snake', 'Giant Constrictor Snake', 'Riesenwürgeschlange', '2', 12, 60, 6, '2d6+4', 1],
    ['giant_crab', 'Giant Crab', 'Riesenkrabbe', '1/8', 15, 13, 3, '1d6+1', 1], ['giant_crocodile', 'Giant Crocodile', 'Riesenkrokodil', '5', 14, 85, 8, '3d10+5', 2],
    ['giant_eagle', 'Giant Eagle', 'Riesenadler', '1', 13, 26, 5, '1d6+3', 2], ['giant_elk', 'Giant Elk', 'Riesenelch', '2', 14, 42, 6, '2d6+4', 1],
    ['giant_fire_beetle', 'Giant Fire Beetle', 'Riesenfeuerkäfer', '0', 13, 4, 1, '1d6-1', 1], ['giant_frog', 'Giant Frog', 'Riesenfrosch', '1/4', 11, 18, 3, '1d6+1', 1],
    ['giant_goat', 'Giant Goat', 'Riesenziege', '1/2', 11, 19, 5, '2d4+3', 1], ['giant_hyena', 'Giant Hyena', 'Riesenhyäne', '1', 12, 45, 5, '2d6+3', 1],
    ['giant_lizard', 'Giant Lizard', 'Riesenechse', '1/4', 12, 19, 4, '1d8+2', 1], ['giant_octopus', 'Giant Octopus', 'Riesenkrake', '1', 11, 52, 5, '2d6+3', 1],
    ['giant_owl', 'Giant Owl', 'Rieseneule', '1/4', 12, 19, 3, '2d6+1', 1], ['giant_poisonous_snake', 'Giant Poisonous Snake', 'Riesengiftschlange', '1/4', 14, 11, 6, '1d4+4', 1],
    ['giant_rat', 'Giant Rat', 'Riesenratte', '1/8', 12, 7, 4, '1d4+2', 1], ['giant_scorpion', 'Giant Scorpion', 'Riesenskorpion', '3', 15, 52, 4, '1d8+2', 3],
    ['giant_sea_horse', 'Giant Sea Horse', 'Riesenseepferdchen', '1/2', 13, 16, 3, '1d6+1', 1], ['giant_shark', 'Giant Shark', 'Riesenhai', '5', 13, 126, 9, '3d10+6', 1],
    ['giant_spider', 'Giant Spider', 'Riesenspinne', '1', 14, 26, 5, '1d8+3', 1], ['giant_toad', 'Giant Toad', 'Riesenkröte', '1', 11, 39, 4, '1d10+2', 1],
    ['giant_vulture', 'Giant Vulture', 'Riesengeier', '1', 10, 22, 4, '2d4+2', 2], ['giant_wasp', 'Giant Wasp', 'Riesenwespe', '1/2', 12, 13, 4, '1d6+2', 1],
    ['giant_weasel', 'Giant Weasel', 'Riesenwiesel', '1/8', 13, 9, 5, '1d4+3', 1], ['giant_wolf_spider', 'Giant Wolf Spider', 'Riesenwolfsspinne', '1/4', 13, 11, 3, '1d6+1', 1],
    ['gnoll', 'Gnoll', 'Gnoll', '1/2', 15, 22, 4, '1d4+2', 1], ['goat', 'Goat', 'Ziege', '0', 10, 4, 3, '1d4+1', 1], ['goblin', 'Goblin', 'Goblin', '1/4', 15, 7, 4, '1d6+2', 1],
    ['grick', 'Grick', 'Grick', '2', 14, 27, 4, '2d6+2', 1], ['griffon', 'Griffon', 'Greif', '2', 12, 59, 6, '1d8+4', 2], ['harpy', 'Harpy', 'Harpyie', '1', 11, 38, 3, '2d4+1', 2],
    ['hawk', 'Hawk', 'Falke', '0', 13, 1, 5, '1', 1], ['hell_hound', 'Hell Hound', 'Höllenhund', '3', 15, 45, 5, '1d8+3', 1],
    ['hill_giant', 'Hill Giant', 'Hügelriese', '5', 13, 105, 8, '3d8+5', 2], ['hippogriff', 'Hippogriff', 'Hippogreif', '1', 11, 19, 5, '1d10+3', 2],
    ['hobgoblin', 'Hobgoblin', 'Hobgoblin', '1/2', 18, 11, 3, '1d8+1', 1], ['hunter_shark', 'Hunter Shark', 'Jagdhai', '2', 12, 45, 6, '2d8+4', 1],
    ['hydra', 'Hydra', 'Hydra', '8', 15, 172, 8, '1d10+5', 5], ['hyena', 'Hyena', 'Hyäne', '0', 11, 5, 2, '1d6', 1], ['jackal', 'Jackal', 'Schakal', '0', 12, 3, 1, '1d4-1', 1],
    ['killer_whale', 'Killer Whale', 'Schwertwal', '3', 12, 90, 6, '5d6+4', 1], ['kobold', 'Kobold', 'Kobold', '1/8', 12, 5, 4, '1d4+2', 1],
    ['lion', 'Lion', 'Löwe', '1', 12, 26, 5, '1d8+3', 1], ['lizard', 'Lizard', 'Eidechse', '0', 10, 2, 0, '1', 1],
    ['lizardfolk', 'Lizardfolk', 'Echsenmensch', '1/2', 15, 22, 4, '1d6+2', 2], ['mammoth', 'Mammoth', 'Mammut', '6', 13, 126, 10, '4d8+7', 1],
    ['manticore', 'Manticore', 'Mantikor', '3', 14, 68, 5, '1d8+3', 3], ['mastiff', 'Mastiff', 'Dogge', '1/8', 12, 5, 3, '1d6+1', 1],
    ['medusa', 'Medusa', 'Medusa', '6', 15, 127, 5, '1d4+2', 3], ['merfolk', 'Merfolk', 'Meervolk', '1/8', 11, 11, 2, '1d6', 1, 1],
    ['minotaur', 'Minotaur', 'Minotaurus', '3', 14, 76, 6, '2d12+4', 1], ['mule', 'Mule', 'Maultier', '1/8', 10, 11, 2, '1d4+2', 1],
    ['mummy', 'Mummy', 'Mumie', '3', 11, 58, 5, '2d6+3', 1], ['nothic', 'Nothic', 'Nothic', '2', 15, 45, 4, '1d6+3', 2],
    ['ochre_jelly', 'Ochre Jelly', 'Ockergallerte', '2', 8, 45, 4, '2d6+2', 1], ['octopus', 'Octopus', 'Krake', '0', 12, 3, 4, '1', 1],
    ['ogre', 'Ogre', 'Oger', '2', 11, 59, 6, '2d8+4', 1], ['orc', 'Orc', 'Ork', '1/2', 13, 15, 5, '1d12+3', 1], ['owl', 'Owl', 'Eule', '0', 11, 1, 3, '1', 1],
    ['owlbear', 'Owlbear', 'Eulenbär', '3', 13, 59, 7, '1d10+5', 2], ['panther', 'Panther', 'Panther', '1/4', 12, 13, 4, '1d6+2', 1],
    ['pegasus', 'Pegasus', 'Pegasus', '2', 12, 59, 6, '2d6+4', 1], ['phase_spider', 'Phase Spider', 'Phasenspinne', '3', 13, 32, 4, '1d10+2', 1],
    ['plesiosaurus', 'Plesiosaurus', 'Plesiosaurus', '2', 13, 68, 6, '3d6+4', 1], ['poisonous_snake', 'Poisonous Snake', 'Giftschlange', '1/8', 13, 2, 5, '1', 1],
    ['polar_bear', 'Polar Bear', 'Eisbär', '2', 12, 42, 7, '1d8+5', 2], ['pony', 'Pony', 'Pony', '1/8', 10, 11, 4, '2d4+2', 1],
    ['pteranodon', 'Pteranodon', 'Pteranodon', '1/4', 13, 13, 3, '2d4+1', 1], ['quipper', 'Quipper', 'Quipper', '0', 13, 1, 5, '1', 1],
    ['rat', 'Rat', 'Ratte', '0', 10, 1, 0, '1', 1], ['raven', 'Raven', 'Rabe', '0', 12, 1, 4, '1', 1], ['reef_shark', 'Reef Shark', 'Riffhai', '1/2', 12, 22, 4, '1d8+2', 1],
    ['rhinoceros', 'Rhinoceros', 'Nashorn', '2', 11, 45, 7, '2d8+5', 1], ['riding_horse', 'Riding Horse', 'Reitpferd', '1/4', 10, 13, 2, '2d4+3', 1],
    ['saber_toothed_tiger', 'Saber-Toothed Tiger', 'Säbelzahntiger', '2', 12, 52, 6, '1d10+5', 1], ['satyr', 'Satyr', 'Satyr', '1/2', 14, 31, 3, '2d4+1', 1],
    ['scorpion', 'Scorpion', 'Skorpion', '0', 11, 1, 2, '1', 1], ['sea_horse', 'Sea Horse', 'Seepferdchen', '0', 11, 1, 0, '', 1],
    ['skeleton', 'Skeleton', 'Skelett', '1/4', 13, 13, 4, '1d6+2', 1], ['spectator', 'Spectator', 'Spectator', '3', 14, 39, 1, '1d6-1', 1],
    ['spider', 'Spider', 'Spinne', '0', 12, 1, 4, '1', 1], ['stirge', 'Stirge', 'Stirge', '1/8', 14, 2, 5, '1d4+3', 1],
    ['stone_golem', 'Stone Golem', 'Steingolem', '10', 17, 178, 10, '3d8+6', 2], ['tiger', 'Tiger', 'Tiger', '1', 12, 37, 5, '1d10+3', 1],
    ['triceratops', 'Triceratops', 'Triceratops', '5', 13, 95, 9, '4d8+6', 1], ['troll', 'Troll', 'Troll', '5', 15, 84, 7, '1d6+4', 3],
    ['twig_blight', 'Twig Blight', 'Zweigplage', '1/8', 13, 4, 3, '1d4+1', 1], ['tyrannosaurus_rex', 'Tyrannosaurus Rex', 'Tyrannosaurus Rex', '8', 13, 136, 10, '4d12+7', 2],
    ['vulture', 'Vulture', 'Geier', '0', 10, 5, 2, '1d4', 1], ['warhorse', 'Warhorse', 'Schlachtross', '1/2', 11, 19, 4, '2d6+4', 1],
    ['water_elemental', 'Water Elemental', 'Wasserelementar', '5', 14, 114, 7, '2d8+4', 2], ['weasel', 'Weasel', 'Wiesel', '0', 13, 1, 5, '1', 1],
    ['werewolf', 'Werewolf', 'Werwolf', '3', 11, 58, 4, '2d4+2', 1], ['wight', 'Wight', 'Grabunhold', '3', 14, 45, 4, '1d6+2', 2],
    ['winter_wolf', 'Winter Wolf', 'Winterwolf', '3', 13, 75, 6, '2d6+4', 1], ['wolf', 'Wolf', 'Wolf', '1/4', 13, 11, 4, '2d4+2', 1],
    ['worg', 'Worg', 'Worg', '1/2', 13, 26, 5, '2d6+3', 1], ['wyvern', 'Wyvern', 'Lindwurm', '6', 13, 110, 7, '2d6+4', 2], ['yeti', 'Yeti', 'Yeti', '3', 12, 51, 6, '1d6+4', 2],
    ['young_green_dragon', 'Young Green Dragon', 'Junger grüner Drache', '8', 18, 136, 7, '2d10+4', 3], ['zombie', 'Zombie', 'Zombie', '1/4', 8, 22, 3, '1d6+1', 1],
    ['acolyte', 'Acolyte', 'Akolyth', '1/4', 10, 9, 2, '1d4', 1], ['bandit', 'Bandit', 'Bandit', '1/8', 12, 11, 3, '1d6+1', 1],
    ['berserker', 'Berserker', 'Berserker', '2', 13, 67, 5, '1d12+3', 1], ['commoner', 'Commoner', 'Gemeiner Bürger', '0', 10, 4, 2, '1d4', 1],
    ['cultist', 'Cultist', 'Kultist', '1/8', 12, 9, 3, '1d6+1', 1], ['guard', 'Guard', 'Wache', '1/8', 16, 11, 3, '1d6+1', 1, 1],
    ['knight', 'Knight', 'Ritter', '3', 18, 52, 5, '2d6+3', 2], ['mage', 'Mage', 'Magier', '6', 12, 40, 5, '1d4+2', 1, 1], ['priest', 'Priest', 'Priester', '2', 13, 27, 2, '1d6', 1],
    ['thug', 'Thug', 'Schläger', '1/2', 11, 32, 4, '1d6+2', 2],
  ];
  const DND_CR_XP = { '0': 10, '1/8': 25, '1/4': 50, '1/2': 100, 1: 200, 2: 450, 3: 700, 4: 1100, 5: 1800, 6: 2300, 7: 2900, 8: 3900, 9: 5000, 10: 5900, 11: 7200, 12: 8400, 13: 10000, 14: 11500, 15: 13000, 16: 15000, 17: 18000, 18: 20000, 19: 22000, 20: 25000, 21: 33000, 22: 41000, 23: 50000, 24: 62000, 25: 75000, 26: 90000, 27: 105000, 28: 120000, 29: 135000, 30: 155000 };
  // EP-Schwellen je Charakterstufe: [leicht, mittel, schwer, tödlich]
  const DND_THRESH = [null, [25, 50, 75, 100], [50, 100, 150, 200], [75, 150, 225, 400], [125, 250, 375, 500], [250, 500, 750, 1100], [300, 600, 900, 1400], [350, 750, 1100, 1700], [450, 900, 1400, 2100], [550, 1100, 1600, 2400], [600, 1200, 1900, 2800],
    [800, 1600, 2400, 3600], [1000, 2000, 3000, 4500], [1100, 2200, 3400, 5100], [1250, 2500, 3800, 5700], [1400, 2800, 4300, 6400], [1600, 3200, 4800, 7200], [2000, 3900, 5900, 8800], [2100, 4200, 6300, 9500], [2400, 4900, 7300, 10900], [2800, 5700, 8500, 12700]];
  const DND_MULT = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5];
  // Erfahrungspunkte für Stufe 1–20
  const DND_LEVEL_XP = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000];
  const DND_DIFFS = ['trivial', 'easy', 'medium', 'hard', 'deadly'];
  function crXp(cr) { const k = String(cr).trim(); return DND_CR_XP[k] !== undefined ? DND_CR_XP[k] : DND_CR_XP[parseInt(k, 10)] || 0; }
  function dndMonster(name) {
    const n = norm(String(name || '').replace(/\s*\d+$/, ''));
    if (!n) return null;
    const key = m => [norm(m[0]), norm(m[1]), norm(m[2])];
    let m = DND_MONSTERS.find(x => key(x).includes(n));
    if (!m) m = DND_MONSTERS.filter(x => key(x).some(k => k.length > 3 && (n.includes(k) || k.includes(n)))).sort((a, b) => norm(b[2]).length - norm(a[2]).length)[0];
    if (!m) return null;
    return { id: m[0], en: m[1], de: m[2], cr: m[3], ac: m[4], hp: m[5], atk: m[6], dmg: m[7], multi: m[8], ranged: !!m[9], xp: crXp(m[3]) };
  }
  function dndXpLevel(xp) { let l = 1; while (l < 20 && xp >= DND_LEVEL_XP[l]) l++; return l; }
  /** Begegnung bauen: Monster mit Werten, EP-Summe, Multiplikator nach Anzahl (Gruppengröße berücksichtigt), Schwierigkeit für die Gruppe */
  function dndEncounter(party, list, lang) {
    const de = lang !== 'en'; const foes = [];
    for (const e of (Array.isArray(list) ? list : []).slice(0, 12)) {
      const base = dndMonster(e.name || e.monster || e.id) || {};
      const count = Math.max(1, Math.min(20, e.count | 0 || 1));
      const cr = e.cr !== undefined ? String(e.cr) : base.cr || '1/4';
      const nm = base.id ? base[de ? 'de' : 'en'] : String(e.name || '?').slice(0, 40);
      for (let i = 0; i < count; i++) {
        const hp = e.hp | 0 || base.hp || 10;
        foes.push({ name: count > 1 ? `${nm} ${i + 1}` : nm, monster: base.id || null, cr, xp: crXp(cr), ac: e.ac | 0 || base.ac || 12, hp, max: hp, atk: e.bonus !== undefined ? e.bonus | 0 : base.atk !== undefined ? base.atk : 3, dmg: e.damage || base.dmg || '1d6', multi: base.multi || 1, ranged: !!base.ranged });
      }
    }
    const total = foes.reduce((a, f) => a + f.xp, 0);
    const n = foes.length; let idx = n <= 1 ? 1 : n === 2 ? 2 : n <= 6 ? 3 : n <= 10 ? 4 : n <= 14 ? 5 : 6;
    const size = (party || []).length || 1;
    if (size < 3) idx += 1; else if (size >= 6) idx -= 1;
    const mult = DND_MULT[Math.max(0, Math.min(DND_MULT.length - 1, idx))];
    const thresholds = [0, 0, 0, 0];
    for (const ch of party || []) { const t = DND_THRESH[Math.max(1, Math.min(20, ch.level || 1))]; t.forEach((v, i) => (thresholds[i] += v)); }
    const adjusted = Math.round(total * mult);
    let d = 0; thresholds.forEach((v, i) => { if (adjusted >= v) d = i + 1; });
    return { foes, xp: total, mult, adjusted, thresholds, difficulty: DND_DIFFS[d] };
  }
  const DND_DIFF_TXT = { de: { trivial: 'trivial', easy: 'leicht', medium: 'mittel', hard: 'schwer', deadly: 'tödlich' }, en: { trivial: 'trivial', easy: 'easy', medium: 'medium', hard: 'hard', deadly: 'deadly' } };
  function dndEncounterText(enc, lang) {
    const de = lang !== 'en'; const T = DND_DIFF_TXT[de ? 'de' : 'en'];
    const groups = {};
    for (const f of enc.foes) { const k = f.name.replace(/ \d+$/, ''); groups[k] = groups[k] || { n: 0, f }; groups[k].n++; }
    const g = Object.entries(groups).map(([k, v]) => `${v.n > 1 ? v.n + '× ' : ''}${k} (${de ? 'HG' : 'CR'} ${v.f.cr}, ${de ? 'RK' : 'AC'} ${v.f.ac}, ${v.f.max} ${de ? 'TP' : 'HP'})`).join(', ');
    return `${de ? 'Begegnung' : 'Encounter'}: ${g} – ${enc.xp} ${de ? 'EP' : 'XP'} × ${String(enc.mult).replace('.', de ? ',' : '.')} = ${enc.adjusted} ${de ? 'angepasst' : 'adjusted'} ⇒ ${T[enc.difficulty].toUpperCase()} (${de ? 'Gruppe' : 'party'}: ${['easy', 'medium', 'hard', 'deadly'].map((k, i) => T[k] + ' ' + enc.thresholds[i]).join(' / ')})`;
  }
  /** Treffer gegen einen Gegner der laufenden Begegnung */
  function dndHitFoe(enc, target, amount) {
    if (!enc || !Array.isArray(enc.foes)) return null;
    const alive = enc.foes.filter(f => f.hp > 0);
    if (!alive.length) return null;
    const n = norm(target || '');
    const foe = (n && (alive.find(f => norm(f.name) === n) || alive.find(f => norm(f.name).startsWith(n) || n.startsWith(norm(f.name)) || (f.monster && norm(f.name).includes(n))))) || alive[0];
    const before = foe.hp; foe.hp = Math.max(0, before - Math.max(0, amount | 0));
    return { foe: foe.name, before, after: foe.hp, max: foe.max, down: foe.hp === 0, allDown: enc.foes.every(f => f.hp === 0) };
  }
  /** EP verteilen (gleichmäßig auf die Gruppe), Stufenaufstieg nach EP-Tabelle */
  function dndAwardXp(party, xp) {
    const chars = (party || []).filter(ch => ch && ch.system === 'dnd');
    if (!chars.length) return [];
    const each = Math.floor(Math.max(0, xp | 0) / chars.length);
    return chars.map(ch => {
      if (ch.xp === undefined) ch.xp = DND_LEVEL_XP[(ch.level || 1) - 1];
      ch.xp += each;
      const from = ch.level || 1; const to = Math.max(from, dndXpLevel(ch.xp));
      let hp = 0;
      if (to > from) { const b = ch.hp.max; ch.level = to; fantasyDerive(ch); hp = ch.hp.max - b; ch.hp.cur = Math.min(ch.hp.max, ch.hp.cur + hp); }
      return { name: ch.name, each, xp: ch.xp, next: ch.level < 20 ? DND_LEVEL_XP[ch.level] : null, from, to, hp };
    });
  }

  function dndSkillValue(ch, id) {
    const s = DND_SKILLS.find(x => x[0] === id); if (!s) return 0;
    const occ = occOf(ch) || DND_OCCUPATIONS[0];
    const prof = (ch.prof || {})[id] ? profBonus(ch.level) : 0;
    // Nahkampf mit Finesse-Waffen: der bessere Wert aus STR und DEX zählt
    if (id === 'attack_melee') return Math.max(abilityMod(ch.stats.STR), abilityMod(ch.stats.DEX)) + prof;
    const ab = s[3] === 'CAST' ? (occ.cast || 'INT') : s[3];
    return abilityMod(ch.stats[ab]) + prof;
  }

  function fantasyDerive(ch) {
    if (ch.system === 'br') return brDerive(ch);
    if (ch.system === 'cp') { if (!cpMigrate(ch)) cpDerive(ch); return ch; }
    const s = ch.stats;
    if (ch.system === 'dsa') {
      ch.hp.max = 5 + s.KO * 2;
      ch.fate = ch.fate || { cur: 3, max: 3 };
      if (ch.ap) ch.ap.max = Math.max(ch.ap.max || 0, ch.ap.base || 0);
      ch.skills.dodge = Math.max(ch.skills.dodge || 0, Math.ceil(s.GE / 2));
    } else {
      const occ = occOf(ch) || DND_OCCUPATIONS[0];
      ch.level = ch.level || 1;
      if (!(ch.xp >= DND_LEVEL_XP[ch.level - 1])) ch.xp = DND_LEVEL_XP[ch.level - 1];
      const con = abilityMod(s.CON);
      ch.hp.max = Math.max(1, occ.hd + con + (ch.level - 1) * (Math.floor(occ.hd / 2) + 1 + con));
      const dexAc = occ.custom ? occ.dexAc : (occ.id === 'rogue' || occ.id === 'ranger' || occ.id === 'wizard' || occ.id === 'bard' || occ.id === 'sorcerer');
      ch.ac = ch.acOverride || (occ.ac + (dexAc ? Math.min(abilityMod(s.DEX), 3) : 0));
      ch.fate = ch.fate || { cur: 1, max: 1 };
      for (const [id] of DND_SKILLS) ch.skills[id] = dndSkillValue(ch, id);
    }
    ch.hp.cur = Math.min(ch.hp.cur, ch.hp.max);
    return ch;
  }

  function fantasyRollStats(sysId) {
    const s = {};
    if (sysId === 'cp') return cpRollStats();
    if (sysId === 'br') { const v = [12, 10, 8, 6].sort(() => Math.random() - 0.5); SYSTEMS.br.stats.forEach((k, i) => (s[k] = v[i])); return s; }
    if (sysId === 'dsa') {
      for (const k of SYSTEMS.dsa.stats) s[k] = 9 + Dice.die(4) + Dice.die(2) - 1; // 10–14
    } else {
      for (const k of SYSTEMS.dnd.stats) {
        const r = [Dice.die(6), Dice.die(6), Dice.die(6), Dice.die(6)].sort((a, b) => a - b);
        s[k] = r[1] + r[2] + r[3];
      }
    }
    return s;
  }

  /** Beruf/Klasse eines Charakters, auch selbst beschriebene (ch.customOcc) */
  function occOf(ch) {
    if (ch && ch.customOcc && ch.occupation === 'custom') return ch.customOcc;
    const sys = system(ch.system);
    return sys.occupations.find(o => o.id === ch.occupation) || null;
  }

  /**
   * Selbst beschriebene Klasse (von der KI vorgeschlagen) in gültige, ausgewogene Spielwerte übersetzen.
   * raw: { name, description, features, attr, ap, bonus, hd, ac, dexAc, cast, prio, saves, skills, equipment }
   */
  function customOccupation(sysId, raw) {
    raw = raw || {};
    const sys = system(sysId);
    const name = String(raw.name || raw.title || 'Eigene Klasse').replace(/[<>]/g, '').trim().slice(0, 40) || 'Eigene Klasse';
    const occ = { id: 'custom', custom: true, de: name, en: name, description: String(raw.description || '').slice(0, 400), features: String(raw.features || '').slice(0, 400) };
    const skillIds = sys.skills.map(x => x[0]);
    const findSkill = k => {
      const n = norm(k); const hit = sys.skills.find(([id, en, de]) => norm(id) === n || norm(en) === n || norm(de) === n);
      if (hit) return hit[0];
      const ref = fantasyResolve({ system: sysId, skills: {}, stats: {}, prof: {} }, String(k), 'de');
      return ref && ref.kind === 'skill' ? ref.id : null;
    };
    const findStat = k => { const n = norm(k); return sys.stats.find(st => norm(st) === n || (FANTASY_STAT_ALIASES[st] || []).includes(n) || norm(sys.statNames.de[st]) === n || norm(sys.statNames.en[st]) === n) || null; };
    occ.equipment = (Array.isArray(raw.equipment) ? raw.equipment : []).map(x => String(x).slice(0, 60)).filter(Boolean).slice(0, 6);
    occ.spells = (Array.isArray(raw.spells) ? raw.spells : []).filter(x => x && (x.name || x.spell)).slice(0, 8)
      .map(x => ({ name: String(x.name || x.spell).replace(/[<>]/g, '').slice(0, 50), description: String(x.description || x.desc || '').slice(0, 240), level: x.level, cost: x.cost, kind: x.kind }));
    if (sysId === 'dsa') {
      // höchstens 4 Eigenschaftspunkte, je Eigenschaft max. 2
      occ.attr = {}; let pts = 0;
      for (const [k, v] of Object.entries(raw.attr || {})) {
        const st = findStat(k); const n = Math.max(0, Math.min(2, parseInt(v, 10) || 0));
        if (st && n && pts < 4) { const add = Math.min(n, 4 - pts); occ.attr[st] = (occ.attr[st] || 0) + add; pts += add; }
      }
      const apKind = String((raw.ap && (raw.ap.kind || raw.ap)) || '').toLowerCase();
      occ.ap = /asp|astral|mag/.test(apKind) ? { kind: 'asp', max: 30 } : /kap|karma|lit|gott|div/.test(apKind) ? { kind: 'kap', max: 20 } : null;
      // Talentboni: je Talent 1–10, zusammen höchstens 50
      occ.bonus = {}; let sum = 0;
      const entries = Object.entries(raw.bonus || raw.skills || {}).map(([k, v]) => [findSkill(k), Math.max(1, Math.min(10, parseInt(v, 10) || 0))]).filter(([k]) => k).sort((a, b) => b[1] - a[1]);
      for (const [k, v] of entries) { if (sum >= 50) break; const add = Math.min(v, 50 - sum); occ.bonus[k] = (occ.bonus[k] || 0) + add; sum += add; }
      if (occ.ap && occ.ap.kind === 'asp' && !occ.bonus.spellcasting) occ.bonus.spellcasting = 6;
      if (occ.ap && occ.ap.kind === 'kap' && !occ.bonus.liturgy) occ.bonus.liturgy = 6;
      if (!occ.bonus.attack && !occ.bonus.ranged) occ.bonus.attack = 2;
    } else if (sysId === 'dnd') {
      const hd = parseInt(raw.hd || raw.hitDie, 10);
      occ.hd = [6, 8, 10, 12].includes(hd) ? hd : 8;
      occ.ac = Math.max(10, Math.min(18, parseInt(raw.ac, 10) || 13));
      occ.dexAc = raw.dexAc !== undefined ? !!raw.dexAc : occ.ac <= 15;
      const cast = findStat(raw.cast || raw.spellcasting || '');
      occ.cast = cast && ['INT', 'WIS', 'CHA'].includes(cast) ? cast : (Array.isArray(raw.spells) && raw.spells.length ? 'CHA' : null);
      occ.half = !!raw.half || /half|halb/i.test(String(raw.caster || ''));
      const prio = (Array.isArray(raw.prio) ? raw.prio : []).map(findStat).filter(Boolean);
      occ.prio = [...new Set(prio.concat(sys.stats))].slice(0, 6);
      const saves = (Array.isArray(raw.saves) ? raw.saves : []).map(findStat).filter(Boolean).slice(0, 2);
      while (saves.length < 2) { const next = occ.prio.find(x => !saves.includes(x)); saves.push(next); }
      const skills = (Array.isArray(raw.skills) ? raw.skills : Object.keys(raw.skills || {})).map(findSkill).filter(k => k && !k.startsWith('save_') && !k.includes('attack')).slice(0, 5);
      const attacks = ['attack_melee'];
      if (raw.ranged !== false) attacks.push('attack_ranged');
      if (occ.cast) attacks.push('spell_attack');
      occ.prof = [...new Set(saves.map(x => 'save_' + x.toLowerCase()).concat(skills, attacks))].filter(k => skillIds.includes(k));
    }
    return occ;
  }

  function fantasyCreate(sysId, opts) {
    if (sysId === 'br') return brCreate(opts);
    if (sysId === 'cp') return cpCreate(opts);
    const sys = system(sysId);
    const occ = (opts.occupation === 'custom' && opts.customOcc) || sys.occupations.find(o => o.id === opts.occupation) || sys.occupations[0];
    let stats = opts.stats ? Object.assign({}, opts.stats) : opts.rawStats ? Object.assign({}, opts.rawStats) : fantasyRollStats(sysId);
    if (sysId === 'dnd' && !opts.stats) {
      // beste Werte auf die wichtigsten Eigenschaften der Klasse legen
      const vals = Object.values(stats).sort((a, b) => b - a);
      stats = {}; occ.prio.forEach((k, i) => (stats[k] = vals[i]));
    }
    const ch = {
      system: sysId, name: opts.name || '', occupation: occ.id, age: opts.age || 25,
      stats, skills: {}, hp: { cur: 0, max: 0 }, marks: {}, conditions: [], inventory: (occ.equipment && occ.equipment.length ? occ.equipment : (STARTER[sysId] || {})[occ.id] || []).slice(), notes: '',
    };
    if (occ.custom) ch.customOcc = JSON.parse(JSON.stringify(occ));
    if (occ.custom && occ.spells && occ.spells.length) for (const sp of occ.spells) learnSpell(ch, sp);
    if (sysId === 'dsa') {
      const base = Object.assign({}, stats);
      // Professions-Boni auf die Eigenschaften (nur beim Erschaffen, max. 16)
      if (!opts.stats) for (const [k, v] of Object.entries(occ.attr)) base[k] = Math.min(16, base[k] + v);
      ch.stats = base;
      for (const [id, , , b] of DSA_SKILLS) ch.skills[id] = b;
      for (const [k, v] of Object.entries(occ.bonus)) ch.skills[k] = Math.min(18, (ch.skills[k] || 0) + v);
      ch.fate = { cur: 3, max: 3 };
      if (occ.ap) ch.ap = { kind: occ.ap.kind, cur: occ.ap.max, max: occ.ap.max, base: occ.ap.max };
    } else {
      ch.level = 1;
      ch.prof = {}; occ.prof.forEach(p => (ch.prof[p] = true));
      ch.fate = { cur: 1, max: 1 };
    }
    fantasyDerive(ch);
    ch.hp.cur = ch.hp.max;
    return ch;
  }

  const FANTASY_STAT_ALIASES = {
    MU: ['mu', 'mut', 'courage', 'cou'], KL: ['kl', 'klugheit', 'sagacity', 'sgc'], IN: ['in', 'intuition'], CH: ['ch', 'charisma', 'cha'],
    FF: ['ff', 'fingerfertigkeit', 'dexterity', 'dex'], GE: ['ge', 'gewandtheit', 'agility', 'agi'], KO: ['ko', 'konstitution', 'constitution', 'con'], KK: ['kk', 'koerperkraft', 'korperkraft', 'strength', 'str'],
    STR: ['str', 'strength', 'staerke', 'starke', 'st'], DEX: ['dex', 'dexterity', 'geschicklichkeit', 'ge'], CON: ['con', 'constitution', 'konstitution', 'ko'],
    INT: ['int', 'intelligence', 'intelligenz'], WIS: ['wis', 'wisdom', 'weisheit', 'wei'], CHA: ['cha', 'charisma', 'ch'],
    AGI: ['agi', 'agility', 'geschick', 'geschicklichkeit', 'gewandtheit', 'dex'], EMP: ['emp', 'empathy', 'empathie', 'einfuehlung'],
    REF: ['ref', 'reflexe', 'reflexes', 'reflex', 'reaktion'], TECH: ['tech', 'technik', 'technique'], COOL: ['cool', 'coolness', 'nerven'], WILL: ['will', 'wille', 'willpower', 'willenskraft'],
    LUCK: ['luck', 'glueck', 'gluck'], MOVE: ['move', 'bewegung', 'tempo'], BODY: ['body', 'koerper', 'korper', 'koerperkraft', 'staerke', 'strength'],
  };
  const FANTASY_SKILL_ALIASES = {
    dsa: { attack: ['attacke', 'at', 'nahkampf', 'melee', 'schwert', 'kampf', 'angriff'], parry: ['pa', 'parieren', 'abwehr'], ranged: ['fk', 'bogen', 'armbrust', 'schiessen', 'werfen'], dodge: ['aw', 'ausweichen'], spellcasting: ['zauber', 'zauberei', 'magie', 'spell'], liturgy: ['liturgie', 'gebet', 'wunder'], perception: ['wahrnehmung', 'sinne', 'spot', 'search', 'suchen'], healing: ['heilkunde', 'erstehilfe', 'medizin'] },
    br: { closecombat: ['nahkampf', 'melee', 'faustkampf', 'handgemenge', 'angriff', 'kampf'], firearms: ['schiessen', 'pistole', 'blaster', 'shoot', 'waffe'], observation: ['wahrnehmung', 'suchen', 'perception', 'spot', 'search', 'untersuchen'], insight: ['empathie', 'voightkampff', 'vk', 'motiv'], mobility: ['ausweichen', 'dodge', 'klettern', 'springen', 'athletik'], tech: ['hacken', 'computer', 'elektronik'], driving: ['fahren', 'fliegen', 'spinner', 'pilot'], manipulation: ['ueberreden', 'ueberzeugen', 'luegen', 'persuade', 'einschuechtern'], medicalaid: ['heilkunde', 'medizin', 'ersthilfe'] },
    cp: { handgun: ['pistole', 'schiessen', 'schusswaffe', 'shoot', 'revolver', 'smartgun'], rifle: ['gewehr', 'schrotflinte', 'sturmgewehr', 'shotgun'], smg: ['mp', 'maschinenpistole', 'uzi'], brawling: ['faustkampf', 'schlagen', 'pruegeln', 'handgemenge', 'unbewaffnet'], melee: ['nahkampf', 'messer', 'klinge', 'katana', 'mantisklingen'], dodge: ['ausweichen', 'evasion', 'flucht'], electronics: ['elektronik', 'sicherheit'], elecsecurity: ['alarm', 'kamera', 'sicherheitstechnik'], interface: ['netz', 'cyberdeck', 'hack', 'hacking', 'hacken', 'eindringen', 'netrunning'], firstaid: ['heilen', 'erstehilfe', 'verband'], medtech: ['medizin', 'operation', 'chirurgie'], humanperception: ['empathie', 'luegen', 'durchschauen', 'motiv'], interrogation: ['verhoer', 'verhoeren'], intimidate: ['einschuechtern', 'drohen'], driving: ['fahren', 'steuern', 'auto', 'drive'], motorcycle: ['motorrad'], awareness: ['wahrnehmung', 'suchen', 'spot', 'search', 'beobachten', 'untersuchen', 'perception', 'bemerken'], streetwise: ['strasse', 'kontakte', 'szene'], resisttorture: ['konzentration', 'widerstehen', 'drogen', 'concentration'], athletics: ['klettern', 'springen', 'werfen', 'schwimmen', 'rennen'], stealth: ['schleichen', 'verstecken'], persuasion: ['ueberreden', 'ueberzeugen', 'reden'] },
    dnd: { attack_melee: ['angriff', 'nahkampf', 'attack', 'melee', 'schwert'], attack_ranged: ['fernkampf', 'ranged', 'bogen', 'schuss'], spell_attack: ['zauber', 'spell', 'zauberangriff'], perception: ['spot', 'search', 'suchen'], investigation: ['untersuchen', 'durchsuchen'] },
  };

  function commonPrefix(a, b) { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i; }
  function fantasyResolve(ch, name, lang) {
    const n = norm(name); const sys = system(ch.system);
    if (!n) return null;
    if (ch.system === 'dnd') {
      // Rettungswürfe: "Rettungswurf Weisheit", "WIS save", "Weisheitsrettungswurf"
      const save = n.match(/^(?:rettungswurf|save|savingthrow)(.+)$/) || n.match(/^(.+?)(?:rettungswurf|save|savingthrow)$/);
      if (save) {
        for (const st of sys.stats) {
          const al = (FANTASY_STAT_ALIASES[st] || []).concat([norm(sys.statNames.de[st]), norm(sys.statNames.en[st])]);
          if (al.includes(save[1]) || norm(st) === save[1]) { const id = 'save_' + st.toLowerCase(); return { kind: 'skill', id, value: ch.skills[id], label: skillLabel('dnd', id, lang) }; }
        }
      }
    }
    for (const st of sys.stats) {
      const al = (FANTASY_STAT_ALIASES[st] || []).concat([norm(sys.statNames.de[st]), norm(sys.statNames.en[st])]);
      if (n === norm(st) || al.includes(n) || al.some(a => a.length > 3 && (n === a + 'probe' || n === a + 'check' || n === a + 'swurf'))) {
        if (ch.system === 'dsa' || ch.system === 'br') return { kind: 'stat', id: st, value: ch.stats[st], label: sys.statNames[lang][st] };
        if (ch.system === 'cp') return { kind: 'stat', id: st, value: ch.stats[st], label: sys.statNames[lang][st] };
        return { kind: 'stat', id: st, value: abilityMod(ch.stats[st]), label: sys.statNames[lang][st] };
      }
    }
    const extra = FANTASY_SKILL_ALIASES[ch.system] || {};
    const list = sys.skills.map(([id, en, de]) => ({ id, keys: [norm(id), norm(en), norm(de)].concat((extra[id] || []).flatMap(a => [a, a.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u')])) }));
    let hit = list.find(s => s.keys.includes(n));
    if (!hit) hit = list.find(s => s.keys.some(k => k.length > 2 && (k.startsWith(n) || n.startsWith(k))));
    if (!hit) hit = list.find(s => s.keys.some(k => k.length > 3 && (k.includes(n) || n.includes(k))));
    // Wortformen wie "Beobachtung" / "Beobachten": gemeinsamer Stamm von mindestens 6 Zeichen
    if (!hit) hit = list.find(s => s.keys.some(k => k.length >= 6 && n.length >= 6 && commonPrefix(k, n) >= Math.max(6, Math.min(k.length, n.length) - 3)));
    if (!hit) return null;
    const def = sys.skills.find(x => x[0] === hit.id);
    const ref = { kind: 'skill', id: hit.id, value: ch.skills[hit.id] || 0, label: skillLabel(ch.system, hit.id, lang) };
    if (ch.system === 'dsa' && def[4]) ref.attrs = def[4].slice();
    if (ch.system === 'dsa' && !def[4]) ref.simple = true;
    return ref;
  }

  /** Lesbare Zielangabe für Karten und Optionen */
  function targetText(ch, ref, difficulty, extra) {
    if (!ref) return '';
    extra = extra || {};
    if (ref.gearBonus === undefined) { const g = applyGear(ch, ref, extra); ref = g.ref; extra = g.spec; }
    if (ch.system === 'br') return brValueText(ch, ref, difficulty, extra);
    if (ch.system === 'cp') return cpValueText(ch, ref, difficulty, extra);
    if (ch.system === 'dsa') {
      const mod = extra.modifier !== undefined ? extra.modifier | 0 : (DSA_MODS[difficulty] || 0);
      const m = mod ? ` ${signed(mod)}` : '';
      if (ref.attrs) return `FW ${ref.value} · ${ref.attrs.join('/')} ${ref.attrs.map(a => ch.stats[a]).join('/')}${m}`;
      return `${ref.value}${m}`;
    }
    if (ch.system === 'dnd') {
      const dc = extra.dc ? extra.dc | 0 : DND_DC[difficulty] || 15;
      return `${signed(ref.value)} · SG ${dc}`;
    }
    if (ch.system === 'dg' && difficulty && DG_MODS[difficulty]) return `${ref.value}% ${signed(DG_MODS[difficulty])}`;
    if (ch.system === 'coc' && (difficulty === 'hard' || difficulty === 'extreme')) return `${cocThreshold(ref.value, difficulty)}% (${ref.value}%)`;
    return `${ref.value}%`;
  }

  function dsaCheck(ch, ref, spec) {
    const diff = spec.difficulty in DSA_MODS ? spec.difficulty : 'regular';
    const mod = spec.modifier !== undefined ? spec.modifier | 0 : DSA_MODS[diff];
    const res = { system: 'dsa', ref, base: ref.value, difficulty: diff, modifier: mod, canPush: false, canLuck: false, luckCost: 0, pushed: false };
    if (ref.attrs) {
      const dice = [Dice.die(20), Dice.die(20), Dice.die(20)];
      let fp = ref.value;
      const targets = ref.attrs.map(a => ch.stats[a] + mod);
      dice.forEach((d, i) => { if (d > targets[i]) fp -= d - targets[i]; });
      const ones = dice.filter(d => d === 1).length, twenties = dice.filter(d => d === 20).length;
      let level, success;
      if (ones >= 2) { level = 'crit'; success = true; fp = Math.max(fp, ref.value); }
      else if (twenties >= 2) { level = 'fumble'; success = false; }
      else { success = fp >= 0; level = success ? 'regular' : 'fail'; }
      const qs = success ? Math.min(6, Math.max(1, Math.ceil(Math.max(fp, 1) / 3))) * (level === 'crit' ? 2 : 1) : 0;
      Object.assign(res, { dice: { rolls: dice, targets }, roll: dice.join(' · '), target: targets.join('/'), fp, qs: Math.min(qs, 6), level, success });
    } else {
      const d = Dice.die(20); const target = ref.value + mod;
      const level = d === 1 ? 'crit' : d === 20 ? 'fumble' : d <= target ? 'regular' : 'fail';
      const success = level === 'crit' || level === 'regular';
      Object.assign(res, { dice: { rolls: [d], targets: [target] }, roll: d, target, qs: success ? 1 : 0, level, success });
    }
    res.canReroll = !res.success && !spec.rerolled && ch.fate && ch.fate.cur > 0;
    if (res.success && ref.kind === 'skill') ch.marks[ref.id] = true;
    return res;
  }

  function dndCheck(ch, ref, spec) {
    const diff = spec.difficulty in DND_DC ? spec.difficulty : 'regular';
    const dc = spec.dc ? Math.max(1, Math.min(40, spec.dc | 0)) : DND_DC[diff];
    const adv = !!(spec.advantage || (spec.bonus | 0) > 0), dis = !!(spec.disadvantage || (spec.penalty | 0) > 0);
    const mode = adv && !dis ? 'adv' : dis && !adv ? 'dis' : '';
    const a = Dice.die(20), b = mode ? Dice.die(20) : null;
    const d = mode === 'adv' ? Math.max(a, b) : mode === 'dis' ? Math.min(a, b) : a;
    const total = d + ref.value;
    const level = d === 20 ? 'crit' : d === 1 ? 'fumble' : total >= dc ? 'regular' : 'fail';
    const success = level === 'crit' || level === 'regular';
    return {
      system: 'dnd', ref, base: ref.value, difficulty: diff, dc, mode, dice: { rolls: b === null ? [a] : [a, b], d20: d }, roll: total, total, target: dc, level, success,
      canPush: false, canLuck: false, luckCost: 0, pushed: false,
      canReroll: !success && !spec.rerolled && ch.fate && ch.fate.cur > 0,
    };
  }

  /** Schicksalspunkt (DSA) bzw. Inspiration (D&D): Probe wiederholen */
  function spendReroll(ch, res, spec) {
    if (!res.canReroll || !ch.fate || ch.fate.cur < 1) return null;
    ch.fate.cur -= 1;
    const again = check(ch, Object.assign({}, spec || {}, { ref: res.ref, difficulty: res.difficulty, modifier: res.modifier, dc: res.dc, rerolled: true, advantage: ch.system === 'dnd' }), 'de');
    again.canReroll = false;
    again.rerollSpent = true;
    return again;
  }

  function fantasyOpposed(ch, spec, lang) {
    if (ch.system === 'br') return brOpposed(ch, spec, lang);
    if (ch.system === 'cp') return cpOpposed(ch, spec, lang);
    const mine = check(ch, { name: spec.name, ref: spec.ref, bonus: spec.bonus, penalty: spec.penalty, difficulty: 'regular' }, lang);
    if (mine.error) return mine;
    let npc, winner;
    if (ch.system === 'dsa') {
      const fw = Math.max(0, Math.min(20, spec.npcValue | 0 || 6));
      const r = dsaCheck({ stats: { A: 12, B: 12, C: 12 }, marks: {}, fate: null }, { kind: 'skill', id: 'npc', value: fw, attrs: ['A', 'B', 'C'] }, {});
      npc = { name: spec.npcName || 'NSC', skill: spec.vs || '', value: fw, roll: r.roll, level: r.level, qs: r.qs };
      winner = mine.qs > r.qs ? 'player' : r.qs > mine.qs ? 'npc' : mine.qs === 0 ? 'none' : (mine.base >= fw ? 'player' : 'npc');
    } else {
      const mod = Math.max(-5, Math.min(15, spec.npcValue | 0));
      const d = Dice.die(20);
      npc = { name: spec.npcName || 'NSC', skill: spec.vs || '', value: mod, roll: d + mod, level: d === 20 ? 'crit' : d === 1 ? 'fumble' : 'regular' };
      winner = mine.total > npc.roll ? 'player' : mine.total < npc.roll ? 'npc' : (mine.base >= mod ? 'player' : 'npc');
      mine.success = winner === 'player';
    }
    mine.canReroll = false;
    return Object.assign(mine, { opposed: true, npc, winner });
  }

  /** NSC greift an. D&D: Angriffswurf gegen RK. Sonst: Abwehrprobe des Charakters (fail = Treffer). */
  function npcAttack(ch, spec, lang) {
    const de = lang !== 'en';
    if (ch.system === 'dnd') {
      const mon = (spec.bonus === undefined || spec.bonus === null || spec.bonus === '') ? dndMonster(spec.monster || spec.npc) : null;
      const bonus = Math.max(-5, Math.min(20, mon ? mon.atk : spec.bonus | 0));
      const d = Dice.die(20); const total = d + bonus;
      const ac = ch.ac + defenseBonus(ch);
      const hit = d === 20 || (d !== 1 && total >= ac);
      return { system: 'dnd', kind: 'npcattack', npc: spec.npc || 'NSC', d20: d, roll: total, target: ac, hit, crit: d === 20, level: hit ? 'fail' : 'regular', success: !hit, monsterDmg: mon ? mon.dmg : null };
    }
    if (ch.system === 'cp') return cpNpcAttack(ch, spec, lang);
    if (ch.system === 'coc') return cocNpcAttack(ch, spec, lang);
    if (ch.system === 'br') return brNpcAttack(ch, spec, lang);
    if (ch.system === 'dg') return dgNpcAttack(ch, spec, lang);
    const prefer = ch.system === 'dsa' ? ['parry', 'dodge'] : ch.system === 'br' ? ['mobility', 'closecombat'] : ['dodge'];
    let ref = null;
    for (const id of prefer) { const r = resolve(ch, id, lang); if (r && (!ref || r.value > ref.value)) ref = r; }
    const db = defenseBonus(ch);
    if (ref && db && ch.system !== 'br') ref = Object.assign({}, ref, { value: ref.value + db * gearScale(ch.system), gearBonus: 0, label: ref.label + ' ' + signed(db * gearScale(ch.system)) });
    const r = check(ch, { ref, difficulty: spec.difficulty, noGear: true }, lang);
    return Object.assign(r, { kind: 'defense', npc: spec.npc || (de ? 'Gegner' : 'Enemy'), hit: !r.success });
  }

  // ---------------------------------------------------------------- Cthulhu: Kampf
  const COC_MELEE = ['brawl', 'sword', 'axe', 'spear', 'flail', 'garrote', 'chainsaw', 'whip'];
  const IMPALE_RE = /messer|dolch|klinge|schwert|s[äa]bel|degen|rapier|speer|lanze|axt|beil|bajonett|pfeil|bolzen|kugel|schuss|pistole|revolver|gewehr|flinte|maschinen|knife|dagger|blade|sword|sabre|spear|axe|bayonet|arrow|bullet|shot|pistol|revolver|rifle|shotgun|gun|kralle|klaue|horn|zahn|biss|stachel|claw|fang|bite|sting|tentacle/i;
  /** Beste Nahkampffertigkeit (ausgerüstete Waffe zuerst) */
  function cocBestMelee(ch, lang) {
    const eq = (Array.isArray(ch.inventory) ? ch.inventory : []).find(x => x && x.equipped && x.type === 'weapon' && x.qty > 0 && COC_MELEE.includes(x.skill));
    if (eq) return resolve(ch, eq.skill, lang);
    return COC_MELEE.map(id => resolve(ch, id, lang)).filter(Boolean).sort((a, b) => b.value - a.value)[0];
  }
  /** Mögliche Reaktionen auf einen Angriff: Nahkampf Ausweichen/Gegenschlag, Feuerwaffen In Deckung/Stehen bleiben */
  function cocReactions(ch, spec, lang) {
    const de = lang !== 'en';
    if (spec.ranged) return [{ id: 'cover', label: de ? 'In Deckung werfen' : 'Dive for cover', ref: resolve(ch, 'dodge', lang) }, { id: 'stand', label: de ? 'Stehen bleiben' : 'Stand firm', ref: null }];
    const fight = cocBestMelee(ch, lang);
    return [{ id: 'dodge', label: de ? 'Ausweichen' : 'Dodge', ref: resolve(ch, 'dodge', lang) }, { id: 'fight', label: de ? 'Gegenschlag' : 'Fight back', ref: fight }];
  }
  /** Schaden bei extremem Erfolg: stumpf = Maximum, eindringend = Maximum + Wurf */
  function cocExtremeDamage(expr, impale) {
    const e = String(expr || '').replace(/[wW]/g, 'd').replace(/\s+/g, '');
    if (!Dice.isValid(e)) return expr;
    const max = Dice.maxOf(e);
    return impale ? `${max}+${e}` : String(max);
  }
  function cocNpcAttack(ch, spec, lang) {
    const de = lang !== 'en';
    const npcVal = Math.max(1, Math.min(150, spec.skill | 0 || spec.npcValue | 0 || 50));
    const ranged = !!spec.ranged;
    const opts = cocReactions(ch, spec, lang);
    let reaction = opts.find(o => o.id === spec.reaction && (o.ref || o.id === 'stand'));
    if (!reaction) reaction = ranged ? opts[0] : opts.slice().sort((a, b) => (b.ref ? b.ref.value : 0) - (a.ref ? a.ref.value : 0))[0];
    const impale = spec.impale !== undefined ? !!spec.impale : (ranged || IMPALE_RE.test(String(spec.weapon || '') + ' ' + String(spec.reason || '')));
    let mine = null; let npcPenalty = spec.penalty | 0; let hadMark = false;
    if (reaction.ref) {
      hadMark = !!ch.marks[reaction.ref.id];
      const def = defenseBonus(ch);
      let ref = reaction.ref;
      if (reaction.id !== 'fight' && def) ref = Object.assign({}, ref, { value: ref.value + def * 5, gearBonus: 0, label: ref.label + ' ' + signed(def * 5) });
      mine = check(ch, { ref, noGear: reaction.id !== 'fight' }, lang);
      // Wer sich erfolgreich in Deckung wirft, gibt dem Schützen 1 Strafwürfel
      if (reaction.id === 'cover' && mine.success) npcPenalty += 1;
    }
    const diff = ['regular', 'hard', 'extreme'].includes(spec.difficulty) ? spec.difficulty : 'regular';
    const nd = Dice.d100((spec.bonus | 0) - npcPenalty);
    const npcLevel = cocLevel(nd.value, npcVal);
    const a = mine ? LEVEL_RANK[mine.level] : 0; const b = LEVEL_RANK[npcLevel];
    const npcOk = b >= LEVEL_RANK[cocRequired(ranged ? diff : 'regular')];
    let hit = false; let counter = false;
    if (ranged || reaction.id === 'stand' || reaction.id === 'cover') hit = npcOk;
    else if (reaction.id === 'dodge') hit = npcOk && b > a;           // Gleichstand: Ausweichende gewinnen
    else { hit = npcOk && b >= a; counter = !hit && a >= 2 && a > b; } // Gleichstand: Angreifer gewinnen
    const extreme = hit && (npcLevel === 'extreme' || npcLevel === 'crit');
    const r = mine || { system: 'coc', ref: { kind: 'none', id: 'none', label: spec.npc || '?' }, base: npcVal, target: npcVal, difficulty: diff, net: 0, dice: nd, roll: nd.value, level: npcLevel, success: !hit };
    Object.assign(r, {
      kind: 'defense', npc: spec.npc || (de ? 'Gegner' : 'Enemy'), reaction: reaction.id, reactionLabel: reaction.label, ranged, impale,
      npcRoll: { value: npcVal, roll: nd.value, level: npcLevel, dice: nd, penalty: npcPenalty }, hit, counter, extreme, success: !hit,
      canPush: false, pushed: false, canLuck: false, luckCost: 0,
    });
    // Haken nur für die siegreiche Partei
    const won = reaction.id === 'fight' ? counter : !hit;
    if (mine && !won && !hadMark && reaction.ref) delete ch.marks[reaction.ref.id];
    // Glück (optionale Regel): Ausweichen/Deckung auf den nötigen Erfolgsgrad heben
    if (mine && hit && reaction.id === 'dodge' && b >= 2 && b <= 4) {
      const need = ['', '', 'regular', 'hard', 'extreme'][b];
      const cost = mine.roll - cocThreshold(mine.base, need);
      if (cost > 0 && cost <= ch.luck && mine.level !== 'fumble') { r.canLuck = true; r.luckCost = cost; r.luckLevel = need; }
    }
    if (counter) {
      const it = (Array.isArray(ch.inventory) ? ch.inventory : []).find(x => x && x.equipped && x.type === 'weapon' && x.qty > 0 && x.skill === (r.ref && r.ref.id));
      const gear = it ? { name: it.name, damage: it.damage, dmgBonus: it.dmgBonus } : { name: de ? 'Fäuste' : 'fists', damage: '1d3' };
      r.counterDmg = weaponDamage(ch, gear, r.ref) || null;
      r.counterWeapon = gear.name;
    }
    return r;
  }

  /** Delta Green: Ausweichen (Nah- und Fernkampf: in Deckung) oder Zurückschlagen (nur Nahkampf), sonst keine Abwehr */
  function dgReactions(ch, spec, lang) {
    const de = lang !== 'en';
    const out = [{ id: 'dodge', label: de ? (spec.ranged ? 'In Deckung (Ausweichen)' : 'Ausweichen') : (spec.ranged ? 'Dive for cover (Dodge)' : 'Dodge'), ref: resolve(ch, 'dodge', lang) }];
    if (!spec.ranged) {
      const eq = (Array.isArray(ch.inventory) ? ch.inventory : []).find(x => x && x.equipped && x.type === 'weapon' && x.qty > 0 && (x.skill === 'melee' || x.skill === 'unarmed'));
      const ref = eq ? resolve(ch, eq.skill, lang) : ['unarmed', 'melee'].map(id => resolve(ch, id, lang)).sort((a, b) => b.value - a.value)[0];
      out.push({ id: 'fight', label: de ? 'Zurückschlagen' : 'Fight back', ref });
    }
    out.push({ id: 'stand', label: de ? 'Keine Abwehr' : 'No defense', ref: null });
    return out;
  }
  /** Wer gewinnt eine vergleichende DG-Probe? Kritisch schlägt Erfolg, bei gleichem Grad der höhere Wurf */
  function dgBeats(a, b) { // a schlägt b?
    const ra = LEVEL_RANK[a.level], rb = LEVEL_RANK[b.level];
    if (ra < 2) return false;
    if (rb < 2) return true;
    if (ra !== rb) return ra > rb;
    return a.roll > b.roll;
  }
  function dgNpcAttack(ch, spec, lang) {
    const de = lang !== 'en';
    const npcVal = Math.max(1, Math.min(99, spec.skill | 0 || spec.npcValue | 0 || 40));
    const opts = dgReactions(ch, spec, lang);
    let reaction = opts.find(o => o.id === spec.reaction && (o.ref || o.id === 'stand')) || opts[0];
    const nd = Dice.d100(0);
    const npc = { value: npcVal, roll: nd.value, level: dgLevel(nd.value, Math.max(0, Math.min(99, npcVal + (spec.modifier | 0)))) };
    let mine = null;
    if (reaction.ref) mine = check(ch, { ref: reaction.ref, noGear: reaction.id !== 'fight' }, lang);
    const npcOk = LEVEL_RANK[npc.level] >= 2;
    const defended = mine && dgBeats(mine, npc);
    const hit = npcOk && !defended;
    const counter = reaction.id === 'fight' && defended;
    const r = mine || { system: 'dg', ref: { kind: 'none', id: 'none', label: spec.npc || '?' }, base: npcVal, target: npcVal, difficulty: 'regular', dice: nd, roll: nd.value, level: npc.level, success: !hit };
    Object.assign(r, { kind: 'defense', npc: spec.npc || (de ? 'Gegner' : 'Enemy'), reaction: reaction.id, reactionLabel: reaction.label, ranged: !!spec.ranged, npcRoll: npc, hit, counter, crit: hit && npc.level === 'crit', success: !hit, canPush: false, canLuck: false, canWillpower: false });
    if (counter) {
      const it = (Array.isArray(ch.inventory) ? ch.inventory : []).find(x => x && x.equipped && x.type === 'weapon' && x.qty > 0 && x.skill === (r.ref && r.ref.id));
      const gear = it ? { name: it.name, damage: it.damage, dmgBonus: it.dmgBonus } : { name: de ? 'Fäuste' : 'fists', damage: '1d4-1' };
      r.counterDmg = weaponDamage(ch, gear, r.ref, mine.level) || null;
      r.counterWeapon = gear.name;
    }
    return r;
  }

  function fantasyDamageEffects(ch, amt, before) {
    if (ch.system === 'cp') return cpDamageEffects(ch, amt, before);
    const effects = [];
    if (ch.system === 'br') {
      ch.hp.cur = Math.max(0, before - amt);
      if (ch.hp.cur === 0 && amt - before >= ch.hp.max) { effects.push('dead'); addCondition(ch, 'dead'); }
      else if (ch.hp.cur === 0) { effects.push('broken'); addCondition(ch, 'broken'); }
      return effects;
    }
    if (ch.system === 'dsa') {
      // DSA: LeP dürfen unter 0 fallen; ab 0 im Sterben, ab −KO tot. Schmerzstufen bei 3/4, 1/2, 1/4.
      ch.hp.cur = before - amt;
      if (ch.hp.cur <= -ch.stats.KO) { effects.push('dead'); addCondition(ch, 'dead'); }
      else if (ch.hp.cur <= 0) { effects.push('dying'); addCondition(ch, 'dying'); addCondition(ch, 'unconscious'); }
      else {
        const pain = ch.hp.cur <= ch.hp.max / 4 ? 3 : ch.hp.cur <= ch.hp.max / 2 ? 2 : ch.hp.cur <= ch.hp.max * 3 / 4 ? 1 : 0;
        ch.conditions = ch.conditions.filter(c => !/^pain\d$/.test(c));
        if (pain) { addCondition(ch, 'pain' + pain); effects.push('pain' + pain); }
      }
    } else {
      const over = amt - before;
      ch.hp.cur = Math.max(0, before - amt);
      if (ch.hp.cur === 0 && over >= ch.hp.max) { effects.push('dead'); addCondition(ch, 'dead'); }
      else if (ch.hp.cur === 0) { effects.push('dying'); addCondition(ch, 'dying'); addCondition(ch, 'unconscious'); }
    }
    return effects;
  }

  function fantasyImprove(ch) {
    if (ch.system === 'br') return brImprove(ch);
    if (ch.system === 'cp') return cpImprove(ch);
    const results = [];
    if (ch.system === 'dsa') {
      for (const id of Object.keys(ch.marks)) {
        if (!ch.marks[id]) continue;
        const cur = ch.skills[id] || 0;
        const r = Dice.die(20);
        if (r > cur && cur < 18) { ch.skills[id] = cur + 1; results.push({ id, roll: r, gain: 1, from: cur, to: cur + 1 }); }
        else results.push({ id, roll: r, gain: 0, from: cur, to: cur });
      }
      ch.fate.cur = ch.fate.max;
      if (ch.ap) ch.ap.cur = ch.ap.max;
    } else {
      // D&D: Stufenaufstieg über Erfahrungspunkte (siehe dndAwardXp); Sitzungsende frischt nur Inspiration auf
      const from = ch.level || 1;
      ch.level = Math.min(20, Math.max(from, dndXpLevel(ch.xp || 0)));
      const before = ch.hp.max;
      fantasyDerive(ch);
      ch.hp.cur = ch.hp.max;
      ch.fate.cur = ch.fate.max;
      results.push({ id: 'level', gain: ch.level - from, from, to: ch.level, hp: ch.hp.max - before });
    }
    ch.marks = {};
    removeCondition(ch, 'pain1'); removeCondition(ch, 'pain2'); removeCondition(ch, 'pain3');
    return { skills: results, sanGain: null };
  }

  function fantasyReport(res, lang) {
    const de = lang !== 'en';
    if (res.system === 'br') return brReport(res, lang);
    if (res.system === 'cp') return cpReport(res, lang);
    if (res.kind === 'npcattack') {
      return de ? `${res.npc} greift an: W20 ${res.d20} → ${res.roll} gegen RK ${res.target} ⇒ ${res.hit ? (res.crit ? 'KRITISCHER TREFFER' : 'TREFFER') : 'VERFEHLT'}`
        : `${res.npc} attacks: d20 ${res.d20} → ${res.roll} vs AC ${res.target} ⇒ ${res.hit ? (res.crit ? 'CRITICAL HIT' : 'HIT') : 'MISS'}`;
    }
    let s;
    if (res.system === 'dsa') {
      const m = res.modifier ? `, ${signed(res.modifier)}` : '';
      if (res.ref.attrs) s = `${res.ref.label} (FW ${res.base}, ${res.ref.attrs.join('/')} ${res.target}${m}): ${de ? 'gewürfelt' : 'rolled'} ${res.roll} → ${levelText(res.level, lang).toUpperCase()}${res.success ? ` (QS ${res.qs})` : ''}`;
      else s = `${res.ref.label} (${res.base}${m}): ${de ? 'gewürfelt' : 'rolled'} ${res.roll} → ${levelText(res.level, lang).toUpperCase()}`;
    } else {
      const adv = res.mode === 'adv' ? (de ? ', Vorteil' : ', advantage') : res.mode === 'dis' ? (de ? ', Nachteil' : ', disadvantage') : '';
      s = res.opposed ? `${res.ref.label} (${signed(res.base)}${adv}): W20 ${res.dice.rolls.join('/')} → ${res.total}`
        : `${res.ref.label} (${signed(res.base)} ${de ? 'gegen SG' : 'vs DC'} ${res.dc}${adv}): W20 ${res.dice.rolls.join('/')} → ${res.total} → ${levelText(res.level, lang).toUpperCase()}`;
    }
    if (res.rerollSpent) s += res.system === 'dsa' ? (de ? ' (Schicksalspunkt eingesetzt)' : ' (fate point spent)') : (de ? ' (Inspiration eingesetzt)' : ' (inspiration spent)');
    if (res.kind === 'defense') s = (de ? `${res.npc} greift an – Abwehr: ` : `${res.npc} attacks – defense: `) + s + (de ? ` ⇒ ${res.hit ? 'GETROFFEN' : 'abgewehrt'}` : ` ⇒ ${res.hit ? 'HIT' : 'defended'}`);
    if (res.opposed) {
      s += de ? ` | gegen ${res.npc.name} ${res.npc.skill} ${res.npc.value}: ${res.npc.roll}` : ` | vs ${res.npc.name} ${res.npc.skill} ${res.npc.value}: ${res.npc.roll}`;
      const w = { player: de ? 'Held gewinnt' : 'hero wins', npc: de ? 'NSC gewinnt' : 'NPC wins', none: de ? 'niemand gewinnt' : 'nobody wins' }[res.winner];
      s += ` ⇒ ${w}`;
    }
    return s;
  }

  function fantasySummary(ch, lang) {
    if (ch.system === 'br') return brSummary(ch, lang);
    if (ch.system === 'cp') return cpSummary(ch, lang);
    const sys = system(ch.system); const de = lang !== 'en';
    const occ = occOf(ch);
    const lines = [`Name: ${ch.name || '?'} – ${occ ? occ[de ? 'de' : 'en'] : ch.occupation}${ch.system === 'dnd' ? ', ' + (de ? 'Stufe ' : 'level ') + ch.level + ` (${ch.xp || 0}${ch.level < 20 ? '/' + DND_LEVEL_XP[ch.level] : ''} XP)` : ''}, ${ch.age}`];
    if (occ && occ.custom && (occ.description || occ.features)) lines.push(`${de ? 'Eigene Klasse' : 'Custom class'}: ${[occ.description, occ.features].filter(Boolean).join(' ')}`);
    if (ch.system === 'dsa') {
      lines.push(`${de ? 'Eigenschaften' : 'Attributes'}: ${sys.stats.map(k => `${k} ${ch.stats[k]}`).join(', ')}`);
      lines.push(`LeP ${ch.hp.cur}/${ch.hp.max}${ch.ap ? `, ${ch.ap.kind === 'asp' ? 'AsP' : 'KaP'} ${ch.ap.cur}/${ch.ap.max}` : ''}, ${de ? 'Schicksalspunkte' : 'Fate points'} ${ch.fate.cur}/${ch.fate.max}`);
      lines.push(`${de ? 'Wichtige Talente (FW ≥ 4) und Kampfwerte' : 'Key skills (≥ 4) and combat values'}: ` + sys.skills.filter(([id]) => (ch.skills[id] || 0) >= 4).map(([id]) => `${skillLabel('dsa', id, lang)} ${ch.skills[id]}`).join(', '));
    } else {
      lines.push(`${de ? 'Attribute' : 'Abilities'}: ${sys.stats.map(k => `${k} ${ch.stats[k]} (${signed(abilityMod(ch.stats[k]))})`).join(', ')}`);
      lines.push(`HP ${ch.hp.cur}/${ch.hp.max}, ${de ? 'RK' : 'AC'} ${ch.ac}, ${de ? 'Übungsbonus' : 'proficiency'} +${profBonus(ch.level)}, ${de ? 'Inspiration' : 'inspiration'} ${ch.fate.cur}`);
      lines.push(`${de ? 'Geübt' : 'Proficient'}: ` + Object.keys(ch.prof || {}).map(id => `${skillLabel('dnd', id, lang)} ${signed(ch.skills[id])}`).join(', '));
    }
    const spl = spellSummary(ch, lang); if (spl) lines.push(spl);
    if (ch.conditions.length) lines.push(`${de ? 'Zustände' : 'Conditions'}: ${ch.conditions.join(', ')}`);
    if (ch.inventory.length) lines.push(`${de ? 'Ausrüstung' : 'Inventory'}: ${inventoryText(ch, lang)}`);
    return lines.join('\n');
  }

  // ================================================================ Neo-Noir (Blade-Runner-Stil)
  // 'br' – Würfelpool im Stil der Year-Zero-Engine: Eigenschaftswürfel + Fertigkeitswürfel (W6–W12),
  // jeder Würfel ab 6 = 1 Erfolg, ab 10 = 2 Erfolge. Pushen würfelt Fehlschläge neu, jede 1 kostet Gesundheit bzw. Willenskraft.
  const BR_SKILLS = [
    ['force', 'Force', 'Kraftakt', 'STR'],
    ['closecombat', 'Hand-to-Hand Combat', 'Nahkampf', 'STR'],
    ['stamina', 'Stamina', 'Ausdauer', 'STR'],
    ['firearms', 'Firearms', 'Schusswaffen', 'AGI'],
    ['mobility', 'Mobility', 'Beweglichkeit', 'AGI'],
    ['stealth', 'Stealth', 'Heimlichkeit', 'AGI'],
    ['driving', 'Driving', 'Fahren & Fliegen', 'AGI'],
    ['medicalaid', 'Medical Aid', 'Erste Hilfe', 'INT'],
    ['observation', 'Observation', 'Beobachten', 'INT'],
    ['tech', 'Tech', 'Technik', 'INT'],
    ['connections', 'Connections', 'Kontakte', 'EMP'],
    ['insight', 'Insight', 'Menschenkenntnis', 'EMP'],
    ['manipulation', 'Manipulation', 'Manipulation', 'EMP'],
  ];
  const DIE_STEPS = [0, 6, 8, 10, 12];
  // Archetypen nach dem Grundregelwerk: Schlüsselattribut (mind. B = W10), Schlüsselfertigkeiten (mind. C = W8),
  // human/replicant = nur für Menschen bzw. Replikanten. 'replicant' = Altlast (frühere Version, Vollstrecker als Replikant).
  const BR_OCCUPATIONS = [
    { id: 'analyst', en: 'Analyst', de: 'Analyst/in', key: 'INT', keySkills: ['observation', 'medicalaid', 'tech'], extra: ['insight', 'firearms'], chinyen: 8 },
    { id: 'cityspeaker', en: 'Cityspeaker', de: 'Stadtflüsterer/in', key: 'EMP', keySkills: ['mobility', 'connections', 'insight'], extra: ['stealth', 'observation'], human: true, chinyen: 8 },
    { id: 'doxie', en: 'Doxie', de: 'Doxie', key: 'AGI', keySkills: ['closecombat', 'mobility', 'manipulation'], extra: ['insight', 'stealth'], replicantOnly: true, chinyen: 8 },
    { id: 'enforcer', en: 'Enforcer', de: 'Vollstrecker/in', key: 'STR', keySkills: ['closecombat', 'stamina', 'firearms'], extra: ['force', 'mobility'], chinyen: 6 },
    { id: 'fixer', en: 'Fixer', de: 'Vermittler/in', key: 'EMP', keySkills: ['connections', 'manipulation', 'insight'], extra: ['stealth', 'observation'], chinyen: 10 },
    { id: 'inspector', en: 'Inspector', de: 'Ermittler/in', key: 'AGI', keySkills: ['firearms', 'observation', 'connections'], extra: ['insight', 'driving'], chinyen: 6 },
    { id: 'skimmer', en: 'Skimmer', de: 'Abgreifer/in', key: 'EMP', keySkills: ['firearms', 'connections', 'manipulation'], extra: ['insight', 'observation'], human: true, chinyen: 12 },
    { id: 'replicant', en: 'Replicant (Nexus model)', de: 'Replikant/in (Nexus-Modell)', key: 'STR', keySkills: ['closecombat', 'firearms', 'mobility'], extra: ['stamina', 'force'], replicantOnly: true, legacy: true, chinyen: 6 },
  ];
  // Dienstjahre: [id, de, en, Attributsteigerungen, Fertigkeitssteigerungen, Spezialisierungen]
  const BR_YEARS = [
    // [id, de, en, Attributsteigerungen, Fertigkeitssteigerungen, Spezialisierungen, Würfel für Start-Beförderungspunkte]
    ['rookie', 'Frischling (0–1 Jahre)', 'Rookie (0–1 years)', 4, 8, 0, 3],
    ['seasoned', 'Erfahren (2–7 Jahre)', 'Seasoned (2–7 years)', 3, 10, 1, 6],
    ['veteran', 'Veteran/in (8–15 Jahre)', 'Veteran (8–15 years)', 2, 12, 2, 8],
    ['oldtimer', 'Alter Hase (16+ Jahre)', 'Old-Timer (16+ years)', 1, 14, 3, 10],
  ];
  // Kritische Verletzungen (eigene Kurzfassung): [de, en, tödlich, Frist für Todesrettungswurf ('round'|'shift'|'instant'|null), Heilung, Nachteil auf Fertigkeiten, Sonderfolge]
  const BR_CRIT = {
    crushing: [
      ['Zähne ausgeschlagen', 'Teeth knocked out', false, null, 'week', ['manipulation']],
      ['Nase gebrochen', 'Broken nose', false, null, 'week', ['observation']],
      ['Finger gebrochen', 'Broken fingers', false, null, 'week', ['firearms', 'closecombat']],
      ['Auge ausgedrückt', 'Gouged eye', false, null, 'month', ['firearms', 'observation']],
      ['Rippen angebrochen', 'Cracked ribs', false, null, 'week', ['mobility']],
      ['Gehirnerschütterung', 'Concussion', false, null, 'week', ['observation', 'tech']],
      ['Bein gebrochen', 'Broken leg', false, null, 'month', [], 'crawl'],
      ['Arm gebrochen', 'Broken arm', false, null, 'month', [], 'onearm'],
      ['Innere Blutung', 'Internal bleeding', true, 'shift', 'week', ['stamina', 'mobility']],
      ['Genick gebrochen', 'Broken neck', true, 'shift', 'permanent', [], 'immobile'],
      ['Becken zertrümmert', 'Shattered pelvis', true, 'round', 'month', [], 'crawl'],
      ['Schädel zertrümmert', 'Crushed skull', true, 'instant', null, []],
    ],
    piercing: [
      ['Ohr abgerissen', 'Ear torn off', false, null, 'week', ['observation']],
      ['Hand durchbohrt', 'Hand impaled', false, null, 'week', ['firearms', 'closecombat']],
      ['Auge durchbohrt', 'Pierced eye', false, null, 'month', ['firearms', 'observation']],
      ['Schulter getroffen', 'Shoulder hit', false, null, 'week', ['mobility', 'firearms']],
      ['Bauchwunde, blutet', 'Bleeding gut', true, 'shift', 'week', [], 'reopen'],
      ['Schädel angebrochen', 'Cracked skull', true, 'shift', 'week', ['observation', 'tech']],
      ['Lunge durchstoßen', 'Punctured lung', true, 'shift', 'month', ['stamina', 'mobility']],
      ['Kopfschuss', 'Shot through the head', true, 'instant', null, []],
      ['Schwere Organverletzung', 'Massive organ damage', true, 'round', 'month', [], 'crawl'],
      ['Herz durchbohrt', 'Pierced heart', true, 'instant', null, []],
      ['Bein abgetrennt', 'Severed leg', true, 'shift', 'permanent', [], 'crawl'],
      ['Kopf zerschmettert', 'Shattered head', true, 'instant', null, []],
    ],
  };
  // Kritische Stresseffekte (eigene Kurzfassung), Wurf mit dem Empathie-Würfel; 6+ = letzter Eintrag
  const BR_STRESS = {
    human: {
      de: ['Lähmende Angst: völlig handlungsunfähig', 'Verzweiflung: nur noch in Sicherheit bringen, keine Proben', 'Aufgeben: ergibt sich dem Gegner oder dem Problem', 'Ausrasten gegen eine befreundete oder neutrale Person in der Nähe', 'Abhauen: verlässt die Szene, arbeitet nicht mehr am Fall', 'Zittern: Nachteil auf alle Proben, kein Pushen'],
      en: ['Paralysed by fear: unable to act at all', 'Despair: only move to safety, no skill rolls', 'Give up: surrenders to the opponent or the problem', 'Lashes out at a friendly or neutral person nearby', 'Walks out: leaves the scene, stops working the case', 'The shakes: disadvantage on all rolls, no pushing'],
    },
    replicant: {
      de: ['Raserei: greift die nächste Person an, bis einer gebrochen ist', 'Lebenswille erlischt: bricht zusammen, völlig handlungsunfähig', 'Verzweiflung: nur noch in Sicherheit bringen, keine Proben', 'Selbstverletzung: 1 Schaden', 'Drang nach Nähe: muss mit jemandem reden, keine Proben', 'Über sich hinaus: sofort eine Bonusaktion mit Vorteil, danach Zusammenbruch'],
      en: ['Frenzy: attacks the nearest person until someone is broken', 'Loses the will to live: collapses, unable to act', 'Despair: only move to safety, no skill rolls', 'Self-harm: 1 damage', 'Urge to connect: must talk to someone, no skill rolls', 'Beyond limits: an immediate bonus action with advantage, then collapse'],
    },
  };
  const BR_COST = { 6: 5, 8: 10, 10: 15 }; // Menschlichkeitspunkte für die nächste Stufe (D→C, C→B, B→A)
  const BR_MODS = { veryeasy: 2, easy: 1, regular: 0, hard: -1, veryhard: -2 };

  function brCount(d) { return d >= 10 ? 2 : d >= 6 ? 1 : 0; }
  function dieLabel(n) { return n ? 'W' + n : '–'; }

  function brDerive(ch) {
    const s = ch.stats;
    // Alle Fertigkeiten beginnen bei D (W6)
    for (const [id] of BR_SKILLS) if (!ch.skills[id]) ch.skills[id] = 6;
    const rep = ch.replicant ? 2 : 0;
    ch.hp.max = Math.max(1, Math.ceil((s.STR + s.AGI) / 4) + rep);
    ch.resolve = ch.resolve || { cur: 0, max: 0 };
    ch.resolve.max = Math.max(1, Math.ceil((s.INT + s.EMP) / 4) - rep - (ch.resolveLoss | 0));
    ch.crits = ch.crits || [];
    if (ch.humanityPts === undefined) ch.humanityPts = 0;
    if (ch.promotion === undefined) ch.promotion = 0;
    ch.resolve.cur = Math.min(ch.resolve.cur, ch.resolve.max);
    ch.fate = ch.fate || { cur: 0, max: 0 }; // kein Wiederholungsmechanismus – Pushen übernimmt das
    ch.hp.cur = Math.min(ch.hp.cur, ch.hp.max);
    return ch;
  }

  const brUp = d => DIE_STEPS[Math.min(DIE_STEPS.length - 1, DIE_STEPS.indexOf(d) + 1)];
  /** Startwerte nach Dienstjahren: Attribute ab C, Fertigkeiten ab D, Schlüsselwerte zuerst */
  function brBuild(occ, years, replicant) {
    const y = BR_YEARS.find(x => x[0] === years) || BR_YEARS[1];
    const stats = { STR: 8, AGI: 8, INT: 8, EMP: 8 };
    let inc = y[3] + (replicant ? 1 : 0);
    stats[occ.key] = 10; inc--;
    if (replicant) { const k = occ.key === 'AGI' ? 'STR' : occ.key === 'STR' ? 'AGI' : 'STR'; stats[k] = brUp(stats[k]); inc--; }
    const order = [occ.key].concat(['STR', 'AGI', 'INT', 'EMP'].filter(k => k !== occ.key).sort((a, b) => stats[b] - stats[a]));
    for (let i = 0; inc > 0 && i < 20; i++) { const k = order[i % order.length]; if (stats[k] < 12) { stats[k] = brUp(stats[k]); inc--; } }
    const skills = {}; for (const [id] of BR_SKILLS) skills[id] = 6;
    let sk = y[4];
    for (const id of occ.keySkills) { skills[id] = 8; sk--; }
    const pri = occ.keySkills.concat(occ.extra || []);
    for (let i = 0; sk > 0 && i < 60; i++) { const id = pri[i % pri.length]; if (skills[id] < 12 && (i < pri.length * 2 || occ.keySkills.includes(id))) { skills[id] = brUp(skills[id]); sk--; } else if (i >= pri.length * 3) break; }
    // übrige Steigerungen auf sonst ungenutzte Fertigkeiten
    for (const [id] of BR_SKILLS) { if (sk <= 0) break; if (skills[id] === 6) { skills[id] = 8; sk--; } }
    return { stats, skills, years: y[0], specialties: y[5], promoDie: y[6] };
  }

  function brCreate(opts) {
    const occ = BR_OCCUPATIONS.find(o => o.id === opts.occupation) || BR_OCCUPATIONS[0];
    const replicant = occ.replicantOnly ? true : occ.human ? false : !!opts.replicant;
    const b = brBuild(occ, opts.years, replicant);
    const stats = opts.stats ? Object.assign({}, opts.stats) : b.stats;
    const skills = opts.skills ? Object.assign({}, opts.skills) : b.skills;
    const ch = { system: 'br', name: opts.name || '', occupation: occ.id, age: opts.age || 32, replicant, years: b.years, stats, skills, hp: { cur: 0, max: 0 }, resolve: { cur: 0, max: 0 }, marks: {}, conditions: [], inventory: [], notes: '', humanityPts: 0, promotion: Math.max(0, Dice.die(b.promoDie) - (replicant ? 1 : 0)), crits: [] };
    brDerive(ch);
    ch.hp.cur = ch.hp.max; ch.resolve.cur = ch.resolve.max;
    return ch;
  }

  function brPool(ch, ref, spec) {
    const def = ref.kind === 'skill' ? BR_SKILLS.find(x => x[0] === ref.id) : null;
    const attr = def ? def[3] : ref.id;
    // Fahren nutzt die Manövrierfähigkeit des Fahrzeugs als Attributwürfel (Standard: C)
    let dice = [ref.id === 'driving' ? (ch.vehicleMan || 8) : (ch.stats[attr] || 6)];
    if (def) dice.push(ch.skills[ref.id] || 6);
    const diff = spec.difficulty in BR_MODS ? spec.difficulty : 'regular';
    // Vor- und Nachteile heben sich auf; am Ende zählt höchstens einer
    let mod = Math.sign(BR_MODS[diff]) + ((spec.bonus | 0) > 0 ? 1 : 0) - ((spec.penalty | 0) > 0 ? 1 : 0);
    if (def && (ch.crits || []).some(c => (c.dis || []).includes(ref.id))) mod -= 1;   // kritische Verletzung
    if (hasCondition(ch, 'shakes')) mod -= 1;
    mod = Math.max(-1, Math.min(1, mod));
    dice.sort((a, b) => b - a);
    // Vorteil: dritter Würfel wie der niedrigere; Nachteil: niedrigeren Würfel weglassen
    if (mod > 0) dice.push(dice[dice.length - 1]);
    if (mod < 0 && dice.length > 1) dice.pop();
    return { attr, dice, diff, mod };
  }

  function brCheck(ch, ref, spec) {
    const pool = spec.pool || brPool(ch, ref, spec);
    const rolls = pool.dice.map(n => ({ n, v: Dice.die(n) }));
    return brResult(ch, ref, pool, rolls, false);
  }

  function brResult(ch, ref, pool, rolls, pushed) {
    const successes = rolls.reduce((a, r) => a + brCount(r.v), 0);
    const level = successes >= 2 ? 'crit' : successes === 1 ? 'regular' : 'fail';
    const success = successes > 0;
    const res = {
      system: 'br', ref, base: ref.value, attr: pool.attr, pool, difficulty: pool.diff, rolls, successes, level, success,
      roll: rolls.map(r => r.v).join(' · '), target: pool.dice.map(dieLabel).join(' + '),
      // Pushen ist auch nach einem Erfolg erlaubt (mehr Erfolge), solange ein Würfel ohne Erfolg und ohne 1 liegt.
      // Menschen pushen einmal, Replikanten zweimal; nicht bei gebrochener Figur oder "Zittern".
      canPush: (pushed | 0) < (ch.replicant ? 2 : 1) && rolls.some(r => brCount(r.v) === 0 && r.v !== 1) && !hasCondition(ch, 'shakes') && !hasCondition(ch, 'broken'),
      canLuck: false, luckCost: 0, pushed: !!pushed, pushes: pushed | 0,
    };
    if (success && ref.kind === 'skill') ch.marks[ref.id] = true;
    return res;
  }

  /** Pushen: alle Würfel ohne Erfolg neu werfen. Jede 1 danach kostet 1 Gesundheit (STR/AGI) bzw. 1 Willenskraft (INT/EMP). */
  function brPush(ch, res) {
    // Würfel mit 1 bleiben liegen; alle anderen ohne Erfolg werden neu geworfen
    const rolls = res.rolls.map(r => (brCount(r.v) || r.v === 1 ? r : { n: r.n, v: Dice.die(r.n) }));
    const out = brResult(ch, res.ref, res.pool, rolls, (res.pushes | 0) + 1);
    out.pushed = true; if (res.gear) out.gear = res.gear;
    const ones = rolls.filter(r => r.v === 1).length;
    out.firstRoll = res.roll;
    if (ones) {
      // Stärke/Geschick → Schaden, Intelligenz/Empathie/Fahren → Stress; Replikanten immer Stress
      const physical = (res.attr === 'STR' || res.attr === 'AGI') && res.ref.id !== 'driving' && !ch.replicant;
      const eff = physical ? brHarm(ch, ones, 'damage') : brHarm(ch, ones, 'stress');
      out.pushCost = { kind: physical ? 'hp' : 'resolve', amount: ones, effects: eff.effects, stress: eff.stressEffect };
    }
    return out;
  }
  /** Schaden oder Stress anwenden (ohne Rüstung). Gebrochen bei 0; Stress → kritischer Stresseffekt */
  function brHarm(ch, n, kind, opts) {
    opts = opts || {};
    const effects = []; let stressEffect = null; let crit = null;
    if (kind === 'stress') {
      if (hasCondition(ch, 'broken_mind')) return { effects: ['no_effect'], before: ch.resolve.cur, after: ch.resolve.cur };
      const before = ch.resolve.cur; ch.resolve.cur = Math.max(0, before - n);
      if (ch.resolve.cur === 0) { addCondition(ch, 'broken_mind'); effects.push('broken_mind'); stressEffect = brStressEffect(ch); }
      return { effects, before, after: ch.resolve.cur, stressEffect };
    }
    const before = ch.hp.cur;
    if (before === 0 && n > 0) crit = brCritInjury(ch, opts.critDie || 6, opts.type || 'crushing', 0); // weiterer Schaden an Gebrochenen → automatisch kritisch
    ch.hp.cur = Math.max(0, before - n);
    if (ch.hp.cur === 0 && before > 0) { addCondition(ch, 'broken'); effects.push('broken'); }
    return { effects, before, after: ch.hp.cur, crit };
  }
  /** Kritischer Stresseffekt: Empathie-Würfel; bei einer 1 sinkt die maximale Willenskraft dauerhaft */
  function brStressEffect(ch) {
    const die = ch.stats.EMP || 6; const r = Dice.die(die);
    const list = BR_STRESS[ch.replicant ? 'replicant' : 'human'];
    const i = Math.min(6, r) - 1;
    let permanent = false;
    if (r === 1) { ch.resolveLoss = (ch.resolveLoss | 0) + 1; permanent = true; brDerive(ch); }
    if (!ch.replicant && i === 5) addCondition(ch, 'shakes');
    if (ch.replicant && i === 3) { ch.hp.cur = Math.max(0, ch.hp.cur - 1); if (ch.hp.cur === 0) addCondition(ch, 'broken'); }
    return { roll: r, die, n: i, de: list.de[i], en: list.en[i], permanent, retired: ch.resolve.max <= 0 };
  }
  /** Kritische Verletzung: Krit-Würfel der Waffe, zusätzliche Würfel bei mehr Erfolgen – bestes (schwerstes) Ergebnis */
  function brCritInjury(ch, die, type, extra) {
    die = DIE_STEPS.includes(die | 0) && die ? die | 0 : 8;
    const table = BR_CRIT[type === 'crushing' ? 'crushing' : 'piercing'];
    const rolls = []; for (let i = 0; i <= (extra | 0); i++) rolls.push(Dice.die(die));
    const r = Math.max(...rolls);
    const row = table[r - 1];
    const c = { id: 'c' + Date.now().toString(36) + r, type, roll: r, rolls, de: row[0], en: row[1], lethal: row[2], save: row[3], heal: row[4], dis: row[5], special: row[6] || '' };
    ch.crits = ch.crits || []; ch.crits.push(c);
    if (c.save === 'instant') { addCondition(ch, 'dead'); ch.hp.cur = 0; }
    else if (c.lethal) addCondition(ch, 'dying');
    return c;
  }
  /** Stress aus einer belastenden Situation: Einsicht-Probe, jeder Erfolg verhindert 1 Punkt */
  function brStress(ch, factor, lang) {
    factor = Math.max(1, Math.min(5, factor | 0 || 1));
    const ref = resolve(ch, 'insight', lang);
    const r = check(ch, { ref }, lang);
    const n = Math.max(0, factor - r.successes);
    const h = n ? brHarm(ch, n, 'stress') : { effects: [], before: ch.resolve.cur, after: ch.resolve.cur };
    return Object.assign(r, { kind: 'stress', factor, stress: n, harm: h, success: n === 0 });
  }
  /** Ruhephase (Downtime, eine Schicht): Menschen +1 Gesundheit, Replikanten +2, +1 bei ärztlicher Versorgung; +1 Willenskraft */
  function brDowntime(ch, opts) {
    opts = opts || {};
    const shifts = Math.max(1, Math.min(10, opts.shifts | 0 || 1));
    const h0 = ch.hp.cur, r0 = ch.resolve.cur;
    const hp = shifts * ((ch.replicant ? 2 : 1) + (opts.medical ? 1 : 0));
    ch.hp.cur = Math.min(ch.hp.max, h0 + hp);
    ch.resolve.cur = Math.min(ch.resolve.max, r0 + shifts);
    if (ch.hp.cur > 0) removeCondition(ch, 'broken');
    if (ch.resolve.cur > 0) { removeCondition(ch, 'broken_mind'); removeCondition(ch, 'shakes'); }
    return { shifts, hp: { before: h0, after: ch.hp.cur }, resolve: { before: r0, after: ch.resolve.cur } };
  }
  /** Fertigkeit mit Menschlichkeitspunkten steigern (D→C 5, C→B 10, B→A 15) */
  function brBuySkill(ch, id) {
    const cur = ch.skills[id] || 6; const cost = BR_COST[cur];
    if (!cost || (ch.humanityPts | 0) < cost) return null;
    ch.humanityPts -= cost; ch.skills[id] = brUp(cur);
    return { id, from: cur, to: ch.skills[id], cost };
  }
  /** Rüstung: zwei Würfel der Rüstungsstufe, jeder Erfolg −1 Schaden */
  function brArmorRoll(ch) {
    const def = defenseBonus(ch);
    if (!def) return null;
    const die = DIE_STEPS[Math.max(1, Math.min(4, def))];
    const rolls = [Dice.die(die), Dice.die(die)];
    return { die, rolls, saved: rolls.reduce((a, v) => a + brCount(v), 0) };
  }

  /**
   * Gegnerangriff (Blade Runner): Nahkampf = vergleichende Probe (Sieger trifft, auch der Verteidiger; Gleichstand: niemand),
   * Fernkampf = einfache Probe der Gegnerseite. Schaden = Grundschaden + je weiterem Erfolg 1; ab 2 Erfolgen (bzw. 2 mehr) kritisch.
   */
  function brNpcAttack(ch, spec, lang) {
    const de = lang !== 'en';
    const die = v => (DIE_STEPS.includes(v | 0) && v ? v | 0 : 8);
    const npcDice = [die(spec.npcAttr), die(spec.npcValue)];
    if (spec.bonus | 0) npcDice.push(Math.min(...npcDice));
    const nr = npcDice.map(n => ({ n, v: Dice.die(n) }));
    const ns = nr.reduce((a, r) => a + brCount(r.v), 0);
    const ranged = !!spec.ranged;
    const base = Math.max(0, Math.min(6, parseInt(spec.damage, 10) || 1));
    const type = spec.dmgType === 'crushing' || (!ranged && spec.dmgType !== 'piercing') ? 'crushing' : 'piercing';
    const critDie = die(spec.critDie || (type === 'crushing' ? spec.npcAttr : 8));
    let r; let net;
    if (ranged) {
      net = ns;
      r = { system: 'br', ref: { kind: 'none', id: 'none', label: spec.npc || '?' }, base: 0, rolls: nr, successes: ns, level: ns >= 2 ? 'crit' : ns ? 'regular' : 'fail', roll: nr.map(x => x.v).join(' · '), target: npcDice.map(dieLabel).join(' + '), difficulty: 'regular' };
    } else {
      let ref = null;
      const eq = (Array.isArray(ch.inventory) ? ch.inventory : []).find(x => x && x.equipped && x.type === 'weapon' && x.qty > 0 && x.skill === 'closecombat');
      ref = resolve(ch, 'closecombat', lang);
      r = check(ch, { ref, noGear: !eq }, lang);
      delete ch.marks.closecombat; // Haken nur bei eigenem Angriff
      net = ns - r.successes;
      if (net < 0 && r.successes) {
        r.counter = true;
        r.counterDmg = (eq && parseInt(eq.damage, 10) || 1) + (-net - 1);
        r.counterCrit = -net >= 2;
      }
    }
    const hit = net >= 1;
    Object.assign(r, {
      kind: 'defense', npc: spec.npc || (de ? 'Gegner' : 'Enemy'), ranged, hit, success: !hit, canPush: false, canLuck: false, pushed: false,
      npcRoll: nr.map(x => x.v).join(' · '), npcDice: nr, npcSuccesses: ns,
      brDmg: hit ? { base, amount: base + net - 1, crit: net >= 2, extra: Math.max(0, net - 2), critDie, type } : null,
    });
    return r;
  }
  /** Treffer anwenden: Rüstungswurf, Schaden, ggf. kritische Verletzung */
  function brApplyHit(ch, d) {
    const armor = brArmorRoll(ch);
    const amount = Math.max(0, d.amount - (armor ? armor.saved : 0));
    const out = { amount, raw: d.amount, armor, crit: null, effects: [] };
    if (amount <= 0) return out; // Rüstung hält alles ab – auch die kritische Verletzung
    const h = brHarm(ch, amount, 'damage', { critDie: d.critDie, type: d.type });
    out.effects = h.effects; out.before = h.before; out.after = h.after; out.crit = h.crit;
    if (d.crit) out.crit = brCritInjury(ch, d.critDie, d.type, d.extra);
    return out;
  }
  function brHitReport(o, lang) {
    const de = lang !== 'en';
    let s = de ? `Treffer: ${o.raw} Schaden` : `Hit: ${o.raw} damage`;
    if (o.armor) s += de ? ` – Rüstung (2×W${o.armor.die}: ${o.armor.rolls.join(', ')}) hält ${o.armor.saved} ab` : ` – armor (2×D${o.armor.die}: ${o.armor.rolls.join(', ')}) stops ${o.armor.saved}`;
    s += de ? ` ⇒ −${o.amount} Gesundheit` : ` ⇒ −${o.amount} Health`;
    if (o.effects.includes('broken')) s += de ? ', GEBROCHEN' : ', BROKEN';
    if (o.crit) s += (de ? ' | Kritische Verletzung: ' : ' | Critical injury: ') + o.crit[de ? 'de' : 'en'] + (o.crit.lethal ? (de ? ' (TÖDLICH ohne Behandlung)' : ' (LETHAL unless treated)') : '');
    return s;
  }
  function brCritText(c, lang) {
    const de = lang !== 'en';
    const save = { round: de ? 'Runde' : 'Round', shift: de ? 'Schicht' : 'Shift', instant: de ? 'sofort' : 'instant' }[c.save];
    return `${c[de ? 'de' : 'en']}${c.lethal ? (de ? ` – tödlich, Frist: ${save}` : ` – lethal, time limit: ${save}`) : ''}${c.heal ? (de ? `, Heilung ${c.heal} Tage` : `, heals in ${c.heal} days`) : ''}${c.special ? ` – ${c.special}` : ''}`;
  }

  function brValueText(ch, ref, difficulty, extra) {
    const pool = brPool(ch, ref, Object.assign({ difficulty }, extra || {}));
    return pool.dice.map(dieLabel).join(' + ');
  }

  function brReport(res, lang) {
    const de = lang !== 'en';
    const lvl = res.level === 'crit' ? (de ? 'KRITISCHER ERFOLG' : 'CRITICAL SUCCESS') : res.success ? (de ? 'ERFOLG' : 'SUCCESS') : (de ? 'MISSERFOLG' : 'FAILURE');
    let s = `${res.ref.label} (${res.target}): ${de ? 'gewürfelt' : 'rolled'} ${res.roll} → ${res.successes} ${de ? (res.successes === 1 ? 'Erfolg' : 'Erfolge') : (res.successes === 1 ? 'success' : 'successes')} → ${lvl}`;
    if (res.pushed) {
      s = (de ? 'GEPUSHT – ' : 'PUSHED – ') + s;
      if (res.pushCost) s += de ? ` (Preis: −${res.pushCost.amount} ${res.pushCost.kind === 'hp' ? 'Gesundheit' : 'Willenskraft'})` : ` (cost: −${res.pushCost.amount} ${res.pushCost.kind === 'hp' ? 'health' : 'resolve'})`;
    }
    if (res.kind === 'defense' && res.ranged) {
      const n = res.npcSuccesses;
      s = de ? `${res.npc} schießt (${res.target}): gewürfelt ${res.npcRoll} → ${n} ${n === 1 ? 'Erfolg' : 'Erfolge'} ⇒ ${res.hit ? 'GETROFFEN' : 'verfehlt'}` : `${res.npc} shoots (${res.target}): rolled ${res.npcRoll} → ${n} success${n === 1 ? '' : 'es'} ⇒ ${res.hit ? 'HIT' : 'missed'}`;
    } else if (res.kind === 'defense' && res.npcDice) {
      const n = res.npcSuccesses;
      s = (de ? `Nahkampf gegen ${res.npc}: ` : `Close combat vs ${res.npc}: `) + s + (de ? ` | ${res.npc}: ${res.npcRoll} (${n}) ⇒ ${res.hit ? 'GETROFFEN' : res.counter ? 'Gegner getroffen' : 'niemand getroffen'}` : ` | ${res.npc}: ${res.npcRoll} (${n}) ⇒ ${res.hit ? 'HIT' : res.counter ? 'enemy hit' : 'nobody hit'}`);
    } else if (res.kind === 'defense') s = (de ? `${res.npc} greift an – Abwehr: ` : `${res.npc} attacks – defense: `) + s + (de ? ` ⇒ ${res.hit ? 'GETROFFEN' : 'abgewehrt'}` : ` ⇒ ${res.hit ? 'HIT' : 'defended'}`);
    if (res.opposed) {
      s += de ? ` | gegen ${res.npc.name} ${res.npc.skill}: ${res.npc.roll} (${res.npc.successes})` : ` | vs ${res.npc.name} ${res.npc.skill}: ${res.npc.roll} (${res.npc.successes})`;
      s += ' ⇒ ' + ({ player: de ? 'Spielfigur gewinnt' : 'character wins', npc: de ? 'NSC gewinnt' : 'NPC wins', none: de ? 'niemand gewinnt' : 'nobody wins' }[res.winner]);
    }
    return s;
  }

  function brSummary(ch, lang) {
    const de = lang !== 'en'; const sys = system('br');
    const occ = BR_OCCUPATIONS.find(o => o.id === ch.occupation);
    return [
      `Name: ${ch.name || '?'} – ${occ ? occ[de ? 'de' : 'en'] : ch.occupation}${ch.replicant ? (de ? ' (Replikant – geheim, sofern die Spielfigur es nicht weiß)' : ' (replicant)') : ''}, ${ch.age}`,
      `${de ? 'Eigenschaften' : 'Attributes'}: ${sys.stats.map(k => `${sys.statNames[de ? 'de' : 'en'][k]} ${dieLabel(ch.stats[k])}`).join(', ')}`,
      `${de ? 'Gesundheit' : 'Health'} ${ch.hp.cur}/${ch.hp.max}, ${de ? 'Willenskraft' : 'Resolve'} ${ch.resolve.cur}/${ch.resolve.max}`,
      `${de ? 'Fertigkeiten' : 'Skills'}: ` + BR_SKILLS.filter(([id]) => ch.skills[id]).map(([id]) => `${skillLabel('br', id, lang)} ${dieLabel(ch.skills[id])}`).join(', '),
    ].concat(ch.conditions.length ? [`${de ? 'Zustände' : 'Conditions'}: ${ch.conditions.join(', ')}`] : [])
      .concat(ch.inventory.length ? [`${de ? 'Ausrüstung' : 'Inventory'}: ${inventoryText(ch, lang)}`] : []).join('\n');
  }

  /** Sitzungsende: Blade Runner steigert nicht über Haken, sondern über Menschlichkeitspunkte (siehe brBuySkill) */
  function brImprove(ch) {
    ch.marks = {};
    return { skills: [], sanGain: null, br: { humanity: ch.humanityPts | 0, promotion: ch.promotion | 0 } };
  }
  /** Punkte vergeben/abziehen: Beförderung (nie unter 0) und Menschlichkeit */
  function brAward(ch, cmd) {
    const p = Math.max(-5, Math.min(10, parseInt(cmd.promotion, 10) || 0));
    const h = Math.max(-5, Math.min(10, parseInt(cmd.humanity, 10) || 0));
    const p0 = ch.promotion | 0, h0 = ch.humanityPts | 0;
    ch.promotion = Math.max(0, p0 + p); ch.humanityPts = Math.max(0, h0 + h);
    return { promotion: [p0, ch.promotion], humanity: [h0, ch.humanityPts], baseline: ch.replicant && p < 0 && ch.promotion === 0 };
  }
  /** Eigener Treffer gegen ein Ziel: Grundschaden + je weiterem Erfolg 1; ab 2 Erfolgen kritische Verletzung (Krit-Würfel) */
  function brPlayerHit(ch, res, gear, lang) {
    const de = lang !== 'en';
    const net = res.opposed ? res.net : res.successes;
    if (!(net > 0) || !res.ref || !['closecombat', 'firearms'].includes(res.ref.id)) return null;
    const base = (gear && parseInt(gear.damage, 10)) || 1;
    const amount = base + (gear ? gear.dmgBonus | 0 : 0) + net - 1;
    const crushing = res.ref.id === 'closecombat' && !(gear && /messer|klinge|schwert|knife|blade|sword|katana|dolch|dagger/i.test(gear.name || ''));
    let line = de ? `Schaden gegen das Ziel${gear ? ' mit ' + gear.name : ''}: ${amount}` : `Damage to the target${gear ? ' with ' + gear.name : ''}: ${amount}`;
    if (net >= 2) {
      const die = (gear && DIE_STEPS.includes(gear.critDie | 0) && gear.critDie | 0) || (crushing ? ch.stats.STR : 8);
      const rolls = []; for (let i = 0; i <= net - 2; i++) rolls.push(Dice.die(die));
      const row = BR_CRIT[crushing ? 'crushing' : 'piercing'][Math.max(...rolls) - 1];
      line += de ? ` + kritische Verletzung (W${die}: ${rolls.join('/')}): ${row[0]}${row[2] ? ' – tödlich ohne Behandlung' : ''}` : ` + critical injury (D${die}: ${rolls.join('/')}): ${row[1]}${row[2] ? ' – lethal unless treated' : ''}`;
    }
    return line;
  }

  function brOpposed(ch, spec, lang) {
    const mine = check(ch, { name: spec.name, ref: spec.ref, bonus: spec.bonus, penalty: spec.penalty, difficulty: 'regular' }, lang);
    if (mine.error) return mine;
    const sk = DIE_STEPS.includes(spec.npcValue | 0) && spec.npcValue ? spec.npcValue | 0 : 8;
    const at = DIE_STEPS.includes(spec.npcAttr | 0) && spec.npcAttr ? spec.npcAttr | 0 : 8;
    const rolls = [at, sk].map(n => Dice.die(n));
    const ns = rolls.reduce((a, v) => a + brCount(v), 0);
    const npc = { name: spec.npcName || 'NSC', skill: spec.vs || '', value: sk, roll: rolls.join(' · '), successes: ns, level: ns >= 2 ? 'crit' : ns ? 'regular' : 'fail' };
    // Jeder Erfolg des Gegenübers hebt einen eigenen auf; Gleichstand = die aktive Partei scheitert
    const net = mine.successes - ns;
    const winner = net > 0 ? 'player' : 'none';
    return Object.assign(mine, { opposed: true, npc, winner, net, success: winner === 'player', level: net >= 2 ? 'crit' : net > 0 ? 'regular' : 'fail' });
  }


  // ================================================================ Cyberpunk 2020
  // 'cp' – Regeln aus Cyberpunk 2020: Attribut + Fertigkeit + W10 gegen Schwierigkeit 10/15/20/25/30.
  // Natürliche 10: ein weiterer W10 wird addiert; natürliche 1: automatischer Fehlschlag, Patzerwurf (W10, ab 5 echter Patzer).
  // [id, en, de, Attribut, IP-Multiplikator, Rolle (nur Spezialfähigkeiten)]
  const CP_SKILLS = [
    // Spezialfähigkeiten der Rollen
    ['authority', 'Authority', 'Autorität', 'COOL', 1, 'cop'],
    ['charisma', 'Charismatic Leadership', 'Charismatische Führung', 'COOL', 1, 'rocker'],
    ['combatsense', 'Combat Sense', 'Kampfgespür', 'INT', 1, 'solo'],
    ['credibility', 'Credibility', 'Glaubwürdigkeit', 'COOL', 1, 'media'],
    ['family', 'Family', 'Familie', 'COOL', 1, 'nomad'],
    ['interface', 'Interface', 'Interface', 'INT', 1, 'netrunner'],
    ['juryrig', 'Jury Rig', 'Improvisieren', 'TECH', 1, 'techie'],
    ['medtech', 'Medical Tech', 'Medizintechnik', 'TECH', 1, 'medtech'],
    ['resources', 'Resources', 'Ressourcen', 'COOL', 1, 'corp'],
    ['streetdeal', 'Streetdeal', 'Straßengeschäfte', 'COOL', 1, 'fixer'],
    // ATTR
    ['grooming', 'Personal Grooming', 'Körperpflege', 'ATTR', 1],
    ['wardrobe', 'Wardrobe & Style', 'Garderobe & Stil', 'ATTR', 1],
    // BODY
    ['endurance', 'Endurance', 'Ausdauer', 'BODY', 1],
    ['strength', 'Strength Feat', 'Kraftakt', 'BODY', 1],
    ['swimming', 'Swimming', 'Schwimmen', 'BODY', 1],
    // COOL
    ['interrogation', 'Interrogation', 'Verhör', 'COOL', 1],
    ['intimidate', 'Intimidate', 'Einschüchtern', 'COOL', 1],
    ['oratory', 'Oratory', 'Redekunst', 'COOL', 1],
    ['resisttorture', 'Resist Torture/Drugs', 'Folter/Drogen widerstehen', 'COOL', 1],
    ['streetwise', 'Streetwise', 'Straßenwissen', 'COOL', 1],
    // EMP
    ['humanperception', 'Human Perception', 'Menschenkenntnis', 'EMP', 1],
    ['interview', 'Interview', 'Befragen', 'EMP', 1],
    ['leadership', 'Leadership', 'Führung', 'EMP', 1],
    ['seduction', 'Seduction', 'Verführen', 'EMP', 1],
    ['social', 'Social', 'Umgangsformen', 'EMP', 1],
    ['persuasion', 'Persuasion & Fast Talk', 'Überreden & Schwatzen', 'EMP', 1],
    ['perform', 'Perform', 'Auftreten', 'EMP', 1],
    // INT
    ['accounting', 'Accounting', 'Buchhaltung', 'INT', 1],
    ['anthropology', 'Anthropology', 'Anthropologie', 'INT', 1],
    ['awareness', 'Awareness/Notice', 'Wahrnehmung', 'INT', 1],
    ['biology', 'Biology', 'Biologie', 'INT', 1],
    ['botany', 'Botany', 'Botanik', 'INT', 1],
    ['chemistry', 'Chemistry', 'Chemie', 'INT', 1],
    ['composition', 'Composition', 'Texten & Komponieren', 'INT', 1],
    ['diagnose', 'Diagnose Illness', 'Diagnose', 'INT', 1],
    ['education', 'Education & General Knowledge', 'Bildung & Allgemeinwissen', 'INT', 1],
    ['expert', 'Expert', 'Fachwissen', 'INT', 1],
    ['gamble', 'Gamble', 'Glücksspiel', 'INT', 1],
    ['geology', 'Geology', 'Geologie', 'INT', 1],
    ['hideevade', 'Hide/Evade', 'Verstecken/Abhängen', 'INT', 1],
    ['history', 'History', 'Geschichte', 'INT', 1],
    ['language', 'Know Language', 'Fremdsprache', 'INT', 1],
    ['library', 'Library Search', 'Datenbanksuche', 'INT', 1],
    ['mathematics', 'Mathematics', 'Mathematik', 'INT', 1],
    ['physics', 'Physics', 'Physik', 'INT', 1],
    ['programming', 'Programming', 'Programmieren', 'INT', 1],
    ['shadow', 'Shadow/Track', 'Beschatten/Verfolgen', 'INT', 1],
    ['stockmarket', 'Stock Market', 'Börse', 'INT', 1],
    ['sysknow', 'System Knowledge', 'Netzkenntnis', 'INT', 1],
    ['teaching', 'Teaching', 'Lehren', 'INT', 1],
    ['survival', 'Wilderness Survival', 'Überleben in der Wildnis', 'INT', 1],
    ['zoology', 'Zoology', 'Zoologie', 'INT', 1],
    // REF
    ['archery', 'Archery', 'Bogenschießen', 'REF', 1],
    ['athletics', 'Athletics', 'Athletik', 'REF', 1],
    ['brawling', 'Brawling', 'Faustkampf', 'REF', 1],
    ['dance', 'Dance', 'Tanzen', 'REF', 1],
    ['dodge', 'Dodge & Escape', 'Ausweichen & Entkommen', 'REF', 1],
    ['driving', 'Driving', 'Fahren', 'REF', 1],
    ['fencing', 'Fencing', 'Fechten', 'REF', 1],
    ['handgun', 'Handgun', 'Pistole', 'REF', 1],
    ['heavyweapons', 'Heavy Weapons', 'Schwere Waffen', 'REF', 1],
    ['martialarts', 'Martial Arts', 'Kampfsport', 'REF', 2],
    ['melee', 'Melee', 'Nahkampfwaffen', 'REF', 1],
    ['motorcycle', 'Motorcycle', 'Motorrad', 'REF', 1],
    ['heavymachinery', 'Operate Heavy Machinery', 'Schwere Maschinen', 'REF', 1],
    ['pilotgyro', 'Pilot (Gyro)', 'Pilot (Gyro)', 'REF', 3],
    ['pilotfixed', 'Pilot (Fixed Wing)', 'Pilot (Flugzeug)', 'REF', 2],
    ['pilotdirigible', 'Pilot (Dirigible)', 'Pilot (Luftschiff)', 'REF', 2],
    ['pilotav', 'Pilot (Vectored Thrust)', 'Pilot (Schubvektor/AV)', 'REF', 3],
    ['rifle', 'Rifle', 'Gewehr', 'REF', 1],
    ['stealth', 'Stealth', 'Heimlichkeit', 'REF', 2],
    ['smg', 'Submachinegun', 'Maschinenpistole', 'REF', 1],
    // TECH
    ['aerotech', 'Aero Tech', 'Luftfahrttechnik', 'TECH', 2],
    ['avtech', 'AV Tech', 'AV-Technik', 'TECH', 3],
    ['basictech', 'Basic Tech', 'Grundlagentechnik', 'TECH', 2],
    ['cryotank', 'Cryotank Operation', 'Kryotank bedienen', 'TECH', 1],
    ['deckdesign', 'Cyberdeck Design', 'Cyberdeck-Design', 'TECH', 2],
    ['cybertech', 'CyberTech', 'Cybertechnik', 'TECH', 2],
    ['demolitions', 'Demolitions', 'Sprengstoffe', 'TECH', 2],
    ['disguise', 'Disguise', 'Verkleiden', 'TECH', 1],
    ['electronics', 'Electronics', 'Elektronik', 'TECH', 1],
    ['elecsecurity', 'Electronic Security', 'Elektronische Sicherheit', 'TECH', 2],
    ['firstaid', 'First Aid', 'Erste Hilfe', 'TECH', 1],
    ['forgery', 'Forgery', 'Fälschen', 'TECH', 1],
    ['gyrotech', 'Gyro Tech', 'Gyro-Technik', 'TECH', 3],
    ['paint', 'Paint or Draw', 'Malen & Zeichnen', 'TECH', 1],
    ['photofilm', 'Photo & Film', 'Foto & Film', 'TECH', 1],
    ['pharma', 'Pharmaceuticals', 'Pharmazie', 'TECH', 2],
    ['picklock', 'Pick Lock', 'Schlösser knacken', 'TECH', 1],
    ['pickpocket', 'Pick Pocket', 'Taschendiebstahl', 'TECH', 1],
    ['instrument', 'Play Instrument', 'Instrument spielen', 'TECH', 1],
    ['weaponsmith', 'Weaponsmith', 'Waffenschmied', 'TECH', 2],
  ];
  const CP_STATS = ['INT', 'REF', 'TECH', 'COOL', 'ATTR', 'LUCK', 'MA', 'BODY', 'EMP'];
  // Rollen mit ihren zehn Karrierefertigkeiten (die erste ist die Spezialfähigkeit), Hauptattributen und Startausrüstung (eigene Auswahl)
  const CP_OCCUPATIONS = [
    { id: 'solo', en: 'Solo', de: 'Solo (Söldner/in)', key: ['REF', 'BODY', 'COOL'], career: ['combatsense', 'awareness', 'handgun', 'brawling', 'melee', 'weaponsmith', 'rifle', 'athletics', 'smg', 'stealth'],
      ability: { de: 'Kampfgespür: wird zu Initiative und Wahrnehmung addiert', en: 'Combat Sense: added to Initiative and Awareness' }, armor: { head: 14, torso: 18, rarm: 18, larm: 18, rleg: 0, lleg: 0 },
      equipment: ['Schwere Pistole (3W6, WA 0)', 'Sturmgewehr (5W6, WA +1)', 'Mittlere Panzerjacke (SP 18)', 'Stahlhelm (SP 14)', 'Kampfmesser (1W6)'] },
    { id: 'rocker', en: 'Rockerboy', de: 'Rockerboy (Rebell/in mit Gitarre)', key: ['COOL', 'EMP', 'ATTR'], career: ['charisma', 'awareness', 'perform', 'wardrobe', 'composition', 'brawling', 'instrument', 'streetwise', 'persuasion', 'seduction'],
      ability: { de: 'Charismatische Führung: bewegt Menschenmengen (Stufe² × 200 Leute)', en: 'Charismatic Leadership: sways crowds (level² × 200 people)' }, armor: { head: 0, torso: 14, rarm: 14, larm: 14, rleg: 0, lleg: 0 },
      equipment: ['Gitarre mit Verstärker', 'Mittlere Pistole (2W6+1)', 'Leichte Panzerjacke (SP 14)'] },
    { id: 'netrunner', en: 'Netrunner', de: 'Netrunner (Hacker/in)', key: ['INT', 'TECH', 'REF'], career: ['interface', 'awareness', 'basictech', 'education', 'sysknow', 'cybertech', 'deckdesign', 'composition', 'electronics', 'programming'],
      ability: { de: 'Interface: bedient die Menüfunktionen im Netz', en: 'Interface: operates Menu functions in the Net' }, armor: { head: 0, torso: 10, rarm: 0, larm: 0, rleg: 0, lleg: 0 },
      equipment: ['Cyberdeck', 'Interface-Stecker', 'Leichte Pistole (1W6+1)', 'Kevlar-Weste (SP 10)'] },
    { id: 'techie', en: 'Techie', de: 'Techie (Bastler/in)', key: ['TECH', 'INT', 'REF'], career: ['juryrig', 'awareness', 'basictech', 'cybertech', 'teaching', 'education', 'electronics', 'aerotech', 'elecsecurity', 'weaponsmith'],
      ability: { de: 'Improvisieren: repariert oder verändert alles für 1W6 Runden pro Stufe', en: 'Jury Rig: repairs or alters anything for 1D6 turns per level' }, armor: { head: 0, torso: 14, rarm: 14, larm: 14, rleg: 0, lleg: 0 },
      equipment: ['Werkzeugkoffer', 'Schrotflinte (4W6)', 'Leichte Panzerjacke (SP 14)'] },
    { id: 'medtech', en: 'Medtechie', de: 'Medtech (Straßenärzt/in)', key: ['TECH', 'INT', 'COOL'], career: ['medtech', 'awareness', 'basictech', 'diagnose', 'education', 'cryotank', 'library', 'pharma', 'zoology', 'humanperception'],
      ability: { de: 'Medizintechnik: große Operationen, Wiederherstellung, Cyberware einsetzen', en: 'Medical Tech: major surgery and medical repairs' }, armor: { head: 0, torso: 14, rarm: 14, larm: 14, rleg: 0, lleg: 0 },
      equipment: ['Medkit', 'Leichte Pistole (1W6+1)', 'Leichte Panzerjacke (SP 14)'] },
    { id: 'media', en: 'Media', de: 'Media (Reporter/in)', key: ['INT', 'COOL', 'EMP'], career: ['credibility', 'awareness', 'composition', 'education', 'persuasion', 'humanperception', 'social', 'streetwise', 'photofilm', 'interview'],
      ability: { de: 'Glaubwürdigkeit: das Publikum glaubt, was du berichtest', en: 'Credibility: people believe what you report' }, armor: { head: 0, torso: 10, rarm: 0, larm: 0, rleg: 0, lleg: 0 },
      equipment: ['Kamera', 'Leichte Pistole (1W6+1)', 'Kevlar-Weste (SP 10)'] },
    { id: 'cop', en: 'Cop', de: 'Cop (Polizist/in)', key: ['REF', 'COOL', 'BODY'], career: ['authority', 'awareness', 'handgun', 'humanperception', 'athletics', 'education', 'brawling', 'melee', 'interrogation', 'streetwise'],
      ability: { de: 'Autorität: schüchtert ein und kontrolliert kraft des Amtes', en: 'Authority: intimidates and controls through the badge' }, armor: { head: 0, torso: 18, rarm: 18, larm: 18, rleg: 0, lleg: 0 },
      equipment: ['Dienstpistole (3W6)', 'Schrotflinte (4W6)', 'Mittlere Panzerjacke (SP 18)', 'Dienstmarke', 'Handschellen'] },
    { id: 'corp', en: 'Corporate', de: 'Corporate (Konzernmanager/in)', key: ['INT', 'COOL', 'ATTR'], career: ['resources', 'awareness', 'humanperception', 'education', 'library', 'social', 'persuasion', 'stockmarket', 'wardrobe', 'grooming'],
      ability: { de: 'Ressourcen: verfügt über Mittel und Leute des Konzerns', en: 'Resources: commands corporate assets and people' }, armor: { head: 0, torso: 14, rarm: 14, larm: 14, rleg: 0, lleg: 0 },
      equipment: ['Maßanzug mit Panzerung (SP 14)', 'Leichte Pistole (1W6+1)', 'Firmenausweis'] },
    { id: 'fixer', en: 'Fixer', de: 'Fixer (Vermittler/in)', key: ['COOL', 'INT', 'REF'], career: ['streetdeal', 'awareness', 'forgery', 'handgun', 'brawling', 'melee', 'picklock', 'pickpocket', 'intimidate', 'persuasion'],
      ability: { de: 'Straßengeschäfte: findet und beschafft Leute, Informationen und Waren', en: 'Streetdeal: locates and acquires people, information and goods' }, armor: { head: 0, torso: 14, rarm: 14, larm: 14, rleg: 0, lleg: 0 },
      equipment: ['Schwere Pistole (3W6)', 'Leichte Panzerjacke (SP 14)', '500 Eurodollar'] },
    { id: 'nomad', en: 'Nomad', de: 'Nomade/Nomadin (Clan)', key: ['REF', 'BODY', 'TECH'], career: ['family', 'awareness', 'endurance', 'melee', 'rifle', 'driving', 'basictech', 'survival', 'brawling', 'athletics'],
      ability: { de: 'Familie: ruft so viele Clanmitglieder zu Hilfe wie Stufe × 2', en: 'Family: calls on clan members equal to level × 2' }, armor: { head: 0, torso: 18, rarm: 18, larm: 18, rleg: 0, lleg: 0 },
      equipment: ['Gepanzerter Pick-up', 'Schrotflinte (4W6)', 'Mittlere Panzerjacke (SP 18)', 'Werkzeug'] },
  ];
  // frühere Rollen-IDs (Version vor 2020-Umstellung)
  const CP_LEGACY_OCC = { exec: 'corp', lawman: 'cop' };
  // Schwierigkeiten: leicht 10, durchschnittlich 15, schwierig 20, sehr schwierig 25, fast unmöglich 30
  const CP_DV = { veryeasy: 10, easy: 10, regular: 15, hard: 20, veryhard: 25, impossible: 30 };
  // Entfernungen für Fernkampf
  const CP_RANGE = { pointblank: 10, close: 15, medium: 20, long: 25, extreme: 30 };
  const CP_LOCS = ['head', 'torso', 'rarm', 'larm', 'rleg', 'lleg'];
  const CP_LOC_TEXT = { de: { head: 'Kopf', torso: 'Torso', rarm: 'rechter Arm', larm: 'linker Arm', rleg: 'rechtes Bein', lleg: 'linkes Bein' }, en: { head: 'head', torso: 'torso', rarm: 'right arm', larm: 'left arm', rleg: 'right leg', lleg: 'left leg' } };
  function cpLoc(n) { return n === 1 ? 'head' : n <= 4 ? 'torso' : n === 5 ? 'rarm' : n === 6 ? 'larm' : n <= 8 ? 'rleg' : 'lleg'; }
  /** Körperbau: Schadensreduktion (BTM) und Nahkampf-Schadensbonus */
  function cpBTM(body) { return body <= 2 ? 0 : body <= 4 ? 1 : body <= 7 ? 2 : body <= 9 ? 3 : body <= 10 ? 4 : 5; }
  function cpDmgMod(body) { return body <= 2 ? -2 : body <= 4 ? -1 : body <= 7 ? 0 : body <= 9 ? 1 : body <= 10 ? 2 : body <= 12 ? 4 : body <= 14 ? 6 : 8; }
  /** Wundstufe aus genommenem Schaden (40 Kästchen): 0 unverletzt, 1 leicht, 2 schwer, 3 kritisch, 4–10 tödlich 0–6 */
  function cpWound(ch) { const d = Math.max(0, 40 - ch.hp.cur); return d <= 0 ? 0 : Math.min(10, Math.ceil(d / 4)); }
  function cpWoundKey(w) { return w === 0 ? 'unhurt' : w === 1 ? 'light' : w === 2 ? 'serious' : w === 3 ? 'critical' : 'mortal' + (w - 4); }
  /** Effektives Attribut unter Wundabzügen: schwer REF −2; kritisch REF/INT/COOL halbiert; tödlich gedrittelt (aufgerundet) */
  function cpStat(ch, k) {
    const v = ch.stats[k] || 0; const w = cpWound(ch);
    if (k === 'REF' || k === 'INT' || k === 'COOL') {
      if (w >= 4) return Math.ceil(v / 3);
      if (w === 3) return Math.ceil(v / 2);
      if (w === 2 && k === 'REF') return Math.max(0, v - 2);
    }
    return v;
  }
  function cpDerive(ch) {
    const s = ch.stats;
    ch.hp.max = 40; if (ch.hp.cur === undefined || ch.hp.cur === null) ch.hp.cur = 40;
    ch.hp.cur = Math.max(0, Math.min(40, ch.hp.cur));
    ch.luckPool = ch.luckPool || { cur: s.LUCK || 5, max: s.LUCK || 5 };
    ch.luckPool.max = s.LUCK || 5; ch.luckPool.cur = Math.min(ch.luckPool.cur, ch.luckPool.max);
    ch.hum = ch.hum || { cur: (s.EMP || 5) * 10, max: (s.EMP || 5) * 10 };
    ch.armorLoc = ch.armorLoc || { head: 0, torso: 0, rarm: 0, larm: 0, rleg: 0, lleg: 0 };
    ch.armor = { sp: ch.armorLoc.torso | 0, max: Math.max(ch.armorLoc.torso | 0, (ch.armor && ch.armor.max) | 0) };
    ch.ip = ch.ip || {};
    ch.btm = cpBTM(s.BODY || 5); ch.dmgMod = cpDmgMod(s.BODY || 5);
    ch.run = (s.MA || 5) * 3; ch.leap = Math.floor(ch.run / 4);
    ch.fate = ch.fate || { cur: 0, max: 0 };
    for (const [id] of CP_SKILLS) if (ch.skills[id] === undefined) ch.skills[id] = 0;
    return ch;
  }
  /** Schnellverfahren: je Attribut 1W10, Würfe unter 3 werden wiederholt; die höchsten Werte gehen an die Hauptattribute der Rolle */
  function cpRollStats(occ) {
    const rolls = CP_STATS.map(() => { let r = Dice.die(10); while (r <= 2) r = Dice.die(10); return r; }).sort((a, b) => b - a);
    const order = (occ ? occ.key : []).concat(['REF', 'INT', 'COOL', 'BODY', 'TECH', 'EMP', 'MA', 'LUCK', 'ATTR'].filter(k => !(occ && occ.key.includes(k))));
    const s = {}; order.forEach((k, i) => (s[k] = rolls[i]));
    return s;
  }
  /** Gewürfelte Werte neu verteilen: die höchsten auf die Hauptattribute der Rolle */
  function cpSortStats(raw, occ) {
    const v = CP_STATS.map(k => raw[k] | 0).map(x => Math.max(2, Math.min(10, x || 5))).sort((a, b) => b - a);
    const order = occ.key.concat(['REF', 'INT', 'COOL', 'BODY', 'TECH', 'EMP', 'MA', 'LUCK', 'ATTR'].filter(k => !occ.key.includes(k)));
    const s = {}; order.forEach((k, i) => (s[k] = v[i])); return s;
  }
  /** Karrierepunkte (40) auf die zehn Karrierefertigkeiten, Freizeitpunkte (REF + INT) auf andere */
  function cpAutoSkills(occ, stats) {
    const skills = {}; for (const [id] of CP_SKILLS) skills[id] = 0;
    let pts = 40; const car = occ.career;
    skills[car[0]] = 6; pts -= 6;
    for (let i = 1; pts > 0; i = i % (car.length - 1) + 1) { if (skills[car[i]] < 10) { skills[car[i]]++; pts--; } }
    let pick = (stats.REF || 5) + (stats.INT || 5);
    const pickList = ['dodge', 'awareness', 'handgun', 'athletics', 'brawling', 'streetwise', 'driving', 'firstaid', 'stealth', 'persuasion', 'education', 'melee'].filter(id => !car.includes(id));
    for (let i = 0; pick > 0 && i < 200; i++) { const id = pickList[i % pickList.length]; if (skills[id] < 4) { skills[id]++; pick--; } }
    return skills;
  }
  function cpCreate(opts) {
    const occ = CP_OCCUPATIONS.find(o => o.id === opts.occupation) || CP_OCCUPATIONS[0];
    const stats = opts.stats ? Object.assign({}, opts.stats) : opts.rawStats ? cpSortStats(opts.rawStats, occ) : cpRollStats(occ);
    const skills = opts.skills ? Object.assign({}, opts.skills) : cpAutoSkills(occ, stats);
    const ch = { system: 'cp', v2020: true, name: opts.name || '', occupation: occ.id, age: opts.age || 28, stats, skills, hp: { cur: 40, max: 40 }, marks: {}, conditions: [], inventory: (occ.equipment || []).slice(), notes: '',
      armorLoc: Object.assign({}, occ.armor), ip: {} };
    ch.hum = { cur: stats.EMP * 10, max: stats.EMP * 10 };
    cpDerive(ch);
    return ch;
  }
  /** Alte Cyberpunk-Figuren (vor der Umstellung auf 2020) umwandeln */
  const CP_OLD_SKILL = { evasion: 'dodge', drive: 'driving', perception: 'awareness', localexpert: 'expert', netrunning: 'interface', deduction: 'education', conversation: 'social', trading: 'streetdeal', electronics: 'electronics', concentration: 'resisttorture' };
  function cpMigrate(ch) {
    if (ch.system !== 'cp' || ch.v2020) return false;
    const o = ch.stats || {}; const sk = ch.skills || {};
    if (CP_LEGACY_OCC[ch.occupation]) ch.occupation = CP_LEGACY_OCC[ch.occupation];
    const occ = CP_OCCUPATIONS.find(x => x.id === ch.occupation) || CP_OCCUPATIONS[0];
    const cl = v => Math.max(2, Math.min(10, v | 0));
    ch.stats = { INT: cl(o.INT), REF: cl(Math.max(o.REF | 0, o.DEX | 0)), TECH: cl(o.TECH), COOL: cl(Math.max(o.COOL | 0, o.WILL | 0)), ATTR: cl(o.ATTR || 6), LUCK: cl(o.LUCK), MA: cl(o.MOVE || o.MA || 6), BODY: cl(o.BODY), EMP: cl(o.EMP) };
    const ns = {}; for (const [id] of CP_SKILLS) ns[id] = 0;
    for (const [k, v] of Object.entries(sk)) { const id = CP_OLD_SKILL[k] || k; if (id in ns) ns[id] = Math.max(ns[id], Math.min(10, v | 0)); }
    const sa = occ.career[0];
    ns[sa] = Math.max(ns[sa], Math.max(4, ...occ.career.slice(1).map(id => ns[id] || 0)));
    ch.skills = ns;
    const frac = ch.hp && ch.hp.max ? Math.max(0, Math.min(1, ch.hp.cur / ch.hp.max)) : 1;
    ch.hp = { cur: Math.round(40 * frac), max: 40 };
    const sp = ch.armor ? ch.armor.sp | 0 : 0;
    ch.armorLoc = { head: 0, torso: sp, rarm: sp, larm: sp, rleg: 0, lleg: 0 };
    if (ch.hum) { ch.hum.max = ch.stats.EMP * 10; ch.hum.cur = Math.min(ch.hum.cur, ch.hum.max); }
    removeCondition(ch, 'seriously_wounded');
    ch.v2020 = true; ch.ip = ch.ip || {};
    cpDerive(ch);
    return true;
  }
  function cpBase(ch, ref) {
    if (ref.kind === 'stat') return cpStat(ch, ref.id);
    const def = CP_SKILLS.find(x => x[0] === ref.id);
    let v = (def ? cpStat(ch, def[3]) : 0) + (ch.skills[ref.id] || 0);
    // Kampfgespür des Solos zählt bei Wahrnehmung mit
    if (ref.id === 'awareness') v += ch.skills.combatsense || 0;
    return v;
  }
  /** W10: 10 → noch ein W10 dazu; 1 → automatischer Fehlschlag, Patzerwurf */
  function cpD10() {
    const d = Dice.die(10);
    if (d === 10) { const x = Dice.die(10); return { d, extra: x, value: d + x, crit: true }; }
    if (d === 1) { const f = Dice.die(10); return { d, extra: 0, value: 1, fumble: f >= 5, fumbleRoll: f, autofail: true }; }
    return { d, extra: 0, value: d };
  }
  function cpMod(ch, spec) {
    return (spec.modifier !== undefined ? spec.modifier | 0 : 0) + ((spec.bonus | 0) > 0 ? 2 : 0) - ((spec.penalty | 0) > 0 ? 2 : 0);
  }
  function cpCheck(ch, ref, spec) {
    const diff = spec.difficulty in CP_DV ? spec.difficulty : spec.range in CP_RANGE ? 'regular' : 'regular';
    const dv = spec.dv ? Math.max(5, Math.min(40, spec.dv | 0)) : spec.dc ? Math.max(5, Math.min(40, spec.dc | 0)) : spec.range in CP_RANGE ? CP_RANGE[spec.range] : CP_DV[diff];
    const base = cpBase(ch, ref); const mod = cpMod(ch, spec);
    const r = cpD10();
    const total = base + mod + r.value;
    const success = !r.autofail && total >= dv;
    const level = r.crit && success ? 'crit' : r.fumble ? 'fumble' : success ? 'regular' : 'fail';
    const res = { system: 'cp', ref, base, modifier: mod, difficulty: diff, dv, target: dv, d10: r, roll: total, total, level, success,
      canPush: false, pushed: false, canReroll: false, luckCost: 0, canLuck: false };
    // Glück: Punkte aus dem Glückspool nachträglich addieren (nicht bei einer natürlichen 1)
    if (!success && !r.autofail && ch.luckPool) { res.luckCost = dv - total; res.canLuck = res.luckCost > 0 && res.luckCost <= ch.luckPool.cur; }
    return res;
  }
  function cpValueText(ch, ref, difficulty, extra) {
    extra = extra || {};
    const dv = extra.dv ? extra.dv | 0 : extra.dc ? extra.dc | 0 : extra.range in CP_RANGE ? CP_RANGE[extra.range] : CP_DV[difficulty] || 15;
    const mod = cpMod(ch, extra);
    return `${cpBase(ch, ref) + mod} + W10 · SW ${dv}`;
  }
  function cpOpposed(ch, spec, lang) {
    const mine = check(ch, { name: spec.name, ref: spec.ref, bonus: spec.bonus, penalty: spec.penalty, difficulty: 'regular', dv: 1 }, lang);
    if (mine.error) return mine;
    const nv = Math.max(0, Math.min(30, spec.npcValue | 0 || 10));
    const r = cpD10();
    const npc = { name: spec.npcName || 'NSC', skill: spec.vs || '', value: nv, roll: nv + r.value, d10: r, level: r.crit ? 'crit' : r.fumble ? 'fumble' : 'regular' };
    // Gleichstand: die Verteidigung gewinnt (hier: das Gegenüber)
    const winner = !mine.d10.autofail && mine.total > npc.roll ? 'player' : 'npc';
    mine.canLuck = false; mine.success = winner === 'player';
    mine.level = mine.success ? (mine.d10.crit ? 'crit' : 'regular') : (mine.d10.fumble ? 'fumble' : 'fail');
    return Object.assign(mine, { opposed: true, npc, winner });
  }
  /** Gegnerangriff: Fernkampf gegen Entfernungsschwierigkeit; Nahkampf vergleichend gegen REF + Ausweichen/Nahkampf + W10 (Gleichstand: Verteidigung) */
  function cpNpcAttack(ch, spec, lang) {
    const de = lang !== 'en';
    const bonus = Math.max(0, Math.min(30, spec.bonus | 0 || spec.skill | 0 || 12));
    const a = cpD10();
    const atk = bonus + a.value;
    const ranged = !!spec.ranged;
    let r;
    if (ranged) {
      const dv = spec.range in CP_RANGE ? CP_RANGE[spec.range] : (spec.dv | 0) || 15;
      const hit = !a.autofail && atk >= dv;
      r = { system: 'cp', ref: { kind: 'none', id: 'none', label: spec.npc || '?' }, base: bonus, modifier: 0, difficulty: 'regular', dv, target: dv, d10: a, roll: atk, total: atk, level: hit ? (a.crit ? 'crit' : 'regular') : a.fumble ? 'fumble' : 'fail', success: !hit, canLuck: false, canPush: false };
      Object.assign(r, { hit, npcTarget: dv, range: spec.range || 'close' });
    } else {
      const best = ['dodge', 'melee', 'brawling', 'martialarts', 'fencing'].map(id => resolve(ch, id, lang)).filter(Boolean).sort((x, y) => cpBase(ch, y) - cpBase(ch, x))[0];
      r = cpCheck(ch, best, { dv: atk + 1 });
      const hit = !a.autofail && atk >= r.total;     // Gleichstand gewinnt die Verteidigung
      r.success = !hit; r.canLuck = false; r.dv = atk; r.target = atk;
      r.level = r.success ? (r.d10.crit ? 'crit' : 'regular') : (r.d10.fumble ? 'fumble' : 'fail');
      r.hit = hit;
    }
    return Object.assign(r, { kind: 'defense', npc: spec.npc || (de ? 'Gegner' : 'Enemy'), npcRoll: atk, npcD10: a, ranged, crit: false, location: spec.location });
  }
  /** Schaden nach Freitagnacht-Feuergefecht: Trefferzone, Panzerung (SP), Kopf ×2, BTM (min. 1), Gliedmaßen > 8 ab, Betäubungs- und Todeswurf */
  function cpDamage(ch, amt, opts) {
    const out = { effects: [] };
    const locRoll = Dice.die(10);
    const loc = CP_LOCS.includes(opts.location) ? opts.location : cpLoc(locRoll);
    out.location = loc; out.locRoll = locRoll;
    let dmg = amt; const before = ch.hp.cur;
    if (opts.armor !== false) {
      const sp0 = ch.armorLoc ? ch.armorLoc[loc] | 0 : 0;
      const sp = opts.ap ? Math.floor(sp0 / 2) : sp0;
      if (opts.ap) dmg = Math.floor(dmg / 2);
      out.armor = { sp, loc, absorbed: Math.min(sp, dmg) };
      dmg = Math.max(0, dmg - sp);
      if (dmg > 0 && sp0 > 0 && ch.armorLoc) { ch.armorLoc[loc] = sp0 - 1; out.armor.after = sp0 - 1; } // gestaffelte Durchdringung
    }
    if (dmg > 0) {
      if (loc === 'head') dmg *= 2;
      dmg = Math.max(1, dmg - (ch.btm || 0));
    }
    out.amount = dmg;
    ch.hp.cur = Math.max(0, before - dmg);
    out.before = before; out.after = ch.hp.cur;
    const w = cpWound(ch); out.wound = cpWoundKey(w);
    if (dmg <= 0) return out;
    if (dmg > 8 && loc === 'head') { out.effects.push('dead'); addCondition(ch, 'dead'); ch.hp.cur = 0; out.after = 0; out.limb = 'head'; return out; }
    if (40 - ch.hp.cur >= 41 || (before === 0)) { out.effects.push('dead'); addCondition(ch, 'dead'); return out; }
    let deathLvl = w >= 4 ? w - 4 : -1;
    if (dmg > 8 && loc !== 'torso') { out.limb = loc; out.effects.push('limb_lost'); addCondition(ch, 'limb_lost'); deathLvl = Math.max(0, deathLvl); }
    // Betäubungswurf: W10 ≤ KÖR − Wundabzug
    const stunT = (ch.stats.BODY || 5) - Math.max(0, w - 1);
    const sr = Dice.die(10); out.stun = { roll: sr, target: stunT, ok: sr <= stunT };
    if (!out.stun.ok) { out.effects.push('stunned'); addCondition(ch, 'stunned'); }
    // Todeswurf bei tödlicher Wunde (oder Gliedmaßenverlust): W10 ≤ KÖR − Stufe
    if (deathLvl >= 0) {
      const dr = Dice.die(10); const dt = (ch.stats.BODY || 5) - deathLvl;
      out.death = { roll: dr, target: dt, level: deathLvl, ok: dr <= dt };
      if (out.death.ok) { out.effects.push('mortal'); addCondition(ch, 'mortal'); }
      else { out.effects.push('dead'); addCondition(ch, 'dead'); }
    }
    return out;
  }
  /** Todeswurf in einer weiteren Runde (solange nicht stabilisiert) */
  function cpDeathSave(ch) {
    const w = cpWound(ch); if (w < 4 && !hasCondition(ch, 'limb_lost')) return null;
    const lvl = Math.max(0, w - 4); const r = Dice.die(10); const t = (ch.stats.BODY || 5) - lvl;
    const ok = r <= t; if (!ok) addCondition(ch, 'dead');
    return { roll: r, target: t, level: lvl, ok };
  }
  function cpStabilize(ch) { removeCondition(ch, 'mortal'); addCondition(ch, 'stabilized'); return true; }
  function cpDamageEffects(ch, amt, before) {
    const r = cpDamage(ch, amt, { armor: false, location: 'torso' });
    return r.effects;
  }
  /** Verbesserungspunkte (IP): Stufe steigt, sobald aktuelle Stufe × 10 × Multiplikator erreicht ist (von 0 auf 1: 10) */
  function cpAddIP(ch, id, n) {
    const def = CP_SKILLS.find(x => x[0] === id); if (!def) return null;
    ch.ip = ch.ip || {}; ch.ip[id] = (ch.ip[id] | 0) + Math.max(0, Math.min(200, n | 0));
    const ups = [];
    for (;;) {
      const lv = ch.skills[id] | 0; if (lv >= 10) break;
      const cost = Math.max(1, lv) * 10 * def[4];
      if (ch.ip[id] < cost) break;
      ch.ip[id] -= cost; ch.skills[id] = lv + 1; ups.push(lv + 1);
    }
    return { id, ip: ch.ip[id], ups, next: Math.max(1, ch.skills[id] | 0) * 10 * def[4] };
  }
  function cpImprove(ch) {
    // Sitzungsende: Glückspool füllt sich wieder; Steigerung läuft über IP
    ch.marks = {};
    if (ch.luckPool) ch.luckPool.cur = ch.luckPool.max;
    return { skills: [], sanGain: null };
  }
  function cpRollText(r) {
    const d = r.d10;
    return d.crit ? `10+${d.extra}` : d.autofail ? `1 (${d.fumble ? 'Patzer ' : ''}W10 ${d.fumbleRoll})` : String(d.d);
  }
  function cpReport(res, lang) {
    const de = lang !== 'en';
    const lvl = (levelText(res.level, lang) || '').toUpperCase();
    const m = res.modifier ? ` ${signed(res.modifier)}` : '';
    let s;
    if (res.kind === 'defense') {
      if (res.ranged) return de ? `${res.npc} schießt (${CP_RANGE_TXT.de[res.range] || 'nah'}, SW ${res.npcTarget}): ${res.base} + W10 ${cpRollText(res)} = ${res.npcRoll} ⇒ ${res.hit ? 'GETROFFEN' : 'daneben'}`
        : `${res.npc} shoots (${CP_RANGE_TXT.en[res.range] || 'close'}, DV ${res.npcTarget}): ${res.base} + d10 ${cpRollText(res)} = ${res.npcRoll} ⇒ ${res.hit ? 'HIT' : 'missed'}`;
      s = de ? `${res.npc} greift im Nahkampf an: ${res.npcRoll} – ${res.ref.label} ${res.base}${m} + W10 ${cpRollText(res)} = ${res.total} ⇒ ${res.hit ? 'GETROFFEN' : 'abgewehrt'}`
        : `${res.npc} attacks in melee: ${res.npcRoll} – ${res.ref.label} ${res.base}${m} + d10 ${cpRollText(res)} = ${res.total} ⇒ ${res.hit ? 'HIT' : 'defended'}`;
      return s;
    }
    if (res.opposed) {
      s = `${res.ref.label} (${res.base}${m}): W10 ${cpRollText(res)} → ${res.total} | ${de ? 'gegen' : 'vs'} ${res.npc.name} ${res.npc.skill} ${res.npc.value}: ${res.npc.roll}`;
      return s + ' ⇒ ' + ({ player: de ? 'Spielfigur gewinnt' : 'character wins', npc: de ? 'NSC gewinnt' : 'NPC wins' }[res.winner]);
    }
    s = `${res.ref.label} (${res.base}${m} ${de ? 'gegen SW' : 'vs DV'} ${res.dv}): W10 ${cpRollText(res)} → ${res.total} → ${lvl}`;
    if (res.d10 && res.d10.fumble) s += de ? ' – echter Patzer: etwas geht schief (Waffe fällt, Ladehemmung, Selbst- oder Freundtreffer, Peinlichkeit …)' : ' – real fumble: something goes wrong (dropped weapon, jam, hitting yourself or a friend, embarrassment …)';
    if (res.luckSpent) s += de ? ` (${res.luckSpent} Glück eingesetzt)` : ` (${res.luckSpent} luck spent)`;
    return s;
  }
  const CP_RANGE_TXT = { de: { pointblank: 'Kernschuss', close: 'nah', medium: 'mittel', long: 'weit', extreme: 'extrem' }, en: { pointblank: 'point blank', close: 'close', medium: 'medium', long: 'long', extreme: 'extreme' } };
  const CP_WOUND_TXT = { de: { unhurt: 'unverletzt', light: 'leicht verwundet', serious: 'schwer verwundet (REF −2)', critical: 'kritisch (REF/INT/COOL halbiert)' }, en: { unhurt: 'unhurt', light: 'light wound', serious: 'serious wound (REF −2)', critical: 'critical (REF/INT/COOL halved)' } };
  function cpWoundText(key, lang) {
    const de = lang !== 'en';
    if (key.startsWith('mortal')) return (de ? 'tödlich ' : 'mortal ') + key.slice(6) + (de ? ' (Attribute gedrittelt, Todeswürfe)' : ' (stats at 1/3, death saves)');
    return CP_WOUND_TXT[de ? 'de' : 'en'][key];
  }
  function cpDamageReport(r, lang) {
    const de = lang !== 'en';
    let s = `${de ? 'Treffer' : 'Hit'}: ${CP_LOC_TEXT[de ? 'de' : 'en'][r.location]} (W10 ${r.locRoll})`;
    if (r.armor) s += de ? `, Panzerung SP ${r.armor.sp}${r.armor.after !== undefined ? ` (jetzt ${r.armor.after})` : ''}` : `, armor SP ${r.armor.sp}${r.armor.after !== undefined ? ` (now ${r.armor.after})` : ''}`;
    s += de ? ` ⇒ ${r.amount} Schaden${r.location === 'head' && r.amount > 0 ? ' (Kopf ×2)' : ''}, ${cpWoundText(r.wound, lang)}` : ` ⇒ ${r.amount} damage${r.location === 'head' && r.amount > 0 ? ' (head ×2)' : ''}, ${cpWoundText(r.wound, lang)}`;
    if (r.limb) s += de ? (r.limb === 'head' ? ' | KOPF ZERSTÖRT – tot' : ' | GLIEDMASSE ABGETRENNT/ZERSCHMETTERT') : (r.limb === 'head' ? ' | HEAD DESTROYED – dead' : ' | LIMB SEVERED/CRUSHED');
    if (r.stun) s += de ? ` | Betäubungswurf ${r.stun.roll}/${r.stun.target}: ${r.stun.ok ? 'bleibt bei Bewusstsein' : 'BETÄUBT – außer Gefecht, jede Runde neuer Wurf'}` : ` | stun save ${r.stun.roll}/${r.stun.target}: ${r.stun.ok ? 'stays up' : 'STUNNED – out of action, new save each turn'}`;
    if (r.death) s += de ? ` | Todeswurf ${r.death.roll}/${r.death.target}: ${r.death.ok ? 'überlebt diese Runde – stabilisieren!' : 'STIRBT'}` : ` | death save ${r.death.roll}/${r.death.target}: ${r.death.ok ? 'survives this turn – stabilise!' : 'DIES'}`;
    return s;
  }
  function cpSummary(ch, lang) {
    const de = lang !== 'en'; const sys = system('cp');
    const occ = CP_OCCUPATIONS.find(o => o.id === ch.occupation);
    const w = cpWoundKey(cpWound(ch));
    return [
      `Name: ${ch.name || '?'} – ${occ ? occ[de ? 'de' : 'en'] : ch.occupation}, ${ch.age}`,
      occ ? `${de ? 'Spezialfähigkeit' : 'Special ability'}: ${occ.ability[de ? 'de' : 'en']} (${ch.skills[occ.career[0]] | 0})` : '',
      `${de ? 'Attribute' : 'Stats'}: ${sys.stats.map(k => `${k} ${ch.stats[k]}`).join(', ')}, BTM −${ch.btm}, ${de ? 'Rennen' : 'Run'} ${ch.run} m`,
      `${de ? 'Schaden' : 'Damage'} ${40 - ch.hp.cur}/40 (${cpWoundText(w, lang)}), ${de ? 'Panzerung SP' : 'Armor SP'} ${CP_LOCS.map(l => CP_LOC_TEXT[de ? 'de' : 'en'][l] + ' ' + ((ch.armorLoc || {})[l] | 0)).join(', ')}, ${de ? 'Glück' : 'Luck'} ${ch.luckPool ? ch.luckPool.cur : 0}/${ch.luckPool ? ch.luckPool.max : 0}, ${de ? 'Menschlichkeit' : 'Humanity'} ${ch.hum ? ch.hum.cur : 0}/${ch.hum ? ch.hum.max : 0}`,
      `${de ? 'Fertigkeiten (Attribut + Stufe)' : 'Skills (stat + level)'}: ` + CP_SKILLS.filter(([id]) => (ch.skills[id] || 0) >= 1).map(([id, , , st]) => `${skillLabel('cp', id, lang)} ${(ch.stats[st] || 0) + ch.skills[id]}`).join(', '),
    ].filter(Boolean).concat(ch.conditions.length ? [`${de ? 'Zustände' : 'Conditions'}: ${ch.conditions.join(', ')}`] : [])
      .concat(ch.inventory.length ? [`${de ? 'Ausrüstung & Cyberware' : 'Gear & cyberware'}: ${inventoryText(ch, lang)}`] : []).join('\n');
  }
  /** Menschlichkeit verlieren (Cyberware, Grausamkeit): je 10 Punkte Verlust sinkt EMP um 1 */
  function cpHumanity(ch, amount) {
    const expr = String(amount || '0').replace(/[wW]/g, 'd').replace(/\s+/g, '');
    if (!Dice.isValid(expr) || !ch.hum) return { error: 'bad_amount' };
    const r = Dice.roll(expr); const before = ch.hum.cur;
    ch.hum.cur = Math.max(0, before - Math.max(0, r.total));
    const emp = Math.ceil(ch.hum.cur / 10);
    const effects = [];
    if (emp < ch.stats.EMP) { ch.stats.EMP = Math.max(0, emp); effects.push('emp_down'); }
    if (ch.hum.cur === 0) { effects.push('cyberpsychosis'); addCondition(ch, 'cyberpsychosis'); }
    return { roll: r, amount: before - ch.hum.cur, before, after: ch.hum.cur, effects };
  }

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
    dsa: {
      id: 'dsa', kind: 'fantasy',
      name: { de: 'DSA-Stil (Aventurien-Fantasy)', en: 'DSA style (dark-eye fantasy)' },
      gm: { de: 'Meister', en: 'Game Master' },
      stats: ['MU', 'KL', 'IN', 'CH', 'FF', 'GE', 'KO', 'KK'],
      statNames: {
        de: { MU: 'Mut', KL: 'Klugheit', IN: 'Intuition', CH: 'Charisma', FF: 'Fingerfertigkeit', GE: 'Gewandtheit', KO: 'Konstitution', KK: 'Körperkraft' },
        en: { MU: 'Courage', KL: 'Sagacity', IN: 'Intuition', CH: 'Charisma', FF: 'Dexterity', GE: 'Agility', KO: 'Constitution', KK: 'Strength' },
      },
      skills: DSA_SKILLS,
      occupations: DSA_OCCUPATIONS,
      difficulties: ['veryeasy', 'easy', 'regular', 'hard', 'veryhard'],
      mythosSkill: null,
    },
    br: {
      id: 'br', kind: 'noir',
      name: { de: 'Blade-Runner-Stil (Neo-Noir)', en: 'Blade Runner style (neo-noir)' },
      gm: { de: 'Spielleiter', en: 'Game Master' },
      stats: ['STR', 'AGI', 'INT', 'EMP'],
      statNames: {
        de: { STR: 'Stärke', AGI: 'Geschick', INT: 'Intelligenz', EMP: 'Empathie' },
        en: { STR: 'Strength', AGI: 'Agility', INT: 'Intelligence', EMP: 'Empathy' },
      },
      skills: BR_SKILLS,
      occupations: BR_OCCUPATIONS,
      difficulties: ['veryeasy', 'easy', 'regular', 'hard', 'veryhard'],
      mythosSkill: null,
    },
    cp: {
      id: 'cp', kind: 'cyber',
      name: { de: 'Cyberpunk-Stil (2020)', en: 'Cyberpunk style (2020)' },
      gm: { de: 'Spielleiter', en: 'Referee' },
      stats: ['INT', 'REF', 'TECH', 'COOL', 'ATTR', 'LUCK', 'MA', 'BODY', 'EMP'],
      statNames: {
        de: { INT: 'Intelligenz', REF: 'Reflexe', TECH: 'Technik', COOL: 'Coolness', ATTR: 'Attraktivität', LUCK: 'Glück', MA: 'Bewegung', BODY: 'Körper', EMP: 'Empathie' },
        en: { INT: 'Intelligence', REF: 'Reflexes', TECH: 'Technical Ability', COOL: 'Cool', ATTR: 'Attractiveness', LUCK: 'Luck', MA: 'Movement Allowance', BODY: 'Body Type', EMP: 'Empathy' },
      },
      skills: CP_SKILLS,
      occupations: CP_OCCUPATIONS,
      difficulties: ['easy', 'regular', 'hard', 'veryhard', 'impossible'],
      mythosSkill: null,
    },
    dnd: {
      id: 'dnd', kind: 'fantasy',
      name: { de: 'D&D-Stil (5e-Fantasy)', en: 'D&D style (5e fantasy)' },
      gm: { de: 'Dungeon Master', en: 'Dungeon Master' },
      stats: ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'],
      statNames: {
        de: { STR: 'Stärke', DEX: 'Geschicklichkeit', CON: 'Konstitution', INT: 'Intelligenz', WIS: 'Weisheit', CHA: 'Charisma' },
        en: { STR: 'Strength', DEX: 'Dexterity', CON: 'Constitution', INT: 'Intelligence', WIS: 'Wisdom', CHA: 'Charisma' },
      },
      skills: DND_SKILLS,
      occupations: DND_OCCUPATIONS,
      difficulties: ['veryeasy', 'easy', 'regular', 'hard', 'veryhard'],
      mythosSkill: null,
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
    if (isFantasy(ch.system)) return fantasyDerive(ch);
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
      ch.move = Math.max(1, ((s.DEX < s.SIZ && s.STR < s.SIZ) ? 7 : (s.DEX > s.SIZ && s.STR > s.SIZ) ? 9 : 8) - cocAgeMove(ch.age));
      for (const [id, , , base] of COC_SKILLS) if (ch.skills[id] === undefined) ch.skills[id] = typeof base === 'function' ? base(s) : base;
    } else {
      for (const [id, , , base] of DG_SKILLS) if (ch.skills[id] === undefined) ch.skills[id] = base;
      if (DG_LEGACY_OCC[ch.occupation]) ch.occupation = DG_LEGACY_OCC[ch.occupation];
      ch.adapt = ch.adapt || { violence: 0, helplessness: 0 };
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
    if (isFantasy(sysId)) return fantasyRollStats(sysId);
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

  // ---------------------------------------------------------------- Cthulhu: Alter, Berufspunkte
  /** Bewegungsweite sinkt ab 40 um 1 je Lebensjahrzehnt */
  function cocAgeMove(age) { age = age | 0; return age >= 40 ? Math.min(5, Math.floor((age - 30) / 10)) : 0; }
  // [ab Alter, Abzug ST/KO/GE gesamt, Abzug ER, Proben zur BI-Verbesserung]
  const COC_AGE = [[80, 80, 25, 4], [70, 40, 20, 4], [60, 20, 15, 4], [50, 10, 10, 3], [40, 5, 5, 2], [20, 0, 0, 1]];
  /**
   * Alterseinflüsse bei der Erschaffung. raw = gewürfelte Attribute.
   * Rückgabe { stats, luck, edu:[{roll, gain}], loss:{STR,CON,DEX,SIZ,APP,EDU} }
   */
  function cocAgeStats(raw, age) {
    age = Math.max(15, Math.min(90, age | 0 || 30));
    const s = Object.assign({}, raw);
    const loss = {};
    const take = (k, n) => { const v = Math.min(n, Math.max(0, s[k] - 1)); s[k] -= v; loss[k] = (loss[k] || 0) + v; };
    let luck = Dice.roll('3d6').total * 5;
    const edu = [];
    if (age < 20) {
      take(s.STR >= s.SIZ ? 'STR' : 'SIZ', 5); take('EDU', 5);
      luck = Math.max(luck, Dice.roll('3d6').total * 5);
    } else {
      const row = COC_AGE.find(r => age >= r[0]);
      // Abzug auf ST/KO/GE punktweise vom jeweils höchsten Wert (gleichmäßig, schont schwache Werte)
      for (let i = 0; i < row[1]; i++) { const k = ['STR', 'CON', 'DEX'].sort((a, b) => s[b] - s[a])[0]; take(k, 1); }
      if (row[2]) take('APP', row[2]);
      for (let i = 0; i < row[3]; i++) {
        const r = Dice.d100(0).value;
        const gain = r > s.EDU ? Math.min(99 - s.EDU, Dice.roll('1d10').total) : 0;
        s.EDU += Math.max(0, gain); edu.push({ roll: r, gain: Math.max(0, gain) });
      }
    }
    return { stats: s, luck, edu, loss, age };
  }

  function cocOcc(id) { return COC_OCCUPATIONS.find(o => o.id === id) || null; }
  /** Berufsfertigkeitspunkte: BI×4 oder BI×2 + (bestes Wahlattribut)×2 */
  function occPoints(occ, stats) {
    if (!occ || !occ.pts) return 0;
    const pick = (occ.pts.any || []).map(k => stats[k] | 0);
    return (stats.EDU | 0) * occ.pts.edu + (pick.length ? Math.max(...pick) * 2 : 0);
  }
  const SOCIAL_PREF = { police: ['intimidate', 'persuade'], officer: ['intimidate', 'persuade'], patrol: ['intimidate'], criminal: ['fasttalk'], drifter: ['fasttalk'],
    entertainer: ['charm', 'fasttalk'], dilettante: ['charm'], zealot: ['persuade', 'intimidate'], journalist: ['fasttalk'], pi: ['fasttalk'], athlete: ['charm'], antiquarian: ['charm'] };
  /** Freie Plätze für "weitere Fertigkeiten" (ein Beruf hat bis zu acht Fertigkeiten) */
  function occFreeSlots(occ) { return Math.max(0, 8 - occ.skills.length - (occ.social | 0)); }
  /** Vorschlag: welche Fertigkeiten gelten als Berufsfertigkeiten */
  function occSkillList(occ) {
    const out = occ.skills.slice();
    const pref = (SOCIAL_PREF[occ.id] || []).concat(['persuade', 'charm', 'fasttalk', 'intimidate']);
    for (const id of pref) { if (out.filter(x => SOCIAL.includes(x) && !occ.skills.includes(x)).length >= (occ.social | 0)) break; if (!out.includes(id)) out.push(id); }
    for (const id of (occ.extra || [])) { if (out.length >= occ.skills.length + (occ.social | 0) + occFreeSlots(occ)) break; if (!out.includes(id)) out.push(id); }
    return out;
  }
  const HOBBY_PICKS = ['dodge', 'spot', 'listen', 'stealth', 'firstaid', 'brawl', 'handgun', 'library', 'psychology', 'drive', 'climb'];
  /** Punkte automatisch und sinnvoll verteilen (der Spieler kann sie später selbst ändern) */
  function cocAutoAlloc(occ, stats) {
    const base = baseSkills('coc', stats);
    const occPool = occPoints(occ, stats); const hobbyPool = (stats.INT | 0) * 2;
    const a = { occ: {}, hobby: {} };
    const credit = Math.min(occPool, occ.credit[0] + Math.round((occ.credit[1] - occ.credit[0]) * 0.4));
    if (credit) a.occ.credit = credit;
    let left = occPool - credit;
    const list = occSkillList(occ);
    const val = id => base[id] + (a.occ[id] || 0) + (a.hobby[id] || 0);
    while (left > 0) {
      const open = list.filter(id => val(id) < 80);
      if (!open.length) break;
      // Kernfertigkeiten zuerst, dann gleichmäßig nach oben ziehen
      const id = open.sort((x, y) => (val(x) - (occ.skills.includes(x) ? 10 : 0)) - (val(y) - (occ.skills.includes(y) ? 10 : 0)))[0];
      const n = Math.min(5, left, 80 - val(id)); a.occ[id] = (a.occ[id] || 0) + n; left -= n;
    }
    left = hobbyPool;
    const picks = HOBBY_PICKS.filter(id => !list.includes(id)).concat(list);
    while (left > 0) {
      const open = picks.filter(id => val(id) < 60);
      if (!open.length) break;
      const id = open.slice(0, 6).sort((x, y) => val(x) - val(y))[0];
      const n = Math.min(10, left, 60 - val(id)); a.hobby[id] = (a.hobby[id] || 0) + n; left -= n;
    }
    return a;
  }
  /** Prüft eine Punkteverteilung nach den Erschaffungsregeln. Rückgabe: Liste von Fehlercodes */
  function cocAllocCheck(occ, stats, a) {
    const errs = [];
    const occPool = occPoints(occ, stats); const hobbyPool = (stats.INT | 0) * 2;
    const sum = o => Object.values(o || {}).reduce((x, y) => x + Math.max(0, y | 0), 0);
    const used = { occ: sum(a.occ), hobby: sum(a.hobby) };
    if (used.occ > occPool) errs.push('occ_over');
    if (used.hobby > hobbyPool) errs.push('hobby_over');
    if ((a.hobby || {}).mythos) errs.push('hobby_mythos');
    if ((a.hobby || {}).credit) errs.push('hobby_credit');
    const credit = (a.occ || {}).credit | 0;
    if (credit < occ.credit[0] || credit > occ.credit[1]) errs.push('credit_range');
    const extra = Object.keys(a.occ || {}).filter(id => (a.occ[id] | 0) > 0 && id !== 'credit' && !occ.skills.includes(id));
    const social = extra.filter(id => SOCIAL.includes(id)).length;
    const other = extra.length - Math.min(social, occ.social | 0);
    if (other > occFreeSlots(occ)) errs.push('occ_skills');
    const base = baseSkills('coc', stats);
    if (Object.keys(base).some(id => base[id] + ((a.occ || {})[id] | 0) + ((a.hobby || {})[id] | 0) > 99)) errs.push('over_99');
    return { errs, used, pools: { occ: occPool, hobby: hobbyPool } };
  }

  /** Neuen Charakter erzeugen. opts: { name, occupation, stats (optional), lang } */
  function createCharacter(sysId, opts) {
    opts = opts || {};
    if (isFantasy(sysId)) return fantasyCreate(sysId, opts);
    const sys = system(sysId);
    const stats = opts.stats || rollStats(sysId);
    const skills = baseSkills(sysId, stats);
    const occ = sys.occupations.find(o => o.id === opts.occupation) || sys.occupations[0];
    let alloc = null;
    if (sysId === 'coc') {
      alloc = opts.alloc && opts.alloc.occ ? opts.alloc : cocAutoAlloc(occ, stats);
      for (const part of [alloc.occ, alloc.hobby]) for (const [k, v] of Object.entries(part || {})) if (k in skills) skills[k] += Math.max(0, v | 0);
    }
    let dgPro = null;
    if (sysId === 'dg') dgPro = dgApplyProfession(skills, occ, opts.choice, opts.picks);

    const ch = {
      system: sysId,
      name: opts.name || '',
      occupation: occ.id,
      age: opts.age || (sysId === 'coc' ? 30 : 35),
      stats,
      skills,
      hp: { cur: 0, max: 0 },
      san: { cur: sysId === 'coc' ? stats.POW : stats.POW * 5, max: 99, start: 0 },
      luck: sysId === 'coc' ? (opts.luck | 0 || Dice.roll('3d6').total * 5) : 50,
      marks: {},
      conditions: [],
      inventory: [],
      sanLostToday: 0,
      bonds: [],
      notes: '',
    };
    if (alloc) ch.alloc = { occ: Object.assign({}, alloc.occ), hobby: Object.assign({}, alloc.hobby) };
    ch.san.start = ch.san.cur;
    ch.sanDayStart = ch.san.cur;
    derive(ch);
    ch.hp.cur = ch.hp.max;
    if (ch.mp) ch.mp.cur = ch.mp.max;
    if (ch.wp) ch.wp.cur = ch.wp.max;
    if (sysId === 'dg') {
      ch.san.bp = Math.max(0, ch.san.cur - stats.POW);
      ch.bonds = Array.from({ length: occ.bonds || 3 }, () => ({ name: '', score: stats.CHA }));
      ch.dgChoice = dgPro.choice; ch.dgPicks = dgPro.picks;
      ch.adapt = { violence: 0, helplessness: 0 };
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
    if (isFantasy(ch.system)) return fantasyResolve(ch, name, lang);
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
    if (!hit && ch.system === 'coc') { const a = Object.keys(COC_ALIASES).find(id => COC_ALIASES[id].some(x => norm(x) === n)); if (a) hit = list.find(s => s.id === a); }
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
    return checkInner(ch, spec, lang || 'de');
  }
  function checkInner(ch, spec0, lang) {
    const ref0 = spec0.ref || resolve(ch, spec0.name, lang);
    if (!ref0) return { error: 'unknown_skill', name: spec0.name };
    const g = ref0.gearBonus !== undefined ? { ref: ref0, spec: spec0, gear: spec0.gear || null } : applyGear(ch, ref0, spec0);
    const ref = g.ref; const spec = Object.assign({}, g.spec, { gear: g.gear });
    const out = checkCore(ch, ref, spec, lang);
    if (g.gear && out && !out.error) out.gear = g.gear;
    return out;
  }
  function checkCore(ch, ref, spec, lang) {
    if (ch.system === 'dsa') return dsaCheck(ch, ref, spec);
    if (ch.system === 'dnd') return dndCheck(ch, ref, spec);
    if (ch.system === 'br') return brCheck(ch, ref, spec);
    if (ch.system === 'cp') return cpCheck(ch, ref, spec);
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
      let mod = (spec.modifier !== undefined ? spec.modifier | 0 : DG_MODS[diff]);
      // Zusammenbruch bei 1–2 WP und Erschöpfung: je −20 % auf alles (nicht beim Glückswurf)
      const state = [];
      if (ref.kind !== 'luck') {
        if (ch.wp && ch.wp.cur > 0 && ch.wp.cur <= 2) { mod -= 20; state.push('low_wp'); }
        if (hasCondition(ch, 'exhausted')) { mod -= 20; state.push('exhausted'); }
      }
      const target = Math.max(0, Math.min(99, base + mod));
      const d = Dice.d100(0);
      let level = dgLevel(d.value, target);
      // Bei 0 WP gelingt keine Probe
      if (ch.wp && ch.wp.cur <= 0 && ref.kind !== 'luck' && (level === 'crit' || level === 'regular')) { level = 'fail'; state.push('no_wp'); }
      const success = level === 'crit' || level === 'regular';
      res = {
        system: 'dg', ref, base, target, difficulty: diff, modifier: mod, dice: d, roll: d.value, level, success, state,
        canPush: false, canLuck: false, luckCost: 0, pushed: false, canWillpower: false,
      };
    }
    // Steigerungsmarkierung: CoC bei Erfolg, DG bei Misserfolg
    if (ref.kind === 'skill' && !ref.id.startsWith('custom:')) {
      // CoC: Erfolge mit Bonuswürfel bringen keinen Haken
      if ((ch.system === 'coc' && res.success && !(res.net > 0) && ref.id !== 'mythos' && ref.id !== 'credit') ||
          (ch.system === 'dg' && !res.success && ref.id !== 'unnatural')) ch.marks[ref.id] = true;
    }
    return res;
  }

  /** Glück ausgeben, um einen CoC-Misserfolg in einen Erfolg zu verwandeln */
  function spendLuck(ch, res) {
    if (!res.canLuck) return false;
    if (res.system === 'cp') {
      ch.luckPool.cur -= res.luckCost; res.luckSpent = res.luckCost;
      res.total += res.luckCost; res.roll = res.total; res.success = true; res.level = 'regular'; res.canLuck = false;
      if (res.ref.kind === 'skill') ch.marks[res.ref.id] = true;
      return true;
    }
    if (res.kind === 'defense' && res.system === 'coc') {
      ch.luck -= res.luckCost; res.luckSpent = res.luckCost;
      res.roll = cocThreshold(res.base, res.luckLevel); res.level = res.luckLevel;
      res.hit = false; res.success = true; res.extreme = false; res.canLuck = false;
      return true;
    }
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
    if (isFantasy(ch.system)) return fantasyOpposed(ch, spec, lang);
    const r0 = spec.ref || resolve(ch, spec.name, lang);
    const hadMark = !!(r0 && ch.marks[r0.id]);
    const mine = check(ch, { name: spec.name, ref: spec.ref, bonus: spec.bonus, penalty: spec.penalty }, lang);
    if (mine.error) return mine;
    const npcVal = Math.max(1, Math.min(150, spec.npcValue | 0 || 50));
    const d = Dice.d100(0);
    const npcLevel = ch.system === 'coc' ? cocLevel(d.value, npcVal) : dgLevel(d.value, npcVal);
    let winner;
    if (ch.system === 'coc') {
      const a = LEVEL_RANK[mine.level], b = LEVEL_RANK[npcLevel];
      if (a < 2 && b < 2) winner = 'none';
      else if (a !== b) winner = a > b ? 'player' : 'npc';
      else winner = mine.base >= npcVal ? 'player' : 'npc';
      // Beim Kräftemessen bekommt nur die siegreiche Partei einen Haken
      if (winner !== 'player' && !hadMark && mine.ref && ch.marks[mine.ref.id]) delete ch.marks[mine.ref.id];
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
    if (ch.system === 'dg') return dgSanity(ch, loss, lossExpr, opts);
    const d = Dice.d100(0);
    const level = ch.system === 'coc' ? cocLevel(d.value, before) : dgLevel(d.value, before);
    const success = level === 'crit' || level === 'regular' || level === 'hard' || level === 'extreme';
    let amount;
    if (level === 'fumble') amount = Dice.maxOf(loss.fail);
    else amount = Math.max(0, Dice.roll(success ? loss.ok : loss.fail).total);
    // CoC "Mit dem Grauen leben": durch dieselbe Kreaturenart nie mehr als deren Höchstverlust
    let hardened = false;
    const creature = ch.system === 'coc' && opts.creature ? norm(opts.creature).slice(0, 40) : '';
    if (creature) {
      ch.horror = ch.horror || {};
      const cap = Math.max(Dice.maxOf(loss.fail), Dice.maxOf(loss.ok));
      const room = Math.max(0, cap - (ch.horror[creature] || 0));
      if (amount > room) { amount = room; hardened = true; }
      ch.horror[creature] = (ch.horror[creature] || 0) + amount;
    }
    ch.san.cur = Math.max(0, before - amount);
    ch.sanLostToday = (ch.sanLostToday || 0) + amount;
    const effects = [];
    const out = { roll: d.value, level, success, loss: amount, lossExpr, before, after: ch.san.cur, effects, source: opts.source || '', hardened };

    if (ch.san.cur === 0) { effects.push('permanent'); addCondition(ch, 'permanent_insanity'); return out; }
    if (ch.system === 'coc') {
      const wasInsane = hasCondition(ch, 'temporary_insanity') || hasCondition(ch, 'indefinite_insanity') || hasCondition(ch, 'underlying_insanity');
      if (!success) out.involuntary = true; // misslungener Stabilitätswurf: kurze unfreiwillige Reaktion
      let insane = false;
      if (amount >= 5) {
        // IN-Probe: Erfolg → volle Erkenntnis → geistige Umnachtung (1W10 Stunden); Misserfolg → verdrängt
        const intRoll = Dice.d100(0).value;
        out.int = { roll: intRoll, target: ch.stats.INT, success: intRoll <= ch.stats.INT };
        if (out.int.success) { effects.push('temporary'); addCondition(ch, 'temporary_insanity'); out.hours = Dice.roll('1d10').total; insane = true; }
        else effects.push('repressed');
      }
      // Mindestens ein Fünftel der Stabilität (Stand Tagesbeginn) an einem Spieltag verloren → Geistesgestörtheit
      const dayStart = ch.sanDayStart || before + (ch.sanLostToday - amount);
      if (amount > 0 && !hasCondition(ch, 'indefinite_insanity') && ch.sanLostToday >= Math.max(1, Math.floor(dayStart / 5))) {
        effects.push('indefinite'); addCondition(ch, 'indefinite_insanity'); insane = true;
      }
      // Unterschwelliger Irrsinn: jeder weitere Verlust löst einen neuen Anfall aus
      if (insane || (wasInsane && amount > 0)) {
        out.bout = madnessBout(!!opts.alone);
        addCondition(ch, 'underlying_insanity');
        if (wasInsane && !insane) effects.push('bout');
        // Mythos-Erkenntnis: erste durch den Mythos ausgelöste Verrücktheit +5, danach +1
        if (insane && opts.mythos) {
          const gain = ch.mythosInsane ? 1 : 5; ch.mythosInsane = true;
          out.mythosGain = gainMythos(ch, gain);
        }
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

  // ---------------------------------------------------------------- Delta Green: Stabilität
  const DG_SAN_KINDS = ['violence', 'helplessness', 'unnatural'];
  function dgSanKind(k) {
    const x = norm(k);
    if (/^(viol|gewalt)/.test(x)) return 'violence';
    if (/^(help|hilf|ohnm)/.test(x)) return 'helplessness';
    if (/^(unnat|ubern|uebern|mythos)/.test(x)) return 'unnatural';
    return '';
  }
  function dgSnap(ch) {
    return { san: ch.san.cur, bp: ch.san.bp, conditions: ch.conditions.slice(), adapt: Object.assign({}, ch.adapt || {}), CHA: ch.stats.CHA, POW: ch.stats.POW, bonds: (ch.bonds || []).map(b => b.score) };
  }
  function dgRestore(ch, sn, keepBonds) {
    ch.san.cur = sn.san; ch.san.bp = sn.bp; ch.conditions = sn.conditions.slice(); ch.adapt = Object.assign({}, sn.adapt);
    ch.stats.CHA = sn.CHA; ch.stats.POW = sn.POW;
    if (!keepBonds) (ch.bonds || []).forEach((b, i) => { if (sn.bonds[i] !== undefined) b.score = sn.bonds[i]; });
    derive(ch);
  }
  /** Stabilitätswurf nach dem Agent's Handbook: Anpassung an Gewalt/Hilflosigkeit, Breaking Point, akute Episoden */
  function dgSanity(ch, loss, lossExpr, opts) {
    const before = ch.san.cur;
    const kind = dgSanKind(opts.kind || opts.type || (opts.mythos ? 'unnatural' : ''));
    ch.adapt = ch.adapt || { violence: 0, helplessness: 0 };
    const d = Dice.d100(0);
    let level = dgLevel(d.value, before);
    const adapted = (kind === 'violence' || kind === 'helplessness') && ch.adapt[kind] === 'adapted';
    if (adapted) level = level === 'crit' ? 'crit' : 'regular';       // angepasst: Wurf gelingt immer
    if (ch.wp && ch.wp.cur <= 0 && !adapted) level = level === 'fumble' ? 'fumble' : 'fail'; // 0 WP: nichts gelingt
    const success = level === 'crit' || level === 'regular';
    let amount = level === 'fumble' ? Dice.maxOf(loss.fail) : Math.max(0, Dice.roll(success ? loss.ok : loss.fail).total);
    if (!success && opts.victims > 1) amount = Math.min(Dice.maxOf(loss.fail), amount + (opts.victims - 1)); // je weiteres Opfer +1
    const out = { system: 'dg', roll: d.value, level, success, loss: amount, rolled: amount, lossExpr, before, after: before, effects: [], source: opts.source || '', kind, adapted, snap: dgSnap(ch) };
    dgApplySan(ch, out, amount);
    return out;
  }
  function dgApplySan(ch, out, amount) {
    const sn = out.snap; const effects = [];
    out.loss = amount;
    ch.san.cur = Math.max(0, sn.san - amount);
    ch.sanLostToday = (ch.sanLostToday || 0) + amount;
    out.after = ch.san.cur; out.effects = effects; out.adaptGain = null; out.acute = null;
    if (ch.san.cur === 0) { effects.push('permanent'); addCondition(ch, 'permanent_insanity'); return out; }
    const temp = amount >= 5;
    if (temp) { effects.push('temporary'); addCondition(ch, 'temporary_insanity'); }
    let bp = false;
    if (amount > 0 && ch.san.cur <= sn.bp) {
      bp = true; effects.push('breaking_point'); addCondition(ch, 'disorder');
      ch.san.bp = Math.max(0, ch.san.cur - ch.stats.POW);
      ch.disorders = (ch.disorders | 0) + 1;
    }
    // Bestehende Störung: nach jedem Verlust Folgewurf, sonst akute Episode
    if (amount > 0 && sn.conditions.includes('disorder')) {
      const r = Dice.d100(0).value;
      out.acute = { roll: r, target: ch.san.cur, ok: r <= ch.san.cur };
      if (!out.acute.ok) effects.push('acute');
    }
    // Anpassung: dreimal in Folge Verlust ohne Wahnsinn/Breaking Point
    const k = out.kind;
    if ((k === 'violence' || k === 'helplessness') && ch.adapt[k] !== 'adapted' && amount > 0) {
      if (temp || bp) ch.adapt[k] = 0;
      else {
        ch.adapt[k] = (ch.adapt[k] | 0) + 1;
        if (ch.adapt[k] >= 3) {
          ch.adapt[k] = 'adapted';
          const x = Dice.die(6);
          if (k === 'violence') { ch.stats.CHA = Math.max(0, ch.stats.CHA - x); (ch.bonds || []).forEach(b => (b.score = Math.max(0, b.score - x))); }
          else ch.stats.POW = Math.max(1, ch.stats.POW - x);
          derive(ch);
          out.adaptGain = { kind: k, amount: x };
          effects.push('adapted_' + k);
        }
      }
    }
    return out;
  }
  /** Auf eine Bindung projizieren: 1W4 WP; bleibt mindestens 1 WP, sinkt der Verlust um den Wurf und die Bindung ebenso */
  function dgProject(ch, res, bondIdx) {
    if (!res || res.system !== 'dg' || !res.snap || res.projected || !(res.loss > 0) || !ch.wp) return null;
    const bond = (ch.bonds || [])[bondIdx | 0]; if (!bond) return null;
    const x = Dice.die(4);
    ch.wp.cur = Math.max(0, ch.wp.cur - x);
    const p = { roll: x, bond: bond.name || '#' + ((bondIdx | 0) + 1), reduced: 0 };
    if (ch.wp.cur >= 1) {
      const wasSan = ch.sanLostToday || 0;
      dgRestore(ch, res.snap, true);
      ch.sanLostToday = Math.max(0, wasSan - res.loss);
      p.reduced = Math.min(x, res.loss);
      bond.score = Math.max(0, bond.score - x);
      res.snap.bonds[bondIdx | 0] = bond.score;
      dgApplySan(ch, res, res.loss - p.reduced);
    } else { addCondition(ch, 'collapsed'); p.collapsed = true; }
    p.wp = ch.wp.cur;
    res.projected = p;
    return p;
  }
  /** Wahnsinn verdrängen: 1W4 WP (bei mind. 1 verbleibendem WP sinkt eine Bindung ebenso), dann neuer Stabilitätswurf */
  function dgRepress(ch, res, bondIdx) {
    if (!res || res.system !== 'dg' || res.repressed || !ch.wp) return null;
    if (!res.effects.includes('temporary') && !res.effects.includes('acute')) return null;
    const bond = (ch.bonds || [])[bondIdx | 0];
    const x = Dice.die(4);
    ch.wp.cur = Math.max(0, ch.wp.cur - x);
    const p = { roll: x, bond: bond ? bond.name : '' };
    if (ch.wp.cur >= 1 && bond) bond.score = Math.max(0, bond.score - x);
    if (ch.wp.cur <= 0) { addCondition(ch, 'collapsed'); p.collapsed = true; }
    const r = Dice.d100(0).value;
    p.sanRoll = r; p.ok = ch.wp.cur > 0 && r <= ch.san.cur;
    if (p.ok) { removeCondition(ch, 'temporary_insanity'); }
    p.wp = ch.wp.cur;
    res.repressed = p;
    return p;
  }
  /** WP-Erholung: Nachtschlaf +1W6 (beendet Erschöpfung) */
  function dgSleep(ch) {
    if (!ch.wp) return null;
    const before = ch.wp.cur; const x = Dice.die(6);
    ch.wp.cur = Math.min(ch.wp.max, before + x);
    removeCondition(ch, 'exhausted');
    if (ch.wp.cur > 0) removeCondition(ch, 'collapsed');
    return { roll: x, before, after: ch.wp.cur };
  }
  /** Erschöpfung: −20 % auf alles und 1W6 WP */
  function dgExhaust(ch) {
    if (!ch.wp) return null;
    const before = ch.wp.cur; const x = Dice.die(6);
    ch.wp.cur = Math.max(0, before - x);
    addCondition(ch, 'exhausted');
    if (ch.wp.cur <= 0) addCondition(ch, 'collapsed');
    return { roll: x, before, after: ch.wp.cur };
  }
  /** WP ändern (Motivation ausgespielt +1, Ritual/Überzeugung −x) */
  function dgWp(ch, n) {
    if (!ch.wp) return null;
    const before = ch.wp.cur; ch.wp.cur = Math.max(0, Math.min(ch.wp.max, before + (n | 0)));
    if (ch.wp.cur <= 0) addCondition(ch, 'collapsed'); else removeCondition(ch, 'collapsed');
    return { before, after: ch.wp.cur };
  }

  // Anfall von Wahnsinn (W10). Eigene Kurzbeschreibungen; Dauer 1W10 Runden (live) bzw. 1W10 Stunden (zusammengefasst).
  const BOUT_LIVE = {
    de: ['Gedächtnislücke: weiß nicht mehr, was gerade geschah', 'psychosomatische Lähmung, Blindheit oder Taubheit', 'Zerstörungswut gegen die Umgebung', 'Verfolgungswahn: jeder ist ein Feind', 'hält jemanden Nahestehenden für die Ursache allen Übels', 'Ohnmacht', 'panische Flucht, egal wohin', 'hysterisches Lachen, Weinen oder Schreien', 'neue Phobie, deren Auslöser plötzlich überall scheint', 'neuer Zwang, dem sofort nachgegeben werden muss'],
    en: ['amnesia: no memory of what just happened', 'psychosomatic paralysis, blindness or deafness', 'violent rage against the surroundings', 'paranoia: everyone is an enemy', 'blames someone close for everything', 'fainting', 'panicked flight, anywhere', 'hysterical laughing, crying or screaming', 'a new phobia whose trigger seems to be everywhere', 'a new compulsion that must be obeyed at once'],
  };
  const BOUT_SUMMARY = {
    de: ['kommt an einem fremden Ort zu sich, ohne Erinnerung', 'wurde ausgeraubt', 'erwacht übel zugerichtet', 'hat in Raserei etwas zerstört oder jemanden verletzt', 'ein Glaubenssatz wird zur fanatischen Mission', 'sucht verzweifelt eine wichtige Person auf', 'findet sich in Gewahrsam (Polizei, Klinik)', 'ist weit weg geflohen', 'hat eine neue Phobie entwickelt', 'hat einen neuen Zwang entwickelt'],
    en: ['comes to in a strange place, no memory', 'was robbed', 'wakes up badly beaten', 'destroyed something or hurt someone in a frenzy', 'a belief turns into a fanatical mission', 'desperately seeks out an important person', 'wakes up in custody (police, asylum)', 'fled far away', 'developed a new phobia', 'developed a new compulsion'],
  };
  function madnessBout(alone) {
    const n = Dice.die(10);
    return { n, mode: alone ? 'summary' : 'live', dur: Dice.die(10) };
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
    let amt = Math.max(0, r.total);
    if (ch.system === 'br') {
      const kind = opts.type === 'stress' ? 'stress' : 'damage';
      const h = brHarm(ch, amt, kind, { critDie: opts.critDie, type: opts.dmgType });
      const effects = h.effects.filter(e => e !== 'no_effect');
      return { roll: r, amount: amt, before: h.before, after: kind === 'stress' ? ch.resolve.cur : ch.hp.cur, effects, crit: h.crit, stressEffect: h.stressEffect, source: opts.source || '', label: kind === 'stress' ? 'Stress' : '', hpLabel: kind === 'stress' ? (opts.lang === 'en' ? 'Resolve' : 'Willenskraft') : (opts.lang === 'en' ? 'Health' : 'Gesundheit') };
    }
    if (opts.type === 'stress' && ch.resolve) {
      const b = ch.resolve.cur; ch.resolve.cur = Math.max(0, b - amt);
      const effects = ch.resolve.cur === 0 ? ['broken_mind'] : [];
      if (effects.length) addCondition(ch, 'broken_mind');
      return { roll: r, amount: amt, before: b, after: ch.resolve.cur, effects, source: opts.source || '', hpLabel: opts.lang === 'en' ? 'Resolve' : 'Willenskraft' };
    }
    const before = ch.hp.cur;
    if (ch.system === 'cp') {
      const c = cpDamage(ch, amt, { armor: !!opts.armor, ap: opts.ap, location: opts.location });
      return Object.assign({ roll: r, raw: amt, source: opts.source || '', hpLabel: opts.lang === 'en' ? 'Damage' : 'Schaden', cp: true }, c);
    }
    const out2 = {};
    if (ch.system === 'dg' && opts.armor) {
      // Rüstung: Panzerungswert der getragenen Schutzausrüstung wird abgezogen (panzerbrechend −5)
      const ar = Math.max(0, defenseBonus(ch) - (opts.ap ? 5 : 0));
      if (ar) { out2.armor = { sp: ar, absorbed: Math.min(ar, amt) }; amt = Math.max(0, amt - ar); out2.raw = amt + out2.armor.absorbed; }
    }
    if (ch.system === 'dg' && opts.lethality) {
      // Tödlichkeit: W100 ≤ Wert → sofort 0 TP; sonst Summe beider W10 als Schaden (bei kritischem Treffer: Wert und Schaden doppelt)
      const lv = Math.min(99, (opts.lethality | 0) * (opts.crit ? 2 : 1));
      const lr = Dice.d100(0).value;
      const t = Math.floor(lr / 10) % 10 || 10, u = lr % 10 || 10;
      out2.lethal = { rating: lv, roll: lr, kill: lr <= lv };
      amt = out2.lethal.kill ? ch.hp.cur : (t + u) * (opts.crit ? 2 : 1);
    } else if (ch.system === 'dg' && opts.crit) amt *= 2;
    if (isFantasy(ch.system)) { const effects = fantasyDamageEffects(ch, amt, before); return { roll: r, amount: amt, before, effects, after: ch.hp.cur, source: opts.source || '', hpLabel: ch.system === 'dsa' ? 'LeP' : ch.system === 'br' ? (opts.lang === 'en' ? 'Health' : 'Gesundheit') : 'HP' }; }
    ch.hp.cur = Math.max(0, before - amt);
    const effects = [];
    if (ch.system === 'coc') {
      // Schaden größer als das TP-Maximum aus einem Angriff → Tod
      if (amt > ch.hp.max) { effects.push('dead'); ch.hp.cur = 0; addCondition(ch, 'dead'); }
      else {
        if (amt > 0 && amt >= Math.ceil(ch.hp.max / 2)) {
          // Schwere Wunde: zu Boden, KO-Probe gegen Bewusstlosigkeit
          effects.push('major_wound', 'prone'); addCondition(ch, 'major_wound');
          const con = Dice.d100(0).value;
          if (ch.hp.cur > 0 && con > ch.stats.CON) { effects.push('unconscious'); addCondition(ch, 'unconscious'); }
        }
        if (ch.hp.cur === 0) {
          if (!effects.includes('unconscious')) effects.push('unconscious');
          addCondition(ch, 'unconscious');
          if (hasCondition(ch, 'major_wound')) { effects.push('dying'); addCondition(ch, 'dying'); }
        }
      }
    } else {
      if (ch.hp.cur === 0) { effects.push('dead'); addCondition(ch, 'dead'); }
      else {
        if (amt > 0 && amt >= Math.ceil(before / 2)) { effects.push('stunned'); addCondition(ch, 'stunned'); }
        if (ch.hp.cur <= 2) {
          effects.push('unconscious'); addCondition(ch, 'unconscious');
          // Bei 2 TP oder weniger: KO×5-Probe, sonst bleibende Verletzung (Attribut sinkt um die niedrigere Ziffer)
          const con = Dice.d100(0);
          if (con.value > ch.stats.CON * 5) {
            const t = con.value % 10 || 10; const u = Math.floor(con.value / 10) % 10 || 10;
            out2.injury = { roll: con.value, target: ch.stats.CON * 5, amount: Math.min(t, u) };
            effects.push('permanent_injury'); addCondition(ch, 'permanent_injury');
          } else out2.injury = { roll: con.value, target: ch.stats.CON * 5, amount: 0 };
        }
      }
    }
    return Object.assign({ roll: r, amount: amt, before, after: ch.hp.cur, effects, source: opts.source || '' }, out2);
  }

  function heal(ch, amount) {
    const expr = typeof amount === 'number' ? String(amount) : String(amount || '0').replace(/[wW]/g, 'd').replace(/\s+/g, '');
    if (!Dice.isValid(expr)) return { error: 'bad_heal', amount };
    const r = Dice.roll(expr);
    const before = ch.hp.cur;
    ch.hp.cur = Math.min(ch.hp.max, before + Math.max(0, r.total));
    if (ch.system === 'coc' && ch.hp.cur >= Math.ceil(ch.hp.max / 2)) removeCondition(ch, 'major_wound');
    if (ch.hp.cur > 0) { removeCondition(ch, 'dying'); if (isFantasy(ch.system)) { removeCondition(ch, 'unconscious'); fantasyDamageEffects(ch, 0, ch.hp.cur); } }
    if (ch.system === 'dg' && ch.hp.cur > 2) removeCondition(ch, 'unconscious');
    return { roll: r, amount: ch.hp.cur - before, before, after: ch.hp.cur };
  }

  /**
   * CoC: Genesung von einer Schweren Wunde (eine KO-Probe pro Spielwoche).
   * Erfolg +1W3 TP, extremer Erfolg +2W3 TP und die Schwere Wunde ist verheilt. bonus: Ruhe/Pflege, penalty: schlechte Umstände.
   */
  function recovery(ch, spec) {
    spec = spec || {};
    if (ch.system === 'dg') {
      // Genesung: je Ruhetag KO×5-Probe → +1 TP, kritisch +1W4, Patzer −1
      const days = Math.max(1, Math.min(30, spec.days | 0 || 1));
      const before = ch.hp.cur; const rolls = [];
      for (let i = 0; i < days && ch.hp.cur < ch.hp.max; i++) {
        const r = Dice.d100(0).value; const lv = dgLevel(r, ch.stats.CON * 5);
        const g = lv === 'crit' ? Dice.die(4) : lv === 'regular' ? 1 : lv === 'fumble' ? -1 : 0;
        ch.hp.cur = Math.max(0, Math.min(ch.hp.max, ch.hp.cur + g)); rolls.push(r + (lv === 'crit' ? '!' : lv === 'fumble' ? '✗' : ''));
      }
      if (ch.hp.cur > 2) removeCondition(ch, 'unconscious');
      return { kind: 'dg', days, rolls, before, after: ch.hp.cur };
    }
    if (ch.system !== 'coc') return heal(ch, spec.amount || '1');
    if (!hasCondition(ch, 'major_wound')) {
      // Gewöhnlicher Schaden heilt 1 TP pro Tag
      const days = Math.max(1, Math.min(60, spec.days | 0 || 7));
      const h = heal(ch, String(days));
      return Object.assign(h, { kind: 'natural', days });
    }
    const net = Math.max(-2, Math.min(2, (spec.bonus | 0) - (spec.penalty | 0)));
    const d = Dice.d100(net);
    const level = cocLevel(d.value, ch.stats.CON);
    const success = LEVEL_RANK[level] >= 2;
    const before = ch.hp.cur;
    let gain = 0; let healed = false;
    if (success) {
      gain = Dice.roll(level === 'extreme' || level === 'crit' ? '2d3' : '1d3').total;
      ch.hp.cur = Math.min(ch.hp.max, before + gain);
      if (level === 'extreme' || level === 'crit') healed = true;
    }
    if (healed || ch.hp.cur >= Math.ceil(ch.hp.max / 2)) { removeCondition(ch, 'major_wound'); healed = true; }
    if (ch.hp.cur > 0) removeCondition(ch, 'dying');
    return { kind: 'major', roll: d.value, dice: d, net, level, success, gain: ch.hp.cur - before, before, after: ch.hp.cur, healed, complication: level === 'fumble' };
  }
  function reportRecovery(r, lang) {
    const de = lang !== 'en';
    if (r.kind === 'dg') return de ? `Genesung ${r.days} Tag(e), KO×5-Proben ${r.rolls.join(', ') || '–'}: TP ${r.before} → ${r.after}` : `Recuperation ${r.days} day(s), CON×5 rolls ${r.rolls.join(', ') || '–'}: HP ${r.before} → ${r.after}`;
    if (r.kind === 'natural') return de ? `Natürliche Heilung über ${r.days} Tage: TP ${r.before} → ${r.after}` : `Natural healing over ${r.days} days: HP ${r.before} → ${r.after}`;
    if (r.kind !== 'major') return de ? `Heilung: TP ${r.before} → ${r.after}` : `Healing: HP ${r.before} → ${r.after}`;
    let s = de ? `Genesungsprobe (KO${r.net ? ', ' + (r.net > 0 ? r.net + ' Bonuswürfel' : -r.net + ' Strafwürfel') : ''}): ${r.roll} → ${levelText(r.level, lang).toUpperCase()}, TP ${r.before} → ${r.after}`
      : `Recovery roll (CON${r.net ? ', ' + (r.net > 0 ? r.net + ' bonus die' : -r.net + ' penalty die') : ''}): ${r.roll} → ${levelText(r.level, lang).toUpperCase()}, HP ${r.before} → ${r.after}`;
    if (r.healed) s += de ? ' ⇒ SCHWERE WUNDE VERHEILT' : ' ⇒ MAJOR WOUND HEALED';
    if (r.complication) s += de ? ' ⇒ PATZER: bleibende Folge (Narbe, Steifheit o. Ä.) – im Hintergrund festhalten' : ' ⇒ FUMBLE: lasting complication (scar, stiffness etc.) – note it';
    return s;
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
    if (isFantasy(ch.system)) return fantasyImprove(ch);
    const results = [];
    for (const id of Object.keys(ch.marks)) {
      if (!ch.marks[id]) continue;
      const cur = ch.skills[id] || 0;
      if (ch.system === 'coc') {
        const r = Dice.d100(0).value;
        if (r > cur || r > 95) {
          const gain = Dice.roll('1d10').total;
          ch.skills[id] = cur + gain; // Fertigkeiten können über 100 % steigen
          results.push({ id, roll: r, gain, from: cur, to: ch.skills[id] });
        } else results.push({ id, roll: r, gain: 0, from: cur, to: cur });
      } else {
        // Delta Green: jede misslungene Fertigkeit +1 % am Sitzungsende
        ch.skills[id] = Math.min(99, cur + 1);
        results.push({ id, gain: ch.skills[id] - cur, from: cur, to: ch.skills[id] });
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
    let luckGain = null;
    if (ch.system === 'coc') {
      // Glück erholt sich: W100 über aktuellem Glück → +1W10 (max. 99)
      const r = Dice.d100(0).value;
      const before = ch.luck | 0;
      const gain = r > before ? Dice.roll('1d10').total : 0;
      ch.luck = Math.min(99, before + gain);
      luckGain = { roll: r, gain: ch.luck - before, before, after: ch.luck };
      // Mit dem Grauen leben: gezählte Verluste je Kreatur sinken um 1
      if (ch.horror) for (const k of Object.keys(ch.horror)) { ch.horror[k] -= 1; if (ch.horror[k] <= 0) delete ch.horror[k]; }
    }
    removeCondition(ch, 'temporary_insanity');
    if (!hasCondition(ch, 'indefinite_insanity')) { removeCondition(ch, 'underlying_insanity'); }
    return { skills: results, sanGain, luckGain };
  }

  // ---------------------------------------------------------------- Berichte für die KI
  const LEVEL_TEXT = {
    de: { crit: 'kritischer Erfolg', extreme: 'extremer Erfolg', hard: 'schwieriger Erfolg', regular: 'Erfolg', fail: 'Misserfolg', fumble: 'Patzer' },
    en: { crit: 'critical success', extreme: 'extreme success', hard: 'hard success', regular: 'success', fail: 'failure', fumble: 'fumble' },
  };
  const DIFF_TEXT = {
    de: { regular: 'normal', hard: 'schwierig', extreme: 'extrem', easy: 'leicht', veryhard: 'sehr schwierig', veryeasy: 'sehr leicht', impossible: 'fast unmöglich' },
    en: { regular: 'regular', hard: 'hard', extreme: 'extreme', easy: 'easy', veryhard: 'very hard', veryeasy: 'very easy', impossible: 'nearly impossible' },
  };
  const EFFECT_TEXT = {
    de: {
      pain1: 'Schmerz I', pain2: 'Schmerz II', pain3: 'Schmerz III', broken: 'gebrochen (kampfunfähig)', broken_mind: 'seelisch gebrochen', shakes: 'Zittern', acute: 'akute Episode', adapted_violence: 'an Gewalt gewöhnt', adapted_helplessness: 'an Hilflosigkeit gewöhnt', stunned: 'betäubt', permanent_injury: 'bleibende Verletzung', exhausted: 'erschöpft',
      temporary: 'geistige Umnachtung', indefinite: 'Geistesgestörtheit', permanent: 'völliger Wahnsinn (Stabilität 0)', repressed: 'verdrängt (bleibt bei klarem Verstand)',
      breaking_point: 'Breaking Point erreicht – neue Störung', major_wound: 'schwere Wunde', prone: 'geht zu Boden', bout: 'neuer Anfall von Wahnsinn', unconscious: 'bewusstlos', dying: 'im Sterben', dead: 'tot', seriously_wounded: 'schwer verwundet (−2)', emp_down: 'Empathie sinkt', cyberpsychosis: 'Cyberpsychose', limb_lost: 'Gliedmaße verloren', mortal: 'tödlich verwundet (Todeswürfe)', stabilized: 'stabilisiert',
    },
    en: {
      pain1: 'pain I', pain2: 'pain II', pain3: 'pain III', broken: 'broken', broken_mind: 'mentally broken', shakes: 'the shakes', acute: 'acute episode', adapted_violence: 'adapted to violence', adapted_helplessness: 'adapted to helplessness', stunned: 'stunned', permanent_injury: 'permanent injury', exhausted: 'exhausted',
      temporary: 'temporary insanity', indefinite: 'indefinite insanity', permanent: 'permanent insanity (SAN 0)', repressed: 'repressed (no episode)',
      breaking_point: 'breaking point reached – new disorder', major_wound: 'major wound', prone: 'falls prone', bout: 'new bout of madness', unconscious: 'unconscious', dying: 'dying', dead: 'dead', seriously_wounded: 'seriously wounded (−2)', emp_down: 'empathy drops', cyberpsychosis: 'cyberpsychosis', limb_lost: 'limb lost', mortal: 'mortally wounded (death saves)', stabilized: 'stabilized',
    },
  };

  function levelText(l, lang) { return (LEVEL_TEXT[lang] || LEVEL_TEXT.de)[l] || l; }
  function diffText(d, lang) { return (DIFF_TEXT[lang] || DIFF_TEXT.de)[d] || d; }
  function effectText(e, lang) { return (EFFECT_TEXT[lang] || EFFECT_TEXT.de)[e] || e; }

  function reportCheck(res, lang) {
    lang = lang || 'de';
    const de = lang === 'de';
    if (res.error) return (de ? 'Unbekannte Fertigkeit: ' : 'Unknown skill: ') + res.name;
    if (isFantasy(res.system) || res.kind === 'npcattack') return fantasyReport(res, lang);
    if (res.system === 'dg' && res.kind === 'defense') {
      const n = res.npcRoll;
      let t = de ? `${res.npc} greift an (${n.value}%): ${n.roll} → ${levelText(n.level, lang).toUpperCase()}` : `${res.npc} attacks (${n.value}%): ${n.roll} → ${levelText(n.level, lang).toUpperCase()}`;
      if (res.reaction !== 'stand' && res.ref && res.ref.kind !== 'none') t += de ? ` | ${res.reactionLabel}: ${res.ref.label} (${res.target}%) ${res.roll} → ${levelText(res.level, lang).toUpperCase()}` : ` | ${res.reactionLabel}: ${res.ref.label} (${res.target}%) ${res.roll} → ${levelText(res.level, lang).toUpperCase()}`;
      else t += de ? ' | keine Abwehr' : ' | no defense';
      t += de ? ` ⇒ ${res.hit ? (res.crit ? 'KRITISCHER TREFFER (doppelter Schaden)' : 'GETROFFEN') : res.counter ? 'abgewehrt und Gegenschlag' : 'abgewehrt/verfehlt'}` : ` ⇒ ${res.hit ? (res.crit ? 'CRITICAL HIT (double damage)' : 'HIT') : res.counter ? 'blocked and counterattack' : 'defended/missed'}`;
      if (res.counterDmg) t += de ? ` | Gegenschlag mit ${res.counterWeapon}: ${res.counterDmg.text} Schaden` : ` | counterattack with ${res.counterWeapon}: ${res.counterDmg.text} damage`;
      return t;
    }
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
    if (res.kind === 'defense' && res.system === 'coc' && res.npcRoll) return cocDefenseReport(res, lang);
    if (res.kind === 'defense') s = (de ? `${res.npc} greift an – Abwehr: ` : `${res.npc} attacks – defense: `) + s + (de ? ` ⇒ ${res.hit ? 'GETROFFEN' : 'abgewehrt'}` : ` ⇒ ${res.hit ? 'HIT' : 'defended'}`);
    return s;
  }
  function cocDefenseReport(res, lang) {
    const de = lang !== 'en';
    const n = res.npcRoll;
    let s = de ? `${res.npc} greift an (${n.value}%${n.penalty ? `, ${n.penalty} Strafwürfel` : ''}): ${n.roll} → ${levelText(n.level, lang).toUpperCase()}`
      : `${res.npc} attacks (${n.value}%${n.penalty ? `, ${n.penalty} penalty die` : ''}): ${n.roll} → ${levelText(n.level, lang).toUpperCase()}`;
    if (res.reaction === 'stand') s += de ? ' | keine Reaktion' : ' | no reaction';
    else s += ` | ${res.reactionLabel}: ${res.ref.label} (${res.base}%) ${res.dice.value} → ${levelText(res.level, lang).toUpperCase()}${res.luckSpent ? (de ? ` (Glück −${res.luckSpent})` : ` (Luck −${res.luckSpent})`) : ''}`;
    if (res.reaction === 'cover') s += de ? ' – kostet die nächste eigene Aktion' : ' – costs the next own action';
    if (res.hit) s += de ? ` ⇒ GETROFFEN${res.extreme ? (res.impale ? ' (extremer Erfolg: durchdringender Treffer, Höchstschaden + Wurf)' : ' (extremer Erfolg: Höchstschaden)') : ''}` : ` ⇒ HIT${res.extreme ? (res.impale ? ' (extreme success: impale, max damage + roll)' : ' (extreme success: max damage)') : ''}`;
    else if (res.counter) s += de ? ` ⇒ abgewehrt UND Gegentreffer${res.counterDmg ? ` mit ${res.counterWeapon}: ${res.counterDmg.text.replace(/d/g, 'W')} Schaden gegen ${res.npc}` : ''}` : ` ⇒ blocked AND counter-hit${res.counterDmg ? ` with ${res.counterWeapon}: ${res.counterDmg.text} damage to ${res.npc}` : ''}`;
    else s += de ? ' ⇒ kein Treffer' : ' ⇒ no hit';
    return s;
  }

  function reportSanity(r, lang) {
    const de = lang !== 'en';
    if (r.error) return (de ? 'Ungültiger Stabilitätsverlust: ' : 'Invalid sanity loss: ') + r.loss;
    let s = `${de ? 'Stabilitätsprobe' : 'Sanity roll'} (${r.lossExpr}${r.source ? ', ' + r.source : ''}): ${r.roll} vs ${r.before} → ${levelText(r.level, lang)}, ${de ? 'Verlust' : 'loss'} ${r.loss} (${r.before} → ${r.after})`;
    if (r.int) s += de ? `; Intelligenzprobe ${r.int.roll}/${r.int.target} ${r.int.success ? 'gelungen' : 'misslungen'}` : `; INT roll ${r.int.roll}/${r.int.target} ${r.int.success ? 'passed' : 'failed'}`;
    if (r.effects.length) s += ' ⇒ ' + r.effects.map(e => effectText(e, lang).toUpperCase()).join(', ');
    if (r.hardened) s += de ? ' (abgestumpft: diese Kreaturenart kostet vorerst keine weitere Stabilität)' : ' (hardened: this kind of creature costs no further sanity for now)';
    if (r.hours) s += de ? ` – Umnachtung für ${r.hours} Stunden` : ` – insane for ${r.hours} hours`;
    if (r.bout) {
      const list = (r.bout.mode === 'summary' ? BOUT_SUMMARY : BOUT_LIVE)[de ? 'de' : 'en'];
      s += de ? ` | ANFALL VON WAHNSINN (${r.bout.mode === 'summary' ? r.bout.dur + ' Stunden, zusammengefasst' : r.bout.dur + ' Runden'}): ${list[r.bout.n - 1]} – die Spielleitung bestimmt in dieser Zeit das Handeln; währenddessen keine weiteren Stabilitätsverluste`
        : ` | BOUT OF MADNESS (${r.bout.mode === 'summary' ? r.bout.dur + ' hours, summarised' : r.bout.dur + ' rounds'}): ${list[r.bout.n - 1]} – the Keeper controls the character meanwhile; no further sanity loss during the bout`;
    }
    if (r.system === 'dg') {
      if (r.adapted) s += de ? ' (angepasst – gelingt automatisch)' : ' (adapted – automatic success)';
      if (r.projected) s += de ? ` | Auf Bindung „${r.projected.bond}“ projiziert: 1W4 = ${r.projected.roll} WP${r.projected.reduced ? `, Verlust −${r.projected.reduced}, Bindung −${r.projected.roll}` : ' (Willenskraft erschöpft – kein Nachlass, Zusammenbruch)'}`
        : ` | Projected onto bond "${r.projected.bond}": 1D4 = ${r.projected.roll} WP${r.projected.reduced ? `, loss −${r.projected.reduced}, bond −${r.projected.roll}` : ' (willpower exhausted – no reduction, collapse)'}`;
      if (r.acute) s += de ? ` | Folgewurf wegen Störung ${r.acute.roll}/${r.acute.target}: ${r.acute.ok ? 'hält stand' : 'AKUTE EPISODE – die Störung übernimmt'}` : ` | disorder follow-up ${r.acute.roll}/${r.acute.target}: ${r.acute.ok ? 'holds' : 'ACUTE EPISODE – the disorder takes over'}`;
      if (r.adaptGain) s += de ? (r.adaptGain.kind === 'violence' ? ` | an Gewalt gewöhnt: CHA und alle Bindungen −${r.adaptGain.amount}` : ` | an Hilflosigkeit gewöhnt: POW −${r.adaptGain.amount}`) : (r.adaptGain.kind === 'violence' ? ` | adapted to violence: CHA and all bonds −${r.adaptGain.amount}` : ` | adapted to helplessness: POW −${r.adaptGain.amount}`);
      if (r.effects.includes('temporary') && !r.repressed) s += de ? ' | vorübergehender Wahnsinn: Flucht, Gegenwehr oder Erstarren' : ' | temporary insanity: flee, struggle or submit';
      if (r.repressed) s += de ? ` | Verdrängen (1W4 = ${r.repressed.roll} WP${r.repressed.bond ? ', Bindung „' + r.repressed.bond + '“' : ''}): Stabilitätswurf ${r.repressed.sanRoll} → ${r.repressed.ok ? 'UNTERDRÜCKT, handelt normal' : 'misslungen'}` : ` | Repress (1D4 = ${r.repressed.roll} WP): SAN roll ${r.repressed.sanRoll} → ${r.repressed.ok ? 'SUPPRESSED, acts normally' : 'failed'}`;
      return s;
    }
    if (r.mythosGain) s += de ? ` | Cthulhu-Mythos +${r.mythosGain.amount} (jetzt ${r.mythosGain.value}, Stabilität max. ${r.mythosGain.sanMax})` : ` | Cthulhu Mythos +${r.mythosGain.amount} (now ${r.mythosGain.value}, max SAN ${r.mythosGain.sanMax})`;
    else if (r.involuntary && !r.bout) s += de ? ' | misslungen: kurze unfreiwillige Schreckreaktion (fallen lassen, aufschreien, erstarren …)' : ' | failed: brief involuntary reaction (drop something, cry out, freeze …)';
    return s;
  }

  function reportDamage(r, lang) {
    const de = lang !== 'en';
    if (r.error) return (de ? 'Ungültiger Schaden: ' : 'Invalid damage: ') + r.amount;
    if (r.cp) return `${r.label || (de ? 'Schaden' : 'Damage')}${r.source ? ' (' + r.source + ')' : ''}: ${Dice.describe(r.roll)} | ${cpDamageReport(r, lang)} | ${de ? 'Schadenspunkte' : 'damage taken'} ${40 - r.after}/40`;
    let s = `${r.label || (de ? 'Schaden' : 'Damage')}${r.source ? ' (' + r.source + ')' : ''}: ${Dice.describe(r.roll)}${r.armor ? (de ? ` − Rüstung SP ${r.armor.sp} = ${r.amount}${r.armor.after < r.armor.sp ? ` (Rüstung jetzt SP ${r.armor.after})` : ''}` : ` − armor SP ${r.armor.sp} = ${r.amount}${r.armor.after < r.armor.sp ? ` (armor now SP ${r.armor.after})` : ''}`) : ''} → ${r.hpLabel || 'TP'} ${r.before} → ${r.after}`;
    if (r.effects.length) s += ' ⇒ ' + r.effects.map(e => effectText(e, lang).toUpperCase()).join(', ');
    if (r.crit) s += (de ? ' | Kritische Verletzung: ' : ' | Critical injury: ') + brCritText(r.crit, lang);
    if (r.lethal) s += de ? ` | Tödlichkeit ${r.lethal.rating}%: ${r.lethal.roll} → ${r.lethal.kill ? 'TÖDLICH' : 'nicht tödlich, Schaden aus beiden Würfeln'}` : ` | Lethality ${r.lethal.rating}%: ${r.lethal.roll} → ${r.lethal.kill ? 'LETHAL' : 'not lethal, damage from both dice'}`;
    if (r.injury && r.injury.amount) s += de ? ` | KO×5-Probe ${r.injury.roll}/${r.injury.target} misslungen: BLEIBENDE VERLETZUNG – ein Attribut (Wahl der Spielleitung) sinkt um ${r.injury.amount}` : ` | CON×5 ${r.injury.roll}/${r.injury.target} failed: PERMANENT INJURY – a stat (Handler's choice) drops by ${r.injury.amount}`;
    if (r.stressEffect) s += (de ? ' | Kritischer Stresseffekt (W' : ' | Critical stress effect (D') + r.stressEffect.die + ': ' + r.stressEffect.roll + '): ' + r.stressEffect[de ? 'de' : 'en'] + (r.stressEffect.permanent ? (de ? ' – maximale Willenskraft dauerhaft −1' : ' – max Resolve permanently −1') : '');
    return s;
  }

  /** Kompakter Charakterzustand für den Systemprompt */
  // ---------------------------------------------------------------- Inventar: Gegenstände mit Werten
  const ITEM_TYPES = ['weapon', 'armor', 'gear', 'consumable', 'valuable', 'cyberware', 'magic'];
  const RANGED_RE = /bogen|armbrust|pistole|revolver|gewehr|flinte|schleuder|blaster|wurf|bow|crossbow|pistol|gun|rifle|shotgun|sling|smg|mpi|maschinenpistole|karabiner/i;
  const WEAPON_RE = /schwert|s[äa]bel|rapier|degen|klinge|dolch|messer|axt|beil|keule|kolben|hammer|speer|lanze|hellebarde|morgenstern|flegel|stab\b|kampfstab|katana|machete|bogen|armbrust|pistole|revolver|gewehr|flinte|schleuder|blaster|sword|sabre|saber|dagger|knife|axe|club|mace|spear|halberd|flail|staff|bow|pistol|gun|rifle|shotgun|sling|smg|mantis|monoklinge|schlagring/i;
  const ARMOR_RE = /r[üu]stung|kettenhemd|harnisch|schild|panzer|helm|gambeson|lederwams|weste|armor|armour|shield|chainmail|helmet|kevlar/i;
  const CONSUMABLE_RE = /tr[äa]nk|elixier|verband|munition|pfeile|bolzen|ration|proviant|fackel|potion|bandage|ammo|arrows|torch|medkit|stim|spritze/i;
  const VALUABLE_RE = /gold|silber|kupfer|taler|dukat|heller|kreuzer|münz|muenz|eddies|dollar|credits|edelstein|juwel|coins?\b|gems?\b/i;
  // Grobe Schadenswerte je System für Waffen ohne eigene Angabe
  const DMG_TABLE = [
    [/dolch|messer|knife|dagger|schlagring/i, { dnd: '1d4', dsa: '1d6+1', coc: '1d4', dg: '1d4', br: '', cp: '1d6' }],
    [/zweih[äa]nder|gro(ß|ss)schwert|greatsword|gro(ß|ss)axt|greataxe|hellebarde|halberd/i, { dnd: '2d6', dsa: '2d6+4', coc: '2d8', dg: '1d10', cp: '3d6' }],
    [/schwert|s[äa]bel|rapier|degen|klinge|katana|sword|sabre|saber|machete|mantis|monoklinge/i, { dnd: '1d8', dsa: '1d6+4', coc: '1d8', dg: '1d8', cp: '3d6' }],
    [/axt|beil|axe/i, { dnd: '1d8', dsa: '1d6+4', coc: '1d8+2', dg: '1d8', cp: '2d6' }],
    [/keule|kolben|hammer|morgenstern|flegel|club|mace|flail|stab|staff/i, { dnd: '1d6', dsa: '1d6+3', coc: '1d6', dg: '1d6', cp: '2d6' }],
    [/speer|lanze|spear/i, { dnd: '1d6', dsa: '1d6+4', coc: '1d8+1', dg: '1d8', cp: '2d6' }],
    [/armbrust|crossbow/i, { dnd: '1d8', dsa: '1d6+6', coc: '1d8', dg: '1d8', cp: '3d6' }],
    [/bogen|bow/i, { dnd: '1d6', dsa: '1d6+4', coc: '1d6', dg: '1d6', cp: '3d6' }],
    [/flinte|shotgun|schrot/i, { dnd: '2d6', dsa: '2d6', coc: '4d6', dg: '2d6', cp: '5d6' }],
    [/gewehr|rifle|karabiner/i, { dnd: '2d6', dsa: '2d6', coc: '2d6+4', dg: '1d12', cp: '5d6' }],
    [/pistole|revolver|pistol|gun|blaster|smg|mpi/i, { dnd: '1d10', dsa: '1d6+4', coc: '1d10', dg: '1d10', cp: '3d6' }],
  ];
  const WEAPON_SKILLS = { dnd: ['attack_melee', 'attack_ranged'], dsa: ['attack', 'ranged'], coc: ['brawl', 'handgun'], dg: ['melee', 'firearms'], br: ['closecombat', 'firearms'], cp: ['melee', 'handgun'] };
  function hashStr(x) { let h = 2166136261; for (const ch of String(x)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return (h >>> 0).toString(36); }
  const clampN = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(+v || 0)));
  function guessItem(name, sys) {
    const n = String(name || '');
    if (WEAPON_RE.test(n) && !/schild|shield/i.test(n)) {
      const ranged = RANGED_RE.test(n);
      const row = DMG_TABLE.find(([re]) => re.test(n));
      let skill = (WEAPON_SKILLS[sys] || [])[ranged ? 1 : 0] || '';
      if (sys === 'coc') {
        if (/maschinenpistole|smg|mpi|thompson/i.test(n)) skill = 'smg';
        else if (/maschinengewehr|machine ?gun/i.test(n)) skill = 'mg';
        else if (/gewehr|flinte|rifle|shotgun|karabiner/i.test(n)) skill = 'rifle';
        else if (/bogen|armbrust|bow/i.test(n)) skill = 'bow';
        else if (/schwert|s[äa]bel|degen|rapier|katana|sword|sabre|saber/i.test(n)) skill = 'sword';
        else if (/axt|beil|axe/i.test(n)) skill = 'axe';
        else if (/speer|lanze|spear/i.test(n)) skill = 'spear';
        else if (/flegel|morgenstern|flail/i.test(n)) skill = 'flail';
        else if (/peitsche|whip/i.test(n)) skill = 'whip';
      }
      if (sys === 'cp' && /gewehr|flinte|rifle|shotgun/i.test(n)) skill = 'rifle';
      return { type: 'weapon', skill, damage: row && row[1][sys] ? row[1][sys] : '' };
    }
    if (VALUABLE_RE.test(n) && !/symbol|zauberbuch/i.test(n)) return { type: 'valuable' };
    if (ARMOR_RE.test(n)) return { type: 'armor' };
    if (CONSUMABLE_RE.test(n)) return { type: 'consumable' };
    return { type: 'gear' };
  }
  /** Gegenstand in die feste Form bringen (alte Einträge sind reine Texte) */
  function normItem(x, sys, i) {
    if (typeof x === 'string' || !x || typeof x !== 'object') {
      const name = String(x || '').trim().slice(0, 80);
      let qty = 1; let nm = name;
      const m = name.match(/^(\d{1,3})\s*[x×]?\s+(.+)$/) || name.match(/^(.+?)\s*[x×]\s*(\d{1,3})$/);
      if (m) { const a = +m[1]; if (a) { qty = a; nm = m[2]; } else { qty = +m[2] || 1; nm = m[1]; } }
      const g = guessItem(nm, sys);
      return Object.assign({ id: 'i' + hashStr(name + '|' + (i || 0)), name: nm, qty, type: g.type, equipped: g.type === 'weapon' || g.type === 'armor', bonus: 0, dmgBonus: 0, defense: 0, damage: g.damage || '', skill: g.skill || '', notes: '', mods: [], t: i || 0 });
    }
    const it = x;
    it.id = it.id || 'i' + hashStr((it.name || '') + '|' + (i || 0));
    it.name = String(it.name || it.item || '?').slice(0, 80);
    it.qty = clampN(it.qty === undefined ? 1 : it.qty, 0, 9999);
    it.type = ITEM_TYPES.includes(it.type) ? it.type : 'gear';
    it.bonus = clampN(it.bonus, -10, 10); it.dmgBonus = clampN(it.dmgBonus, -10, 20); it.defense = clampN(it.defense, -5, 10);
    it.damage = Dice.isValid(it.damage) ? String(it.damage).replace(/[wW]/g, 'd') : '';
    it.skill = String(it.skill || '').slice(0, 40);
    it.notes = String(it.notes || '').slice(0, 300);
    it.mods = Array.isArray(it.mods) ? it.mods.slice(-12) : [];
    it.equipped = !!it.equipped;
    if (typeof it.t !== 'number') it.t = i || 0;
    return it;
  }
  function migrateInventory(ch) {
    if (!ch) return ch;
    const inv = Array.isArray(ch.inventory) ? ch.inventory : [];
    if (inv.every(x => x && typeof x === 'object' && x.id)) { inv.forEach((x, i) => normItem(x, ch.system, i)); ch.inventory = inv; return ch; }
    ch.inventory = inv.map((x, i) => normItem(x, ch.system, i));
    return ch;
  }
  const itemKey = x => norm(String(x || '').replace(/\(.*?\)/g, ''));
  function findItem(ch, name) {
    migrateInventory(ch);
    const n = itemKey(name); if (!n) return null;
    return ch.inventory.find(x => itemKey(x.name) === n) || ch.inventory.find(x => { const k = itemKey(x.name); return k.length > 3 && n.length > 3 && (k.includes(n) || n.includes(k)); }) || null;
  }
  /** Gegenstand hinzufügen; gleiche Gegenstände werden gestapelt. Gibt den Gegenstand zurück. */
  function addItem(ch, spec) {
    migrateInventory(ch);
    const name = String(spec.name || spec.item || '').trim().slice(0, 80); if (!name) return null;
    const qty = clampN(spec.qty || spec.amount || 1, 1, 9999);
    const old = ch.inventory.find(x => itemKey(x.name) === itemKey(name));
    if (old && (old.type === 'consumable' || old.type === 'valuable' || spec.stack)) { old.qty += qty; return old; }
    if (old && !spec.force) return old;
    const g = guessItem(name, ch.system);
    const it = normItem({ id: 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, qty, t: Date.now(),
      type: ITEM_TYPES.includes(spec.type) ? spec.type : g.type,
      damage: spec.damage || g.damage || '', skill: spec.skill ? (resolve(ch, spec.skill, 'de') || {}).id || '' : g.skill || '',
      bonus: spec.bonus, dmgBonus: spec.dmgBonus || spec.damage_bonus, defense: spec.defense || spec.armor, notes: spec.notes || spec.note || spec.description || '',
      equipped: spec.equipped !== undefined ? !!spec.equipped : (g.type === 'weapon' || g.type === 'armor') && !ch.inventory.some(x => x.equipped && x.type === (spec.type || g.type) && x.skill === g.skill) }, ch.system);
    ch.inventory.push(it);
    return it;
  }
  function removeItem(ch, name, qty) {
    const it = findItem(ch, name); if (!it) return null;
    const n = qty ? clampN(qty, 1, 9999) : it.qty;
    it.qty -= n;
    if (it.qty <= 0) ch.inventory = ch.inventory.filter(x => x !== it);
    return { item: it, removed: Math.min(n, n + Math.min(0, it.qty)), left: Math.max(0, it.qty) };
  }
  /**
   * Gegenstand verändern (Schmied schleift, Verzauberung, Reparatur, Beschädigung …).
   * Relative Änderungen: add_bonus, add_damage, add_defense. Absolute: bonus, dmgBonus, defense, damage, name, type, skill.
   */
  function updateItem(ch, spec) {
    const it = findItem(ch, spec.item || spec.name); if (!it) return null;
    const before = { name: it.name, bonus: it.bonus, dmgBonus: it.dmgBonus, defense: it.defense, damage: it.damage };
    const num = v => (v === undefined || v === null || v === '' ? undefined : +v);
    if (num(spec.add_bonus) !== undefined) it.bonus = clampN(it.bonus + num(spec.add_bonus), -10, 10);
    if (num(spec.add_damage) !== undefined) it.dmgBonus = clampN(it.dmgBonus + num(spec.add_damage), -10, 20);
    if (num(spec.add_defense) !== undefined) it.defense = clampN(it.defense + num(spec.add_defense), -5, 10);
    if (num(spec.bonus) !== undefined) it.bonus = clampN(spec.bonus, -10, 10);
    if (num(spec.dmgBonus ?? spec.damage_bonus) !== undefined) it.dmgBonus = clampN(spec.dmgBonus ?? spec.damage_bonus, -10, 20);
    if (num(spec.defense) !== undefined) it.defense = clampN(spec.defense, -5, 10);
    if (spec.damage && Dice.isValid(spec.damage)) it.damage = String(spec.damage).replace(/[wW]/g, 'd');
    if (spec.type && ITEM_TYPES.includes(spec.type)) it.type = spec.type;
    if (spec.skill) { const r = resolve(ch, spec.skill, 'de'); if (r) it.skill = r.id; }
    const newName = spec.new_name || spec.rename;
    if (newName) it.name = String(newName).slice(0, 80);
    if (spec.equipped !== undefined) it.equipped = !!spec.equipped;
    const note = String(spec.note || spec.reason || spec.notes || '').trim().slice(0, 160);
    const change = { t: Date.now(), note, from: before, to: { name: it.name, bonus: it.bonus, dmgBonus: it.dmgBonus, defense: it.defense, damage: it.damage } };
    it.mods.push(change); it.mods = it.mods.slice(-12);
    return { item: it, change };
  }
  /** Ausgerüstete Waffe für eine Probe (falls die Fertigkeit eine Waffenfertigkeit ist) */
  function weaponFor(ch, ref, name) {
    if (!ref || !Array.isArray(ch.inventory)) return null;
    if (name) { const it = findItem(ch, name); if (it && it.type === 'weapon' && (!it.skill || it.skill === ref.id)) return it; }
    const list = ch.inventory.filter(x => x && x.type === 'weapon' && x.qty > 0 && x.skill === ref.id);
    if (!list.length) return null;
    return list.filter(x => x.equipped).sort((a, b) => b.bonus - a.bonus)[0] || null;
  }
  function defenseBonus(ch) {
    return (Array.isArray(ch.inventory) ? ch.inventory : []).filter(x => x && x.equipped && x.qty > 0 && x.defense).reduce((a, x) => a + x.defense, 0);
  }
  /** Wert-Skala: Prozentsysteme ×5 */
  const gearScale = sys => (sys === 'coc' || sys === 'dg' ? 5 : 1);
  /** Waffenbonus auf die Probe anwenden. Gibt { ref, spec, gear } zurück. */
  function applyGear(ch, ref, spec) {
    if (spec.noGear || !ref) return { ref, spec, gear: null };
    if (ch.system === 'br' && !['closecombat', 'firearms'].includes(ref.id)) return { ref, spec, gear: null };
    const it = weaponFor(ch, ref, spec.item || spec.weapon);
    if (!it) return { ref, spec, gear: null };
    const gear = { id: it.id, name: it.name, bonus: it.bonus, damage: it.damage, dmgBonus: it.dmgBonus };
    const label = `${ref.label} (${it.name}${it.bonus ? ' ' + signed(it.bonus * gearScale(ch.system)) : ''})`;
    if (ch.system === 'br') return { ref: Object.assign({}, ref, { label: `${ref.label} (${it.name})` }), spec, gear }; // Waffen geben Schaden, keinen Würfelbonus
    if (ch.system === 'cp' || !it.bonus) return { ref: Object.assign({}, ref, { label, gearBonus: 0 }), spec: it.bonus ? Object.assign({}, spec, { modifier: (spec.modifier | 0) + it.bonus }) : spec, gear };
    return { ref: Object.assign({}, ref, { value: ref.value + it.bonus * gearScale(ch.system), gearBonus: it.bonus, label }), spec, gear };
  }
  /** Schaden der Waffe nach einem Treffer würfeln */
  function weaponDamage(ch, gear, ref, level) {
    if (!gear || !gear.damage) return null;
    let expr = gear.damage;
    let mod = gear.dmgBonus | 0;
    const extreme = ch.system === 'coc' && (level === 'extreme' || level === 'crit');
    if (ch.system === 'dg' && ref && (ref.id === 'melee' || ref.id === 'unarmed') && ch.damageBonus && ch.damageBonus !== '0') mod += parseInt(ch.damageBonus, 10) || 0;
    if (ch.system === 'dg' && level === 'crit') {
      // Kritischer Treffer: doppelter Schaden
      const e = expr + (mod ? (mod > 0 ? '+' : '') + mod : '');
      const r = Dice.roll(e);
      return { expr: `2×(${e})`, total: Math.max(0, r.total) * 2, text: `2×(${Dice.describe(r)})`, crit: true };
    }
    if (ch.system === 'dnd') {
      const ab = ref && ref.id === 'attack_ranged' ? abilityMod(ch.stats.DEX) : Math.max(abilityMod(ch.stats.STR), abilityMod(ch.stats.DEX));
      mod += ab;
      // Kritischer Treffer: alle Schadenswürfel doppelt würfeln
      if (level === 'crit') expr = expr.replace(/(\d*)d(\d+)/gi, (m, n, d) => `${(parseInt(n || '1', 10)) * 2}d${d}`);
    }
    if (ch.system === 'coc' && ch.damageBonus && ref && ref.id !== 'handgun' && ref.id !== 'rifle' && Dice.isValid(ch.damageBonus) && !/^0$/.test(String(ch.damageBonus))) expr += (String(ch.damageBonus).startsWith('-') ? '' : '+') + ch.damageBonus;
    if (mod) expr += (mod > 0 ? '+' : '') + mod;
    if (extreme) {
      // Extremer Erfolg beim Angriff: stumpf = Höchstschaden, eindringende Waffe = Höchstschaden + normaler Wurf
      const impale = gear.impale !== undefined ? !!gear.impale : IMPALE_RE.test(gear.name || '') || (ref && /handgun|rifle|bow|smg|mg|sword|spear|axe/.test(ref.id));
      const e2 = cocExtremeDamage(expr, impale);
      const r = Dice.roll(e2);
      return { expr: e2, total: Math.max(0, r.total), text: Dice.describe(r), extreme: true, impale };
    }
    const r = Dice.roll(expr);
    return { expr, total: Math.max(0, r.total), text: Dice.describe(r) };
  }
  function itemText(it, lang) {
    const de = lang !== 'en';
    const bits = [];
    if (it.qty !== 1) bits.push('×' + it.qty);
    if (it.type === 'weapon') {
      if (it.damage) bits.push((de ? 'Schaden ' : 'damage ') + it.damage.replace(/d/g, de ? 'W' : 'd') + (it.dmgBonus ? signed(it.dmgBonus) : ''));
      else if (it.dmgBonus) bits.push((de ? 'Schaden ' : 'damage ') + signed(it.dmgBonus));
      if (it.bonus) bits.push((de ? 'Treffen ' : 'to hit ') + signed(it.bonus));
    }
    if (it.defense) bits.push((de ? 'Abwehr ' : 'defense ') + signed(it.defense));
    if (it.equipped && (it.type === 'weapon' || it.type === 'armor')) bits.push(de ? 'ausgerüstet' : 'equipped');
    const last = it.mods && it.mods.length ? it.mods[it.mods.length - 1].note : '';
    if (last) bits.push(last);
    return it.name + (bits.length ? ' (' + bits.join(', ') + ')' : '');
  }
  function inventoryText(ch, lang) {
    migrateInventory(ch);
    return ch.inventory.filter(x => x.qty > 0).map(x => itemText(x, lang)).join('; ');
  }

  function summary(ch, lang) {
    if (isFantasy(ch.system)) return fantasySummary(ch, lang);
    const sys = system(ch.system);
    const de = lang !== 'en';
    const stats = sys.stats.map(k => `${k} ${ch.stats[k]}${ch.system === 'dg' ? ' (' + ch.stats[k] * 5 + '%)' : ''}`).join(', ');
    const skills = sys.skills
      .map(([id]) => [id, ch.skills[id] || 0])
      .filter(([id, v]) => v >= (ch.system === 'coc' ? 30 : 30) || id === sys.mythosSkill)
      .map(([id, v]) => `${skillLabel(ch.system, id, lang)} ${v}`).join(', ');
    const occ = sys.occupations.find(o => o.id === ch.occupation) || (ch.system === 'coc' ? COC_LEGACY_OCC[ch.occupation] : null);
    const lines = [
      `${de ? 'Name' : 'Name'}: ${ch.name || '?'} – ${occ ? occ[lang === 'en' ? 'en' : 'de'] : ch.occupation}, ${ch.age}`,
      `${de ? 'Eigenschaften' : 'Characteristics'}: ${stats}`,
      `TP/HP ${ch.hp.cur}/${ch.hp.max}, ${de ? 'Stabilität' : 'SAN'} ${ch.san.cur}/${ch.san.max}` +
        (ch.system === 'coc' ? `, ${de ? 'Glück' : 'Luck'} ${ch.luck}, MP ${ch.mp.cur}/${ch.mp.max}, ${de ? 'Schadensbonus' : 'DB'} ${ch.damageBonus}` :
          `, WP ${ch.wp.cur}/${ch.wp.max}, Breaking Point ${ch.san.bp}`),
      `${de ? 'Wichtige Fertigkeiten (≥30)' : 'Key skills (≥30)'}: ${skills}`,
    ];
    if (ch.conditions.length) lines.push(`${de ? 'Zustände' : 'Conditions'}: ${ch.conditions.join(', ')}`);
    if (ch.inventory.length) lines.push(`${de ? 'Ausrüstung' : 'Inventory'}: ${inventoryText(ch, lang)}`);
    if (ch.system === 'dg' && ch.bonds && ch.bonds.some(b => b.name)) lines.push(`${de ? 'Bindungen' : 'Bonds'}: ${ch.bonds.filter(b => b.name).map(b => b.name + ' ' + b.score).join(', ')}`);
    return lines.join('\n');
  }

  const api = {
    SYSTEMS, system, createCharacter, rollStats, baseSkills, derive, resolve, skillLabel,
    check, spendLuck, spendWillpower, opposed, sanityCheck, parseLoss, damage, heal, gainSanity, gainMythos, improve,
    addCondition, removeCondition, hasCondition,
    reportCheck, reportSanity, reportDamage, summary, levelText, diffText, effectText,
    cocLevel, dgLevel,
    isFantasy, targetText, spendReroll, npcAttack, abilityMod, profBonus, signed, brPush, dieLabel,
    dgProject, dgRepress, dgSleep, dgExhaust, dgWp, dgApplyProfession, DG_LEGACY_OCC,
    brHarm, brApplyHit, brHitReport, brCritText, brDowntime, brBuySkill, brAward, brPlayerHit, BR_YEARS, BR_COST,
    dndMonster, dndEncounter, dndEncounterText, dndHitFoe, dndAwardXp, dndXpLevel, crXp, DND_MONSTERS, DND_LEVEL_XP, DND_DIFF_TXT,
    cpHumanity, cpAddIP, cpDeathSave, cpStabilize, cpMigrate, cpWound, cpWoundKey, cpWoundText, cpDamageReport, CP_RANGE, CP_LOCS, CP_LOC_TEXT, CP_DV, occOf, customOccupation,
    dgReactions,
    cocAgeStats, cocAgeMove, cocAutoAlloc, cocAllocCheck, occPoints, occSkillList, occFreeSlots, cocOcc, cocReactions, cocExtremeDamage, recovery, reportRecovery, SOCIAL, COC_LEGACY_OCC,
    ITEM_TYPES, normItem, migrateInventory, findItem, addItem, removeItem, updateItem, weaponFor, defenseBonus, weaponDamage, itemText, inventoryText, isCaster, spellsOf, spellName, slotState, castSpell, learnSpell, restSpells,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(typeof window !== 'undefined' ? window : globalThis);
