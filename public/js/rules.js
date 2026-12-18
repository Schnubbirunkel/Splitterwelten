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

  // [id, en, de, Grund-FW, [Eigenschaften] | null (= Kampfwert), Steigerungsfaktor, Gruppe]
  const DSA_SKILLS = [
    ['fly', 'Flying', 'Fliegen', 0, ['MU', 'IN', 'GE'], 'B', 'body'],
    ['juggle', 'Gaukery', 'Gaukeleien', 0, ['MU', 'CH', 'FF'], 'A', 'body'],
    ['climb', 'Climbing', 'Klettern', 0, ['MU', 'GE', 'KK'], 'B', 'body'],
    ['body', 'Body Control', 'Körperbeherrschung', 0, ['GE', 'GE', 'KO'], 'D', 'body'],
    ['strength', 'Feat of Strength', 'Kraftakt', 0, ['KO', 'KK', 'KK'], 'B', 'body'],
    ['riding', 'Riding', 'Reiten', 0, ['CH', 'GE', 'KK'], 'B', 'body'],
    ['swim', 'Swimming', 'Schwimmen', 0, ['GE', 'KO', 'KK'], 'B', 'body'],
    ['selfcontrol', 'Self-Control', 'Selbstbeherrschung', 0, ['MU', 'MU', 'KO'], 'D', 'body'],
    ['sing', 'Singing', 'Singen', 0, ['KL', 'CH', 'KO'], 'A', 'body'],
    ['perception', 'Perception', 'Sinnesschärfe', 0, ['KL', 'IN', 'IN'], 'D', 'body'],
    ['dance', 'Dancing', 'Tanzen', 0, ['KL', 'CH', 'GE'], 'A', 'body'],
    ['pickpocket', 'Pickpocket', 'Taschendiebstahl', 0, ['MU', 'FF', 'GE'], 'B', 'body'],
    ['stealth', 'Stealth', 'Verbergen', 0, ['MU', 'IN', 'GE'], 'C', 'body'],
    ['carousing', 'Carousing', 'Zechen', 0, ['KL', 'KO', 'KK'], 'A', 'body'],
    ['convert', 'Persuasion (Conversion)', 'Bekehren & Überzeugen', 0, ['MU', 'KL', 'CH'], 'B', 'social'],
    ['seduce', 'Seduction', 'Betören', 0, ['MU', 'CH', 'CH'], 'B', 'social'],
    ['intimidate', 'Intimidation', 'Einschüchtern', 0, ['MU', 'IN', 'CH'], 'B', 'social'],
    ['etiquette', 'Etiquette', 'Etikette', 0, ['KL', 'IN', 'CH'], 'B', 'social'],
    ['streetwise', 'Streetwise', 'Gassenwissen', 0, ['KL', 'IN', 'CH'], 'C', 'social'],
    ['empathy', 'Empathy', 'Menschenkenntnis', 0, ['KL', 'IN', 'CH'], 'C', 'social'],
    ['persuade', 'Fast-Talk', 'Überreden', 0, ['MU', 'IN', 'CH'], 'C', 'social'],
    ['disguise', 'Disguise', 'Verkleiden', 0, ['IN', 'CH', 'GE'], 'B', 'social'],
    ['willpower', 'Willpower', 'Willenskraft', 0, ['MU', 'IN', 'CH'], 'D', 'social'],
    ['tracking', 'Tracking', 'Fährtensuchen', 0, ['MU', 'IN', 'GE'], 'C', 'nature'],
    ['ropes', 'Ropes', 'Fesseln', 0, ['KL', 'FF', 'KK'], 'A', 'nature'],
    ['fishing', 'Fishing', 'Fischen & Angeln', 0, ['FF', 'GE', 'KO'], 'A', 'nature'],
    ['orientation', 'Orienting', 'Orientierung', 0, ['KL', 'IN', 'IN'], 'B', 'nature'],
    ['plants', 'Plant Lore', 'Pflanzenkunde', 0, ['KL', 'FF', 'KO'], 'C', 'nature'],
    ['animals', 'Animal Lore', 'Tierkunde', 0, ['MU', 'MU', 'CH'], 'C', 'nature'],
    ['survival', 'Survival', 'Wildnisleben', 0, ['MU', 'GE', 'KO'], 'C', 'nature'],
    ['games', 'Gambling', 'Brett- & Glücksspiel', 0, ['KL', 'KL', 'IN'], 'A', 'knowledge'],
    ['geography', 'Geography', 'Geographie', 0, ['KL', 'KL', 'IN'], 'B', 'knowledge'],
    ['history', 'History', 'Geschichtswissen', 0, ['KL', 'KL', 'IN'], 'B', 'knowledge'],
    ['religion', 'Religions', 'Götter & Kulte', 0, ['KL', 'KL', 'IN'], 'B', 'knowledge'],
    ['warfare', 'Warfare', 'Kriegskunst', 0, ['MU', 'KL', 'IN'], 'B', 'knowledge'],
    ['magiclore', 'Magical Lore', 'Magiekunde', 0, ['KL', 'KL', 'IN'], 'C', 'knowledge'],
    ['mechanics', 'Mechanics', 'Mechanik', 0, ['KL', 'KL', 'FF'], 'B', 'knowledge'],
    ['math', 'Math', 'Rechnen', 0, ['KL', 'KL', 'IN'], 'A', 'knowledge'],
    ['law', 'Law', 'Rechtskunde', 0, ['KL', 'KL', 'IN'], 'A', 'knowledge'],
    ['legends', 'Myths & Legends', 'Sagen & Legenden', 0, ['KL', 'KL', 'IN'], 'B', 'knowledge'],
    ['spheres', 'Sphere Lore', 'Sphärenkunde', 0, ['KL', 'KL', 'IN'], 'B', 'knowledge'],
    ['astronomy', 'Astronomy', 'Sternkunde', 0, ['KL', 'KL', 'IN'], 'A', 'knowledge'],
    ['alchemy', 'Alchemy', 'Alchimie', 0, ['MU', 'KL', 'FF'], 'C', 'craft'],
    ['boats', 'Sailing', 'Boote & Schiffe', 0, ['FF', 'GE', 'KK'], 'B', 'craft'],
    ['vehicles', 'Driving', 'Fahrzeuge', 0, ['CH', 'FF', 'KO'], 'A', 'craft'],
    ['commerce', 'Commerce', 'Handel', 0, ['KL', 'IN', 'CH'], 'B', 'craft'],
    ['poison', 'Treat Poison', 'Heilkunde Gift', 0, ['MU', 'KL', 'IN'], 'B', 'craft'],
    ['disease', 'Treat Disease', 'Heilkunde Krankheiten', 0, ['MU', 'IN', 'KO'], 'B', 'craft'],
    ['soul', 'Treat Soul', 'Heilkunde Seele', 0, ['IN', 'CH', 'KO'], 'B', 'craft'],
    ['healing', 'Treat Wounds', 'Heilkunde Wunden', 0, ['KL', 'FF', 'FF'], 'D', 'craft'],
    ['wood', 'Woodworking', 'Holzbearbeitung', 0, ['FF', 'GE', 'KK'], 'B', 'craft'],
    ['food', 'Prepare Food', 'Lebensmittelbearbeitung', 0, ['IN', 'FF', 'FF'], 'A', 'craft'],
    ['leather', 'Leatherworking', 'Lederbearbeitung', 0, ['FF', 'GE', 'KO'], 'B', 'craft'],
    ['painting', 'Artistic Ability', 'Malen & Zeichnen', 0, ['IN', 'FF', 'FF'], 'A', 'craft'],
    ['metal', 'Metalworking', 'Metallbearbeitung', 0, ['FF', 'KO', 'KK'], 'C', 'craft'],
    ['music', 'Music', 'Musizieren', 0, ['CH', 'FF', 'KO'], 'A', 'craft'],
    ['locks', 'Pick Locks', 'Schlösserknacken', 0, ['IN', 'FF', 'FF'], 'C', 'craft'],
    ['stone', 'Stoneworking', 'Steinbearbeitung', 0, ['FF', 'FF', 'KK'], 'A', 'craft'],
    ['cloth', 'Clothworking', 'Stoffbearbeitung', 0, ['KL', 'FF', 'FF'], 'A', 'craft'],
    ['attack', 'Melee Attack', 'Attacke (Nahkampf)', 0, null, null, 'combat'],
    ['parry', 'Parry', 'Parade', 0, null, null, 'combat'],
    ['ranged', 'Ranged Attack', 'Fernkampf', 0, null, null, 'combat'],
    ['dodge', 'Dodge', 'Ausweichen', 0, null, null, 'combat'],
  ];
  // Kampftechniken: [id, en, de, Leiteigenschaft(en), Steigerungsfaktor, Fernkampf]
  const DSA_KT = [
    ['daggers', 'Daggers', 'Dolche', ["GE"], 'B', 0],
    ['fencing', 'Fencing Weapons', 'Fechtwaffen', ["GE"], 'C', 0],
    ['impact', 'Impact Weapons', 'Hiebwaffen', ["KK"], 'C', 0],
    ['chain', 'Chain Weapons', 'Kettenwaffen', ["KK"], 'C', 0],
    ['lances', 'Lances', 'Lanzen', ["KK"], 'B', 0],
    ['brawling', 'Brawling', 'Raufen', ["GE", "KK"], 'B', 0],
    ['shields', 'Shields', 'Schilde', ["KK"], 'C', 0],
    ['swords', 'Swords', 'Schwerter', ["GE", "KK"], 'C', 0],
    ['polearms', 'Polearms', 'Stangenwaffen', ["GE", "KK"], 'C', 0],
    ['twohandimpact', 'Two-Handed Impact Weapons', 'Zweihandhiebwaffen', ["KK"], 'C', 0],
    ['twohandswords', 'Two-Handed Swords', 'Zweihandschwerter', ["KK"], 'C', 0],
    ['crossbows', 'Crossbows', 'Armbrüste', ["FF"], 'B', 1],
    ['bows', 'Bows', 'Bögen', ["FF"], 'C', 1],
    ['thrown', 'Throwing Weapons', 'Wurfwaffen', ["FF"], 'B', 1],
  ];
  // Professionspakete (Werte aus dem Regelwerk; bei Wahlmöglichkeiten wird die erste Option genommen)
  const DSA_OCCUPATIONS = [
    {'id': 'warrior', 'en': 'Warrior', 'de': 'Krieger/in', 'prio': ['MU', 'KK', 'GE', 'KO', 'IN', 'FF', 'KL', 'CH'], 'req': {'GE': 13, 'KO': 13, 'KK': 13}, 'kt': {'brawling': 10}, 'tal': {'body': 4, 'strength': 4, 'riding': 4, 'selfcontrol': 4, 'perception': 2, 'etiquette': 5, 'empathy': 2, 'willpower': 4, 'history': 3, 'religion': 3, 'warfare': 7, 'legends': 2}, 'ktChoice': {'value': 12, 'options': ['impact', 'chain', 'swords', 'twohandimpact', 'twohandswords'], 'n': 1}, 'equipment': ['Langschwert', 'Holzschild', 'Kettenhemd (RS 4)', 'Kriegerbrief', 'Proviant', '20 Silbertaler']},
    {'id': 'rogue', 'en': 'Rogue', 'de': 'Streuner/in', 'prio': ['GE', 'FF', 'IN', 'CH', 'MU', 'KL', 'KO', 'KK'], 'req': {}, 'kt': {'daggers': 10, 'brawling': 12}, 'tal': {'climb': 3, 'body': 2, 'selfcontrol': 2, 'perception': 4, 'pickpocket': 4, 'stealth': 5, 'carousing': 4, 'seduce': 3, 'streetwise': 7, 'empathy': 4, 'persuade': 4, 'disguise': 2, 'willpower': 4, 'orientation': 4, 'games': 2, 'religion': 2, 'math': 4, 'law': 3, 'legends': 3, 'locks': 4}, 'ktChoice': {'value': 10, 'options': ['crossbows', 'thrown'], 'n': 1}, 'equipment': ['Dolch', 'Wurfmesser', 'Dietriche', 'Dunkler Umhang', '15 Silbertaler']},
    {'id': 'hunter', 'en': 'Hunter', 'de': 'Jäger/in', 'prio': ['FF', 'IN', 'GE', 'MU', 'KO', 'KK', 'KL', 'CH'], 'req': {}, 'kt': {'bows': 12, 'polearms': 8}, 'tal': {'climb': 4, 'body': 4, 'strength': 2, 'swim': 4, 'selfcontrol': 3, 'perception': 6, 'stealth': 5, 'tracking': 7, 'ropes': 4, 'orientation': 6, 'plants': 5, 'animals': 5, 'survival': 7, 'religion': 3, 'legends': 4, 'healing': 3, 'wood': 3, 'leather': 3}, 'equipment': ['Kurzbogen', '20 Pfeile', 'Jagdspieß', 'Jagdmesser', 'Lederrüstung (RS 3)', '10 Silbertaler']},
    {'id': 'merchant', 'en': 'Merchant', 'de': 'Händler/in', 'prio': ['KL', 'CH', 'IN', 'MU', 'GE', 'FF', 'KO', 'KK'], 'req': {}, 'kt': {'polearms': 8}, 'tal': {'perception': 3, 'etiquette': 4, 'streetwise': 3, 'empathy': 5, 'persuade': 5, 'willpower': 4, 'geography': 2, 'religion': 3, 'math': 6, 'law': 4, 'legends': 3, 'vehicles': 3, 'commerce': 7}, 'equipment': ['Wanderstab', 'Waage', 'Geldkatze', 'Schreibzeug', '60 Silbertaler']},
    {'id': 'bard', 'en': 'Bard', 'de': 'Barde/Bardin', 'prio': ['CH', 'KL', 'IN', 'FF', 'KO', 'MU', 'GE', 'KK'], 'req': {}, 'kt': {'daggers': 8, 'brawling': 8}, 'tal': {'sing': 7, 'dance': 2, 'convert': 2, 'seduce': 2, 'etiquette': 4, 'streetwise': 4, 'empathy': 5, 'persuade': 5, 'survival': 2, 'geography': 4, 'history': 4, 'religion': 4, 'math': 3, 'law': 2, 'legends': 5, 'wood': 3, 'music': 7}, 'equipment': ['Laute', 'Dolch', 'Reisekleidung', '15 Silbertaler']},
    {'id': 'guard', 'en': 'Guardsman', 'de': 'Gardist/in', 'prio': ['KO', 'KK', 'MU', 'GE', 'IN', 'FF', 'KL', 'CH'], 'req': {'KO': 13, 'KK': 13}, 'kt': {'crossbows': 10, 'brawling': 8}, 'tal': {'body': 3, 'selfcontrol': 4, 'perception': 5, 'intimidate': 4, 'etiquette': 3, 'streetwise': 6, 'empathy': 3, 'persuade': 2, 'willpower': 4, 'ropes': 4, 'orientation': 5, 'religion': 4, 'warfare': 2, 'law': 5, 'vehicles': 4, 'healing': 4}, 'ktChoice': {'value': 10, 'options': ['impact', 'swords', 'polearms'], 'n': 2}, 'equipment': ['Kurzschwert', 'Leichte Armbrust', '20 Bolzen', 'Gambeson (RS 2)', '15 Silbertaler']},
    {'id': 'juggler', 'en': 'Entertainer', 'de': 'Gaukler/in', 'prio': ['GE', 'CH', 'FF', 'MU', 'IN', 'KO', 'KK', 'KL'], 'req': {}, 'kt': {'brawling': 8, 'thrown': 8}, 'tal': {'juggle': 7, 'climb': 4, 'body': 7, 'strength': 2, 'riding': 2, 'dance': 2, 'pickpocket': 3, 'stealth': 3, 'carousing': 3, 'streetwise': 2, 'empathy': 4, 'persuade': 2, 'disguise': 5, 'animals': 2, 'survival': 3, 'geography': 3, 'religion': 2, 'legends': 5, 'vehicles': 4, 'painting': 2, 'music': 3}, 'equipment': ['Wurfmesser', 'Jonglierbälle', 'Bunte Kleidung', '10 Silbertaler']},
    {'id': 'gladiator', 'en': 'Gladiator', 'de': 'Gladiator/in', 'prio': ['GE', 'KK', 'MU', 'KO', 'CH', 'IN', 'FF', 'KL'], 'req': {'GE': 13, 'KK': 13}, 'kt': {'brawling': 12}, 'tal': {'body': 4, 'strength': 6, 'selfcontrol': 5, 'carousing': 3, 'intimidate': 5, 'empathy': 3, 'religion': 4, 'warfare': 3, 'healing': 4}, 'ktChoice': {'value': 12, 'options': ['impact', 'swords', 'polearms'], 'n': 1}, 'equipment': ['Kurzschwert', 'Lederrüstung (RS 3)', '15 Silbertaler']},
    {'id': 'healer', 'en': 'Healer', 'de': 'Heiler/in', 'prio': ['KL', 'FF', 'IN', 'CH', 'KO', 'MU', 'GE', 'KK'], 'req': {}, 'kt': {'daggers': 8, 'impact': 8}, 'tal': {'selfcontrol': 6, 'perception': 4, 'etiquette': 4, 'empathy': 5, 'persuade': 4, 'ropes': 4, 'plants': 6, 'animals': 6, 'religion': 4, 'math': 5, 'law': 3, 'legends': 2, 'poison': 5, 'healing': 7}, 'equipment': ['Dolch', 'Knüppel', 'Verbandszeug', 'Heilkräuter', '20 Silbertaler']},
    {'id': 'courtier', 'en': 'Courtier', 'de': 'Höfling', 'prio': ['CH', 'KL', 'IN', 'GE', 'MU', 'FF', 'KO', 'KK'], 'req': {}, 'kt': {'bows': 8, 'daggers': 8}, 'tal': {'riding': 5, 'perception': 4, 'dance': 4, 'stealth': 3, 'carousing': 2, 'convert': 4, 'seduce': 4, 'etiquette': 7, 'empathy': 7, 'persuade': 4, 'willpower': 5, 'history': 2, 'religion': 3, 'math': 3, 'law': 3, 'legends': 4}, 'ktChoice': {'value': 8, 'options': ['fencing', 'swords'], 'n': 1}, 'equipment': ['Rapier', 'Dolch', 'Feine Kleidung', 'Siegelring', '50 Silbertaler']},
    {'id': 'knight', 'en': 'Knight', 'de': 'Ritter/in', 'prio': ['GE', 'KO', 'KK', 'MU', 'CH', 'IN', 'KL', 'FF'], 'req': {'GE': 13, 'KO': 13, 'KK': 13}, 'kt': {'lances': 10, 'brawling': 8, 'swords': 12, 'twohandswords': 10}, 'tal': {'body': 3, 'strength': 5, 'riding': 8, 'selfcontrol': 4, 'etiquette': 6, 'empathy': 2, 'willpower': 3, 'history': 2, 'religion': 4, 'warfare': 4, 'legends': 5}, 'ktChoice': {'value': 10, 'options': ['impact', 'chain', 'twohandimpact'], 'n': 1}, 'equipment': ['Langschwert', 'Lanze', 'Kettenhemd (RS 4)', 'Reitpferd', '30 Silbertaler']},
    {'id': 'sailor', 'en': 'Sailor', 'de': 'Seefahrer/in', 'prio': ['GE', 'KO', 'KK', 'MU', 'FF', 'IN', 'CH', 'KL'], 'req': {}, 'kt': {'daggers': 8, 'brawling': 8, 'swords': 8}, 'tal': {'body': 5, 'climb': 5, 'swim': 7, 'carousing': 4, 'empathy': 2, 'persuade': 2, 'ropes': 7, 'fishing': 4, 'orientation': 5, 'animals': 2, 'survival': 3, 'geography': 4, 'religion': 4, 'legends': 5, 'boats': 7, 'wood': 4, 'cloth': 3}, 'equipment': ['Säbel', 'Dolch', 'Seil', 'Wetterfeste Kleidung', '15 Silbertaler']},
    {'id': 'mercenary', 'en': 'Mercenary', 'de': 'Söldner/in', 'prio': ['IN', 'KO', 'KK', 'MU', 'GE', 'FF', 'KL', 'CH'], 'req': {'IN': 13, 'KO': 13, 'KK': 13}, 'kt': {'crossbows': 10, 'brawling': 10}, 'tal': {'body': 3, 'strength': 3, 'selfcontrol': 4, 'carousing': 5, 'empathy': 2, 'persuade': 3, 'orientation': 4, 'survival': 3, 'religion': 3, 'warfare': 6, 'legends': 5, 'commerce': 3, 'healing': 4}, 'ktChoice': {'value': 10, 'options': ['impact', 'swords', 'polearms', 'twohandswords', 'twohandimpact'], 'n': 1}, 'equipment': ['Schwert', 'Leichte Armbrust', '20 Bolzen', 'Lederrüstung (RS 3)', '20 Silbertaler']},
    {'id': 'spy', 'en': 'Spy', 'de': 'Spitzel', 'prio': ['IN', 'GE', 'CH', 'KL', 'FF', 'MU', 'KO', 'KK'], 'req': {}, 'kt': {'daggers': 12, 'brawling': 10}, 'tal': {'perception': 7, 'pickpocket': 5, 'stealth': 8, 'streetwise': 6, 'empathy': 6, 'persuade': 6, 'disguise': 8, 'willpower': 5, 'orientation': 3, 'religion': 3, 'math': 4, 'law': 4, 'legends': 2, 'commerce': 3, 'locks': 3}, 'equipment': ['Dolch', 'Dunkler Umhang', 'Dietriche', '25 Silbertaler']},
    {'id': 'tribalwarrior', 'en': 'Tribal Warrior', 'de': 'Stammeskrieger/in', 'prio': ['IN', 'GE', 'KK', 'MU', 'KO', 'FF', 'CH', 'KL'], 'req': {'IN': 13, 'GE': 13, 'KK': 13}, 'kt': {'bows': 10, 'brawling': 12}, 'tal': {'climb': 4, 'body': 6, 'strength': 4, 'selfcontrol': 5, 'perception': 5, 'stealth': 5, 'intimidate': 7, 'tracking': 4, 'orientation': 4, 'plants': 3, 'animals': 3, 'survival': 4, 'religion': 2, 'legends': 4, 'healing': 4, 'wood': 4, 'leather': 3}, 'ktChoice': {'value': 12, 'options': ['impact', 'swords', 'polearms', 'twohandimpact', 'twohandswords'], 'n': 1}, 'equipment': ['Speer', 'Kurzbogen', '20 Pfeile', 'Lederrüstung (RS 3)', '5 Silbertaler']},
    {'id': 'elfranger', 'en': 'Wilderness Runner (elf)', 'de': 'Wildnisläufer/in (Elf)', 'prio': ['IN', 'GE', 'FF', 'MU', 'KL', 'CH', 'KO', 'KK'], 'req': {}, 'kt': {'bows': 12, 'daggers': 8}, 'tal': {'body': 4, 'swim': 2, 'sing': 4, 'perception': 4, 'stealth': 4, 'tracking': 7, 'orientation': 4, 'plants': 5, 'animals': 5, 'survival': 7, 'wood': 5, 'music': 4}, 'spells': {'armatrutz': 6, 'fulminictus': 5, 'odem': 3, 'silentium': 6, 'visibili': 5, 'wasseratem': 3}, 'trad': {'kind': 'asp', 'leit': 'IN'}, 'species': 'elf', 'equipment': ['Elfenbogen', '20 Pfeile', 'Jagdmesser', 'Reisekleidung', '5 Silbertaler']},
    {'id': 'elfweaver', 'en': 'Spellweaver (elf)', 'de': 'Zauberweber/in (Elf)', 'prio': ['IN', 'CH', 'KL', 'GE', 'MU', 'FF', 'KO', 'KK'], 'req': {}, 'kt': {'bows': 8}, 'tal': {'body': 4, 'swim': 4, 'sing': 5, 'willpower': 3, 'tracking': 4, 'orientation': 3, 'plants': 5, 'survival': 4, 'history': 4, 'religion': 4, 'magiclore': 5, 'astronomy': 5, 'music': 7}, 'spells': {'bannbaladin': 4, 'blickindiegedanken': 5, 'odem': 6, 'silentium': 4, 'visibili': 6, 'wasseratem': 4}, 'trad': {'kind': 'asp', 'leit': 'IN'}, 'species': 'elf', 'equipment': ['Elfenbogen', '20 Pfeile', 'Dolch', 'Reisekleidung', '5 Silbertaler']},
    {'id': 'witch', 'en': 'Witch (Daughters of the Earth)', 'de': 'Hexe/Hexer (Töchter der Erde)', 'prio': ['CH', 'IN', 'KL', 'MU', 'KO', 'FF', 'GE', 'KK'], 'req': {}, 'kt': {'brawling': 8}, 'tal': {'fly': 6, 'stealth': 5, 'empathy': 5, 'disguise': 3, 'orientation': 3, 'plants': 5, 'animals': 5, 'survival': 4, 'magiclore': 4, 'legends': 7, 'alchemy': 4, 'poison': 4, 'disease': 5, 'healing': 4}, 'spells': {'balsam': 6, 'grossegier': 5, 'harmlosegestalt': 5, 'hexengalle': 4, 'kroetensprung': 6, 'radau': 4, 'sanftmut': 4}, 'trad': {'kind': 'asp', 'leit': 'CH'}, 'equipment': ['Fluggerät (Besen)', 'Dolch', 'Kräuterbeutel', 'Vertrautentier', '10 Silbertaler']},
    {'id': 'mage', 'en': 'Mage (Academy of Sword and Staff, Gareth)', 'de': 'Magier/in (Akademie Schwert und Stab zu Gareth)', 'prio': ['KL', 'MU', 'CH', 'IN', 'GE', 'KK', 'KO', 'FF'], 'req': {}, 'kt': {'daggers': 8, 'swords': 10, 'polearms': 10}, 'tal': {'body': 3, 'strength': 2, 'selfcontrol': 5, 'perception': 2, 'etiquette': 3, 'willpower': 5, 'orientation': 2, 'animals': 2, 'geography': 2, 'history': 4, 'religion': 5, 'magiclore': 5, 'math': 6, 'law': 6, 'legends': 3, 'spheres': 3, 'alchemy': 4, 'healing': 3, 'painting': 4}, 'spells': {'armatrutz': 5, 'blitz': 6, 'fulminictus': 5, 'gardianum': 4, 'ignifaxius': 6, 'paralysis': 4, 'psychostabilis': 4}, 'trad': {'kind': 'asp', 'leit': 'KL'}, 'equipment': ['Magierstab', 'Kurzschwert', 'Magierrobe', 'Zauberbuch', '20 Silbertaler']},
    {'id': 'greymage', 'en': 'Unaffiliated Mage (student of Magister Dagabor)', 'de': 'Gildenloser Magier/in (Schüler/in des Magisters Dagabor)', 'prio': ['KL', 'IN', 'MU', 'CH', 'FF', 'GE', 'KO', 'KK'], 'req': {}, 'kt': {'polearms': 10}, 'tal': {'etiquette': 2, 'empathy': 4, 'willpower': 4, 'orientation': 3, 'geography': 4, 'history': 3, 'religion': 4, 'magiclore': 5, 'math': 4, 'legends': 5, 'spheres': 3, 'alchemy': 4}, 'spells': {'armatrutz': 6, 'blickindiegedanken': 5, 'flimflam': 4, 'fulminictus': 5, 'odem': 4, 'paralysis': 6, 'penetrizzel': 4}, 'trad': {'kind': 'asp', 'leit': 'KL'}, 'equipment': ['Magierstab', 'Dolch', 'Magierrobe', 'Zauberbuch', '20 Silbertaler']},
    {'id': 'praios', 'en': 'Priest of Praios', 'de': 'Praiosgeweihte/r', 'prio': ['KL', 'MU', 'CH', 'IN', 'KK', 'KO', 'GE', 'FF'], 'req': {}, 'kt': {'impact': 8}, 'tal': {'selfcontrol': 4, 'perception': 4, 'convert': 6, 'etiquette': 5, 'empathy': 4, 'willpower': 6, 'orientation': 3, 'geography': 3, 'history': 4, 'religion': 7, 'magiclore': 3, 'math': 4, 'law': 6, 'legends': 3, 'spheres': 2, 'astronomy': 2}, 'spells': {'bannderdunkelheit': 4, 'blendstrahl': 6, 'magieschutz': 6, 'objektsegen': 5, 'wahrheit': 3}, 'trad': {'kind': 'kap', 'leit': 'KL'}, 'equipment': ['Streitkolben', 'Sonnenamulett', 'Robe', '20 Silbertaler']},
    {'id': 'rondra', 'en': 'Priest of Rondra', 'de': 'Rondrageweihte/r', 'prio': ['MU', 'KK', 'GE', 'KO', 'CH', 'IN', 'KL', 'FF'], 'req': {}, 'kt': {'brawling': 10, 'swords': 12, 'twohandswords': 10}, 'tal': {'body': 4, 'strength': 4, 'selfcontrol': 5, 'perception': 3, 'convert': 3, 'etiquette': 4, 'empathy': 3, 'willpower': 4, 'history': 2, 'religion': 6, 'warfare': 5, 'math': 3, 'law': 3, 'legends': 3, 'healing': 3, 'metal': 3}, 'ktChoice': {'value': 10, 'options': ['fencing', 'impact', 'chain', 'twohandimpact'], 'n': 1}, 'spells': {'ehrenhaftigkeit': 6, 'objektsegen': 5, 'schmerzresistenz': 6, 'schutzderwehrlosen': 4}, 'trad': {'kind': 'kap', 'leit': 'MU'}, 'equipment': ['Langschwert', 'Kettenhemd (RS 4)', 'Rondrakamm', '20 Silbertaler']},
    {'id': 'boron', 'en': 'Priest of Boron', 'de': 'Borongeweihte/r', 'prio': ['MU', 'IN', 'KL', 'CH', 'KO', 'GE', 'FF', 'KK'], 'req': {}, 'kt': {'daggers': 8, 'impact': 8}, 'tal': {'selfcontrol': 4, 'perception': 3, 'carousing': 3, 'convert': 4, 'intimidate': 2, 'etiquette': 3, 'empathy': 4, 'willpower': 6, 'plants': 4, 'animals': 2, 'religion': 6, 'math': 4, 'law': 3, 'legends': 4, 'spheres': 2, 'astronomy': 4, 'alchemy': 3, 'poison': 2, 'soul': 4, 'healing': 3}, 'spells': {'bannderfurcht': 3, 'banndeslichts': 5, 'exorzismus': 3, 'kleinerbannwideruntote': 7, 'objektsegen': 8, 'schlaf': 6}, 'trad': {'kind': 'kap', 'leit': 'MU'}, 'equipment': ['Dolch', 'Rabenschnabel', 'Schwarze Robe', '15 Silbertaler']},
    {'id': 'hesinde', 'en': 'Priest of Hesinde', 'de': 'Hesindegeweihte/r', 'prio': ['KL', 'IN', 'CH', 'MU', 'FF', 'GE', 'KO', 'KK'], 'req': {}, 'kt': {'daggers': 8, 'polearms': 8}, 'tal': {'selfcontrol': 2, 'perception': 5, 'convert': 6, 'etiquette': 4, 'empathy': 4, 'persuade': 2, 'willpower': 6, 'plants': 4, 'animals': 3, 'geography': 4, 'history': 5, 'religion': 6, 'magiclore': 3, 'mechanics': 4, 'math': 5, 'law': 3, 'legends': 3, 'spheres': 3, 'astronomy': 3, 'alchemy': 4, 'healing': 2}, 'spells': {'entzifferung': 5, 'friedvolleaura': 6, 'goettlicherfingerzeig': 3, 'magieschutz': 7, 'magiesicht': 6, 'objektsegen': 5}, 'trad': {'kind': 'kap', 'leit': 'KL'}, 'equipment': ['Kampfstab', 'Dolch', 'Schreibzeug', 'Bücher', '20 Silbertaler']},
    {'id': 'phex', 'en': 'Priest of Phex', 'de': 'Phexgeweihte/r', 'prio': ['IN', 'GE', 'FF', 'CH', 'MU', 'KL', 'KO', 'KK'], 'req': {}, 'kt': {'daggers': 10}, 'tal': {'climb': 4, 'body': 4, 'selfcontrol': 2, 'perception': 5, 'pickpocket': 3, 'stealth': 5, 'convert': 4, 'etiquette': 2, 'streetwise': 4, 'empathy': 5, 'persuade': 4, 'willpower': 5, 'orientation': 3, 'history': 2, 'religion': 6, 'magiclore': 2, 'mechanics': 3, 'math': 6, 'law': 3, 'legends': 3, 'astronomy': 4, 'commerce': 6, 'locks': 3}, 'spells': {'fallinsnichts': 5, 'lautlos': 6, 'mondsicht': 5, 'objektsegen': 5, 'wieselflink': 8}, 'trad': {'kind': 'kap', 'leit': 'IN'}, 'equipment': ['Dolch', 'Dunkler Umhang', 'Würfel', '25 Silbertaler']},
    {'id': 'priest', 'en': 'Priest of Peraine', 'de': 'Perainegeweihte/r', 'prio': ['IN', 'KL', 'FF', 'CH', 'KO', 'MU', 'GE', 'KK'], 'req': {}, 'kt': {'impact': 8}, 'tal': {'selfcontrol': 4, 'convert': 7, 'etiquette': 2, 'empathy': 5, 'persuade': 3, 'willpower': 4, 'plants': 6, 'animals': 3, 'history': 2, 'religion': 6, 'math': 3, 'law': 2, 'legends': 5, 'alchemy': 3, 'poison': 4, 'soul': 4, 'healing': 6}, 'spells': {'friedvolleaura': 3, 'giftbann': 5, 'heilsegen': 7, 'krankheitsbann': 6, 'objektsegen': 7, 'pflanzenwuchs': 4}, 'trad': {'kind': 'kap', 'leit': 'IN'}, 'equipment': ['Sichel', 'Kräuterbeutel', 'Verbandszeug', 'Heiltrank', '15 Silbertaler']},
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
      fighter: ['Kettenpanzer', 'Langschwert', 'Schild', 'Leichte Armbrust', '20 Bolzen', 'Entdeckerausrüstung'],
      rogue: ['Rapier', 'Kurzbogen', '20 Pfeile', 'Lederrüstung', '2 Dolche', 'Diebeswerkzeug', 'Einbrecherausrüstung'],
      wizard: ['Kampfstab', 'Arkaner Fokus', 'Zauberbuch', 'Gelehrtenausrüstung'],
      cleric: ['Streitkolben', 'Schuppenpanzer', 'Schild', 'Leichte Armbrust', '20 Bolzen', 'Heiliges Symbol', 'Priesterausrüstung'],
      ranger: ['Langbogen', 'Kurzschwert', 'Lederrüstung', '20 Pfeile', 'Rucksack mit Proviant', '10 Goldstücke'],
      bard: ['Rapier', 'Laute', 'Lederrüstung', 'Dolch', '15 Goldstücke'],
      paladin: ['Langschwert', 'Schild', 'Kettenpanzer', 'Heiliges Symbol', '10 Goldstücke'],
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
    { id: 'fighter', en: 'Fighter', de: 'Kämpfer/in', hd: 10, ac: 16, cast: null, prio: ['STR', 'CON', 'DEX', 'WIS', 'CHA', 'INT'], book: true, saves: ['STR', 'CON'], weapons: 'all', armor: 'heavy', bg: 'soldier',
      skillChoice: { n: 2, from: ['acrobatics', 'animal', 'athletics', 'history', 'insight', 'intimidation', 'perception', 'survival'] }, picks: ['athletics', 'perception', 'intimidation', 'survival'],
      prof: ['save_str', 'save_con', 'athletics', 'perception', 'attack_melee', 'attack_ranged'] },
    { id: 'rogue', en: 'Rogue', de: 'Schurke/Schurkin', hd: 8, ac: 14, cast: null, prio: ['DEX', 'INT', 'CON', 'WIS', 'CHA', 'STR'], book: true, saves: ['DEX', 'INT'], weapons: ['simple', 'hand_crossbow', 'longsword', 'rapier', 'shortsword'], armor: 'light', bg: 'criminal',
      skillChoice: { n: 4, from: ['acrobatics', 'athletics', 'deception', 'insight', 'intimidation', 'investigation', 'perception', 'performance', 'persuasion', 'sleight', 'stealth'] }, picks: ['stealth', 'sleight', 'acrobatics', 'perception', 'investigation', 'insight'],
      prof: ['save_dex', 'save_int', 'stealth', 'sleight', 'acrobatics', 'perception', 'attack_melee', 'attack_ranged'] },
    { id: 'wizard', en: 'Wizard', de: 'Magier/in', hd: 6, ac: 12, cast: 'INT', prio: ['INT', 'CON', 'DEX', 'WIS', 'CHA', 'STR'], book: true, saves: ['INT', 'WIS'], weapons: ['dagger', 'dart', 'sling', 'quarterstaff', 'light_crossbow'], armor: 'none', bg: 'sage',
      skillChoice: { n: 2, from: ['arcana', 'history', 'insight', 'investigation', 'medicine', 'religion'] }, picks: ['arcana', 'investigation', 'insight', 'medicine'],
      prof: ['save_int', 'save_wis', 'arcana', 'investigation', 'attack_melee', 'attack_ranged', 'spell_attack'] },
    { id: 'cleric', en: 'Cleric', de: 'Kleriker/in', hd: 8, ac: 18, cast: 'WIS', prio: ['WIS', 'CON', 'STR', 'CHA', 'DEX', 'INT'], book: true, saves: ['WIS', 'CHA'], weapons: ['simple'], armor: 'heavy', bg: 'acolyte',
      skillChoice: { n: 2, from: ['history', 'insight', 'medicine', 'persuasion', 'religion'] }, picks: ['medicine', 'persuasion', 'history', 'insight', 'religion'],
      prof: ['save_wis', 'save_cha', 'medicine', 'persuasion', 'attack_melee', 'attack_ranged', 'spell_attack'] },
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
  // [id, en, de, Grad, Klassen, Beschreibung de, Beschreibung en, Mechanik, Schule]
  // Mechanik: A:<Würfel>:<Art> Zauberangriff | S:<Attribut>:<Würfel>:<Art> Rettungswurf | H:<Würfel> Heilung (+ Attributmod.) | M magisches Geschoss | P:<Würfel> Trefferpunkte-Pool
  //           Zusätze: |C Zaubertrick-Steigerung (Stufe 5/11/17) | |H halber Schaden bei gelungenem Rettungswurf | |U:<Würfel> je höherem Platz | |U2:<Würfel> je zwei höheren Plätzen
  const DND_SPELLS = [
    // Zaubertricks
    ['guidance', 'Guidance', 'Führung', 0, 'cleric', 'Berührtes Wesen darf 1W4 zu einem Attributswurf seiner Wahl addieren (Konzentration, 1 Minute).', 'A touched creature may add 1d4 to one ability check of its choice (concentration, 1 minute).', '', 'divination'],
    ['light', 'Light', 'Licht', 0, 'cleric wizard sorcerer bard', 'Ein berührter Gegenstand leuchtet eine Stunde lang wie eine Fackel.', 'A touched object sheds torchlight for an hour.', '', 'evocation'],
    ['resistance', 'Resistance', 'Widerstand', 0, 'cleric', 'Berührtes Wesen darf 1W4 zu einem Rettungswurf addieren (Konzentration, 1 Minute).', 'A touched creature may add 1d4 to one saving throw (concentration, 1 minute).', '', 'abjuration'],
    ['sacred_flame', 'Sacred Flame', 'Heilige Flamme', 0, 'cleric', 'Gleißendes Licht fällt auf ein Ziel: Rettungswurf Geschicklichkeit, sonst 1W8 gleißender Schaden; Deckung hilft nicht.', 'Radiant light strikes a target: Dexterity save or 1d8 radiant damage; cover does not help.', 'S:DEX:1d8:radiant|C', 'evocation'],
    ['spare_the_dying', 'Spare the Dying', 'Verschonung der Sterbenden', 0, 'cleric', 'Ein sterbendes Wesen mit 0 TP, das du berührst, ist sofort stabil.', 'A dying creature at 0 HP that you touch becomes stable.', '', 'necromancy'],
    ['thaumaturgy', 'Thaumaturgy', 'Thaumaturgie', 0, 'cleric', 'Kleine göttliche Zeichen: donnernde Stimme, flackernde Flammen, Beben, zuschlagende Türen.', 'Minor divine signs: booming voice, flickering flames, tremors, slamming doors.', '', 'transmutation'],
    ['acid_splash', 'Acid Splash', 'Säurespritzer', 0, 'wizard sorcerer', 'Eine Säureblase trifft ein oder zwei nahe beieinander stehende Ziele: Rettungswurf Geschicklichkeit, sonst 1W6 Säureschaden.', 'An acid bubble hits one or two adjacent targets: Dexterity save or 1d6 acid damage.', 'S:DEX:1d6:acid|C', 'conjuration'],
    ['dancing_lights', 'Dancing Lights', 'Tanzende Lichter', 0, 'wizard', 'Bis zu vier schwebende Lichter, die du lenkst (Konzentration, 1 Minute).', 'Up to four floating lights you steer (concentration, 1 minute).', '', 'evocation'],
    ['fire_bolt', 'Fire Bolt', 'Feuerpfeil', 0, 'wizard sorcerer', 'Zauberangriff auf ein Ziel in Reichweite, 1W10 Feuerschaden; brennbare Dinge fangen Feuer.', 'Spell attack against one target, 1d10 fire damage; flammable objects ignite.', 'A:1d10:fire|C', 'evocation'],
    ['mage_hand', 'Mage Hand', 'Magierhand', 0, 'wizard sorcerer bard', 'Eine geisterhafte Hand bewegt oder öffnet kleine Dinge auf Entfernung.', 'A spectral hand moves or opens small things at range.', '', 'conjuration'],
    ['minor_illusion', 'Minor Illusion', 'Kleine Illusion', 0, 'wizard', 'Ein kurzes Geräusch oder ein kleines unbewegtes Bild; Nachforschungen durchschauen es.', 'A brief sound or a small still image; an Investigation check sees through it.', '', 'illusion'],
    ['poison_spray', 'Poison Spray', 'Giftspritzer', 0, 'wizard', 'Giftige Wolke gegen ein nahes Ziel: Rettungswurf Konstitution, sonst 1W12 Giftschaden.', 'A puff of poison at a close target: Constitution save or 1d12 poison damage.', 'S:CON:1d12:poison|C', 'conjuration'],
    ['prestidigitation', 'Prestidigitation', 'Taschenspielerei', 0, 'wizard', 'Kleine magische Tricks: Funken, säubern, wärmen, würzen, kleine Zeichen.', 'Small magic tricks: sparks, cleaning, warming, flavouring, little marks.', '', 'transmutation'],
    ['ray_of_frost', 'Ray of Frost', 'Froststrahl', 0, 'wizard sorcerer', 'Zauberangriff, 1W8 Kälteschaden, das Ziel wird bis zu deinem nächsten Zug um 3 m langsamer.', 'Spell attack, 1d8 cold damage, the target is 10 ft slower until your next turn.', 'A:1d8:cold|C', 'evocation'],
    ['shocking_grasp', 'Shocking Grasp', 'Schockgriff', 0, 'wizard', 'Nahkampf-Zauberangriff mit Vorteil gegen Metallrüstung, 1W8 Blitzschaden, das Ziel verliert seine Reaktion.', 'Melee spell attack with advantage against metal armour, 1d8 lightning damage, the target loses its reaction.', 'A:1d8:lightning|C', 'evocation'],
    // Grad 1
    ['bless', 'Bless', 'Segnen', 1, 'cleric paladin', 'Bis zu drei Wesen addieren 1W4 zu Angriffs- und Rettungswürfen (Konzentration, 1 Minute).', 'Up to three creatures add 1d4 to attack rolls and saves (concentration, 1 minute).', '', 'enchantment'],
    ['command', 'Command', 'Befehl', 1, 'cleric', 'Ein Wort als Befehl: Rettungswurf Weisheit, sonst gehorcht das Ziel in seinem nächsten Zug.', 'A one-word command: Wisdom save or the target obeys on its next turn.', '', 'enchantment'],
    ['cure_wounds', 'Cure Wounds', 'Wunden heilen', 1, 'cleric bard paladin ranger', 'Berührung heilt 1W8 + Attributsmodifikator TP.', 'A touch heals 1d8 + your ability modifier HP.', 'H:1d8|U:1d8', 'evocation'],
    ['detect_magic', 'Detect Magic', 'Magie entdecken', 1, 'cleric wizard bard paladin ranger', 'Du spürst Magie in 9 m Umkreis und erkennst ihre Schule (Konzentration, 10 Minuten, Ritual).', 'You sense magic within 30 ft and its school (concentration, 10 minutes, ritual).', '', 'divination'],
    ['guiding_bolt', 'Guiding Bolt', 'Lenkendes Geschoss', 1, 'cleric', 'Zauberangriff, 4W6 gleißender Schaden; der nächste Angriff gegen das Ziel hat Vorteil.', 'Spell attack, 4d6 radiant damage; the next attack against the target has advantage.', 'A:4d6:radiant|U:1d6', 'evocation'],
    ['healing_word', 'Healing Word', 'Heilendes Wort', 1, 'cleric bard', 'Als Bonusaktion auf Entfernung: heilt 1W4 + Attributsmodifikator TP.', 'Bonus action at range: heals 1d4 + your ability modifier HP.', 'H:1d4|U:1d4', 'evocation'],
    ['inflict_wounds', 'Inflict Wounds', 'Wunden verursachen', 1, 'cleric', 'Nahkampf-Zauberangriff, 3W10 nekrotischer Schaden.', 'Melee spell attack, 3d10 necrotic damage.', 'A:3d10:necrotic|U:1d10', 'necromancy'],
    ['sanctuary', 'Sanctuary', 'Heiligtum', 1, 'cleric', 'Wer das geschützte Wesen angreifen will, braucht einen gelungenen Rettungswurf Weisheit (1 Minute).', 'Anyone who wants to attack the warded creature must pass a Wisdom save (1 minute).', '', 'abjuration'],
    ['shield_of_faith', 'Shield of Faith', 'Schild des Glaubens', 1, 'cleric paladin', 'Ein Wesen erhält +2 RK (Konzentration, 10 Minuten).', 'A creature gains +2 AC (concentration, 10 minutes).', '', 'abjuration'],
    ['burning_hands', 'Burning Hands', 'Brennende Hände', 1, 'wizard sorcerer', 'Flammenfächer (4,5-m-Kegel): Rettungswurf Geschicklichkeit, sonst 3W6 Feuerschaden, halb bei Erfolg.', 'Fan of flame (15-ft cone): Dexterity save, 3d6 fire damage, half on a success.', 'S:DEX:3d6:fire|H|U:1d6', 'evocation'],
    ['charm_person', 'Charm Person', 'Person bezaubern', 1, 'wizard sorcerer bard', 'Ein Humanoider hält dich für einen Freund: Rettungswurf Weisheit (mit Vorteil im Kampf), 1 Stunde.', 'A humanoid regards you as a friend: Wisdom save (advantage if fighting), 1 hour.', '', 'enchantment'],
    ['comprehend_languages', 'Comprehend Languages', 'Sprachen verstehen', 1, 'wizard', 'Du verstehst eine Stunde lang jede gesprochene und geschriebene Sprache (Ritual).', 'For an hour you understand any spoken and written language (ritual).', '', 'divination'],
    ['disguise_self', 'Disguise Self', 'Selbstverkleidung', 1, 'wizard', 'Du siehst eine Stunde lang anders aus; Nachforschungen gegen deinen SG durchschauen es.', 'You look different for an hour; an Investigation check against your DC sees through it.', '', 'illusion'],
    ['identify', 'Identify', 'Identifizieren', 1, 'wizard', 'Du erfährst die Eigenschaften eines magischen Gegenstands (Ritual).', 'You learn the properties of a magic item (ritual).', '', 'divination'],
    ['mage_armor', 'Mage Armor', 'Magierrüstung', 1, 'wizard sorcerer', 'Ein Wesen ohne Rüstung hat 8 Stunden lang RK 13 + Geschicklichkeitsmodifikator.', 'A creature without armour has AC 13 + Dexterity modifier for 8 hours.', '', 'abjuration'],
    ['magic_missile', 'Magic Missile', 'Magisches Geschoss', 1, 'wizard sorcerer', 'Drei Kraftpfeile treffen garantiert, je 1W4 + 1 Energieschaden.', 'Three darts of force hit automatically, 1d4 + 1 force damage each.', 'M', 'evocation'],
    ['shield', 'Shield', 'Schild', 1, 'wizard sorcerer', 'Reaktion: +5 RK bis zu deinem nächsten Zug, auch gegen den auslösenden Angriff.', 'Reaction: +5 AC until your next turn, including against the triggering attack.', '', 'abjuration'],
    ['silent_image', 'Silent Image', 'Lautloses Trugbild', 1, 'wizard', 'Ein lautloses Trugbild bis 4,5 m Größe, das du bewegen kannst (Konzentration, 10 Minuten).', 'A silent illusion up to 15 ft that you can move (concentration, 10 minutes).', '', 'illusion'],
    ['sleep', 'Sleep', 'Schlaf', 1, 'wizard sorcerer bard', 'Wesen mit insgesamt 5W8 TP (schwächste zuerst) fallen in magischen Schlaf.', 'Creatures totalling 5d8 HP (weakest first) fall into magical sleep.', 'P:5d8|U:2d8', 'enchantment'],
    ['thunderwave', 'Thunderwave', 'Donnerwoge', 1, 'wizard', 'Donnerstoß im 4,5-m-Würfel: Rettungswurf Konstitution, sonst 2W8 Schallschaden und 3 m zurückgestoßen; halb bei Erfolg.', 'Thunder in a 15-ft cube: Constitution save, 2d8 thunder damage and pushed 10 ft; half on a success.', 'S:CON:2d8:thunder|H|U:1d8', 'evocation'],
    // Grad 2
    ['aid', 'Aid', 'Beistand', 2, 'cleric', 'Bis zu drei Wesen erhalten 8 Stunden lang +5 TP-Maximum und aktuelle TP.', 'Up to three creatures gain +5 maximum and current HP for 8 hours.', '', 'abjuration'],
    ['augury', 'Augury', 'Vorahnung', 2, 'cleric', 'Ein Omen zur nächsten halben Stunde: Glück, Unheil, beides oder nichts (Ritual).', 'An omen about the next half hour: weal, woe, both or nothing (ritual).', '', 'divination'],
    ['hold_person', 'Hold Person', 'Person festhalten', 2, 'cleric wizard sorcerer bard', 'Ein Humanoider ist gelähmt: Rettungswurf Weisheit, am Ende jedes Zuges neu (Konzentration, 1 Minute).', 'A humanoid is paralyzed: Wisdom save, repeated each turn (concentration, 1 minute).', '', 'enchantment'],
    ['lesser_restoration', 'Lesser Restoration', 'Schwache Genesung', 2, 'cleric bard paladin ranger', 'Beendet eine Krankheit oder Blindheit, Taubheit, Lähmung oder Vergiftung.', 'Ends one disease or blinded, deafened, paralyzed or poisoned.', '', 'abjuration'],
    ['prayer_of_healing', 'Prayer of Healing', 'Gebet der Heilung', 2, 'cleric', 'Zehn Minuten Gebet: bis zu sechs Wesen heilen je 2W8 + Attributsmodifikator TP.', 'Ten minutes of prayer: up to six creatures heal 2d8 + your ability modifier HP each.', 'H:2d8|U:1d8', 'evocation'],
    ['silence', 'Silence', 'Stille', 2, 'cleric', 'In einer 6-m-Kugel ist kein Laut möglich, Zauber mit Worten scheitern (Konzentration, 10 Minuten, Ritual).', 'No sound within a 20-ft sphere, verbal spells fail (concentration, 10 minutes, ritual).', '', 'illusion'],
    ['spiritual_weapon', 'Spiritual Weapon', 'Spirituelle Waffe', 2, 'cleric', 'Eine schwebende Geisterwaffe greift als Bonusaktion an: Nahkampf-Zauberangriff, 1W8 + Attributsmodifikator Energieschaden (1 Minute).', 'A floating spectral weapon attacks as a bonus action: melee spell attack, 1d8 + ability modifier force damage (1 minute).', 'A:1d8:force|MOD|U2:1d8', 'evocation'],
    ['warding_bond', 'Warding Bond', 'Schutzbund', 2, 'cleric', 'Ein Verbündeter erhält +1 RK, +1 auf Rettungswürfe und Resistenz gegen Schaden; du erleidest denselben Schaden.', 'An ally gains +1 AC, +1 to saves and resistance to damage; you take the same damage.', '', 'abjuration'],
    ['arcane_lock', 'Arcane Lock', 'Arkanes Schloss', 2, 'wizard', 'Eine Tür oder Truhe bleibt magisch verschlossen; nur du und Bestimmte öffnen sie.', 'A door or chest is magically locked; only you and chosen ones can open it.', '', 'abjuration'],
    ['blur', 'Blur', 'Verschwimmen', 2, 'wizard', 'Angriffe gegen dich haben Nachteil (Konzentration, 1 Minute).', 'Attacks against you have disadvantage (concentration, 1 minute).', '', 'illusion'],
    ['darkness', 'Darkness', 'Dunkelheit', 2, 'wizard', 'Magische Finsternis in einer 4,5-m-Kugel, die auch Dunkelsicht nicht durchdringt (Konzentration, 10 Minuten).', 'Magical darkness in a 15-ft sphere that even darkvision cannot pierce (concentration, 10 minutes).', '', 'evocation'],
    ['flaming_sphere', 'Flaming Sphere', 'Flammenkugel', 2, 'wizard', 'Eine rollende Feuerkugel: Rettungswurf Geschicklichkeit, sonst 2W6 Feuerschaden, halb bei Erfolg (Konzentration).', 'A rolling ball of fire: Dexterity save, 2d6 fire damage, half on a success (concentration).', 'S:DEX:2d6:fire|H|U:1d6', 'conjuration'],
    ['invisibility', 'Invisibility', 'Unsichtbarkeit', 2, 'wizard sorcerer bard', 'Ein Wesen wird unsichtbar, bis es angreift oder zaubert (Konzentration, 1 Stunde).', 'A creature turns invisible until it attacks or casts (concentration, 1 hour).', '', 'illusion'],
    ['knock', 'Knock', 'Klopfen', 2, 'wizard', 'Ein Schloss, Riegel oder eine Fessel springt laut hörbar auf.', 'A lock, bolt or shackle springs open with a loud knock.', '', 'transmutation'],
    ['levitate', 'Levitate', 'Schweben', 2, 'wizard', 'Ein Wesen oder Gegenstand schwebt bis zu 6 m hoch (Konzentration, 10 Minuten).', 'A creature or object floats up to 20 ft (concentration, 10 minutes).', '', 'transmutation'],
    ['magic_weapon', 'Magic Weapon', 'Magische Waffe', 2, 'wizard', 'Eine Waffe wird zur +1-Waffe (Konzentration, 1 Stunde).', 'A weapon becomes a +1 weapon (concentration, 1 hour).', '', 'transmutation'],
    ['misty_step', 'Misty Step', 'Nebelschritt', 2, 'wizard sorcerer', 'Als Bonusaktion teleportierst du dich bis zu 9 m weit an einen sichtbaren Ort.', 'As a bonus action you teleport up to 30 ft to a place you can see.', '', 'conjuration'],
    ['shatter', 'Shatter', 'Zersplittern', 2, 'wizard', 'Ohrenbetäubender Klang in 3-m-Kugel: Rettungswurf Konstitution, sonst 3W8 Schallschaden, halb bei Erfolg.', 'A deafening ring in a 10-ft sphere: Constitution save, 3d8 thunder damage, half on a success.', 'S:CON:3d8:thunder|H|U:1d8', 'evocation'],
    ['spider_climb', 'Spider Climb', 'Spinnenklettern', 2, 'wizard', 'Ein Wesen klettert an Wänden und Decken (Konzentration, 1 Stunde).', 'A creature climbs walls and ceilings (concentration, 1 hour).', '', 'transmutation'],
    ['suggestion', 'Suggestion', 'Einflüsterung', 2, 'wizard', 'Ein vernünftig klingender Vorschlag wird befolgt: Rettungswurf Weisheit (Konzentration, bis 8 Stunden).', 'A reasonable-sounding suggestion is followed: Wisdom save (concentration, up to 8 hours).', '', 'enchantment'],
    ['web', 'Web', 'Netz', 2, 'wizard', 'Klebrige Netze füllen einen 6-m-Würfel: Rettungswurf Geschicklichkeit, sonst festgesetzt (Konzentration, 1 Stunde).', 'Sticky webs fill a 20-ft cube: Dexterity save or restrained (concentration, 1 hour).', '', 'conjuration'],
    // Grad 3
    ['beacon_of_hope', 'Beacon of Hope', 'Leuchtfeuer der Hoffnung', 3, 'cleric', 'Verbündete haben Vorteil auf Weisheits- und Todesrettungswürfe und erhalten maximale Heilung (Konzentration, 1 Minute).', 'Allies have advantage on Wisdom and death saves and receive maximum healing (concentration, 1 minute).', '', 'abjuration'],
    ['dispel_magic', 'Dispel Magic', 'Magie bannen', 3, 'cleric wizard', 'Beendet Zauber bis Grad 3 auf einem Ziel; höhere brauchen einen Attributswurf.', 'Ends spells up to 3rd level on a target; higher ones need an ability check.', '', 'abjuration'],
    ['mass_healing_word', 'Mass Healing Word', 'Massen-Heilendes Wort', 3, 'cleric', 'Als Bonusaktion heilen bis zu sechs Wesen je 1W4 + Attributsmodifikator TP.', 'As a bonus action up to six creatures heal 1d4 + ability modifier HP each.', 'H:1d4|U:1d4', 'evocation'],
    ['protection_from_energy', 'Protection from Energy', 'Schutz vor Energie', 3, 'cleric wizard', 'Ein Wesen ist gegen eine Schadensart (Säure, Kälte, Feuer, Blitz, Schall) resistent (Konzentration, 1 Stunde).', 'A creature resists one damage type (acid, cold, fire, lightning, thunder) (concentration, 1 hour).', '', 'abjuration'],
    ['remove_curse', 'Remove Curse', 'Fluch brechen', 3, 'cleric', 'Beendet alle Flüche auf einem Wesen oder Gegenstand.', 'Ends all curses on a creature or object.', '', 'abjuration'],
    ['revivify', 'Revivify', 'Wiederbeleben', 3, 'cleric paladin ranger', 'Holt ein Wesen zurück, das vor höchstens einer Minute starb (Diamant für 300 GM).', 'Returns a creature that died within the last minute (300 gp diamond).', '', 'conjuration'],
    ['speak_with_dead', 'Speak with Dead', 'Mit Toten sprechen', 3, 'cleric', 'Ein Leichnam beantwortet bis zu fünf Fragen nach seinem Wissen zu Lebzeiten.', 'A corpse answers up to five questions from what it knew in life.', '', 'necromancy'],
    ['spirit_guardians', 'Spirit Guardians', 'Geisterwächter', 3, 'cleric', 'Geister umkreisen dich (4,5 m): Feinde dort machen einen Rettungswurf Weisheit, sonst 3W8 gleißend, halb bei Erfolg (Konzentration).', 'Spirits circle you (15 ft): foes there make a Wisdom save, 3d8 radiant, half on a success (concentration).', 'S:WIS:3d8:radiant|H|U:1d8', 'conjuration'],
    ['counterspell', 'Counterspell', 'Gegenzauber', 3, 'wizard sorcerer', 'Reaktion: unterbricht einen Zauber bis Grad 3; höhere brauchen einen Attributswurf.', 'Reaction: interrupts a spell up to 3rd level; higher ones need an ability check.', '', 'abjuration'],
    ['fireball', 'Fireball', 'Feuerball', 3, 'wizard sorcerer', 'Explosion in 6-m-Kugel: Rettungswurf Geschicklichkeit, sonst 8W6 Feuerschaden, halb bei Erfolg.', 'Explosion in a 20-ft sphere: Dexterity save, 8d6 fire damage, half on a success.', 'S:DEX:8d6:fire|H|U:1d6', 'evocation'],
    ['fly', 'Fly', 'Fliegen', 3, 'wizard', 'Ein Wesen fliegt mit 18 m Bewegung (Konzentration, 10 Minuten).', 'A creature flies at 60 ft speed (concentration, 10 minutes).', '', 'transmutation'],
    ['haste', 'Haste', 'Hast', 3, 'wizard', 'Ein Wesen erhält doppelte Bewegung, +2 RK, Vorteil auf GE-Rettungswürfe und eine Zusatzaktion; danach ist es eine Runde erschöpft (Konzentration).', 'A creature gets double speed, +2 AC, advantage on Dex saves and an extra action; afterwards it is sluggish for a round (concentration).', '', 'transmutation'],
    ['lightning_bolt', 'Lightning Bolt', 'Blitz', 3, 'wizard sorcerer', 'Blitzlinie (30 m): Rettungswurf Geschicklichkeit, sonst 8W6 Blitzschaden, halb bei Erfolg.', 'Line of lightning (100 ft): Dexterity save, 8d6 lightning damage, half on a success.', 'S:DEX:8d6:lightning|H|U:1d6', 'evocation'],
    ['major_image', 'Major Image', 'Mächtiges Trugbild', 3, 'wizard', 'Ein Trugbild mit Ton, Geruch und Temperatur bis 6 m Größe (Konzentration, 10 Minuten).', 'An illusion with sound, smell and temperature up to 20 ft (concentration, 10 minutes).', '', 'illusion'],
    // Grad 4
    ['death_ward', 'Death Ward', 'Todesschutz', 4, 'cleric', 'Fällt das Wesen das nächste Mal auf 0 TP, bleibt es mit 1 TP stehen (8 Stunden).', 'The next time the creature drops to 0 HP it stays at 1 HP instead (8 hours).', '', 'abjuration'],
    ['divination', 'Divination', 'Weissagung', 4, 'cleric', 'Eine Gottheit beantwortet eine Frage zu einem Ereignis der nächsten 7 Tage (Ritual).', 'A deity answers one question about an event within the next 7 days (ritual).', '', 'divination'],
    ['freedom_of_movement', 'Freedom of Movement', 'Bewegungsfreiheit', 4, 'cleric', 'Ein Wesen ist eine Stunde lang nicht zu bremsen, lähmen oder festzusetzen.', 'For an hour a creature cannot be slowed, paralyzed or restrained.', '', 'abjuration'],
    ['guardian_of_faith', 'Guardian of Faith', 'Wächter des Glaubens', 4, 'cleric', 'Ein geisterhafter Wächter: Feinde in der Nähe machen einen Rettungswurf Geschicklichkeit, sonst 20 gleißender Schaden, halb bei Erfolg.', 'A spectral guardian: nearby foes make a Dexterity save, 20 radiant damage, half on a success.', 'S:DEX:20:radiant|H', 'conjuration'],
    ['locate_creature', 'Locate Creature', 'Kreatur aufspüren', 4, 'cleric', 'Du spürst die Richtung zu einem bekannten Wesen in 300 m (Konzentration, 1 Stunde).', 'You sense the direction of a known creature within 1,000 ft (concentration, 1 hour).', '', 'divination'],
    ['arcane_eye', 'Arcane Eye', 'Arkanes Auge', 4, 'wizard', 'Ein unsichtbares, schwebendes Auge späht für dich (Konzentration, 1 Stunde).', 'An invisible floating eye scouts for you (concentration, 1 hour).', '', 'divination'],
    ['dimension_door', 'Dimension Door', 'Dimensionstür', 4, 'wizard', 'Du teleportierst dich (mit einem Begleiter) bis zu 150 m weit.', 'You teleport (with one companion) up to 500 ft.', '', 'conjuration'],
    ['greater_invisibility', 'Greater Invisibility', 'Mächtige Unsichtbarkeit', 4, 'wizard', 'Ein Wesen bleibt auch beim Angreifen und Zaubern unsichtbar (Konzentration, 1 Minute).', 'A creature stays invisible even when attacking or casting (concentration, 1 minute).', '', 'illusion'],
    ['ice_storm', 'Ice Storm', 'Eissturm', 4, 'wizard', 'Hagel in einem 6-m-Zylinder: Rettungswurf Geschicklichkeit, sonst 2W8 Wucht- und 4W6 Kälteschaden, halb bei Erfolg.', 'Hail in a 20-ft cylinder: Dexterity save, 2d8 bludgeoning plus 4d6 cold, half on a success.', 'S:DEX:2d8+4d6:cold|H|U:1d8', 'evocation'],
    ['stoneskin', 'Stoneskin', 'Steinhaut', 4, 'wizard', 'Ein Wesen ist gegen nichtmagische Hieb-, Stich- und Wuchtwaffen resistent (Konzentration, 1 Stunde).', 'A creature resists nonmagical weapon damage (concentration, 1 hour).', '', 'abjuration'],
    ['wall_of_fire', 'Wall of Fire', 'Feuerwand', 4, 'wizard', 'Eine Feuerwand: Rettungswurf Geschicklichkeit, sonst 5W8 Feuerschaden, halb bei Erfolg (Konzentration).', 'A wall of fire: Dexterity save, 5d8 fire damage, half on a success (concentration).', 'S:DEX:5d8:fire|H|U:1d8', 'evocation'],
    // Grad 5
    ['commune', 'Commune', 'Kommunion', 5, 'cleric', 'Deine Gottheit beantwortet drei Ja-Nein-Fragen (Ritual).', 'Your deity answers three yes-or-no questions (ritual).', '', 'divination'],
    ['flame_strike', 'Flame Strike', 'Flammenschlag', 5, 'cleric', 'Göttliches Feuer in einer 3-m-Säule: Rettungswurf Geschicklichkeit, sonst 4W6 Feuer- und 4W6 gleißender Schaden, halb bei Erfolg.', 'Divine fire in a 10-ft column: Dexterity save, 4d6 fire plus 4d6 radiant, half on a success.', 'S:DEX:8d6:fire|H|U:1d6', 'evocation'],
    ['greater_restoration', 'Greater Restoration', 'Vollständige Genesung', 5, 'cleric', 'Beendet Erschöpfung (1 Stufe), Bezauberung, Versteinerung, einen Fluch oder eine Attributsminderung.', 'Ends one level of exhaustion, a charm, petrification, a curse or an ability reduction.', '', 'abjuration'],
    ['mass_cure_wounds', 'Mass Cure Wounds', 'Massen-Wunden heilen', 5, 'cleric', 'Bis zu sechs Wesen heilen je 3W8 + Attributsmodifikator TP.', 'Up to six creatures heal 3d8 + ability modifier HP each.', 'H:3d8|U:1d8', 'conjuration'],
    ['raise_dead', 'Raise Dead', 'Tote erwecken', 5, 'cleric', 'Holt ein bis zu 10 Tage totes Wesen mit 1 TP zurück; −4 auf alle Würfe, schwindet mit Rasten (Diamant für 500 GM).', 'Returns a creature dead up to 10 days with 1 HP; −4 to all rolls, fading with rests (500 gp diamond).', '', 'necromancy'],
    ['cone_of_cold', 'Cone of Cold', 'Kältekegel', 5, 'wizard', 'Eiseskälte im 18-m-Kegel: Rettungswurf Konstitution, sonst 8W8 Kälteschaden, halb bei Erfolg.', 'Freezing cold in a 60-ft cone: Constitution save, 8d8 cold damage, half on a success.', 'S:CON:8d8:cold|H|U:1d8', 'evocation'],
    ['dominate_person', 'Dominate Person', 'Person beherrschen', 5, 'wizard', 'Ein Humanoider gehorcht dir: Rettungswurf Weisheit, bei Schaden neu (Konzentration, 1 Minute).', 'A humanoid obeys you: Wisdom save, repeated when it takes damage (concentration, 1 minute).', '', 'enchantment'],
    ['dream', 'Dream', 'Traum', 5, 'wizard', 'Du sprichst im Traum zu einem Wesen oder quälst es mit einem Albtraum.', 'You speak to a creature in its dreams or torment it with a nightmare.', '', 'illusion'],
    ['passwall', 'Passwall', 'Passwand', 5, 'wizard', 'Ein Durchgang öffnet sich eine Stunde lang durch Holz, Stein oder Putz.', 'A passage opens through wood, stone or plaster for an hour.', '', 'transmutation'],
    ['wall_of_stone', 'Wall of Stone', 'Steinwand', 5, 'wizard', 'Eine Steinwand aus zehn Platten entsteht (Konzentration, 10 Minuten, danach dauerhaft).', 'A stone wall of ten panels appears (concentration, 10 minutes, then permanent).', '', 'evocation'],
    // Grad 6
    ['blade_barrier', 'Blade Barrier', 'Klingenbarriere', 6, 'cleric', 'Eine Wand wirbelnder Klingen: Rettungswurf Geschicklichkeit, sonst 6W10 Hiebschaden, halb bei Erfolg (Konzentration).', 'A wall of whirling blades: Dexterity save, 6d10 slashing damage, half on a success (concentration).', 'S:DEX:6d10:slashing|H', 'evocation'],
    ['find_the_path', 'Find the Path', 'Den Weg finden', 6, 'cleric', 'Du kennst einen Tag lang den kürzesten Weg zu einem bekannten Ort (Konzentration).', 'For a day you know the shortest route to a known place (concentration).', '', 'divination'],
    ['harm', 'Harm', 'Leid', 6, 'cleric', 'Eine Seuche befällt ein Ziel: Rettungswurf Konstitution, sonst 14W6 nekrotischer Schaden (halb bei Erfolg) und das TP-Maximum sinkt entsprechend.', 'A virulent disease strikes a target: Constitution save, 14d6 necrotic damage (half on a success) and its HP maximum drops accordingly.', 'S:CON:14d6:necrotic|H', 'necromancy'],
    ['heal', 'Heal', 'Heilung', 6, 'cleric', 'Heilt ein Wesen um 70 TP und beendet Blindheit, Taubheit und Krankheiten.', 'Heals a creature for 70 HP and ends blindness, deafness and diseases.', 'H:70|U:10|NOMOD', 'evocation'],
    ['heroes_feast', 'Heroes’ Feast', 'Heldenmahl', 6, 'cleric', 'Ein Festmahl für zwölf: einen Tag lang +2W10 TP-Maximum, immun gegen Gift und Furcht.', 'A feast for twelve: for a day +2d10 HP maximum, immune to poison and fear.', '', 'conjuration'],
    ['true_seeing', 'True Seeing', 'Wahrer Blick', 6, 'cleric wizard', 'Eine Stunde lang siehst du durch Illusionen, Unsichtbares und Verwandlungen.', 'For an hour you see through illusions, invisibility and shapechanges.', '', 'divination'],
    ['chain_lightning', 'Chain Lightning', 'Kettenblitz', 6, 'wizard', 'Ein Blitz springt auf bis zu vier Ziele: Rettungswurf Geschicklichkeit, sonst 10W8 Blitzschaden, halb bei Erfolg.', 'Lightning arcs to up to four targets: Dexterity save, 10d8 lightning damage, half on a success.', 'S:DEX:10d8:lightning|H', 'evocation'],
    ['disintegrate', 'Disintegrate', 'Auflösung', 6, 'wizard', 'Ein grüner Strahl: Rettungswurf Geschicklichkeit, sonst 10W6 + 40 Energieschaden; bei 0 TP zerfällt das Ziel zu Staub.', 'A green ray: Dexterity save or 10d6 + 40 force damage; at 0 HP the target turns to dust.', 'S:DEX:10d6+40:force|U:3d6', 'transmutation'],
    ['globe_of_invulnerability', 'Globe of Invulnerability', 'Kugel der Unverwundbarkeit', 6, 'wizard', 'Zauber bis Grad 5 dringen nicht in eine 3-m-Kugel um dich ein (Konzentration, 1 Minute).', 'Spells up to 5th level cannot enter a 10-ft sphere around you (concentration, 1 minute).', '', 'abjuration'],
    ['mass_suggestion', 'Mass Suggestion', 'Massen-Einflüsterung', 6, 'wizard', 'Bis zu zwölf Wesen folgen einem Vorschlag: Rettungswurf Weisheit (24 Stunden).', 'Up to twelve creatures follow a suggestion: Wisdom save (24 hours).', '', 'enchantment'],
    ['ottos_irresistible_dance', 'Otto’s Irresistible Dance', 'Ottos unwiderstehlicher Tanz', 6, 'wizard', 'Ein Wesen muss tanzen: Nachteil auf Angriffe und GE-Rettungswürfe, Angriffe gegen es mit Vorteil (Konzentration).', 'A creature must dance: disadvantage on attacks and Dex saves, attacks against it have advantage (concentration).', '', 'enchantment'],
    // Grad 7
    ['etherealness', 'Etherealness', 'Körperlosigkeit', 7, 'cleric', 'Du wechselst bis zu 8 Stunden in die Grenzregion der Ätherebene.', 'You step into the border of the Ethereal Plane for up to 8 hours.', '', 'transmutation'],
    ['fire_storm', 'Fire Storm', 'Feuersturm', 7, 'cleric', 'Flammen in zehn 3-m-Würfeln: Rettungswurf Geschicklichkeit, sonst 7W10 Feuerschaden, halb bei Erfolg.', 'Flames in ten 10-ft cubes: Dexterity save, 7d10 fire damage, half on a success.', 'S:DEX:7d10:fire|H', 'evocation'],
    ['regenerate', 'Regenerate', 'Regeneration', 7, 'cleric', 'Heilt 4W8 + 15 TP, eine Stunde lang 1 TP pro Runde, verlorene Gliedmaßen wachsen nach.', 'Heals 4d8 + 15 HP, 1 HP per round for an hour, lost limbs regrow.', 'H:4d8+15|NOMOD', 'transmutation'],
    ['resurrection', 'Resurrection', 'Auferstehung', 7, 'cleric', 'Holt ein bis zu 100 Jahre totes Wesen vollständig geheilt zurück (Diamant für 1.000 GM).', 'Returns a creature dead up to 100 years at full health (1,000 gp diamond).', '', 'necromancy'],
    ['delayed_blast_fireball', 'Delayed Blast Fireball', 'Verzögerter Feuerball', 7, 'wizard', 'Ein glühender Funke explodiert später und stärker: Rettungswurf Geschicklichkeit, sonst 12W6 Feuerschaden, halb bei Erfolg.', 'A glowing bead explodes later and stronger: Dexterity save, 12d6 fire damage, half on a success.', 'S:DEX:12d6:fire|H|U:1d6', 'evocation'],
    ['finger_of_death', 'Finger of Death', 'Finger des Todes', 7, 'wizard', 'Negative Energie: Rettungswurf Konstitution, sonst 7W8 + 30 nekrotischer Schaden, halb bei Erfolg.', 'Negative energy: Constitution save, 7d8 + 30 necrotic damage, half on a success.', 'S:CON:7d8+30:necrotic|H', 'necromancy'],
    ['mordenkainens_sword', 'Mordenkainen’s Sword', 'Mordenkainens Schwert', 7, 'wizard', 'Ein schwebendes Kraftschwert: Nahkampf-Zauberangriff, 3W10 Energieschaden (Konzentration, 1 Minute).', 'A floating sword of force: melee spell attack, 3d10 force damage (concentration, 1 minute).', 'A:3d10:force', 'evocation'],
    ['teleport', 'Teleport', 'Teleportieren', 7, 'wizard', 'Du und bis zu acht Begleiter reisen sofort an einen bekannten Ort.', 'You and up to eight companions instantly travel to a known place.', '', 'conjuration'],
    // Grad 8
    ['antimagic_field', 'Antimagic Field', 'Antimagisches Feld', 8, 'cleric', 'In einer 3-m-Kugel um dich ruht jede Magie (Konzentration, 1 Stunde).', 'All magic is suppressed in a 10-ft sphere around you (concentration, 1 hour).', '', 'abjuration'],
    ['earthquake', 'Earthquake', 'Erdbeben', 8, 'cleric', 'Ein Beben erschüttert eine große Fläche, reißt Spalten auf und bringt Bauten zum Einsturz (Konzentration).', 'A quake shakes a large area, opens fissures and topples buildings (concentration).', '', 'evocation'],
    ['holy_aura', 'Holy Aura', 'Heilige Aura', 8, 'cleric', 'Verbündete haben Vorteil auf Rettungswürfe, Angriffe gegen sie Nachteil (Konzentration, 1 Minute).', 'Allies have advantage on saves, attacks against them have disadvantage (concentration, 1 minute).', '', 'abjuration'],
    ['dominate_monster', 'Dominate Monster', 'Monster beherrschen', 8, 'wizard', 'Ein beliebiges Wesen gehorcht dir: Rettungswurf Weisheit (Konzentration, 1 Stunde).', 'Any creature obeys you: Wisdom save (concentration, 1 hour).', '', 'enchantment'],
    ['maze', 'Maze', 'Irrgarten', 8, 'wizard', 'Ein Wesen verschwindet in einem Labyrinth auf einer Halbebene (Konzentration, 10 Minuten).', 'A creature vanishes into a demiplane labyrinth (concentration, 10 minutes).', '', 'conjuration'],
    ['power_word_stun', 'Power Word Stun', 'Machtwort Betäubung', 8, 'wizard', 'Ein Wesen mit höchstens 150 TP ist betäubt, bis ihm ein Rettungswurf Konstitution gelingt.', 'A creature with 150 HP or fewer is stunned until it passes a Constitution save.', '', 'enchantment'],
    ['sunburst', 'Sunburst', 'Sonnenexplosion', 8, 'wizard', 'Sonnenlicht in 18-m-Kugel: Rettungswurf Konstitution, sonst 12W6 gleißender Schaden und geblendet, halb bei Erfolg.', 'Sunlight in a 60-ft sphere: Constitution save, 12d6 radiant and blinded, half on a success.', 'S:CON:12d6:radiant|H', 'evocation'],
    // Grad 9
    ['astral_projection', 'Astral Projection', 'Astralprojektion', 9, 'cleric', 'Du und bis zu acht Begleiter reisen als Astralgestalt in die Astralebene.', 'You and up to eight companions project into the Astral Plane.', '', 'necromancy'],
    ['gate', 'Gate', 'Portal', 9, 'cleric', 'Ein Portal zu einer anderen Ebene öffnet sich (Konzentration, 1 Minute).', 'A portal to another plane opens (concentration, 1 minute).', '', 'conjuration'],
    ['mass_heal', 'Mass Heal', 'Massenheilung', 9, 'cleric', 'Verteilt bis zu 700 TP Heilung auf Wesen in Sichtweite.', 'Distributes up to 700 HP of healing among creatures in sight.', 'H:700|NOMOD', 'evocation'],
    ['true_resurrection', 'True Resurrection', 'Wahre Auferstehung', 9, 'cleric', 'Holt ein bis zu 200 Jahre totes Wesen zurück, auch ohne Körper (Diamanten für 25.000 GM).', 'Returns a creature dead up to 200 years, even without a body (25,000 gp diamonds).', '', 'necromancy'],
    ['foresight', 'Foresight', 'Voraussicht', 9, 'wizard', 'Acht Stunden lang Vorteil auf alle Würfe, Angriffe gegen das Wesen haben Nachteil.', 'For eight hours advantage on all rolls, attacks against the creature have disadvantage.', '', 'divination'],
    ['imprisonment', 'Imprisonment', 'Einkerkerung', 9, 'wizard', 'Ein Wesen wird magisch gefangen gesetzt: Rettungswurf Weisheit.', 'A creature is magically imprisoned: Wisdom save.', '', 'abjuration'],
    ['meteor_swarm', 'Meteor Swarm', 'Meteoritenschwarm', 9, 'wizard', 'Vier Feuerkugeln: Rettungswurf Geschicklichkeit, sonst 20W6 Feuer- und 20W6 Wuchtschaden, halb bei Erfolg.', 'Four fiery orbs: Dexterity save, 20d6 fire plus 20d6 bludgeoning, half on a success.', 'S:DEX:40d6:fire|H', 'evocation'],
    ['power_word_kill', 'Power Word Kill', 'Machtwort Tod', 9, 'wizard', 'Ein Wesen mit höchstens 100 TP stirbt sofort.', 'A creature with 100 HP or fewer dies instantly.', '', 'enchantment'],
    ['time_stop', 'Time Stop', 'Zeitstopp', 9, 'wizard', 'Die Zeit steht für alle anderen still: du hast 1W4 + 1 Züge.', 'Time stops for everyone else: you get 1d4 + 1 turns.', '', 'transmutation'],
    // Zauber der übrigen (nicht im Grundregelwerk enthaltenen) Klassen
    ['vicious_mockery', 'Vicious Mockery', 'Gehässiger Spott', 0, 'bard', 'Beleidigung mit Magie: Rettungswurf Weisheit, sonst 1W4 psychischer Schaden und Nachteil beim nächsten Angriff.', 'A magical insult: Wisdom save or 1d4 psychic damage and disadvantage on its next attack.', 'S:WIS:1d4:psychic|C', 'enchantment'],
    ['divine_favor', 'Divine Favor', 'Göttliche Gunst', 1, 'paladin', 'Deine Waffenangriffe verursachen 1 Minute lang +1W4 gleißenden Schaden.', 'Your weapon attacks deal +1d4 radiant damage for 1 minute.', '', 'evocation'],
    ['thunderous_smite', 'Thunderous Smite', 'Donnernder Schlag', 1, 'paladin', 'Der nächste Treffer verursacht +2W6 Schallschaden und kann das Ziel umstoßen.', 'Your next hit deals +2d6 thunder damage and may knock the target prone.', '', 'evocation'],
    ['hunters_mark', 'Hunter\u2019s Mark', 'Mal des Jägers', 1, 'ranger', 'Markiertes Ziel: deine Treffer verursachen +1W6 Schaden, du findest es leichter.', 'Marked target: your hits deal +1d6 damage and you track it more easily.', '', 'divination'],
    ['fog_cloud', 'Fog Cloud', 'Nebelwolke', 1, 'sorcerer ranger', 'Dichter Nebel in 6 m Umkreis versperrt jede Sicht.', 'Thick fog in a 20-ft radius blocks all sight.', '', 'conjuration'],
    ['scorching_ray', 'Scorching Ray', 'Sengender Strahl', 2, 'sorcerer', 'Drei Feuerstrahlen, je Zauberangriff 2W6 Feuerschaden.', 'Three rays of fire, each a spell attack for 2d6 fire damage.', 'A:2d6:fire', 'evocation'],
    ['pass_without_trace', 'Pass without Trace', 'Spurloses Gehen', 2, 'ranger', 'Die Gruppe hinterlässt keine Spuren und erhält +10 auf Heimlichkeit.', 'The group leaves no tracks and gains +10 to Stealth.', '', 'abjuration'],
    ['hypnotic_pattern', 'Hypnotic Pattern', 'Hypnotisches Muster', 3, 'sorcerer bard', 'Rettungswurf Weisheit, sonst sind Wesen gebannt und handlungsunfähig.', 'Wisdom save or creatures are entranced and incapacitated.', '', 'illusion'],
  ];
  // Spezialisierung Leben (Kleriker): Domänenzauber, immer vorbereitet
  const DND_LIFE_SPELLS = { 1: ['bless', 'cure_wounds'], 3: ['lesser_restoration', 'spiritual_weapon'], 5: ['beacon_of_hope', 'revivify'], 7: ['death_ward', 'guardian_of_faith'], 9: ['mass_cure_wounds', 'raise_dead'] };

  // ================================================================ D&D nach den Basic Rules (Spielerteil)
  // Völker: Attributsboni, Bewegung, Merkmale (Texte in eigenen Worten)
  const DND_RACES = {
    human: { de: 'Mensch', en: 'Human', asi: { STR: 1, DEX: 1, CON: 1, INT: 1, WIS: 1, CHA: 1 }, speed: 30,
      traits: { de: 'Alle Attribute +1.', en: 'All abilities +1.' } },
    hill_dwarf: { de: 'Hügelzwerg', en: 'Hill Dwarf', asi: { CON: 2, WIS: 1 }, speed: 25, dark: true, poison: true, hpLevel: 1,
      traits: { de: 'Dunkelsicht 18 m; Vorteil bei Rettungswürfen gegen Gift und Resistenz gegen Giftschaden; schwere Rüstung bremst nicht; +1 TP je Stufe (Zwergische Zähigkeit).', en: 'Darkvision 60 ft; advantage on saves against poison and resistance to poison damage; heavy armor does not slow you; +1 HP per level (Dwarven Toughness).' } },
    mountain_dwarf: { de: 'Bergzwerg', en: 'Mountain Dwarf', asi: { CON: 2, STR: 2 }, speed: 25, dark: true, poison: true, armor: 'medium',
      traits: { de: 'Dunkelsicht 18 m; Vorteil bei Rettungswürfen gegen Gift und Resistenz gegen Giftschaden; schwere Rüstung bremst nicht; geübt mit leichter und mittlerer Rüstung.', en: 'Darkvision 60 ft; advantage on saves against poison and resistance to poison damage; heavy armor does not slow you; trained in light and medium armor.' } },
    high_elf: { de: 'Hochelf', en: 'High Elf', asi: { DEX: 2, INT: 1 }, speed: 30, dark: true, fey: true, skills: ['perception'], cantrip: true,
      traits: { de: 'Dunkelsicht 18 m; geübt in Wahrnehmung; Vorteil gegen Bezauberung, magischer Schlaf wirkt nicht; 4 Stunden Trance statt Schlaf; ein Zaubertrick der Magier (mit INT).', en: 'Darkvision 60 ft; proficient in Perception; advantage against being charmed, magic cannot put you to sleep; 4 hours of trance instead of sleep; one wizard cantrip (INT).' } },
    wood_elf: { de: 'Waldelf', en: 'Wood Elf', asi: { DEX: 2, WIS: 1 }, speed: 35, dark: true, fey: true, skills: ['perception'],
      traits: { de: 'Dunkelsicht 18 m; geübt in Wahrnehmung; Vorteil gegen Bezauberung, magischer Schlaf wirkt nicht; 4 Stunden Trance; kann sich schon in leichtem Bewuchs, Regen oder Nebel verstecken.', en: 'Darkvision 60 ft; proficient in Perception; advantage against being charmed, magic cannot put you to sleep; 4 hours of trance; can hide in light foliage, rain or mist.' } },
    lightfoot: { de: 'Leichtfuß-Halbling', en: 'Lightfoot Halfling', asi: { DEX: 2, CHA: 1 }, speed: 25, lucky: true, brave: true,
      traits: { de: 'Glückspilz: eine natürliche 1 bei Angriff, Attributs- oder Rettungswurf wird neu gewürfelt; Vorteil gegen Furcht; kann sich durch den Platz größerer Wesen bewegen und sich hinter ihnen verstecken.', en: 'Lucky: a natural 1 on an attack, ability check or save is rerolled; advantage against being frightened; can move through the space of larger creatures and hide behind them.' } },
    stout: { de: 'Stämmiger Halbling', en: 'Stout Halfling', asi: { DEX: 2, CON: 1 }, speed: 25, lucky: true, brave: true, poison: true,
      traits: { de: 'Glückspilz: eine natürliche 1 bei Angriff, Attributs- oder Rettungswurf wird neu gewürfelt; Vorteil gegen Furcht; Vorteil bei Rettungswürfen gegen Gift und Resistenz gegen Giftschaden.', en: 'Lucky: a natural 1 on an attack, ability check or save is rerolled; advantage against being frightened; advantage on saves against poison and resistance to poison damage.' } },
  };
  // Hintergründe: zwei Fertigkeiten, Startgold, Merkmal
  const DND_BACKGROUNDS = {
    acolyte: { de: 'Tempeldiener/in', en: 'Acolyte', skills: ['insight', 'religion'], gold: 15, items: ['Heiliges Symbol', 'Gebetbuch', 'Weihrauch', 'Gewänder'],
      feature: { de: 'Obdach der Gläubigen: Tempel deines Glaubens gewähren dir und deinen Gefährten Unterkunft, Pflege und Hilfe.', en: 'Shelter of the Faithful: temples of your faith give you and your companions lodging, care and help.' } },
    criminal: { de: 'Krimineller/Kriminelle', en: 'Criminal', skills: ['deception', 'stealth'], gold: 15, items: ['Brecheisen', 'Dunkle Kleidung mit Kapuze'],
      feature: { de: 'Kontakt in der Unterwelt: du kennst jemanden, über den du Botschaften ins Verbrechernetz schicken kannst.', en: 'Criminal Contact: you know someone who passes your messages into the criminal network.' } },
    folk_hero: { de: 'Volksheld/in', en: 'Folk Hero', skills: ['animal', 'survival'], gold: 10, items: ['Handwerkszeug', 'Schaufel', 'Eisentopf', 'Einfache Kleidung'],
      feature: { de: 'Gastfreundschaft der Leute: einfache Menschen verstecken und versorgen dich, solange du sie nicht gefährdest.', en: 'Rustic Hospitality: common folk hide and shelter you as long as you do not endanger them.' } },
    noble: { de: 'Adlige/r', en: 'Noble', skills: ['history', 'persuasion'], gold: 25, items: ['Feine Kleidung', 'Siegelring', 'Adelsbrief'],
      feature: { de: 'Vorrecht des Standes: man behandelt dich als Person von Rang; Zutritt zur besseren Gesellschaft fällt dir leicht.', en: 'Position of Privilege: people treat you as someone of rank; high society opens its doors to you.' } },
    sage: { de: 'Gelehrte/r', en: 'Sage', skills: ['arcana', 'history'], gold: 10, items: ['Tinte und Feder', 'Brieföffner', 'Einfache Kleidung'],
      feature: { de: 'Forscher: weißt du etwas nicht, weißt du meist, wo oder bei wem man es erfährt.', en: 'Researcher: when you do not know something, you usually know where or from whom to learn it.' } },
    soldier: { de: 'Soldat/in', en: 'Soldier', skills: ['athletics', 'intimidation'], gold: 10, items: ['Rangabzeichen', 'Kriegstrophäe', 'Würfelspiel', 'Einfache Kleidung'],
      feature: { de: 'Militärischer Rang: Soldaten deiner früheren Armee erkennen deine Autorität an; du kannst einfache Ausrüstung requirieren.', en: 'Military Rank: soldiers of your former army recognise your authority; you can requisition simple equipment.' } },
  };
  // Kampfstile der Kämpfer
  const DND_STYLES = {
    archery: { de: 'Bogenschießen', en: 'Archery', text: { de: '+2 auf Fernkampfangriffe.', en: '+2 to ranged attack rolls.' } },
    defense: { de: 'Verteidigung', en: 'Defense', text: { de: '+1 RK, solange du Rüstung trägst.', en: '+1 AC while wearing armor.' } },
    dueling: { de: 'Duellieren', en: 'Dueling', text: { de: '+2 Schaden, wenn deine einzige Waffe eine einhändige Nahkampfwaffe ist (Schild erlaubt).', en: '+2 damage when your only weapon is a one-handed melee weapon (a shield is fine).' } },
    great: { de: 'Kampf mit großen Waffen', en: 'Great Weapon Fighting', text: { de: 'Mit zweihändig geführten Nahkampfwaffen werden Schadenswürfel mit 1 oder 2 einmal neu gewürfelt.', en: 'With two-handed melee weapons, damage dice showing 1 or 2 are rerolled once.' } },
    protection: { de: 'Schutz', en: 'Protection', text: { de: 'Mit Schild: Reaktion, um einem Angreifer Nachteil gegen einen Verbündeten neben dir zu geben.', en: 'With a shield: use your reaction to impose disadvantage on an attack against an ally next to you.' } },
    twoweapon: { de: 'Kampf mit zwei Waffen', en: 'Two-Weapon Fighting', text: { de: 'Beim Angriff mit der zweiten Waffe zählt der Attributsmodifikator zum Schaden.', en: 'Your ability modifier counts for the damage of the off-hand attack.' } },
  };
  // Rüstungen: [id, Muster, Grundwert, max. GE-Bonus (null = voll, 0 = keiner), Art, Nachteil auf Heimlichkeit, STÄ-Mindestwert]
  const DND_ARMOR = [
    ['padded', /gepolstert|padded|gambeson/i, 11, null, 'light', true, 0],
    ['studded', /beschlagen|studded/i, 12, null, 'light', false, 0],
    ['leather', /lederr[üu]stung|lederwams|leather/i, 11, null, 'light', false, 0],
    ['hide', /fellr[üu]stung|hide armou?r/i, 12, 2, 'medium', false, 0],
    ['chain_shirt', /kettenhemd|chain ?shirt/i, 13, 2, 'medium', false, 0],
    ['scale', /schuppen|scale/i, 14, 2, 'medium', true, 0],
    ['breastplate', /brustplatte|brustpanzer|k[üu]rass|breastplate/i, 14, 2, 'medium', false, 0],
    ['half_plate', /halbplatte|halber plattenpanzer|half ?plate/i, 15, 2, 'medium', true, 0],
    ['ring', /ringpanzer|ring ?mail/i, 14, 0, 'heavy', true, 0],
    ['chain_mail', /kettenpanzer|kettenr[üu]stung|chain ?mail/i, 16, 0, 'heavy', true, 13],
    ['splint', /schienenpanzer|splint/i, 17, 0, 'heavy', true, 15],
    ['plate', /plattenpanzer|plattenr[üu]stung|ritterr[üu]stung|plate/i, 18, 0, 'heavy', true, 15],
    ['shield', /schild|shield/i, 2, 0, 'shield', false, 0],
  ];
  // Waffen: [id, Muster, Schaden, Eigenschaften (F Finesse, R Fernkampf, T Wurfwaffe, H zweihändig, L leicht, V vielseitig), Art]
  const DND_WEAPONS = [
    ['hand_crossbow', /handarmbrust|hand ?crossbow/i, '1d6', 'R L', 'martial'],
    ['heavy_crossbow', /schwere armbrust|heavy ?crossbow/i, '1d10', 'R H', 'martial'],
    ['light_crossbow', /armbrust|crossbow/i, '1d8', 'R H', 'simple'],
    ['longbow', /langbogen|longbow/i, '1d8', 'R H', 'martial'],
    ['shortbow', /bogen|bow/i, '1d6', 'R H', 'simple'],
    ['blowgun', /blasrohr|blowgun/i, '1', 'R', 'martial'],
    ['sling', /schleuder|sling/i, '1d4', 'R', 'simple'],
    ['dart', /wurfpfeil|dart/i, '1d4', 'F R T', 'simple'],
    ['javelin', /wurfspeer|javelin/i, '1d6', 'T', 'simple'],
    ['greatclub', /zweihandkn[üu]ppel|gro(?:ß|ss)keule|greatclub/i, '1d8', 'H', 'simple'],
    ['club', /kn[üu]ppel|keule|club/i, '1d4', 'L', 'simple'],
    ['dagger', /dolch|messer|dagger|knife/i, '1d4', 'F L T', 'simple'],
    ['handaxe', /handbeil|hand ?axe|beil/i, '1d6', 'L T', 'simple'],
    ['greataxe', /zweihandaxt|gro(?:ß|ss)axt|great ?axe/i, '1d12', 'H', 'martial'],
    ['battleaxe', /streitaxt|battle ?axe|axt|axe/i, '1d8', 'V', 'martial'],
    ['light_hammer', /leichter hammer|light hammer/i, '1d4', 'L T', 'simple'],
    ['maul', /zweihandhammer|schl[äa]gel|maul/i, '2d6', 'H', 'martial'],
    ['warhammer', /kriegshammer|war ?hammer|hammer/i, '1d8', 'V', 'martial'],
    ['mace', /streitkolben|kolben|mace/i, '1d6', '', 'simple'],
    ['quarterstaff', /kampfstab|quarterstaff|\bstab\b|\bstaff\b/i, '1d6', 'V', 'simple'],
    ['sickle', /sichel|sickle/i, '1d4', 'L', 'simple'],
    ['spear', /speer|spear/i, '1d6', 'T V', 'simple'],
    ['flail', /flegel|flail/i, '1d8', '', 'martial'],
    ['glaive', /glefe|glaive/i, '1d10', 'H', 'martial'],
    ['greatsword', /zweih[äa]nder|gro(?:ß|ss)schwert|great ?sword/i, '2d6', 'H', 'martial'],
    ['halberd', /hellebarde|halberd/i, '1d10', 'H', 'martial'],
    ['lance', /lanze|lance/i, '1d12', '', 'martial'],
    ['shortsword', /kurzschwert|short ?sword/i, '1d6', 'F L', 'martial'],
    ['rapier', /rapier|degen/i, '1d8', 'F', 'martial'],
    ['scimitar', /krumms[äa]bel|scimitar|s[äa]bel|sabre|saber/i, '1d6', 'F L', 'martial'],
    ['longsword', /schwert|sword/i, '1d8', 'V', 'martial'],
    ['morningstar', /morgenstern|morning ?star/i, '1d8', '', 'martial'],
    ['pike', /\bpike\b/i, '1d10', 'H', 'martial'],
    ['trident', /dreizack|trident/i, '1d6', 'T V', 'martial'],
    ['war_pick', /kriegspicke|war ?pick|spitzhacke/i, '1d8', '', 'martial'],
    ['whip', /peitsche|whip/i, '1d4', 'F', 'martial'],
  ];
  const DND_VERSATILE = { quarterstaff: '1d8', spear: '1d8', battleaxe: '1d10', warhammer: '1d10', longsword: '1d10', trident: '1d8' };
  function dndWeapon(name) {
    const n = String(name || '');
    if (/fokus|focus|zauberstab|\bwand\b|symbol|schild|shield/i.test(n)) return null;
    const w = DND_WEAPONS.find(x => x[1].test(n));
    if (!w) return null;
    const f = w[3].split(' ');
    return { id: w[0], damage: w[2], finesse: f.includes('F'), ranged: f.includes('R'), thrown: f.includes('T'), heavy: f.includes('H'), light: f.includes('L'), versatile: f.includes('V'), cat: w[4] };
  }
  function dndArmorOf(name) {
    const n = String(name || '');
    const a = DND_ARMOR.find(x => x[1].test(n));
    return a ? { id: a[0], base: a[2], cap: a[3], kind: a[4], stealthDis: a[5], str: a[6] } : null;
  }
  /** Getragene Rüstung und Schild */
  function dndWorn(ch) {
    let armor = null, shield = null;
    for (const it of Array.isArray(ch.inventory) ? ch.inventory : []) {
      if (!it || typeof it !== 'object' || !it.equipped || it.qty < 1 || it.type !== 'armor') continue;
      const a = dndArmorOf(it.name); if (!a) continue;
      if (a.kind === 'shield') shield = shield || Object.assign({ name: it.name }, a);
      else if (!armor || a.base > armor.base) armor = Object.assign({ name: it.name }, a);
    }
    return { armor, shield };
  }
  /** Rüstungsklasse nach Rüstungstabelle */
  function dndAC(ch) {
    if (ch.acOverride) return ch.acOverride;
    const occ = occOf(ch);
    const dex = abilityMod(ch.stats.DEX);
    if (occ && occ.custom) return occ.ac + (occ.dexAc ? Math.min(dex, 3) : 0);
    const { armor, shield } = dndWorn(ch);
    let ac = armor ? armor.base + (armor.cap === null ? dex : Math.min(dex, armor.cap)) : (hasCondition(ch, 'mage_armor') ? 13 + dex : 10 + dex);
    if (shield) ac += 2;
    if (armor && ch.style === 'defense') ac += 1;
    return ac;
  }
  /** Ist die Figur mit der Waffe geübt? */
  function dndWeaponProf(ch, w) {
    const occ = occOf(ch);
    if (!w || !occ || occ.custom || !occ.weapons) return true;
    if (occ.weapons === 'all') return true;
    if (occ.weapons.includes(w.id)) return true;
    return occ.weapons.includes('simple') && w.cat === 'simple';
  }
  /** Angriffswert mit einer bestimmten Waffe (Finesse: bessere aus STÄ/GE; Fernkampf: GE; sonst STÄ) */
  function dndAttackValue(ch, refId, item) {
    const w = item ? dndWeapon(item.name) : null;
    const str = abilityMod(ch.stats.STR), dex = abilityMod(ch.stats.DEX);
    let ab;
    if (refId === 'attack_ranged') ab = w && w.thrown && !w.ranged ? (w.finesse ? Math.max(str, dex) : str) : dex;
    else ab = w ? (w.finesse ? Math.max(str, dex) : str) : (occOf(ch) && occOf(ch).custom ? Math.max(str, dex) : str);
    const prof = (ch.prof || {})[refId] && dndWeaponProf(ch, w) ? profBonus(ch.level) : 0;
    const style = refId === 'attack_ranged' && ch.style === 'archery' ? 2 : 0;
    return ab + prof + style;
  }
  const DND_ASI_LEVELS = { fighter: [4, 6, 8, 12, 14, 16, 19], rogue: [4, 8, 10, 12, 16, 19] };
  function dndAsiDue(ch) {
    const occ = occOf(ch); if (!occ || occ.custom) return 0;
    return (DND_ASI_LEVELS[occ.id] || [4, 8, 12, 16, 19]).filter(l => l <= (ch.level || 1)).length;
  }
  /** Attributswerterhöhung beim Stufenaufstieg: +2 auf das wichtigste Attribut der Klasse (max. 20) */
  function dndApplyAsi(ch) {
    const occ = occOf(ch); if (!occ || occ.custom) return [];
    const due = dndAsiDue(ch); const out = [];
    if (ch.asi === undefined) { ch.asi = due; return out; }
    while (ch.asi < due) {
      let pts = 2;
      for (const k of occ.prio) { while (pts > 0 && ch.stats[k] < 20) { ch.stats[k]++; pts--; out.push(k); } if (!pts) break; }
      ch.asi++;
    }
    return out;
  }
  const dndCantripTier = lvl => (lvl >= 17 ? 4 : lvl >= 11 ? 3 : lvl >= 5 ? 2 : 1);
  /** Hinterhältiger Angriff des Schurken */
  const dndSneakDice = ch => (occOf(ch) || {}).id === 'rogue' ? Math.ceil((ch.level || 1) / 2) : 0;
  function dndCritRange(ch) {
    const occ = occOf(ch);
    if (!occ || occ.id !== 'fighter') return 20;
    return ch.level >= 15 ? 18 : ch.level >= 3 ? 19 : 20;
  }
  function dndAttacks(ch) {
    const id = (occOf(ch) || {}).id;
    if (id === 'fighter') return ch.level >= 20 ? 4 : ch.level >= 11 ? 3 : ch.level >= 5 ? 2 : 1;
    if ((id === 'paladin' || id === 'ranger') && ch.level >= 5) return 2;
    return 1;
  }
  /** Begrenzte Klassenmerkmale: [id, Klasse, ab Stufe, Anzahl(ch), 'short'|'long'] */
  const DND_RES = [
    ['second_wind', 'fighter', 1, () => 1, 'short'],
    ['action_surge', 'fighter', 2, ch => (ch.level >= 17 ? 2 : 1), 'short'],
    ['indomitable', 'fighter', 9, ch => (ch.level >= 17 ? 3 : ch.level >= 13 ? 2 : 1), 'long'],
    ['channel', 'cleric', 2, ch => (ch.level >= 18 ? 3 : ch.level >= 6 ? 2 : 1), 'short'],
    ['divine_intervention', 'cleric', 10, () => 1, 'long'],
    ['arcane_recovery', 'wizard', 1, () => 1, 'long'],
    ['stroke_of_luck', 'rogue', 20, () => 1, 'short'],
  ];
  const DND_RES_NAMES = {
    second_wind: { de: 'Durchatmen', en: 'Second Wind' }, action_surge: { de: 'Tatendrang', en: 'Action Surge' }, indomitable: { de: 'Unbeugsam', en: 'Indomitable' },
    channel: { de: 'Göttliche Macht fokussieren', en: 'Channel Divinity' }, divine_intervention: { de: 'Göttliches Eingreifen', en: 'Divine Intervention' },
    arcane_recovery: { de: 'Arkane Erholung', en: 'Arcane Recovery' }, stroke_of_luck: { de: 'Glückstreffer', en: 'Stroke of Luck' },
  };
  function dndResources(ch) {
    const occ = occOf(ch); ch.res = ch.res && typeof ch.res === 'object' ? ch.res : {};
    const out = [];
    for (const [id, cls, lvl, n, rest] of DND_RES) {
      if (!occ || occ.id !== cls || (ch.level || 1) < lvl) continue;
      const max = n(ch); const used = Math.min(max, ch.res[id] | 0);
      out.push({ id, max, used, left: max - used, rest, name: DND_RES_NAMES[id] });
    }
    return out;
  }
  /** Klassenmerkmale als Liste [Name, Text] für Bogen und Prompt */
  function dndFeatures(ch, lang) {
    const de = lang !== 'en'; const occ = occOf(ch); const L = (a, b) => (de ? a : b);
    const lvl = ch.level || 1; const out = [];
    const add = (min, n, t) => { if (lvl >= min) out.push([n, t]); };
    if (!occ || occ.custom) return out;
    if (occ.id === 'fighter') {
      if (ch.style && DND_STYLES[ch.style]) out.push([L('Kampfstil: ', 'Fighting Style: ') + DND_STYLES[ch.style][de ? 'de' : 'en'], DND_STYLES[ch.style].text[de ? 'de' : 'en']]);
      add(1, L('Durchatmen', 'Second Wind'), L(`Bonusaktion: 1W10+${lvl} TP zurück, einmal pro kurzer Rast.`, `Bonus action: regain 1d10+${lvl} HP, once per short rest.`));
      add(2, L('Tatendrang', 'Action Surge'), L(`Eine zusätzliche Aktion im Zug, ${lvl >= 17 ? 2 : 1}× pro kurzer Rast.`, `One extra action on your turn, ${lvl >= 17 ? 2 : 1}× per short rest.`));
      add(3, L('Verbesserter kritischer Treffer', 'Improved Critical'), L(`Kritisch ab ${dndCritRange(ch)} auf dem W20.`, `Critical hit on ${dndCritRange(ch)}–20.`));
      add(5, L('Zusätzlicher Angriff', 'Extra Attack'), L(`${dndAttacks(ch)} Angriffe pro Angriffsaktion.`, `${dndAttacks(ch)} attacks per Attack action.`));
      add(7, L('Bemerkenswerter Athlet', 'Remarkable Athlete'), L('Halber Übungsbonus (aufgerundet) auf ungeübte STÄ-, GE- und KO-Würfe; weiter springen.', 'Half proficiency (rounded up) on untrained STR, DEX and CON checks; longer jumps.'));
      add(9, L('Unbeugsam', 'Indomitable'), L('Einen misslungenen Rettungswurf wiederholen (pro lange Rast).', 'Reroll a failed saving throw (per long rest).'));
      add(10, L('Zweiter Kampfstil', 'Additional Fighting Style'), L('Ein weiterer Kampfstil.', 'A second fighting style.'));
      add(18, L('Überlebender', 'Survivor'), L(`Zu Beginn deines Zuges ${5 + abilityMod(ch.stats.CON)} TP zurück, solange du höchstens die Hälfte deiner TP hast (aber mehr als 0).`, `At the start of your turn regain ${5 + abilityMod(ch.stats.CON)} HP while at half HP or less (but above 0).`));
    } else if (occ.id === 'rogue') {
      add(1, L('Expertise', 'Expertise'), L('Doppelter Übungsbonus auf: ', 'Double proficiency on: ') + (ch.expertise || []).map(id => skillLabel('dnd', id, lang)).join(', '));
      add(1, L('Hinterhältiger Angriff', 'Sneak Attack'), L(`Einmal pro Zug +${dndSneakDice(ch)}W6 Schaden mit Finesse- oder Fernkampfwaffe, wenn du Vorteil hast oder ein Verbündeter neben dem Ziel steht.`, `Once per turn +${dndSneakDice(ch)}d6 damage with a finesse or ranged weapon when you have advantage or an ally is next to the target.`));
      add(1, L('Diebessprache', "Thieves' Cant"), L('Geheimsprache und Zeichen der Unterwelt.', 'Secret language and signs of the underworld.'));
      add(2, L('Raffinierte Aktion', 'Cunning Action'), L('Spurt, Rückzug oder Verstecken als Bonusaktion.', 'Dash, Disengage or Hide as a bonus action.'));
      add(3, L('Flinke Finger, Fassadenkletterer', 'Fast Hands, Second-Story Work'), L('Fingerfertigkeit, Diebeswerkzeug oder Gegenstand benutzen als Bonusaktion; Klettern kostet keine zusätzliche Bewegung.', 'Sleight of Hand, thieves\' tools or use an object as a bonus action; climbing costs no extra movement.'));
      add(5, L('Unglaubliches Ausweichen', 'Uncanny Dodge'), L('Reaktion: Schaden eines sichtbaren Angriffs halbieren.', 'Reaction: halve the damage of an attack you can see.'));
      add(7, L('Entrinnen', 'Evasion'), L('Bei GE-Rettungswürfen für halben Schaden: kein Schaden bei Erfolg, halber bei Misserfolg.', 'On DEX saves for half damage: none on a success, half on a failure.'));
      add(9, L('Meisterhaftes Schleichen', 'Supreme Sneak'), L('Vorteil auf Heimlichkeit, wenn du dich höchstens mit halber Geschwindigkeit bewegst.', 'Advantage on Stealth if you move no more than half your speed.'));
      add(11, L('Verlässliches Talent', 'Reliable Talent'), L('Bei geübten Attributswürfen zählt eine 9 oder weniger auf dem W20 als 10.', 'On proficient ability checks a d20 roll of 9 or lower counts as 10.'));
      add(13, L('Magische Gegenstände nutzen', 'Use Magic Device'), L('Ignoriert Klassen-, Volks- und Stufenvoraussetzungen magischer Gegenstände.', 'Ignore class, race and level requirements of magic items.'));
      add(14, L('Blindgespür', 'Blindsense'), L('Spürt verborgene und unsichtbare Wesen in 3 m.', 'Sense hidden and invisible creatures within 10 ft.'));
      add(15, L('Schlüpfriger Geist', 'Slippery Mind'), L('Geübt in Rettungswürfen auf Weisheit.', 'Proficient in Wisdom saving throws.'));
      add(17, L('Diebesreflexe', "Thief's Reflexes"), L('In der ersten Runde eines Kampfes zwei Züge.', 'Two turns in the first round of combat.'));
      add(18, L('Schwer zu fassen', 'Elusive'), L('Angriffe gegen dich haben keinen Vorteil, solange du handlungsfähig bist.', 'No attack roll has advantage against you while you are not incapacitated.'));
      add(20, L('Glückstreffer', 'Stroke of Luck'), L('Einen verfehlten Angriff in einen Treffer oder einen misslungenen Attributswurf in eine 20 verwandeln (pro kurzer Rast).', 'Turn a miss into a hit or a failed ability check into a 20 (per short rest).'));
    } else if (occ.id === 'cleric') {
      add(1, L('Jünger des Lebens', 'Disciple of Life'), L('Heilzauber ab Grad 1 heilen zusätzlich 2 + Grad des Zauberplatzes.', 'Healing spells of 1st level or higher heal an extra 2 + the slot level.'));
      add(1, L('Domänenzauber Leben', 'Life Domain Spells'), L('Immer vorbereitet, zählen nicht zur Anzahl; geübt mit schwerer Rüstung.', 'Always prepared, do not count against the number; proficient with heavy armor.'));
      add(2, L('Göttliche Macht fokussieren', 'Channel Divinity'), L(`${lvl >= 18 ? 3 : lvl >= 6 ? 2 : 1}× pro kurzer Rast: Untote vertreiben (WEI-Rettungswurf gegen deinen Zauber-SG) oder Leben bewahren (${5 * lvl} TP auf Wesen in 9 m verteilen, je höchstens bis zur Hälfte ihrer TP).`, `${lvl >= 18 ? 3 : lvl >= 6 ? 2 : 1}× per short rest: Turn Undead (WIS save against your spell DC) or Preserve Life (split ${5 * lvl} HP among creatures within 30 ft, each up to half its HP).`));
      add(5, L('Untote zerstören', 'Destroy Undead'), L(`Vertriebene Untote bis HG ${lvl >= 17 ? 4 : lvl >= 14 ? 3 : lvl >= 11 ? 2 : lvl >= 8 ? 1 : '1/2'} werden vernichtet.`, `Turned undead of CR ${lvl >= 17 ? 4 : lvl >= 14 ? 3 : lvl >= 11 ? 2 : lvl >= 8 ? 1 : '1/2'} or lower are destroyed.`));
      add(6, L('Gesegneter Heiler', 'Blessed Healer'), L('Heilst du andere mit einem Zauberplatz, heilst du selbst 2 + Grad TP.', 'When you heal others with a spell slot, you regain 2 + slot level HP.'));
      add(8, L('Göttlicher Schlag', 'Divine Strike'), L(`Einmal pro Zug +${lvl >= 14 ? 2 : 1}W8 gleißender Schaden bei einem Waffentreffer.`, `Once per turn +${lvl >= 14 ? 2 : 1}d8 radiant damage on a weapon hit.`));
      add(10, L('Göttliches Eingreifen', 'Divine Intervention'), L(`W100 ≤ ${lvl}: deine Gottheit greift ein${lvl >= 20 ? ' (gelingt automatisch)' : ''}; danach 7 Tage Pause, sonst nach einer langen Rast erneut.`, `d100 ≤ ${lvl}: your deity intervenes${lvl >= 20 ? ' (automatic success)' : ''}; then 7 days of waiting, otherwise again after a long rest.`));
      add(17, L('Höchste Heilung', 'Supreme Healing'), L('Heilwürfel zählen immer ihren Höchstwert.', 'Healing dice always count as their maximum.'));
    } else if (occ.id === 'wizard') {
      add(1, L('Arkane Erholung', 'Arcane Recovery'), L(`Einmal am Tag nach einer kurzen Rast Zauberplätze bis zur Gesamtsumme ${Math.ceil(lvl / 2)} zurückholen (keiner ab Grad 6).`, `Once a day after a short rest recover spell slots totalling up to ${Math.ceil(lvl / 2)} levels (none of 6th level or higher).`));
      add(2, L('Hervorrufung: Zauber formen', 'Sculpt Spells'), L('Verbündete im Wirkungsbereich eigener Hervorrufungen bestehen ihren Rettungswurf automatisch und nehmen keinen Schaden.', 'Allies in the area of your evocations succeed on the save automatically and take no damage.'));
      add(6, L('Mächtiger Zaubertrick', 'Potent Cantrip'), L('Schadens-Zaubertricks mit Rettungswurf richten bei Erfolg noch halben Schaden an.', 'Damage cantrips with a saving throw still deal half damage on a success.'));
      add(10, L('Verstärkte Hervorrufung', 'Empowered Evocation'), L(`+${abilityMod(ch.stats.INT)} (INT) auf einen Schadenswurf deiner Hervorrufungen.`, `+${abilityMod(ch.stats.INT)} (INT) to one damage roll of your evocations.`));
      add(14, L('Überladen', 'Overchannel'), L('Grad 1–5: Höchstschaden; jede weitere Nutzung vor einer langen Rast verletzt dich.', 'Levels 1–5: maximum damage; each further use before a long rest hurts you.'));
      add(18, L('Zaubermeisterschaft', 'Spell Mastery'), L('Je ein Zauber des 1. und 2. Grades ohne Zauberplatz wirkbar.', 'One 1st- and one 2nd-level spell can be cast without a slot.'));
      add(20, L('Signaturzauber', 'Signature Spells'), L('Zwei Zauber des 3. Grades immer vorbereitet, je einmal pro kurzer Rast ohne Platz.', 'Two 3rd-level spells always prepared, each once per short rest without a slot.'));
    }
    return out;
  }
  /** Volk, Hintergrund und Klassendaten auf eine neue Figur anwenden */
  function dndBuild(ch, occ, opts) {
    const race = DND_RACES[opts.race] ? opts.race : 'human';
    const bg = DND_BACKGROUNDS[opts.background] ? opts.background : (occ.bg || 'soldier');
    ch.race = race; ch.background = bg;
    const r = DND_RACES[race];
    for (const [k, v] of Object.entries(r.asi)) ch.stats[k] = Math.min(20, (ch.stats[k] || 10) + v);
    ch.prof = {};
    const sk = occ.skillChoice;
    // doppelte Fertigkeiten aus dem Hintergrund werden durch andere Klassenfertigkeiten ersetzt
    const bgSk = DND_BACKGROUNDS[bg].skills.concat(r.skills || []);
    let picks = Array.isArray(opts.skills) ? opts.skills.filter(id => (!sk || sk.from.includes(id)) && !bgSk.includes(id)) : [];
    if (sk) { picks = [...new Set(picks)].slice(0, sk.n); for (const id of (occ.picks || []).concat(sk.from)) if (picks.length < sk.n && !picks.includes(id) && !bgSk.includes(id)) picks.push(id); }
    (occ.saves ? occ.saves.map(s => 'save_' + s.toLowerCase()) : []).concat(sk ? picks : occ.prof, ['attack_melee', 'attack_ranged'], occ.cast ? ['spell_attack'] : [], DND_BACKGROUNDS[bg].skills, r.skills || []).forEach(p => (ch.prof[p] = true));
    if (sk) ch.classSkills = picks;
    if (occ.id === 'fighter') ch.style = DND_STYLES[opts.style] ? opts.style : 'defense';
    if (occ.id === 'rogue') { const ex = (Array.isArray(opts.expertise) ? opts.expertise : []).filter(id => ch.prof[id] && !id.startsWith('save_') && !id.includes('attack')); ch.expertise = [...new Set(ex.concat(['stealth', 'sleight', 'perception', 'acrobatics']).filter(id => ch.prof[id]))].slice(0, 2); }
    if (r.cantrip) ch.raceCantrip = DND_SPELLS.some(s => s[0] === opts.raceCantrip && s[3] === 0 && s[4].split(' ').includes('wizard')) ? opts.raceCantrip : 'fire_bolt';
    const b = DND_BACKGROUNDS[bg];
    // Startgold kommt aus dem Hintergrund
    ch.inventory = ch.inventory.filter(x => !/goldst/i.test(String(x))).concat(b.items.filter(x => !ch.inventory.includes(x)), [b.gold + ' Goldstücke']);
    ch.asi = 0;
    ch.hd = { used: 0 };
    ch.res = {};
    ch.death = { s: 0, f: 0 };
  }
  /** Alte D&D-Figuren an die neuen Regeln anpassen */
  function dndMigrate(ch) {
    if (ch.dnd5 === 2) return;
    const occ = occOf(ch);
    if (occ && (occ.id === 'fighter' || occ.id === 'paladin') && Array.isArray(ch.inventory)) {
      ch.inventory = ch.inventory.map(x => (x === 'Kettenhemd' ? 'Kettenpanzer' : x && typeof x === 'object' && x.name === 'Kettenhemd' ? Object.assign(x, { name: 'Kettenpanzer' }) : x));
    }
    if (ch.asi === undefined) ch.asi = dndAsiDue(ch);
    ch.hd = ch.hd || { used: 0 };
    ch.res = ch.res || {};
    ch.death = ch.death || { s: 0, f: 0 };
    if (occ && occ.id === 'fighter' && !ch.style) ch.style = 'defense';
    if (occ && occ.id === 'rogue' && !ch.expertise) ch.expertise = ['stealth', 'sleight', 'perception'].filter(id => (ch.prof || {})[id]).slice(0, 2);
    ch.dnd5 = 2;
  }
  /** Trefferwürfel: Anzahl = Stufe */
  function dndHitDice(ch) {
    const occ = occOf(ch) || DND_OCCUPATIONS[0];
    ch.hd = ch.hd || { used: 0 };
    const max = ch.level || 1;
    ch.hd.used = Math.max(0, Math.min(max, ch.hd.used | 0));
    return { die: occ.hd || 8, max, left: max - ch.hd.used };
  }
  /** Kurze Rast: Trefferwürfel ausgeben, Kurzrast-Merkmale auffrischen */
  function dndShortRest(ch, n) {
    if (hasCondition(ch, 'dead')) return { kind: 'short', error: 'dead' };
    const hd = dndHitDice(ch); const con = abilityMod(ch.stats.CON);
    const want = Math.max(0, Math.min(hd.left, n === undefined ? (ch.hp.cur < ch.hp.max ? 1 : 0) : n | 0));
    const rolls = []; let healed = 0; const before = ch.hp.cur;
    for (let i = 0; i < want && ch.hp.cur < ch.hp.max; i++) {
      const d = Dice.die(hd.die); rolls.push(d); ch.hd.used++;
      const h = Math.max(0, d + con); ch.hp.cur = Math.min(ch.hp.max, ch.hp.cur + h); healed += h;
    }
    if (ch.hp.cur > 0) { removeCondition(ch, 'dying'); removeCondition(ch, 'unconscious'); removeCondition(ch, 'stabilized'); ch.death = { s: 0, f: 0 }; }
    const reset = [];
    for (const r of dndResources(ch)) if (r.rest === 'short' && r.used) { ch.res[r.id] = 0; reset.push(r.id); }
    return { kind: 'short', rolls, con, healed: ch.hp.cur - before, before, after: ch.hp.cur, hdLeft: dndHitDice(ch).left, hdMax: hd.max, reset };
  }
  /** Lange Rast: volle TP, halbe Trefferwürfel zurück, Zauberplätze und Merkmale */
  function dndLongRest(ch) {
    const before = ch.hp.cur;
    if (hasCondition(ch, 'dead')) return { kind: 'long', error: 'dead' };
    ch.hp.cur = ch.hp.max;
    const hd = dndHitDice(ch); const back = Math.min(ch.hd.used, Math.max(1, Math.floor(hd.max / 2)));
    ch.hd.used -= back;
    ch.slotsUsed = []; ch.spellUses = {}; ch.res = {};
    ch.death = { s: 0, f: 0 };
    ['dying', 'unconscious', 'stabilized'].forEach(c => removeCondition(ch, c));
    // eine lange Rast senkt die Erschöpfung um eine Stufe
    const ex = ch.conditions.find(c => /^exhaustion\d$/.test(c));
    if (ex) { removeCondition(ch, ex); const n = +ex.slice(-1) - 1; if (n > 0) addCondition(ch, 'exhaustion' + n); }
    return { kind: 'long', slots: true, before, after: ch.hp.cur, hdBack: back, hdLeft: dndHitDice(ch).left, hdMax: hd.max };
  }
  /** Todesrettungswurf bei 0 TP */
  function dndDeathSave(ch) {
    if (ch.hp.cur > 0 || hasCondition(ch, 'dead') || hasCondition(ch, 'stabilized')) return null;
    ch.death = ch.death || { s: 0, f: 0 };
    let d = Dice.die(20); const rolls = [d];
    if (d === 1 && (DND_RACES[ch.race] || {}).lucky) { d = Dice.die(20); rolls.push(d); }
    let outcome;
    if (d === 20) { ch.hp.cur = 1; ch.death = { s: 0, f: 0 }; removeCondition(ch, 'dying'); removeCondition(ch, 'unconscious'); outcome = 'revive'; }
    else {
      if (d === 1) ch.death.f += 2; else if (d >= 10) ch.death.s += 1; else ch.death.f += 1;
      if (ch.death.f >= 3) { outcome = 'dead'; addCondition(ch, 'dead'); removeCondition(ch, 'dying'); }
      else if (ch.death.s >= 3) { outcome = 'stable'; addCondition(ch, 'stabilized'); removeCondition(ch, 'dying'); ch.death = { s: 0, f: 0 }; }
      else outcome = d >= 10 ? 'success' : 'fail';
    }
    return { roll: d, rolls, outcome, s: ch.death.s, f: Math.min(3, ch.death.f) };
  }
  /** Klassenmerkmal einsetzen */
  function dndUseFeature(ch, id, opts) {
    opts = opts || {};
    const r = dndResources(ch).find(x => x.id === id);
    if (!r) return { ok: false, error: 'unknown' };
    if (r.left < 1) return { ok: false, error: 'used' };
    const out = { ok: true, id, name: r.name };
    if (id === 'second_wind') { const h = heal(ch, '1d10+' + ch.level); out.heal = h; }
    if (id === 'divine_intervention') { const d = Dice.d100(0).value; out.roll = d; out.success = ch.level >= 20 || d <= ch.level; if (!out.success) { ch.res[id] = 0; return out; } }
    if (id === 'arcane_recovery') {
      // höchste verbrauchte Plätze zuerst, Summe der Grade ≤ halbe Stufe (aufgerundet), keine Plätze ab Grad 6
      let budget = Math.ceil(ch.level / 2); const got = [];
      ch.slotsUsed = Array.isArray(ch.slotsUsed) ? ch.slotsUsed : [];
      for (let l = Math.min(5, budget); l >= 1; l--) while (budget >= l && (ch.slotsUsed[l] | 0) > 0) { ch.slotsUsed[l]--; budget -= l; got.push(l); }
      if (!got.length) return { ok: false, error: 'nothing' };
      out.slots = got;
    }
    if (id === 'channel') { out.mode = opts.mode === 'turn' ? 'turn' : 'preserve'; out.pool = 5 * ch.level; out.dc = dndSpellDC(ch); }
    ch.res[id] = (ch.res[id] | 0) + 1;
    out.left = r.left - 1;
    return out;
  }
  function dndSpellAbility(ch, sp) { const occ = occOf(ch); return (sp && sp.ability) || (occ && occ.cast) || 'INT'; }
  function dndSpellDC(ch, sp) { return 8 + profBonus(ch.level) + abilityMod(ch.stats[dndSpellAbility(ch, sp)]); }
  function dndSpellAtk(ch, sp) { return profBonus(ch.level) + abilityMod(ch.stats[dndSpellAbility(ch, sp)]); }

  // ---- Zauber vorbereiten, Zauberbuch
  const DND_PREF = {
    cleric: ['sacred_flame', 'guidance', 'spare_the_dying', 'light', 'thaumaturgy', 'resistance', 'cure_wounds', 'guiding_bolt', 'healing_word', 'shield_of_faith', 'inflict_wounds', 'command', 'sanctuary', 'aid', 'hold_person', 'prayer_of_healing', 'spirit_guardians', 'mass_healing_word', 'dispel_magic', 'banishment', 'freedom_of_movement', 'flame_strike', 'greater_restoration', 'heal', 'harm', 'fire_storm', 'holy_aura', 'mass_heal'],
    wizard: ['fire_bolt', 'mage_hand', 'light', 'ray_of_frost', 'prestidigitation', 'shocking_grasp', 'magic_missile', 'shield', 'mage_armor', 'sleep', 'burning_hands', 'detect_magic', 'thunderwave', 'misty_step', 'scorching_ray', 'invisibility', 'shatter', 'web', 'fireball', 'counterspell', 'lightning_bolt', 'fly', 'greater_invisibility', 'ice_storm', 'cone_of_cold', 'wall_of_force', 'chain_lightning', 'disintegrate', 'finger_of_death', 'sunburst', 'meteor_swarm'],
  };
  function dndPool(occ, maxL) {
    const pref = DND_PREF[occ.id] || [];
    return DND_SPELLS.filter(s => s[4].split(' ').includes(occ.id) && s[3] <= maxL).sort((a, b) => {
      const ia = pref.indexOf(a[0]), ib = pref.indexOf(b[0]);
      return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
    });
  }
  /** Aus jedem Grad abwechselnd wählen (höchster zuerst), bis n erreicht ist */
  function dndRoundRobin(rows, have, n) {
    const out = have.slice(); const byL = {};
    for (const s of rows) if (!out.includes(s[0])) (byL[s[3]] = byL[s[3]] || []).push(s[0]);
    const levels = Object.keys(byL).map(Number).sort((a, b) => b - a);
    while (out.length < n && levels.some(l => byL[l].length)) for (const l of levels) { if (out.length >= n) break; const x = byL[l].shift(); if (x) out.push(x); }
    return out;
  }
  function dndDomain(ch) {
    const occ = occOf(ch); if (!occ || occ.id !== 'cleric') return [];
    return Object.entries(DND_LIFE_SPELLS).filter(([l]) => (ch.level || 1) >= +l).flatMap(([, a]) => a);
  }
  /** Stand der Zaubervorbereitung (nur Buch-Klassen Kleriker/Magier) */
  function dndSpellPrep(ch) {
    const occ = occOf(ch); if (!occ || !occ.book || !occ.cast) return null;
    const lvl = ch.level || 1; const maxL = slotMax(ch).length - 1;
    const pool = dndPool(occ, maxL);
    const cantrips = pool.filter(s => s[3] === 0); const leveled = pool.filter(s => s[3] > 0);
    const domain = dndDomain(ch);
    const prepMax = Math.max(1, abilityMod(ch.stats[occ.cast]) + lvl);
    const cantripMax = lvl >= 10 ? 5 : lvl >= 4 ? 4 : 3;
    const bookMax = occ.id === 'wizard' ? 6 + 2 * (lvl - 1) + (ch.bookBonus | 0) : 0;
    return { occ, pool, cantrips, leveled, domain, prepMax, cantripMax, bookMax, maxL };
  }
  /** Bekannte Zaubertricks, Zauberbuch und vorbereitete Zauber auffüllen/kürzen */
  function dndSyncSpells(ch) {
    const p = dndSpellPrep(ch); if (!p) return;
    const ids = rows => rows.map(s => s[0]);
    ch.cantrips = (Array.isArray(ch.cantrips) ? ch.cantrips : []).filter(id => ids(p.cantrips).includes(id));
    if (ch.cantrips.length < p.cantripMax) ch.cantrips = dndRoundRobin(p.cantrips, ch.cantrips, p.cantripMax);
    ch.cantrips = ch.cantrips.slice(0, p.cantripMax);
    if (ch.raceCantrip && ch.cantrips.includes(ch.raceCantrip)) { const alt = dndPool({ id: 'wizard' }, 0).find(s => !ch.cantrips.includes(s[0])); if (alt) ch.raceCantrip = alt[0]; }
    const fresh = ch.prepLevel !== ch.level;
    if (p.occ.id === 'wizard') {
      ch.spellbook = (Array.isArray(ch.spellbook) ? ch.spellbook : []).filter(id => DND_SPELLS.some(s => s[0] === id && s[3] > 0));
      if (ch.spellbook.length < p.bookMax) ch.spellbook = dndRoundRobin(p.leveled.filter(s => s[3] <= p.maxL), ch.spellbook, p.bookMax);
    }
    const avail = p.occ.id === 'wizard' ? p.leveled.filter(s => ch.spellbook.includes(s[0])) : p.leveled.filter(s => !p.domain.includes(s[0]));
    ch.prepared = (Array.isArray(ch.prepared) ? ch.prepared : []).filter(id => avail.some(s => s[0] === id)).slice(0, p.prepMax);
    if (fresh || !Array.isArray(ch.prepared)) ch.prepared = dndRoundRobin(avail, ch.prepared, p.prepMax);
    ch.prepLevel = ch.level;
  }
  /** Zauber umschalten: kind = 'cantrip' | 'prep' | 'book' */
  function dndToggleSpell(ch, kind, id) {
    const p = dndSpellPrep(ch); if (!p) return { ok: false, error: 'not_caster' };
    const list = kind === 'cantrip' ? 'cantrips' : kind === 'book' ? 'spellbook' : 'prepared';
    if (kind === 'book' && p.occ.id !== 'wizard') return { ok: false, error: 'no_book' };
    const arr = ch[list] = Array.isArray(ch[list]) ? ch[list] : [];
    const i = arr.indexOf(id);
    if (i >= 0) { arr.splice(i, 1); if (kind === 'book') ch.prepared = (ch.prepared || []).filter(x => x !== id); return { ok: true, on: false }; }
    const row = (kind === 'cantrip' ? p.cantrips : p.leveled).find(s => s[0] === id);
    if (!row) return { ok: false, error: 'unknown' };
    if (kind === 'prep' && p.domain.includes(id)) return { ok: false, error: 'domain' };
    if (kind === 'prep' && p.occ.id === 'wizard' && !(ch.spellbook || []).includes(id)) return { ok: false, error: 'not_in_book' };
    const max = kind === 'cantrip' ? p.cantripMax : kind === 'book' ? p.bookMax : p.prepMax;
    if (arr.length >= max) return { ok: false, error: 'full', max };
    arr.push(id);
    return { ok: true, on: true };
  }
  /** Mechanik eines Zaubers auswerten: Angriff, Rettungswurf, Schaden, Heilung */
  function dndSpellEffect(ch, sp, slot, opts) {
    opts = opts || {};
    const row = DND_SPELLS.find(s => s[0] === sp.id);
    const mech = row && row[7]; if (!mech) return {};
    const parts = mech.split('|'); const head = parts[0].split(':');
    const flag = f => parts.find(x => x === f || x.startsWith(f + ':'));
    const lvl = sp.level || 0; const up = Math.max(0, (slot || lvl) - lvl);
    const ab = dndSpellAbility(ch, sp); const mod = abilityMod(ch.stats[ab]);
    const occ = occOf(ch) || {};
    let mult = lvl === 0 && flag('C') ? dndCantripTier(ch.level || 1) : 1;
    const scale = (expr, k) => String(expr).replace(/(\d*)d(\d+)/gi, (m, n, d) => `${(parseInt(n || '1', 10)) * k}d${d}`);
    const addUp = base => {
      let e = base;
      const u = parts.find(x => x.startsWith('U:')), u2 = parts.find(x => x.startsWith('U2:'));
      if (u && up) e += '+' + scale(u.slice(2), up);
      if (u2 && up >= 2) e += '+' + scale(u2.slice(3), Math.floor(up / 2));
      return e;
    };
    const out = { mech: head[0], ability: ab };
    const empowered = occ.id === 'wizard' && (ch.level || 1) >= 10 && row[8] === 'evocation' ? mod : 0;
    const rollDmg = (expr, crit) => {
      let e = crit ? scale(expr, 2) : expr;
      if (flag('MOD')) e += (mod >= 0 ? '+' : '') + mod;
      if (empowered) e += '+' + empowered;
      e = e.replace(/\+-/g, '-');
      const r = Dice.roll(e);
      return { expr: e, total: Math.max(0, r.total), text: Dice.describe(r), empowered: empowered || 0 };
    };
    if (head[0] === 'A') {
      const atk = dndSpellAtk(ch, sp);
      const st = dndCondMode(ch, 'attack', opts);
      const a = Dice.die(20), b = st ? Dice.die(20) : null;
      const d = st === 'adv' ? Math.max(a, b) : st === 'dis' ? Math.min(a, b) : a;
      const crit = d === 20;
      const ac = opts.ac ? opts.ac | 0 : null;
      out.attack = { rolls: b === null ? [a] : [a, b], d20: d, bonus: atk, total: d + atk, crit, fumble: d === 1, mode: st, ac, hit: crit || (d !== 1 && (ac === null || d + atk >= ac)) };
      out.damage = Object.assign(rollDmg(addUp(scale(head[1], mult)), crit), { type: head[2] || '' });
    } else if (head[0] === 'S') {
      out.save = { ability: head[1], dc: dndSpellDC(ch, sp), half: !!flag('H') || (lvl === 0 && occ.id === 'wizard' && (ch.level || 1) >= 6) };
      out.damage = Object.assign(rollDmg(addUp(scale(head[2], mult))), { type: head[3] || '' });
    } else if (head[0] === 'H') {
      let e = addUp(head[1]);
      const nomod = !!flag('NOMOD');
      if (!nomod) e += (mod >= 0 ? '+' : '') + mod;
      // Jünger des Lebens: +2 + Grad des Platzes; Höchste Heilung: Höchstwert
      const life = occ.id === 'cleric' && lvl >= 1 ? 2 + (slot || lvl) : 0;
      if (life) e += '+' + life;
      e = e.replace(/\+-/g, '-');
      let total, text;
      if (occ.id === 'cleric' && (ch.level || 1) >= 17) { total = Dice.maxOf(e); text = e + ' (max)'; }
      else { const r = Dice.roll(e); total = r.total; text = Dice.describe(r); }
      out.heal = { expr: e, total: Math.max(0, total), text, life };
    } else if (head[0] === 'M') {
      const darts = 3 + Math.max(0, (slot || 1) - 1);
      const e = `${darts}d4+${darts}` + (empowered ? '+' + empowered : '');
      const r = Dice.roll(e);
      out.damage = { expr: e, total: r.total, text: Dice.describe(r), type: 'force', darts };
    } else if (head[0] === 'P') {
      const r = Dice.roll(addUp(head[1]));
      out.pool = { total: r.total, text: Dice.describe(r) };
    }
    return out;
  }
  /** Vorteil/Nachteil durch Zustände: kind = 'attack' | 'check' | 'save' (+ abil) */
  function dndCondMode(ch, kind, spec) {
    spec = spec || {};
    const c = id => hasCondition(ch, id);
    const ex = (ch.conditions || []).reduce((m, x) => { const k = /^exhaustion(\d)$/.exec(x); return k ? Math.max(m, +k[1]) : x === 'exhausted' ? Math.max(m, 1) : m; }, 0);
    let adv = !!(spec.advantage || (spec.bonus | 0) > 0), dis = !!(spec.disadvantage || (spec.penalty | 0) > 0);
    const why = [];
    if (kind === 'attack') {
      if (c('poisoned') || c('frightened') || c('blinded') || c('prone') || c('restrained')) { dis = true; why.push('cond'); }
      if (ex >= 3) { dis = true; why.push('exhaustion'); }
      if (c('invisible')) adv = true;
    } else if (kind === 'check') {
      if (c('poisoned') || c('frightened') || ex >= 1) { dis = true; why.push('cond'); }
      if (spec.ref && spec.ref.id === 'stealth') { const w = dndWorn(ch); if (w.armor && w.armor.stealthDis) { dis = true; why.push('armor'); } }
    } else if (kind === 'save') {
      if (ex >= 3) { dis = true; why.push('exhaustion'); }
      if (spec.abil === 'DEX' && c('restrained')) { dis = true; why.push('cond'); }
    }
    return adv && !dis ? 'adv' : dis && !adv ? 'dis' : '';
  }

  /** Kann die Figur zaubern? D&D: Zauberklasse, DSA: AsP oder KaP */
  function isCaster(ch) {
    if (!ch) return false;
    if (ch.system === 'dsa') return !!ch.ap || !!(ch.extraSpells && ch.extraSpells.length) || !!(ch.spellFw && Object.keys(ch.spellFw).length);
    if (ch.system === 'dnd') { const occ = occOf(ch); return !!(occ && occ.cast) || !!ch.raceCantrip || !!(ch.extraSpells && ch.extraSpells.length); }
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
      const mk = (row, extra) => Object.assign({ id: row[0], name: { de: row[2], en: row[1] }, level: row[3], desc: de ? row[5] : row[6], school: row[8] || '', mech: row[7] || '' }, extra || {});
      const prep = dndSpellPrep(ch);
      if (prep) {
        if (!Array.isArray(ch.prepared) || !Array.isArray(ch.cantrips)) dndSyncSpells(ch);
        for (const row of prep.cantrips) if (ch.cantrips.includes(row[0])) out.push(mk(row));
        for (const row of prep.leveled) if (prep.domain.includes(row[0])) out.push(mk(row, { domain: true })); else if (ch.prepared.includes(row[0])) out.push(mk(row, { prepared: true }));
      } else if (occ && !occ.custom) for (const row of DND_SPELLS) if (row[4].split(' ').includes(occ.id) && row[3] <= maxLvl && !(occ.half && row[3] === 0)) out.push(mk(row));
      if (ch.raceCantrip && !out.some(o => o.id === ch.raceCantrip)) { const row = DND_SPELLS.find(x => x[0] === ch.raceCantrip); if (row) out.push(mk(row, { ability: 'INT', race: true })); }
    } else if (ch.system === 'dsa') {
      for (const [id, dn, en, probe, cost, kind, skt, resist, dmg, dd, ed] of DSA_SPELLS) if (ch.spellFw && ch.spellFw[id] !== undefined) out.push({ id, name: { de: dn, en }, cost, kind, fw: ch.spellFw[id], probe, resist, dmg, desc: de ? dd : ed });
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
    if (ch.system === 'dnd') {
      // Magier: Zauber aus dem Regelwerk kommen ins Zauberbuch (gefundene Schriftrolle, Lehrmeister)
      const occ = occOf(ch); const n = norm(name);
      const known = DND_SPELLS.find(x => norm(x[1]) === n || norm(x[2]) === n || norm(x[0]) === n);
      if (known && occ && occ.id === 'wizard' && known[4].split(' ').includes('wizard') && known[3] > 0) {
        ch.spellbook = Array.isArray(ch.spellbook) ? ch.spellbook : [];
        if (ch.spellbook.includes(known[0])) return null;
        ch.spellbook.push(known[0]); ch.bookBonus = (ch.bookBonus | 0) + 1;
        return { id: known[0], name: { de: known[2], en: known[1] }, level: known[3], book: true };
      }
    }
    if (ch.system === 'dsa') {
      // bekannter Zauber aus dem Regelwerk: wird mit FW 0 aktiviert
      const known = DSA_SPELLS.find(x => norm(x[1]) === norm(name) || norm(x[2]) === norm(name) || x[0] === norm(name));
      if (known) { ch.spellFw = ch.spellFw || {}; if (ch.spellFw[known[0]] !== undefined) return null; ch.spellFw[known[0]] = Math.max(0, Math.min(14, parseInt(raw.fw, 10) || 0)); if (!ch.ap) { ch.ap = { kind: known[5], cur: 0, max: 0, base: 20 }; dsaDerive(ch); ch.ap.cur = ch.ap.max; } return { id: known[0], name: { de: known[1], en: known[2] }, cost: known[4], kind: known[5] }; }
      sp.cost = Math.max(1, Math.min(32, parseInt(raw.cost, 10) || 4)); sp.kind = /kap|karma|lit/i.test(String(raw.kind || '')) ? 'kap' : (ch.ap ? ch.ap.kind : 'asp');
      sp.fw = Math.max(0, Math.min(14, parseInt(raw.fw, 10) || 6)); sp.probe = sp.kind === 'kap' ? ['MU', 'IN', 'CH'] : ['KL', 'IN', 'CH'];
    }
    else sp.level = Math.max(0, Math.min(9, parseInt(raw.level, 10) || 0));
    ch.extraSpells.push(sp);
    if (ch.system === 'dsa' && !ch.ap) { ch.ap = { kind: sp.kind, cur: 0, max: 0, base: 20 }; dsaDerive(ch); ch.ap.cur = ch.ap.max; }
    return sp;
  }
  /** Zauber wirken: Kosten bezahlen. Rückgabe { ok, paid, slot, error } */
  function castSpell(ch, spellId, lang, opts) {
    const sp = spellsOf(ch, lang).find(x => x.id === spellId);
    if (!sp) return { ok: false, error: 'unknown' };
    if (ch.system === 'dsa') return dsaCast(ch, spellId, opts, lang);
    opts = opts || {};
    if (!sp.level) return Object.assign({ ok: true, spell: sp, slot: 0 }, ch.system === 'dnd' ? dndSpellEffect(ch, sp, 0, opts) : {});
    if (sp.extra && !slotMax(ch).length) {
      // Nicht-Zauberer mit gelerntem Zauber: einmal pro Rast
      ch.spellUses = ch.spellUses || {};
      if (ch.spellUses[sp.id]) return { ok: false, error: 'no_slot', spell: sp };
      ch.spellUses[sp.id] = 1;
      return { ok: true, spell: sp, slot: 0, once: true };
    }
    const states = slotState(ch);
    const st = (opts.slot ? states.find(x => x.level === (opts.slot | 0) && x.level >= sp.level && x.left > 0) : null) || states.find(x => x.level >= sp.level && x.left > 0);
    if (!st) return { ok: false, error: 'no_slot', spell: sp };
    ch.slotsUsed[st.level] = (ch.slotsUsed[st.level] || 0) + 1;
    return Object.assign({ ok: true, spell: sp, slot: st.level, left: st.left - 1 }, ch.system === 'dnd' ? dndSpellEffect(ch, sp, st.level, opts) : {});
  }
  /** Lange Rast: D&D alle Zauberplätze, DSA 1W6 + 2 AsP/KaP */
  function restSpells(ch) {
    if (ch.system === 'dnd') return dndLongRest(ch);
    if (ch.system === 'dsa') return dsaRegen(ch, {});
    return {};
  }
  function spellSummary(ch, lang) {
    const de = lang !== 'en';
    const list = spellsOf(ch, lang); if (!list.length) return '';
    if (ch.system === 'dsa') return `${de ? 'Zauber/Liturgien' : 'Spells/liturgies'}: ` + list.map(x => `${spellName(x, lang)} FW ${x.fw ?? 0}${x.probe ? ' (' + x.probe.join('/') + ')' : ''}, ${x.cost} ${x.kind === 'kap' ? 'KaP' : 'AsP'}`).join('; ');
    const slots = slotState(ch).map(x => `${de ? 'Grad' : 'L'}${x.level} ${x.left}/${x.max}`).join(', ');
    return `${de ? 'Zauber' : 'Spells'}: ` + list.map(x => `${spellName(x, lang)} (${x.level ? (de ? 'Grad ' : 'L') + x.level : (de ? 'Zaubertrick' : 'cantrip')})`).join(', ') + (slots ? `\n${de ? 'Freie Zauberplätze' : 'Spell slots left'}: ${slots}` : '');
  }

  // ================================================================ DSA5 nach dem Regelwerk
  // Zauber und Liturgien: [id, de, en, Probe, Kosten, asp|kap, Steigerungsfaktor, Widerstand SK|ZK|'', Schaden, Beschreibung de, Beschreibung en]
  const DSA_SPELLS = [
    ['armatrutz', 'Armatrutz', 'Armatrutz', ['KL', 'IN', 'FF'], 4, 'asp', 'C', '', '', 'Deine Haut wird hart wie Rinde: +1 RS (4 AsP), +2 (8 AsP) oder +3 (16 AsP) für QS×3 Minuten, ohne Belastung.', 'Your skin hardens: +1 PRO (4 AE), +2 (8) or +3 (16) for QL×3 minutes, no encumbrance.'],
    ['fulminictus', 'Fulminictus', 'Fulminictus', ['KL', 'IN', 'KO'], 8, 'asp', 'C', 'ZK', '2d6', 'Unsichtbare Wucht verletzt ein Ziel bis 8 Schritt von innen: 2W6 + 2×QS TP, Rüstung schützt nicht.', 'Invisible force wounds a target within 8 paces from within: 2d6 + 2×QL DP, armour does not help.'],
    ['odem', 'Odem Arcanum', 'Odem Arcanum', ['KL', 'IN', 'IN'], 4, 'asp', 'A', '', '', 'Du erkennst wirkende Magie an Personen und Dingen in 8 Schritt; je höher die QS, desto mehr Einzelheiten.', 'You sense active magic on people and things within 8 paces; higher QL reveals more detail.'],
    ['silentium', 'Silentium', 'Silentium', ['KL', 'FF', 'KK'], 4, 'asp', 'A', '', '', 'Um dich entsteht eine Zone völliger Stille (Radius QS×3 Schritt), solange du sie aufrechterhältst (+2 AsP je 5 Minuten).', 'A zone of total silence (radius QL×3 paces) surrounds you while sustained (+2 AE per 5 minutes).'],
    ['visibili', 'Visibili', 'Visibili', ['KL', 'IN', 'KO'], 8, 'asp', 'B', '', '', 'Die berührte Person wird nach und nach unsichtbar – ihre Kleidung nicht (+4 AsP je 5 Minuten).', 'The touched person slowly becomes invisible – their clothes do not (+4 AE per 5 minutes).'],
    ['wasseratem', 'Wasseratem', 'Water Breath', ['KL', 'IN', 'KO'], 4, 'asp', 'B', '', '', 'Die berührte Person kann unter Wasser atmen (QS Minuten, +2 AsP je weitere 5 Minuten).', 'The touched person can breathe under water (QL minutes, +2 AE per extra 5 minutes).'],
    ['balsam', 'Balsam Salabunde', 'Balsam Salabunde', ['KL', 'IN', 'FF'], 4, 'asp', 'B', '', 'heal', 'Handauflegen heilt: so viele LeP, wie du AsP einsetzt (mindestens 4, höchstens dein FW).', 'Laying on hands heals as many LP as AE you spend (at least 4, at most your SR).'],
    ['grossegier', 'Große Gier', 'Great Greed', ['MU', 'IN', 'CH'], 8, 'asp', 'B', 'SK', '', 'Der Berührte giert nach einem Ding oder einer Tat, die du nennst, und tut alles dafür, was ihn nicht in Lebensgefahr bringt (QS×15 Minuten).', 'The touched person craves a thing or deed you name and does anything short of risking their life (QL×15 minutes).'],
    ['harmlosegestalt', 'Harmlose Gestalt', 'Harmless Shape', ['KL', 'IN', 'CH'], 8, 'asp', 'B', '', '', 'Du wirkst und klingst wie eine unauffällige Person, die an den Ort passt (+4 AsP je 5 Minuten).', 'You look and sound like an inconspicuous local (+4 AE per 5 minutes).'],
    ['hexengalle', 'Hexengalle', 'Witch’s Bile', ['KL', 'IN', 'KO'], 4, 'asp', 'B', '', '1d6', 'Dein Speichel wird zu Säure: das nächste Ziel, das du anspuckst, erleidet 1W6 + QS TP.', 'Your spit turns to acid: the next target you spit at takes 1d6 + QL DP.'],
    ['kroetensprung', 'Krötensprung', 'Toad Jump', ['KL', 'IN', 'KO'], 2, 'asp', 'A', '', '', 'Ein einziger gewaltiger Sprung: QS + 3 Schritt weiter und QS Schritt höher als sonst.', 'One huge leap: QL + 3 paces further and QL paces higher than normal.'],
    ['radau', 'Radau', 'Ruckus', ['KL', 'FF', 'KK'], 4, 'asp', 'B', '', '', 'Ein Besen oder Stock greift einen Gegner an (AT 10 + QS, 1W6+3 TP), +2 AsP je Kampfrunde.', 'A broom or staff attacks a foe (AT 10 + QL, 1d6+3 DP), +2 AE per combat round.'],
    ['sanftmut', 'Sanftmut', 'Docility', ['MU', 'IN', 'CH'], 4, 'asp', 'A', 'SK', '', 'Ein Tier wird friedlich und lässt sich anfassen (QS×3 Minuten).', 'An animal becomes peaceful and lets you touch it (QL×3 minutes).'],
    ['blitz', 'Blitz dich find', 'Blinding Flash', ['MU', 'IN', 'CH'], 4, 'asp', 'A', 'SK', '', 'Ein Ziel in 8 Schritt wird geblendet: eine Stufe Verwirrung für QS Kampfrunden.', 'A target within 8 paces is dazzled: one level of Confusion for QL combat rounds.'],
    ['gardianum', 'Gardianum', 'Gardianum', ['MU', 'KL', 'CH'], 4, 'asp', 'B', '', '', 'Eine unsichtbare Kuppel um dich fängt Schaden aus Zaubern ab (eingesetzte AsP + 3×QS Punkte).', 'An invisible dome around you absorbs spell damage (AE spent + 3×QL points).'],
    ['ignifaxius', 'Ignifaxius', 'Ignifaxius', ['MU', 'KL', 'CH'], 8, 'asp', 'C', '', '2d6', 'Ein Flammenstrahl bis 16 Schritt: 2W6 + 2×QS TP, Rüstung schützt; das Ziel kann ausweichen.', 'A beam of fire up to 16 paces: 2d6 + 2×QL DP, armour protects; the target may dodge.'],
    ['paralysis', 'Paralysis', 'Paralysis', ['KL', 'IN', 'KO'], 8, 'asp', 'B', 'ZK', '', 'Der Körper eines Ziels erstarrt: je QS eine Stufe Paralyse für QS×2 Minuten.', 'A target’s body stiffens: one level of Paralysis per QL for QL×2 minutes.'],
    ['psychostabilis', 'Psychostabilis', 'Psychostabilis', ['KL', 'IN', 'FF'], 4, 'asp', 'B', '', '', 'Der Berührte widersteht geistiger Beeinflussung besser: SK + QS/2 (+2 AsP je 10 Minuten).', 'The touched person resists mental influence: Spirit + QL/2 (+2 AE per 10 minutes).'],
    ['blickindiegedanken', 'Blick in die Gedanken', 'Mind Reading', ['MU', 'KL', 'IN'], 8, 'asp', 'C', 'SK', '', 'Du liest, was ein Gegenüber in 4 Schritt gerade denkt (+4 AsP je 30 Sekunden).', 'You read what someone within 4 paces is thinking right now (+4 AE per 30 seconds).'],
    ['flimflam', 'Flim Flam', 'Flim Flam', ['MU', 'KL', 'CH'], 2, 'asp', 'A', '', '', 'Eine schwebende Lichtkugel in einer Farbe deiner Wahl (+1 AsP je Stunde).', 'A floating ball of light in a colour of your choice (+1 AE per hour).'],
    ['penetrizzel', 'Penetrizzel', 'Penetrizzel', ['MU', 'KL', 'IN'], 4, 'asp', 'B', '', '', 'Du blickst durch feste Materie, je QS 20 Halbfinger tief (+2 AsP je Minute).', 'You see through solid matter, 20 half-fingers per QL (+2 AE per minute).'],
    ['bannbaladin', 'Bannbaladin', 'Bannbaladin', ['MU', 'IN', 'CH'], 8, 'asp', 'B', 'SK', '', 'Das Ziel fasst Zuneigung zu dir: je QS verbessert sich seine Einstellung um eine Stufe.', 'The target warms to you: its attitude improves by one step per QL.'],
    ['bannderdunkelheit', 'Bann der Dunkelheit', 'Banish Darkness', ['MU', 'KL', 'CH'], 4, 'kap', 'A', '', '', 'Helles Licht (wie Sonnenlicht) strahlt aus deiner Hand, je QS heller (+2 KaP je Minute).', 'Bright light (counts as sunlight) shines from your hand, brighter per QL (+2 KP per minute).'],
    ['blendstrahl', 'Blendstrahl', 'Blinding Ray', ['MU', 'KL', 'IN'], 4, 'kap', 'A', 'SK', '', 'Ein Lichtstrahl blendet ein Ziel in 8 Schritt: eine Stufe Verwirrung für QS Kampfrunden.', 'A ray of light dazzles a target within 8 paces: one level of Confusion for QL combat rounds.'],
    ['magieschutz', 'Magieschutz', 'Protection from Magic', ['MU', 'IN', 'CH'], 8, 'kap', 'C', '', '', 'Deine SK und ZK gegen Magie steigen um QS − 1 (mindestens 1), +4 KaP je 10 Minuten.', 'Your Spirit and Toughness against magic rise by QL − 1 (at least 1), +4 KP per 10 minutes.'],
    ['objektsegen', 'Objektsegen', 'Object Blessing', ['MU', 'IN', 'CH'], 4, 'kap', 'B', '', '', 'Segnet einen Gegenstand für den Dienst an deiner Gottheit (QS×3 Stunden).', 'Blesses an item for your deity’s service (QL×3 hours).'],
    ['wahrheit', 'Wahrheit', 'Truth', ['MU', 'KL', 'IN'], 16, 'kap', 'C', 'SK', '', 'Der Berührte muss dir QS×3 Minuten lang wahrheitsgemäß antworten.', 'The touched person must answer you truthfully for QL×3 minutes.'],
    ['ehrenhaftigkeit', 'Ehrenhaftigkeit', 'Honour', ['MU', 'IN', 'CH'], 8, 'kap', 'B', 'SK', '', 'Ein Gegner in 8 Schritt muss sich QS×3 Minuten an die Gebote ehrenhaften Kampfes halten.', 'A foe within 8 paces must fight honourably for QL×3 minutes.'],
    ['schmerzresistenz', 'Schmerzresistenz', 'Pain Resistance', ['MU', 'IN', 'KO'], 8, 'kap', 'C', '', '', 'Schmerz I–III bleibt QS×3 Kampfrunden lang ohne Wirkung.', 'Pain I–III has no effect for QL×3 combat rounds.'],
    ['schutzderwehrlosen', 'Schutz der Wehrlosen', 'Protect the Defenceless', ['MU', 'IN', 'CH'], 8, 'kap', 'B', 'SK', '', 'Wer einen Wehrlosen angreift, lässt von ihm ab und wendet sich dir zu (QS×3 Minuten).', 'Whoever attacks a defenceless person turns on you instead (QL×3 minutes).'],
    ['bannderfurcht', 'Bann der Furcht', 'Banish Fear', ['IN', 'CH', 'CH'], 8, 'kap', 'B', '', '', 'Nimmt dem Berührten je QS eine Stufe Furcht.', 'Removes one level of Fear per QL from the touched person.'],
    ['banndeslichts', 'Bann des Lichts', 'Banish Light', ['MU', 'KL', 'CH'], 16, 'kap', 'B', '', '', 'Eine Kugel aus Finsternis (QS×3 Schritt) hüllt dich ein; kein Licht dringt hinein (+8 KaP je 5 Minuten).', 'A sphere of darkness (QL×3 paces) surrounds you; no light enters (+8 KP per 5 minutes).'],
    ['exorzismus', 'Exorzismus', 'Exorcism', ['MU', 'IN', 'CH'], 32, 'kap', 'B', 'SK', '', 'Zeremonie: treibt einen Dämon oder Geist aus einem Körper, den er besetzt hält.', 'Ceremony: drives a demon or spirit out of a body it possesses.'],
    ['kleinerbannwideruntote', 'Kleiner Bann wider Untote', 'Minor Ban against Undead', ['MU', 'MU', 'CH'], 4, 'kap', 'B', 'ZK', '2d6', 'Trifft ein untotes Wesen in 8 Schritt sicher: 2W6 + 2×QS SP.', 'Strikes an undead within 8 paces without fail: 2d6 + 2×QL damage.'],
    ['schlaf', 'Schlaf', 'Sleep', ['KL', 'IN', 'CH'], 8, 'kap', 'B', 'SK', '', 'Ein Ziel in 8 Schritt wird schläfrig (Betäubung je QS) und schläft bei Stufe IV ein.', 'A target within 8 paces grows drowsy (Stupor per QL) and falls asleep at level IV.'],
    ['entzifferung', 'Entzifferung', 'Decipher', ['KL', 'KL', 'IN'], 4, 'kap', 'A', '', '', 'Du kannst unbekannte Schrift lesen, je QS etwa fünf Seiten.', 'You can read unknown script, about five pages per QL.'],
    ['friedvolleaura', 'Friedvolle Aura', 'Peaceful Aura', ['MU', 'IN', 'CH'], 8, 'kap', 'B', '', '', 'Wer dich angreifen will, braucht eine Willenskraftprobe mit mehr QS als deine (QS×3 Kampfrunden).', 'Anyone who wants to attack you needs a Willpower check with more QL than yours (QL×3 combat rounds).'],
    ['goettlicherfingerzeig', 'Göttlicher Fingerzeig', 'Divine Hint', ['KL', 'IN', 'IN'], 8, 'kap', 'A', '', '', 'Ein Zeichen weist dir den Weg zu einem verborgenen, hilfreichen Gegenstand in der Nähe.', 'A sign points you to a hidden, useful object nearby.'],
    ['magiesicht', 'Magiesicht', 'Magic Sight', ['KL', 'IN', 'IN'], 4, 'kap', 'A', '', '', 'Du erkennst wirkende Magie an Personen und Dingen in 8 Schritt.', 'You see active magic on people and things within 8 paces.'],
    ['giftbann', 'Giftbann', 'Banish Poison', ['KL', 'IN', 'CH'], 2, 'kap', 'B', '', '', 'Neutralisiert ein Gift, dessen Stufe die QS nicht übersteigt (2 KaP je Giftstufe).', 'Neutralises a poison whose level does not exceed the QL (2 KP per poison level).'],
    ['heilsegen', 'Heilsegen', 'Healing Blessing', ['KL', 'IN', 'CH'], 4, 'kap', 'B', '', 'heal', 'Heilt so viele LeP, wie du KaP einsetzt (mindestens 4, höchstens dein FW).', 'Heals as many LP as KP you spend (at least 4, at most your SR).'],
    ['krankheitsbann', 'Krankheitsbann', 'Banish Disease', ['KL', 'IN', 'CH'], 2, 'kap', 'B', '', '', 'Heilt eine Krankheit, deren Stufe die QS nicht übersteigt (2 KaP je Krankheitsstufe).', 'Cures a disease whose level does not exceed the QL (2 KP per disease level).'],
    ['pflanzenwuchs', 'Pflanzenwuchs', 'Plant Growth', ['KL', 'IN', 'CH'], 8, 'kap', 'A', '', '', 'Eine Pflanze bis Buschgröße wächst je QS 30 % schneller.', 'A plant up to bush size grows 30 % faster per QL.'],
    ['fallinsnichts', 'Fall ins Nichts', 'Fall into Nothing', ['MU', 'IN', 'GE'], 8, 'kap', 'A', '', '', 'Je QS kannst du drei Schritt Fallhöhe ohne Schaden überstehen.', 'Per QL you ignore three paces of falling damage.'],
    ['lautlos', 'Lautlos', 'Silent', ['IN', 'IN', 'GE'], 4, 'kap', 'B', '', '', 'Verbergen (Schleichen) ist um QS erleichtert (+2 KaP je Minute).', 'Stealth (Sneaking) checks get +QL (+2 KP per minute).'],
    ['mondsicht', 'Mondsicht', 'Moon Sight', ['KL', 'KL', 'IN'], 2, 'kap', 'A', '', '', 'Erschwernisse durch Dunkelheit sinken um QS − 1 Stufen, mindestens 1 (+1 KaP je 10 Minuten).', 'Darkness penalties drop by QL − 1 steps, at least 1 (+1 KP per 10 minutes).'],
    ['wieselflink', 'Wieselflink', 'Weasel-Quick', ['IN', 'IN', 'GE'], 8, 'kap', 'B', '', '', 'Du wirst flink: je nach QS steigen GE, GS und Ausweichen (QS×3 Minuten).', 'You become quick: depending on QL your AGI, movement and Dodge rise (QL×3 minutes).'],
  ];
  const DSA_SPECIES = {
    human: { de: 'Mensch', en: 'Human', le: 5, sk: -5, zk: -5, gs: 8, mods: { any: 1 } },
    elf: { de: 'Elf', en: 'Elf', le: 2, sk: -4, zk: -6, gs: 8, mods: { IN: 1, GE: 1, KL: -2 } },
    halfelf: { de: 'Halbelf', en: 'Half-elf', le: 5, sk: -4, zk: -6, gs: 8, mods: { any: 1 } },
    dwarf: { de: 'Zwerg', en: 'Dwarf', le: 8, sk: -4, zk: -4, gs: 6, mods: { KO: 1, KK: 1, CH: -2 } },
  };
  // Kulturpakete (Talentboni)
  const DSA_CULTURE = {
    human: { de: 'Mittelreich', tal: { wood: 1, metal: 1, plants: 1, cloth: 1, animals: 1 } },
    halfelf: { de: 'Mittelreich', tal: { wood: 1, metal: 1, plants: 1, cloth: 1, animals: 1 } },
    elf: { de: 'Auelfen', tal: { seduce: 1, boats: 1, tracking: 1, fishing: 2, body: 2, music: 2, orientation: 1, plants: 1, swim: 2, sing: 2, perception: 1, animals: 1, stealth: 1, survival: 1 } },
    dwarf: { de: 'Ambosszwerge', tal: { intimidate: 1, history: 1, strength: 2, warfare: 2, mechanics: 1, metal: 2, orientation: 1, legends: 1, stone: 2, stealth: 1, carousing: 2 } },
  };
  const DSA_STATS = ['MU', 'KL', 'IN', 'CH', 'FF', 'GE', 'KO', 'KK'];
  // Erschwernisse/Erleichterungen der Proben (Regelwerk: +5 bis −5)
  const DSA_MODS = { veryeasy: 3, easy: 1, regular: 0, hard: -1, veryhard: -3, extreme: -5 };
  const DSA_LEGACY_OCC = {};
  /** Kosten einer Steigerung auf den Wert v (Spalte A–D bzw. E für Eigenschaften) */
  function dsaCost(skt, v) {
    if (skt === 'E') return v <= 14 ? 15 : 15 * (v - 13);
    const f = { A: 1, B: 2, C: 3, D: 4 }[skt] || 2;
    return v <= 12 ? f : f * (v - 11);
  }
  function dsaRound(x) { return Math.floor(x + 0.5); }
  function dsaKtDef(id) { return DSA_KT.find(k => k[0] === id); }
  function dsaLeit(ch, kt) { const d = dsaKtDef(kt); return d ? Math.max(...d[3].map(a => ch.stats[a] || 8)) : 8; }
  function dsaAT(ch, kt) { return (ch.kt[kt] || 6) + Math.floor(((ch.stats.MU || 8) - 8) / 3); }
  function dsaPA(ch, kt) { return Math.ceil((ch.kt[kt] || 6) / 2) + Math.floor((dsaLeit(ch, kt) - 8) / 3); }
  function dsaFK(ch, kt) { return (ch.kt[kt] || 6) + Math.floor(((ch.stats.FF || 8) - 8) / 3); }
  // Waffe → Kampftechnik
  const DSA_WEAPON_KT = [
    [/schild/i, 'shields'], [/armbrust|crossbow/i, 'crossbows'], [/bogen|bow/i, 'bows'], [/wurf|throw|javelin/i, 'thrown'],
    [/zweih[äa]nder|gro(ß|ss)schwert|greatsword|bastard/i, 'twohandswords'], [/zweihand|kriegshammer|barbarenstreitaxt|greataxe|warhammer/i, 'twohandimpact'],
    [/morgenstern|flegel|kettenwaffe|flail/i, 'chain'], [/lanze|lance/i, 'lances'], [/rapier|degen|florett|fencing/i, 'fencing'],
    [/dolch|messer|knife|dagger/i, 'daggers'], [/stab|speer|spie(ß|ss)|hellebarde|kampfstab|staff|spear|halberd|sichel/i, 'polearms'],
    [/schwert|s[äa]bel|klinge|sword|sabre|saber/i, 'swords'], [/axt|beil|keule|knüppel|kn[üu]ppel|streitkolben|hammer|rabenschnabel|club|mace|axe/i, 'impact'],
    [/faust|fist|unbewaffnet|unarmed/i, 'brawling'],
  ];
  function dsaWeaponKt(item) {
    if (!item) return null;
    if (item.kt && dsaKtDef(item.kt)) return item.kt;
    const n = String(item.name || ''); for (const [re, id] of DSA_WEAPON_KT) if (re.test(n)) return id;
    return null;
  }
  function dsaEquipped(ch, ranged) {
    return (Array.isArray(ch.inventory) ? ch.inventory : []).filter(x => x && x.equipped && x.type === 'weapon' && x.qty > 0)
      .map(x => ({ item: x, kt: dsaWeaponKt(x) })).filter(x => x.kt && !!dsaKtDef(x.kt)[5] === !!ranged)[0] || null;
  }
  // Rüstungsarten: [Muster, RS, Belastung, −1 GS/INI]
  const DSA_ARMOR = [
    [/platten|plate/i, 6, 3, 0], [/schuppen|scale/i, 5, 2, 1], [/ketten(hemd|r[üu]stung|mantel|panzer)|chain ?mail/i, 4, 2, 0],
    [/leder(r[üu]stung|harnisch|panzer|wams)|leather armou?r/i, 3, 1, 1], [/gambeson|stoffr[üu]stung|tuchr[üu]stung|wattiert|padded/i, 2, 1, 0], [/winterkleidung|schwere kleidung|pelzmantel|heavy cloth/i, 1, 0, 1],
  ];
  function dsaShieldBonus(x) { return x.defense ? Math.min(3, x.defense) : /gro(ß|ss)schild|tower/i.test(x.name || '') ? 3 : /thorwaler|mittler/i.test(x.name || '') ? 2 : 1; }
  /** Rüstungsschutz (RS), Belastung (BE) aus getragener Rüstung und passiver Paradebonus eines Schildes */
  function dsaArmor(ch) {
    let rs = 0, be = 0, slow = 0, shield = 0;
    for (const x of Array.isArray(ch.inventory) ? ch.inventory : []) {
      if (!x || typeof x !== 'object' || !x.equipped || x.qty === 0) continue;
      const n = String(x.name || '');
      if (/schild|shield/i.test(n)) { shield = Math.max(shield, dsaShieldBonus(x)); continue; }
      const m = /\(\s*RS\s*(\d+)\s*\)/i.exec(n); const t = DSA_ARMOR.find(([re]) => re.test(n));
      const v = x.defense || (m ? +m[1] : t ? t[1] : 0);
      if (!v) continue;
      rs += v; be += t && !x.defense ? t[2] : v >= 2 ? Math.floor(v / 2) : 0; if (t && t[3]) slow = 1;
    }
    return { rs: rs + (ch.rsBonus || 0), be: Math.min(4, be), slow, shield };
  }
  /** Zustandsstufen, die Proben erschweren (Schmerz, Betäubung, Furcht, Paralyse, Verwirrung; Belastung nur bei Kampf und körperlichen Talenten), höchstens 5 */
  function dsaStatePenalty(ch, ref) {
    let p = 0, enc = 0;
    for (const c of ch.conditions || []) { const m = /^(pain|encumbrance|stupor|fear|paralysis|confusion)(\d)$/.exec(c); if (!m) continue; if (m[1] === 'encumbrance') enc += +m[2]; else p += +m[2]; }
    const bodily = !ref || ['attack', 'parry', 'ranged', 'dodge'].includes(ref.id) || ((DSA_SKILLS.find(x => x[0] === ref.id) || [])[6] === 'body');
    if (bodily && ch.inventory) enc += dsaArmor(ch).be;
    return Math.min(5, p + (bodily ? enc : 0));
  }
  /** Gewürfelte Eigenschaften: jede startet bei 8, 36 Punkte werden verteilt (Summe 100, Höchstwert 14 – Erfahrungsgrad Erfahren) */
  function dsaRollStats() {
    const v = DSA_STATS.map(() => 8); let left = 36;
    while (left > 0) { const i = Dice.die(8) - 1; if (v[i] < 14) { v[i]++; left--; } }
    const s = {}; DSA_STATS.forEach((k, i) => (s[k] = v[i])); return s;
  }
  function dsaPrio(occ) { return (occ.prio || DSA_STATS).concat(DSA_STATS.filter(k => !(occ.prio || []).includes(k))); }
  /** Grundwerte (vor den Speziesmodifikatoren): gewürfelte Werte nach Wichtigkeit für die Profession */
  function dsaBaseStats(raw, occ) {
    const vals = DSA_STATS.map(k => raw[k] || 11).sort((a, b) => b - a);
    const prio = dsaPrio(occ);
    const s = {}; prio.forEach((k, i) => (s[k] = vals[i]));
    // Voraussetzungen der Profession erfüllen (Punkte von den schwächsten Eigenschaften umschichten)
    for (const [k, min] of Object.entries(occ.req || {})) {
      while (s[k] < min) { const from = prio.slice().reverse().find(x => s[x] > 8 && !(occ.req || {})[x] && x !== k); if (!from) break; s[from]--; s[k]++; }
    }
    return s;
  }
  /** Speziesmodifikatoren anwenden; „eine beliebige +1“ geht auf anyStat (sonst die wichtigste Eigenschaft) */
  function dsaSpeciesApply(base, species, occ, anyStat) {
    const s = Object.assign({}, base);
    const sp = DSA_SPECIES[species] || DSA_SPECIES.human;
    for (const [k, v] of Object.entries(sp.mods)) { if (k === 'any') s[DSA_STATS.includes(anyStat) ? anyStat : dsaPrio(occ)[0]] += v; else s[k] = Math.max(1, s[k] + v); }
    return s;
  }
  function dsaAllocStats(raw, occ, species) { return dsaSpeciesApply(dsaBaseStats(raw, occ), species, occ); }
  /** Wahl-Kampftechniken: bevorzugt die zur Startausrüstung passenden */
  function dsaKtChoice(occ) {
    const eq = (occ.equipment || []).map(x => dsaWeaponKt({ name: typeof x === 'string' ? x : x.name })).filter(Boolean);
    return occ.ktChoice.options.slice().sort((a, b) => (eq.includes(b) ? 1 : 0) - (eq.includes(a) ? 1 : 0)).slice(0, occ.ktChoice.n);
  }
  function dsaOcc(id) { return DSA_OCCUPATIONS.find(o => o.id === id); }
  function dsaCreate(opts) {
    const occ = (opts.occupation === 'custom' && opts.customOcc) || dsaOcc(opts.occupation) || DSA_OCCUPATIONS[0];
    const species = occ.species || (DSA_SPECIES[opts.species] ? opts.species : 'human');
    const base = opts.stats ? null : opts.baseStats ? Object.assign({}, opts.baseStats) : dsaBaseStats(opts.rawStats || dsaRollStats(), occ);
    const stats = opts.stats ? Object.assign({}, opts.stats) : dsaSpeciesApply(base, species, occ, opts.anyStat);
    const ch = { system: 'dsa', dsa5: true, name: opts.name || '', occupation: occ.id, species, age: opts.age || 25, stats, skills: {}, kt: {}, spellFw: {}, hp: { cur: 0, max: 0 }, marks: {}, conditions: [],
      inventory: (occ.equipment && occ.equipment.length ? occ.equipment : []).slice(), notes: '', advp: { total: 0, spent: 0 } };
    if (occ.custom) ch.customOcc = JSON.parse(JSON.stringify(occ));
    for (const [id] of DSA_SKILLS) ch.skills[id] = 0;
    for (const [id] of DSA_KT) ch.kt[id] = 6;
    const cult = DSA_CULTURE[species] || DSA_CULTURE.human;
    for (const [k, v] of Object.entries(cult.tal)) ch.skills[k] = (ch.skills[k] || 0) + v;
    for (const [k, v] of Object.entries(occ.tal || {})) ch.skills[k] = Math.min(10, (ch.skills[k] || 0) + v);
    for (const [k, v] of Object.entries(occ.kt || {})) ch.kt[k] = Math.max(ch.kt[k], v);
    if (occ.ktChoice) for (const k of dsaKtChoice(occ)) ch.kt[k] = Math.max(ch.kt[k], occ.ktChoice.value);
    if (!Array.isArray(occ.spells)) for (const [k, v] of Object.entries(occ.spells || {})) ch.spellFw[k] = v;
    // eigene Verteilung (Schritt 8 der Erschaffung): Werte direkt übernehmen
    if (opts.skills) for (const [id, , , , attrs] of DSA_SKILLS) if (attrs) ch.skills[id] = Math.max(0, opts.skills[id] | 0);
    if (opts.kt) for (const [id] of DSA_KT) ch.kt[id] = Math.max(6, opts.kt[id] | 0 || 6);
    if (opts.spellFw) for (const k of Object.keys(ch.spellFw)) if (opts.spellFw[k] !== undefined) ch.spellFw[k] = Math.max(0, opts.spellFw[k] | 0);
    if (base) { ch.baseStats = base; if (DSA_STATS.includes(opts.anyStat)) ch.anyStat = opts.anyStat; }
    ch.fate = { cur: 3, max: 3 };
    if (occ.trad) ch.ap = { kind: occ.trad.kind, cur: 0, max: 0, base: 20 };
    dsaDerive(ch);
    if (ch.ap) ch.ap.cur = ch.ap.max;
    if (occ.custom && Array.isArray(occ.spells)) for (const sp of occ.spells) learnSpell(ch, Object.assign({ fw: 6, kind: occ.trad && occ.trad.kind }, sp));
    // nicht ausgegebene Abenteuerpunkte (Erfahrungsgrad Erfahren) bleiben zum Steigern
    if (base) ch.advp.total = Math.max(0, DSA_EXP.ap - dsaGenCheck(ch).used);
    ch.hp.cur = ch.hp.max;
    return ch;
  }
  /** Ältere DSA-Figuren (vor der Umstellung) auf die Regeln des Regelwerks bringen */
  function dsaMigrate(ch) {
    if (ch.dsa5) return false;
    const old = ch.skills || {};
    ch.species = ch.species || 'human';
    ch.kt = {}; for (const [id] of DSA_KT) ch.kt[id] = 6;
    const occ = dsaOcc(ch.occupation);
    if (occ) { for (const [k, v] of Object.entries(occ.kt || {})) ch.kt[k] = Math.max(ch.kt[k], v); if (occ.ktChoice) for (const k of dsaKtChoice(occ)) ch.kt[k] = Math.max(ch.kt[k], occ.ktChoice.value); }
    // Alte Kampfwerte grob in Kampftechniken umrechnen (AT war direkt der Angriffswert)
    const mu = Math.floor(((ch.stats.MU || 8) - 8) / 3);
    const eq = dsaEquipped(Object.assign({}, ch, { kt: ch.kt }), false);
    const meleeKt = eq ? eq.kt : (occ && Object.keys(occ.kt || {}).find(k => !dsaKtDef(k)[5])) || 'swords';
    if (old.attack) ch.kt[meleeKt] = Math.max(ch.kt[meleeKt], Math.min(16, old.attack - mu));
    if (old.ranged) { const rk = (occ && Object.keys(occ.kt || {}).find(k => dsaKtDef(k)[5])) || 'bows'; ch.kt[rk] = Math.max(ch.kt[rk], Math.min(16, old.ranged - Math.floor(((ch.stats.FF || 8) - 8) / 3))); }
    const ns = {}; for (const [id] of DSA_SKILLS) ns[id] = Math.max(0, Math.min(18, old[id] | 0));
    ch.skills = ns;
    ch.spellFw = ch.spellFw || {};
    if (occ && occ.spells) for (const [k, v] of Object.entries(occ.spells)) ch.spellFw[k] = Math.max(v, Math.min(14, (old.spellcasting || old.liturgy || 0) - 2));
    if (ch.ap) { ch.ap.base = 20; ch.ap.bought = 0; }
    const oldFw = Math.max(4, Math.min(14, (old.spellcasting || old.liturgy || 8) - 2));
    for (const x of ch.extraSpells || []) { if (x.fw === undefined) x.fw = oldFw; if (!x.probe) x.probe = x.kind === 'kap' ? ['MU', 'IN', 'CH'] : ['KL', 'IN', 'CH']; }
    ch.advp = ch.advp || { total: 0, spent: 0 };
    ch.marks = {};
    ch.dsa5 = true;
    return true;
  }
  function dsaDerive(ch) {
    dsaMigrate(ch);
    if (Array.isArray(ch.inventory) && ch.inventory.some(x => typeof x === 'string')) migrateInventory(ch);
    const s = ch.stats; const sp = DSA_SPECIES[ch.species] || DSA_SPECIES.human;
    ch.kt = ch.kt || {}; for (const [id] of DSA_KT) if (ch.kt[id] === undefined) ch.kt[id] = 6;
    for (const [id] of DSA_SKILLS) if (ch.skills[id] === undefined) ch.skills[id] = 0;
    ch.spellFw = ch.spellFw || {};
    ch.hp.max = sp.le + 2 * s.KO + (ch.leBought || 0);
    const occ = occOf(ch);
    if (ch.ap) {
      const leit = occ && occ.trad ? occ.trad.leit : (ch.ap.kind === 'kap' ? 'MU' : 'KL');
      ch.ap.max = 20 + (s[leit] || 10) + (ch.ap.bought || 0);
      ch.ap.cur = Math.min(ch.ap.cur, ch.ap.max);
    }
    ch.fate = ch.fate || { cur: 3, max: 3 };
    ch.sk = sp.sk + dsaRound((s.MU + s.KL + s.IN) / 6);
    ch.zk = sp.zk + dsaRound((s.KO + s.KO + s.KK) / 6);
    ch.ini = dsaRound((s.MU + s.GE) / 2);
    ch.gs = sp.gs;
    // Kampfwerte: AT/PA der geführten Waffe (sonst beste Nahkampftechnik), FK der besten Fernkampftechnik, Ausweichen = GE/2
    const melee = DSA_KT.filter(k => !k[5] && k[0] !== 'shields').map(k => k[0]);
    const eq = dsaEquipped(ch, false);
    const mk = eq ? eq.kt : melee.slice().sort((a, b) => (ch.kt[b] - ch.kt[a]) || (melee.indexOf(a) - melee.indexOf(b)))[0];
    const rq = dsaEquipped(ch, true);
    const rk = rq ? rq.kt : DSA_KT.filter(k => k[5]).map(k => k[0]).sort((a, b) => ch.kt[b] - ch.kt[a])[0];
    const arm = dsaArmor(ch);
    ch.combat = { melee: mk, ranged: rk, rs: arm.rs, be: arm.be, shield: arm.shield };
    if (arm.slow) { ch.ini -= 1; ch.gs -= 1; }
    ch.skills.attack = dsaAT(ch, mk);
    // Parade: Hauptwaffe + passiver Schildbonus, oder aktiv mit dem Schild (Kampftechnik Schilde + doppelter Bonus) – der bessere Wert
    const pMain = mk === 'chain' ? 0 : dsaPA(ch, mk) + arm.shield;
    ch.skills.parry = arm.shield ? Math.max(pMain, dsaPA(ch, 'shields') + 2 * arm.shield) : pMain;
    ch.skills.ranged = dsaFK(ch, rk);
    ch.skills.dodge = dsaRound(s.GE / 2);
    ch.advp = ch.advp || { total: 0, spent: 0 };
    return ch;
  }
  /** Höchstwerte im Spiel: Fertigkeit ≤ höchste Probeneigenschaft + 2, Kampftechnik ≤ Leiteigenschaft + 2 */
  function dsaMax(ch, kind, id) {
    if (kind === 'stat') return 25;
    if (kind === 'kt') return dsaLeit(ch, id) + 2;
    const def = kind === 'spell' ? DSA_SPELLS.find(x => x[0] === id) : DSA_SKILLS.find(x => x[0] === id);
    const attrs = kind === 'spell' ? def && def[3] : def && def[4];
    return attrs ? Math.max(...attrs.map(a => ch.stats[a] || 8)) + 2 : 0;
  }
  /** Mit Abenteuerpunkten steigern (Eigenschaft, Talent, Kampftechnik, Zauber/Liturgie) */
  function dsaRaise(ch, kind, id) {
    ch.advp = ch.advp || { total: 0, spent: 0 };
    let cur, skt;
    if (kind === 'stat') { if (!DSA_STATS.includes(id)) return { error: 'unknown' }; cur = ch.stats[id]; skt = 'E'; }
    else if (kind === 'kt') { const d = dsaKtDef(id); if (!d) return { error: 'unknown' }; cur = ch.kt[id]; skt = d[4]; }
    else if (kind === 'spell') { const d = DSA_SPELLS.find(x => x[0] === id); if (!d || ch.spellFw[id] === undefined) return { error: 'unknown' }; cur = ch.spellFw[id]; skt = d[6]; }
    else { const d = DSA_SKILLS.find(x => x[0] === id); if (!d || !d[4]) return { error: 'unknown' }; cur = ch.skills[id] || 0; skt = d[5]; }
    const to = cur + 1;
    if (to > dsaMax(ch, kind, id)) return { error: 'max', max: dsaMax(ch, kind, id) };
    const cost = dsaCost(skt, to);
    if (ch.advp.total - ch.advp.spent < cost) return { error: 'no_ap', cost };
    ch.advp.spent += cost;
    if (kind === 'stat') ch.stats[id] = to; else if (kind === 'kt') ch.kt[id] = to; else if (kind === 'spell') ch.spellFw[id] = to; else ch.skills[id] = to;
    dsaDerive(ch);
    return { kind, id, from: cur, to, cost, left: ch.advp.total - ch.advp.spent };
  }
  function dsaAwardAP(ch, n) { ch.advp = ch.advp || { total: 0, spent: 0 }; const a = Math.max(0, Math.min(500, n | 0)); ch.advp.total += a; return { amount: a, free: ch.advp.total - ch.advp.spent }; }
  /** Regenerationsphase: je 1W6 LeP und AsP/KaP (± Umstände; halbiert bei schlechter Umgebung) */
  function dsaRegen(ch, opts) {
    opts = opts || {};
    const mod = Math.max(-3, Math.min(3, opts.modifier | 0));
    const half = !!opts.half;
    const roll = () => { let v = Math.max(0, Dice.die(6) + mod); if (half) v = Math.floor(v / 2); return v; };
    const out = {};
    if (!hasCondition(ch, 'poisoned') && !hasCondition(ch, 'sick') && ch.hp.cur > 0) { const b = ch.hp.cur; ch.hp.cur = Math.min(ch.hp.max, ch.hp.cur + roll()); out.lep = ch.hp.cur - b; dsaPain(ch); }
    if (ch.ap) { const b = ch.ap.cur; ch.ap.cur = Math.min(ch.ap.max, ch.ap.cur + roll()); out.ap = ch.ap.cur - b; out.kind = ch.ap.kind; }
    return out;
  }
  /** Schmerzstufen aus verlorenen LeP: je eine bei ≤ 3/4, ≤ 1/2, ≤ 1/4 und ≤ 5 LeP */
  function dsaPain(ch) {
    const lp = ch.hp.cur, m = ch.hp.max;
    let p = (lp <= m * 3 / 4 ? 1 : 0) + (lp <= m / 2 ? 1 : 0) + (lp <= m / 4 ? 1 : 0) + (lp <= 5 ? 1 : 0);
    p = Math.min(4, p);
    ch.conditions = (ch.conditions || []).filter(c => !/^pain\d$/.test(c));
    if (p) addCondition(ch, 'pain' + p);
    return p;
  }
  /** W20-Probe auf einen Kampfwert oder eine Eigenschaft mit Bestätigungswurf bei 1 und 20 */
  function dsaD20(target) {
    const d = Dice.die(20);
    if (d === 1) { const c = Dice.die(20); return { rolls: [d, c], d, confirm: c, level: c <= target ? 'crit' : 'regular', success: true }; }
    if (d === 20) { const c = Dice.die(20); return { rolls: [d, c], d, confirm: c, level: c > target ? 'fumble' : 'fail', success: false }; }
    return { rolls: [d], d, level: d <= target ? 'regular' : 'fail', success: d <= target };
  }
  /** Zauber/Liturgie als Fertigkeit */
  function dsaSpellRef(ch, id, lang) {
    const d = DSA_SPELLS.find(x => x[0] === id);
    if (d) return { kind: 'spell', id, value: ch.spellFw[id] || 0, attrs: d[3].slice(), label: lang === 'en' ? d[2] : d[1], resist: d[7] };
    const x = (ch.extraSpells || []).find(s => s.id === id);
    if (x) return { kind: 'spell', id, value: x.fw || 4, attrs: (x.probe || (x.kind === 'kap' ? ['MU', 'IN', 'CH'] : ['KL', 'IN', 'CH'])).slice(), label: x.name };
    return null;
  }
  /** Zauber wirken: Probe ablegen, bei Gelingen volle Kosten, bei Misslingen die Hälfte */
  function dsaCast(ch, id, opts, lang) {
    opts = opts || {};
    const ref = dsaSpellRef(ch, id, lang); if (!ref) return { ok: false, error: 'unknown' };
    const sp = spellsOf(ch, lang).find(x => x.id === id);
    if (!sp) return { ok: false, error: 'unknown' };
    let cost = sp.cost;
    if (sp.dmg === 'heal') cost = Math.max(4, Math.min(ref.value || 4, opts.points | 0 || 4));
    if (!ch.ap || ch.ap.cur < cost) return { ok: false, error: 'no_points', spell: sp };
    const r = dsaCheck(ch, ref, { modifier: (opts.modifier | 0) - (opts.resist | 0) });
    const paid = r.success ? cost : Math.ceil(cost / 2);
    ch.ap.cur -= paid;
    const out = { ok: true, spell: sp, check: r, paid, left: ch.ap.cur, success: r.success, qs: r.qs };
    if (r.success && sp.dmg === 'heal') out.heal = cost;
    if (r.success && sp.dmg && sp.dmg !== 'heal') { const extra = id === 'hexengalle' ? r.qs : r.qs * 2; const dr = Dice.roll(sp.dmg); out.damage = { total: dr.total + extra, text: `${Dice.describe(dr)} + ${extra}` }; }
    return out;
  }
  /** NSC greift an: Attackewurf des Gegners (falls AT angegeben), dann Parade oder Ausweichen der Figur */
  function dsaNpcAttack(ch, spec, lang) {
    const de = lang !== 'en';
    const out = { system: 'dsa', kind: 'defense', npc: spec.npc || (de ? 'Gegner' : 'Enemy'), ranged: !!spec.ranged, canPush: false, canLuck: false, luckCost: 0 };
    let critAt = false, halfDef = false;
    if (spec.at !== undefined && spec.at !== null && spec.at !== '') {
      const at = Math.max(1, Math.min(20, spec.at | 0));
      const a = dsaD20(at);
      out.npcRoll = { value: at, roll: a.d, confirm: a.confirm, level: a.level };
      if (!a.success) return Object.assign(out, { ref: { kind: 'none', id: 'none', label: out.npc }, base: at, target: at, dice: { rolls: a.rolls, targets: [at] }, roll: a.d, level: 'regular', success: true, hit: false, npcMiss: true, npcFumble: a.level === 'fumble', canReroll: false });
      critAt = a.level === 'crit'; halfDef = a.d === 1; // gewürfelte 1: Verteidigung halbiert, bestätigt zusätzlich doppelte TP
    }
    const opts = [];
    if (!spec.ranged && ch.skills.parry > 0) opts.push({ id: 'parry', v: ch.skills.parry });
    if (spec.ranged && ch.combat && ch.combat.shield) opts.push({ id: 'parry', v: dsaPA(ch, 'shields') + 2 * ch.combat.shield });
    opts.push({ id: 'dodge', v: ch.skills.dodge });
    const pick = spec.defense ? (opts.find(o => o.id === spec.defense) || opts[0]) : opts.sort((a, b) => b.v - a.v)[0];
    const ref = Object.assign(resolve(ch, pick.id, lang) || { kind: 'skill', id: pick.id, label: pick.id }, { value: pick.v });
    let target = pick.v - dsaStatePenalty(ch, { id: pick.id }) + (spec.modifier | 0);
    if (halfDef) target = Math.ceil(target / 2);
    const r = dsaD20(target);
    Object.assign(out, { ref, base: pick.v, target, dice: { rolls: r.rolls, targets: [target] }, roll: r.d, level: r.level, success: r.success, hit: !r.success, crit: critAt && !r.success, critAt: halfDef, passierschlag: r.level === 'crit', defFumble: r.level === 'fumble' });
    out.canReroll = !r.success && r.level !== 'fumble' && ch.fate && ch.fate.cur > 0;
    return out;
  }
  function dsaSummary(ch, lang) {
    const de = lang !== 'en'; const sys = system('dsa'); const occ = occOf(ch); const sp = DSA_SPECIES[ch.species] || DSA_SPECIES.human;
    const ktL = id => { const d = dsaKtDef(id); return d ? (de ? d[2] : d[1]) : id; };
    const lines = [`Name: ${ch.name || '?'} – ${sp[de ? 'de' : 'en']}, ${occ ? occ[de ? 'de' : 'en'] : ch.occupation}, ${ch.age}`];
    if (occ && occ.custom && (occ.description || occ.features)) lines.push(`${de ? 'Eigene Profession' : 'Custom profession'}: ${[occ.description, occ.features].filter(Boolean).join(' ')}`);
    lines.push(`${de ? 'Eigenschaften' : 'Attributes'}: ${sys.stats.map(k => `${k} ${ch.stats[k]}`).join(', ')}`);
    lines.push(`LeP ${ch.hp.cur}/${ch.hp.max}${ch.ap ? `, ${ch.ap.kind === 'asp' ? 'AsP' : 'KaP'} ${ch.ap.cur}/${ch.ap.max}` : ''}, SchiP ${ch.fate.cur}/${ch.fate.max}, SK ${ch.sk}, ZK ${ch.zk}, INI ${ch.ini}, GS ${ch.gs}, RS ${ch.combat ? ch.combat.rs : 0}, AP ${ch.advp ? ch.advp.total - ch.advp.spent : 0} ${de ? 'frei' : 'free'}`);
    lines.push(`${de ? 'Kampf' : 'Combat'}: AT ${ch.skills.attack} / PA ${ch.skills.parry} (${ktL(ch.combat.melee)} ${ch.kt[ch.combat.melee]}), FK ${ch.skills.ranged} (${ktL(ch.combat.ranged)} ${ch.kt[ch.combat.ranged]}), ${de ? 'Ausweichen' : 'Dodge'} ${ch.skills.dodge}`);
    lines.push(`${de ? 'Talente (FW ≥ 4)' : 'Skills (SR ≥ 4)'}: ` + sys.skills.filter(([id, , , , a]) => a && (ch.skills[id] || 0) >= 4).map(([id, , , , a]) => `${skillLabel('dsa', id, lang)} ${ch.skills[id]} (${a.join('/')})`).join(', '));
    return lines;
  }
  /** Zauber/Liturgien und Kampftechniken beim Namen auflösen (z. B. "Ignifaxius", "Schwerter", "Zaubern") */
  function dsaResolveExtra(ch, n, lang) {
    const known = DSA_SPELLS.filter(x => ch.spellFw && ch.spellFw[x[0]] !== undefined);
    let sp = known.find(x => norm(x[1]) === n || norm(x[2]) === n || x[0] === n) || known.find(x => n.length > 4 && (norm(x[1]).startsWith(n) || n.startsWith(norm(x[1]))));
    if (sp) return dsaSpellRef(ch, sp[0], lang);
    const ex = (ch.extraSpells || []).find(x => norm(x.name) === n);
    if (ex) return dsaSpellRef(ch, ex.id, lang);
    if (['zauber', 'zaubern', 'zauberei', 'magie', 'spell', 'spellcasting', 'liturgie', 'liturgy', 'gebet', 'wunder', 'karmal'].includes(n)) {
      const best = known.filter(x => (n.startsWith('lit') || n === 'gebet' || n === 'wunder' || n === 'karmal') ? x[5] === 'kap' : true).sort((a, b) => ch.spellFw[b[0]] - ch.spellFw[a[0]])[0];
      if (best) return dsaSpellRef(ch, best[0], lang);
    }
    const kt = DSA_KT.find(([id, en, dn]) => norm(id) === n || norm(en) === n || norm(dn) === n);
    if (kt && ch.kt) {
      const ranged = !!kt[5];
      const v = ranged ? dsaFK(ch, kt[0]) : dsaAT(ch, kt[0]);
      return { kind: 'skill', id: ranged ? 'ranged' : 'attack', value: v, label: `${lang === 'en' ? kt[1] : kt[2]} (${ranged ? 'FK' : 'AT'})`, simple: true, kt: kt[0] };
    }
    return null;
  }
  /** Bericht über einen gegnerischen Angriff samt Verteidigung */
  function dsaDefenseReport(res, lang) {
    const de = lang !== 'en';
    let s = de ? `${res.npc} greift an` : `${res.npc} attacks`;
    if (res.npcRoll) {
      const lv = res.npcRoll.level;
      s += ` (AT ${res.npcRoll.value}: W20 ${res.npcRoll.roll}${res.npcRoll.confirm ? ' → ' + res.npcRoll.confirm : ''}${lv === 'crit' ? (de ? ', KRITISCH – Verteidigung halbiert' : ', CRITICAL – defense halved') : lv === 'fumble' ? (de ? ', PATZER' : ', FUMBLE') : ''})`;
    }
    if (res.npcMiss) return s + (de ? ' ⇒ verfehlt, keine Verteidigung nötig' : ' ⇒ misses, no defense needed');
    s += de ? ` – ${res.ref.label} ${res.target}: W20 ${res.dice.rolls.join(' → ')}` : ` – ${res.ref.label} ${res.target}: d20 ${res.dice.rolls.join(' → ')}`;
    s += ` ⇒ ${res.hit ? (de ? 'GETROFFEN' : 'HIT') : (de ? 'abgewehrt' : 'defended')}`;
    if (res.passierschlag) s += de ? ' (kritische Verteidigung: Passierschlag gegen den Gegner möglich)' : ' (critical defense: free counter-attack)';
    if (res.defFumble) s += de ? ' (Verteidigungspatzer)' : ' (defense fumble)';
    if (res.rerollSpent) s += de ? ' (Schicksalspunkt eingesetzt)' : ' (fate point spent)';
    return s;
  }
  /** Stabilisieren: Heilkunde Wunden, erschwert um die halben LeP unter 0; Erfolg → 1 LeP, Misserfolg → Tod */
  function dsaStabilize(ch, healer, lang) {
    if (ch.hp.cur > 0) return { error: 'not_dying' };
    const h = healer && healer.system === 'dsa' ? healer : null;
    const ref = h ? Object.assign(resolve(h, 'healing', lang) || {}, {}) : { kind: 'skill', id: 'healing', value: 6, attrs: ['MU', 'IN', 'FF'], label: lang === 'en' ? 'Treat Wounds' : 'Heilkunde Wunden' };
    const roller = h || { stats: { MU: 13, IN: 13, FF: 13 }, conditions: [], fate: null };
    const mod = -Math.ceil(Math.abs(ch.hp.cur) / 2);
    const r = dsaCheck(roller, ref, { modifier: mod });
    if (r.success) { ch.hp.cur = 1; removeCondition(ch, 'dying'); dsaPain(ch); }
    else { addCondition(ch, 'dead'); removeCondition(ch, 'dying'); }
    return { check: r, success: r.success, modifier: mod, after: ch.hp.cur };
  }
  /** Schadensschwelle (vereinfacht je Kampftechnik): Leiteigenschaft über der Schwelle gibt +1 TP je Punkt */
  const DSA_DMG_THRESH = { daggers: 14, fencing: 14, impact: 14, chain: 14, lances: 15, brawling: 14, swords: 15, polearms: 15, twohandimpact: 14, twohandswords: 14, shields: 15 };
  function dsaDamageBonus(ch, kt) {
    const t = DSA_DMG_THRESH[kt]; if (!t) return 0;
    return Math.max(0, dsaLeit(ch, kt) - t);
  }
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
      const st = Object.assign({}, ch.stats); let asi = [];
      if (to > from) { const b = ch.hp.max; ch.level = to; fantasyDerive(ch); hp = ch.hp.max - b; ch.hp.cur = Math.min(ch.hp.max, ch.hp.cur + hp); asi = Object.keys(st).filter(k => ch.stats[k] !== st[k]).map(k => `${k} ${st[k]} → ${ch.stats[k]}`); }
      return { name: ch.name, each, xp: ch.xp, next: ch.level < 20 ? DND_LEVEL_XP[ch.level] : null, from, to, hp, asi };
    });
  }

  function dndSkillValue(ch, id) {
    const s = DND_SKILLS.find(x => x[0] === id); if (!s) return 0;
    const occ = occOf(ch) || DND_OCCUPATIONS[0];
    if (id === 'attack_melee' || id === 'attack_ranged') {
      const it = (Array.isArray(ch.inventory) ? ch.inventory : []).find(x => x && typeof x === 'object' && x.equipped && x.type === 'weapon' && x.qty > 0 && x.skill === id);
      return dndAttackValue(ch, id, it);
    }
    const pb = profBonus(ch.level);
    let prof = (ch.prof || {})[id] ? pb : 0;
    // Expertise (Schurke): doppelter Übungsbonus
    if (prof && (ch.expertise || []).includes(id)) prof = 2 * pb;
    // Schlüpfriger Geist (Schurke 15): Rettungswürfe auf Weisheit
    if (!prof && id === 'save_wis' && occ.id === 'rogue' && ch.level >= 15) prof = pb;
    // Bemerkenswerter Athlet (Kämpfer 7): halber Übungsbonus auf ungeübte STÄ/GE/KO-Würfe
    if (!prof && occ.id === 'fighter' && ch.level >= 7 && !id.startsWith('save_') && ['STR', 'DEX', 'CON'].includes(s[3])) prof = Math.ceil(pb / 2);
    const ab = s[3] === 'CAST' ? (occ.cast || 'INT') : s[3];
    return abilityMod(ch.stats[ab]) + prof;
  }

  function fantasyDerive(ch) {
    if (ch.system === 'br') return brDerive(ch);
    if (ch.system === 'cp') { if (!cpMigrate(ch)) cpDerive(ch); return ch; }
    const s = ch.stats;
    if (ch.system === 'dsa') {
      dsaDerive(ch);
    } else {
      const occ = occOf(ch) || DND_OCCUPATIONS[0];
      ch.level = ch.level || 1;
      dndMigrate(ch); migrateInventory(ch);
      if (!(ch.xp >= DND_LEVEL_XP[ch.level - 1])) ch.xp = DND_LEVEL_XP[ch.level - 1];
      dndApplyAsi(ch);
      const con = abilityMod(s.CON);
      const race = DND_RACES[ch.race] || {};
      ch.hp.max = Math.max(1, occ.hd + con + (ch.level - 1) * (Math.floor(occ.hd / 2) + 1 + con) + (race.hpLevel || 0) * ch.level);
      ch.ac = dndAC(ch);
      ch.speed = race.speed || 30;
      ch.fate = ch.fate || { cur: 1, max: 1 };
      for (const [id] of DND_SKILLS) ch.skills[id] = dndSkillValue(ch, id);
      dndSyncSpells(ch);
    }
    ch.hp.cur = Math.min(ch.hp.cur, ch.hp.max);
    return ch;
  }

  function fantasyRollStats(sysId) {
    const s = {};
    if (sysId === 'cp') return cpRollStats();
    if (sysId === 'br') { const v = [12, 10, 8, 6].sort(() => Math.random() - 0.5); SYSTEMS.br.stats.forEach((k, i) => (s[k] = v[i])); return s; }
    if (sysId === 'dsa') return dsaRollStats();
    {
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
      // Eigenschaften: genannte zuerst als Priorität; Talente je 1–10, zusammen höchstens 60; Kampftechniken 8–12
      const attrs = Object.entries(raw.attr || {}).sort((x, y) => (parseInt(y[1], 10) || 0) - (parseInt(x[1], 10) || 0)).map(([k]) => findStat(k)).filter(Boolean);
      occ.prio = [...new Set(attrs.concat(Array.isArray(raw.prio) ? raw.prio.map(findStat).filter(Boolean) : []).concat(DSA_STATS))];
      occ.req = {};
      const apKind = String((raw.ap && (raw.ap.kind || raw.ap)) || '').toLowerCase();
      const kind = /asp|astral|mag/.test(apKind) ? 'asp' : /kap|karma|lit|gott|div/.test(apKind) ? 'kap' : (occ.spells.length ? 'asp' : null);
      if (kind) occ.trad = { kind, leit: kind === 'asp' ? (occ.prio.find(k => ['KL', 'IN', 'CH'].includes(k)) || 'KL') : (occ.prio.find(k => ['MU', 'KL', 'IN', 'CH'].includes(k)) || 'MU') };
      occ.tal = {}; occ.kt = {}; let sum = 0;
      const findKt = k => { const n = norm(k); const d = DSA_KT.find(([id, en, dn]) => norm(id) === n || norm(en) === n || norm(dn) === n); if (d) return d[0]; const w = dsaWeaponKt({ name: String(k) }); return w; };
      for (const [k, v] of Object.entries(raw.kt || {})) { const id = findKt(k); if (id) occ.kt[id] = Math.max(8, Math.min(12, parseInt(v, 10) || 10)); }
      const entries = Object.entries(raw.bonus || raw.skills || {}).map(([k, v]) => [k, Math.max(1, Math.min(10, parseInt(v, 10) || 0))]).sort((x, y) => y[1] - x[1]);
      for (const [k, v] of entries) {
        const n = norm(k);
        if (['attack', 'attacke', 'nahkampf', 'melee'].includes(n)) { if (!Object.keys(occ.kt).some(x => !dsaKtDef(x)[5])) occ.kt.swords = Math.min(12, 6 + v); continue; }
        if (['ranged', 'fernkampf'].includes(n)) { if (!Object.keys(occ.kt).some(x => dsaKtDef(x)[5])) occ.kt.bows = Math.min(12, 6 + v); continue; }
        const kt = DSA_KT.find(([id, en, dn]) => norm(id) === n || norm(en) === n || norm(dn) === n); if (kt) { occ.kt[kt[0]] = Math.min(12, 6 + v); continue; }
        const id = findSkill(k); if (!id || ['attack', 'parry', 'ranged', 'dodge'].includes(id) || sum >= 60) continue;
        const add = Math.min(v, 60 - sum); occ.tal[id] = (occ.tal[id] || 0) + add; sum += add;
      }
      if (!Object.keys(occ.kt).length) occ.kt.daggers = 8;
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
    if (sysId === 'dsa') return dsaCreate(opts);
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
    {
      ch.level = 1;
      ch.prof = {}; occ.prof.forEach(p => (ch.prof[p] = true));
      ch.fate = { cur: 1, max: 1 };
      if (sysId === 'dnd') dndBuild(ch, occ, opts);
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
    dsa: { attack: ['attacke', 'at', 'nahkampf', 'melee', 'kampf', 'angriff', 'nahkampfangriff'], parry: ['pa', 'parieren', 'abwehr', 'verteidigung'], ranged: ['fk', 'schiessen', 'fernkampfangriff'], dodge: ['aw', 'ausweichen'], perception: ['wahrnehmung', 'sinne', 'spot', 'search', 'suchen', 'sinnesschaerfe'], healing: ['heilkunde', 'erstehilfe', 'medizin', 'wundheilung', 'stabilisieren'], stealth: ['schleichen', 'verstecken'], willpower: ['wille'], empathy: ['menschenkenntnis', 'durchschauen'], persuade: ['ueberreden', 'luegen'], magiclore: ['magietheorie', 'arkanologie'] },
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
    if (ch.system === 'dsa') { const r = dsaResolveExtra(ch, n, lang); if (r) return r; }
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
    if (ch.system === 'dsa' && hit.id === 'parry' && !ch.skills.parry) return Object.assign(ref, { id: 'dodge', value: ch.skills.dodge, label: skillLabel('dsa', 'dodge', lang), simple: true });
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

  /** DSA-Probe: Fertigkeitsprobe 3W20 (FP, QS), sonst W20 auf Eigenschaft/Kampfwert mit Bestätigungswurf */
  function dsaCheck(ch, ref, spec) {
    const diff = spec.difficulty in DSA_MODS ? spec.difficulty : 'regular';
    const mod = Math.max(-10, Math.min(10, spec.modifier !== undefined ? spec.modifier | 0 : DSA_MODS[diff]));
    const pen = spec.ignoreStates || !ch.conditions ? 0 : dsaStatePenalty(ch, ref);
    const res = { system: 'dsa', ref, base: ref.value, difficulty: diff, modifier: mod, penalty: pen, canPush: false, canLuck: false, luckCost: 0, pushed: false };
    if (ref.attrs) {
      const targets = ref.attrs.map(a => (ch.stats[a] || 8) + mod - pen);
      if (targets.some(t => t <= 0)) return Object.assign(res, { dice: { rolls: [], targets }, roll: '–', target: targets.join('/'), fp: -1, qs: 0, level: 'fail', success: false, impossible: true, canReroll: false, canQuality: false });
      const keep = Array.isArray(spec.keep) ? spec.keep : [];
      const dice = [0, 1, 2].map(i => keep[i] || Dice.die(20));
      let fp = Math.max(0, ref.value | 0);
      dice.forEach((d, i) => { if (d > targets[i]) fp -= d - targets[i]; });
      const ones = dice.filter(d => d === 1).length, twenties = dice.filter(d => d === 20).length;
      let level, success;
      if (ones >= 2) { level = 'crit'; success = true; }
      else if (twenties >= 2) { level = 'fumble'; success = false; }
      else { success = fp >= 0; level = success ? 'regular' : 'fail'; }
      const qs = success ? Math.min(6, Math.max(1, Math.ceil(Math.max(fp, 1) / 3))) : 0;
      Object.assign(res, { dice: { rolls: dice, targets }, roll: dice.join(' · '), target: targets.join('/'), fp: success ? Math.max(0, fp) : fp, qs, level, success, spectacular: ones === 3 || twenties === 3 });
    } else {
      const target = ref.value + mod - pen;
      const r = dsaD20(target);
      Object.assign(res, { dice: { rolls: r.rolls, targets: [target] }, roll: r.rolls.join(' → '), target, qs: r.success ? 1 : 0, level: r.level, success: r.success, confirm: r.confirm });
    }
    res.canReroll = !res.success && res.level !== 'fumble' && !res.impossible && !spec.rerolled && !!ch.fate && ch.fate.cur > 0;
    res.canQuality = !!ref.attrs && res.success && res.qs < 6 && !spec.qualityUsed && !!ch.fate && ch.fate.cur > 0;
    return res;
  }
  /** Schicksalspunkt: Qualitätsstufe einer gelungenen Fertigkeitsprobe um 1 erhöhen */
  function spendQuality(ch, res) {
    if (!res || !res.canQuality || !ch.fate || ch.fate.cur < 1) return null;
    ch.fate.cur -= 1;
    return Object.assign({}, res, { qs: Math.min(6, res.qs + 1), canQuality: false, canReroll: false, qualitySpent: true });
  }

  function dndCheck(ch, ref, spec) {
    const diff = spec.difficulty in DND_DC ? spec.difficulty : 'regular';
    const dc = spec.dc ? Math.max(1, Math.min(40, spec.dc | 0)) : DND_DC[diff];
    const isAtk = /^(attack_melee|attack_ranged|spell_attack)$/.test(ref.id);
    const isSave = /^save_/.test(ref.id);
    const mode = dndCondMode(ch, isAtk ? 'attack' : isSave ? 'save' : 'check', Object.assign({}, spec, { ref, abil: isSave ? ref.id.slice(5).toUpperCase() : null }));
    // Glückspilz (Halblinge): eine natürliche 1 wird neu gewürfelt
    const lucky = !!(DND_RACES[ch.race] || {}).lucky; let luckyUsed = false;
    const roll1 = () => { const d = Dice.die(20); if (d === 1 && lucky) { luckyUsed = true; return Dice.die(20); } return d; };
    const a = roll1(), b = mode ? roll1() : null;
    let d = mode === 'adv' ? Math.max(a, b) : mode === 'dis' ? Math.min(a, b) : a;
    const occ = occOf(ch) || {};
    // Verlässliches Talent (Schurke 11): geübte Attributswürfe mindestens 10
    let reliable = false;
    if (!isAtk && !isSave && ref.kind === 'skill' && (ch.prof || {})[ref.id] && occ.id === 'rogue' && ch.level >= 11 && d < 10) { d = 10; reliable = true; }
    const total = d + ref.value;
    // Natürliche 20/1 zählen nur bei Angriffswürfen; Champion: kritisch ab 19 bzw. 18
    const critAt = ref.id === 'spell_attack' ? 20 : isAtk ? dndCritRange(ch) : 99;
    const level = isAtk ? (d >= critAt ? 'crit' : d === 1 ? 'fumble' : total >= dc ? 'regular' : 'fail') : (total >= dc ? 'regular' : 'fail');
    const success = level === 'crit' || level === 'regular';
    return {
      system: 'dnd', ref, base: ref.value, difficulty: diff, dc, mode, dice: { rolls: b === null ? [a] : [a, b], d20: d }, roll: total, total, target: dc, level, success,
      lucky: luckyUsed, reliable, critAt: isAtk && critAt < 20 ? critAt : undefined,
      canPush: false, canLuck: false, luckCost: 0, pushed: false,
      canReroll: !success && !spec.rerolled && ch.fate && ch.fate.cur > 0,
    };
  }

  /** Schicksalspunkt (DSA) bzw. Inspiration (D&D): Probe wiederholen */
  function spendReroll(ch, res, spec) {
    if (!res.canReroll || !ch.fate || ch.fate.cur < 1) return null;
    ch.fate.cur -= 1;
    const keep = res.system === 'dsa' && res.ref && res.ref.attrs && res.dice ? res.dice.rolls.map((d, i) => (d <= res.dice.targets[i] ? d : 0)) : undefined;
    if (res.system === 'dsa' && res.kind === 'defense') {
      const r = dsaD20(res.target);
      return Object.assign({}, res, { dice: { rolls: r.rolls, targets: [res.target] }, roll: r.d, level: r.level, success: r.success, hit: !r.success, crit: res.critAt && !r.success, passierschlag: r.level === 'crit', defFumble: r.level === 'fumble', canReroll: false, rerollSpent: true });
    }
    const again = check(ch, Object.assign({}, spec || {}, { ref: res.ref, difficulty: res.difficulty, modifier: res.modifier, dc: res.dc, rerolled: true, keep, advantage: ch.system === 'dnd' }), 'de');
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
      const r = dsaCheck({ stats: { A: 13, B: 13, C: 13 }, marks: {}, fate: null, conditions: [] }, { kind: 'skill', id: 'npc', value: fw, attrs: ['A', 'B', 'C'] }, {});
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
      // Zustände der Figur: Angreifer hat Vorteil gegen Liegende (Nahkampf), Blinde, Festgesetzte, Betäubte, Gelähmte, Bewusstlose
      const c = x => hasCondition(ch, x); const ranged = !!spec.ranged;
      const adv = !!spec.advantage || c('blinded') || c('restrained') || c('stunned') || c('paralyzed') || c('unconscious') || (c('prone') && !ranged);
      const dis = !!spec.disadvantage || c('invisible') || (c('prone') && ranged);
      const mode = adv && !dis ? 'adv' : dis && !adv ? 'dis' : '';
      const a = Dice.die(20), b = mode ? Dice.die(20) : null;
      const d = mode === 'adv' ? Math.max(a, b) : mode === 'dis' ? Math.min(a, b) : a; const total = d + bonus;
      const ac = ch.ac + defenseBonus(ch);
      const hit = d === 20 || (d !== 1 && total >= ac);
      // Treffer aus nächster Nähe gegen Bewusstlose oder Gelähmte sind kritisch
      const crit = hit && (d === 20 || (!ranged && (c('unconscious') || c('paralyzed'))));
      return { system: 'dnd', kind: 'npcattack', npc: spec.npc || 'NSC', d20: d, rolls: b === null ? [a] : [a, b], mode, roll: total, target: ac, hit, crit, level: hit ? 'fail' : 'regular', success: !hit, monsterDmg: mon ? mon.dmg : null };
    }
    if (ch.system === 'cp') return cpNpcAttack(ch, spec, lang);
    if (ch.system === 'coc') return cocNpcAttack(ch, spec, lang);
    if (ch.system === 'br') return brNpcAttack(ch, spec, lang);
    if (ch.system === 'dg') return dgNpcAttack(ch, spec, lang);
    if (ch.system === 'dsa') return dsaNpcAttack(ch, spec, lang);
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

  function fantasyDamageEffects(ch, amt, before, opts) {
    if (ch.system === 'cp') return cpDamageEffects(ch, amt, before);
    const effects = [];
    if (ch.system === 'br') {
      ch.hp.cur = Math.max(0, before - amt);
      if (ch.hp.cur === 0 && amt - before >= ch.hp.max) { effects.push('dead'); addCondition(ch, 'dead'); }
      else if (ch.hp.cur === 0) { effects.push('broken'); addCondition(ch, 'broken'); }
      return effects;
    }
    if (ch.system === 'dsa') {
      // DSA: LeP dürfen unter 0 fallen; ab 0 im Sterben (Tod nach KO Kampfrunden ohne Stabilisieren), unter −KO sofort tot.
      ch.hp.cur = before - amt;
      if (ch.hp.cur < -ch.stats.KO) { effects.push('dead'); addCondition(ch, 'dead'); }
      else if (ch.hp.cur <= 0) { effects.push('dying'); addCondition(ch, 'dying'); addCondition(ch, 'unconscious'); }
      const pain = dsaPain(ch);
      if (pain && amt > 0) effects.push('pain' + pain);
      if (pain >= 4 && ch.hp.cur > 0) { effects.push('incapacitated'); addCondition(ch, 'incapacitated'); } else removeCondition(ch, 'incapacitated');
    } else {
      if (ch.system === 'dnd' && before <= 0 && amt > 0 && !hasCondition(ch, 'dead')) {
        // Schaden bei 0 TP: ein misslungener Todesrettungswurf (kritischer Treffer: zwei); Schaden ≥ TP-Maximum tötet
        ch.hp.cur = 0; ch.death = ch.death || { s: 0, f: 0 };
        removeCondition(ch, 'stabilized');
        if (amt >= ch.hp.max) ch.death.f = 3; else ch.death.f += opts && opts.crit ? 2 : 1;
        if (ch.death.f >= 3) { effects.push('dead'); addCondition(ch, 'dead'); removeCondition(ch, 'dying'); }
        else { effects.push('death_fail'); addCondition(ch, 'dying'); addCondition(ch, 'unconscious'); }
        return effects;
      }
      const over = amt - before;
      ch.hp.cur = Math.max(0, before - amt);
      if (ch.system === 'dnd' && ch.hp.cur === 0 && before > 0) ch.death = { s: 0, f: 0 };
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
      // DSA: keine Steigerungswürfe – Abenteuerpunkte werden vergeben und frei ausgegeben; neue Sitzung = 1 Schicksalspunkt zurück
      const b = ch.fate.cur; ch.fate.cur = Math.min(ch.fate.max, ch.fate.cur + 1);
      results.push({ id: 'fate', gain: ch.fate.cur - b, from: b, to: ch.fate.cur });
      ch.marks = {};
      return { skills: results, sanGain: null };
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
      const md = res.mode === 'adv' ? (de ? ' (Vorteil ' : ' (advantage ') + res.rolls.join('/') + ')' : res.mode === 'dis' ? (de ? ' (Nachteil ' : ' (disadvantage ') + res.rolls.join('/') + ')' : '';
      return de ? `${res.npc} greift an: W20 ${res.d20}${md} → ${res.roll} gegen RK ${res.target} ⇒ ${res.hit ? (res.crit ? 'KRITISCHER TREFFER' : 'TREFFER') : 'VERFEHLT'}`
        : `${res.npc} attacks: d20 ${res.d20}${md} → ${res.roll} vs AC ${res.target} ⇒ ${res.hit ? (res.crit ? 'CRITICAL HIT' : 'HIT') : 'MISS'}`;
    }
    let s;
    if (res.system === 'dsa' && res.kind === 'defense') return dsaDefenseReport(res, lang);
    if (res.system === 'dsa') {
      const m = (res.modifier ? `, ${signed(res.modifier)}` : '') + (res.penalty ? `, ${de ? 'Zustände/Belastung' : 'conditions/encumbrance'} −${res.penalty}` : '');
      if (res.impossible) s = `${res.ref.label}: ${de ? 'unmöglich – eine Eigenschaft sinkt durch Erschwernisse auf 0' : 'impossible – an attribute drops to 0 through penalties'}`;
      else if (res.ref.attrs) s = `${res.ref.label} (FW ${res.base}, ${res.ref.attrs.join('/')} ${res.target}${m}): ${de ? 'gewürfelt' : 'rolled'} ${res.roll} → ${levelText(res.level, lang).toUpperCase()}${res.success ? ` (FP ${res.fp}, QS ${res.qs})` : ''}${res.spectacular ? (de ? ' – SPEKTAKULÄR' : ' – SPECTACULAR') : ''}`;
      else s = `${res.ref.label} (${res.base}${m}): ${de ? 'gewürfelt' : 'rolled'} ${res.roll} → ${levelText(res.level, lang).toUpperCase()}`;
      if (!res.ref.attrs && (res.ref.id === 'attack' || res.ref.id === 'ranged') && res.dice && res.dice.rolls[0] === 1) s += de ? (res.level === 'crit' ? ' – Verteidigung des Gegners halbiert, Trefferpunkte verdoppelt' : ' – Verteidigung des Gegners halbiert') : (res.level === 'crit' ? ' – enemy defense halved, damage doubled' : ' – enemy defense halved');
    } else {
      const adv = res.mode === 'adv' ? (de ? ', Vorteil' : ', advantage') : res.mode === 'dis' ? (de ? ', Nachteil' : ', disadvantage') : '';
      s = res.opposed ? `${res.ref.label} (${signed(res.base)}${adv}): W20 ${res.dice.rolls.join('/')} → ${res.total}`
        : `${res.ref.label} (${signed(res.base)} ${de ? 'gegen SG' : 'vs DC'} ${res.dc}${adv}): W20 ${res.dice.rolls.join('/')} → ${res.total} → ${levelText(res.level, lang).toUpperCase()}`;
    }
    if (res.lucky) s += de ? ' (Glückspilz: natürliche 1 neu gewürfelt)' : ' (Lucky: natural 1 rerolled)';
    if (res.reliable) s += de ? ' (Verlässliches Talent: mindestens 10)' : ' (Reliable Talent: at least 10)';
    if (res.critAt && res.level === 'crit' && res.dice && res.dice.d20 < 20) s += de ? ` (kritisch ab ${res.critAt})` : ` (critical on ${res.critAt}+)`;
    if (res.qualitySpent) s += de ? ' (Schicksalspunkt: QS +1)' : ' (fate point: QL +1)';
    if (res.rerollSpent) s += res.system === 'dsa' ? (de ? ' (Schicksalspunkt eingesetzt)' : ' (fate point spent)') : (de ? ' (Inspiration eingesetzt)' : ' (inspiration spent)');
    if (res.kind === 'defense') s = (de ? `${res.npc} greift an – Abwehr: ` : `${res.npc} attacks – defense: `) + s + (de ? ` ⇒ ${res.hit ? 'GETROFFEN' : 'abgewehrt'}` : ` ⇒ ${res.hit ? 'HIT' : 'defended'}`);
    if (res.opposed) {
      s += de ? ` | gegen ${res.npc.name} ${res.npc.skill} ${res.npc.value}: ${res.npc.roll}` : ` | vs ${res.npc.name} ${res.npc.skill} ${res.npc.value}: ${res.npc.roll}`;
      const w = { player: de ? 'Held gewinnt' : 'hero wins', npc: de ? 'NSC gewinnt' : 'NPC wins', none: de ? 'niemand gewinnt' : 'nobody wins' }[res.winner];
      s += ` ⇒ ${w}`;
    }
    return s;
  }

  function dndSummaryLines(ch, lang) {
    const de = lang !== 'en'; const out = [];
    const race = DND_RACES[ch.race]; const bg = DND_BACKGROUNDS[ch.background];
    const hd = dndHitDice(ch);
    const head = [race ? `${de ? 'Volk' : 'Race'}: ${race[de ? 'de' : 'en']} (${race.traits[de ? 'de' : 'en']})` : '', bg ? `${de ? 'Hintergrund' : 'Background'}: ${bg[de ? 'de' : 'en']} – ${bg.feature[de ? 'de' : 'en']}` : ''].filter(Boolean).join(' | ');
    if (head) out.push(head);
    out.push(`${de ? 'Bewegung' : 'Speed'} ${de ? String((ch.speed || 30) * 3 / 10).replace('.', ',') + ' m' : (ch.speed || 30) + ' ft'}, ${de ? 'Trefferwürfel' : 'hit dice'} ${hd.left}/${hd.max} (d${hd.die}), ${de ? 'Angriffe pro Angriffsaktion' : 'attacks per Attack action'}: ${dndAttacks(ch)}${isCaster(ch) && occOf(ch) && occOf(ch).cast ? `, ${de ? 'Zauber-SG' : 'spell save DC'} ${dndSpellDC(ch)}, ${de ? 'Zauberangriff' : 'spell attack'} ${signed(dndSpellAtk(ch))}` : ''}`);
    const feats = dndFeatures(ch, lang); if (feats.length) out.push(`${de ? 'Klassenmerkmale' : 'Class features'}: ` + feats.map(([n, t]) => `${n} (${t})`).join(' '));
    const res = dndResources(ch); if (res.length) out.push(`${de ? 'Begrenzte Merkmale' : 'Limited features'}: ` + res.map(r => `${r.name[de ? 'de' : 'en']} ${r.left}/${r.max}`).join(', '));
    if (ch.hp.cur === 0 && !hasCondition(ch, 'dead')) out.push(`${de ? 'Todesrettungswürfe' : 'Death saves'}: ${(ch.death || {}).s | 0} ${de ? 'Erfolge' : 'successes'}, ${(ch.death || {}).f | 0} ${de ? 'Fehlschläge' : 'failures'}${hasCondition(ch, 'stabilized') ? (de ? ' (stabil)' : ' (stable)') : ''}`);
    return out;
  }
  function fantasySummary(ch, lang) {
    if (ch.system === 'br') return brSummary(ch, lang);
    if (ch.system === 'cp') return cpSummary(ch, lang);
    const sys = system(ch.system); const de = lang !== 'en';
    const occ = occOf(ch);
    if (ch.system === 'dsa') {
      const lines = dsaSummary(ch, lang);
      const spl = spellSummary(ch, lang); if (spl) lines.push(spl);
      if (ch.conditions.length) lines.push(`${de ? 'Zustände' : 'Conditions'}: ${ch.conditions.join(', ')}`);
      if (ch.inventory.length) lines.push(`${de ? 'Ausrüstung' : 'Inventory'}: ${inventoryText(ch, lang)}`);
      return lines.join('\n');
    }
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
      if (ch.system === 'dnd') lines.push(...dndSummaryLines(ch, lang));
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
      difficulties: ['veryeasy', 'easy', 'regular', 'hard', 'veryhard', 'extreme'],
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
    if (ch.system === 'dsa' && opts.armor !== false && !opts.ignoreArmor && opts.type !== 'poison' && opts.type !== 'fall') {
      // Rüstungsschutz der getragenen Rüstung wird von den Trefferpunkten abgezogen
      const rs = dsaArmor(ch).rs;
      if (rs && opts.armor) { out2.armor = { sp: rs, absorbed: Math.min(rs, amt) }; amt = Math.max(0, amt - rs); }
    }
    if (ch.system === 'dnd' && (DND_RACES[ch.race] || {}).poison && /poison|gift/i.test(String(opts.dmgType || opts.type || opts.source || ''))) { out2.resist = true; amt = Math.floor(amt / 2); }
    if (isFantasy(ch.system)) { const effects = fantasyDamageEffects(ch, amt, before, opts); if (out2.armor) return { roll: r, amount: amt, before, effects, after: ch.hp.cur, armor: out2.armor, source: opts.source || '', hpLabel: 'LeP' }; return { roll: r, amount: amt, before, effects, after: ch.hp.cur, source: opts.source || '', hpLabel: ch.system === 'dsa' ? 'LeP' : ch.system === 'br' ? (opts.lang === 'en' ? 'Health' : 'Gesundheit') : 'HP' }; }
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
    if (ch.system === 'dnd' && ch.hp.cur > 0) { ch.death = { s: 0, f: 0 }; removeCondition(ch, 'stabilized'); }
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
      pain1: 'Schmerz I', pain2: 'Schmerz II', pain3: 'Schmerz III', pain4: 'Schmerz IV', incapacitated: 'handlungsunfähig', broken: 'gebrochen (kampfunfähig)', broken_mind: 'seelisch gebrochen', shakes: 'Zittern', acute: 'akute Episode', adapted_violence: 'an Gewalt gewöhnt', adapted_helplessness: 'an Hilflosigkeit gewöhnt', stunned: 'betäubt', permanent_injury: 'bleibende Verletzung', exhausted: 'erschöpft',
      temporary: 'geistige Umnachtung', indefinite: 'Geistesgestörtheit', permanent: 'völliger Wahnsinn (Stabilität 0)', repressed: 'verdrängt (bleibt bei klarem Verstand)',
      breaking_point: 'Breaking Point erreicht – neue Störung', major_wound: 'schwere Wunde', prone: 'geht zu Boden', bout: 'neuer Anfall von Wahnsinn', unconscious: 'bewusstlos', dying: 'im Sterben', death_fail: 'misslungener Todesrettungswurf', dead: 'tot', seriously_wounded: 'schwer verwundet (−2)', emp_down: 'Empathie sinkt', cyberpsychosis: 'Cyberpsychose', limb_lost: 'Gliedmaße verloren', mortal: 'tödlich verwundet (Todeswürfe)', stabilized: 'stabilisiert',
    },
    en: {
      pain1: 'pain I', pain2: 'pain II', pain3: 'pain III', pain4: 'pain IV', incapacitated: 'incapacitated', broken: 'broken', broken_mind: 'mentally broken', shakes: 'the shakes', acute: 'acute episode', adapted_violence: 'adapted to violence', adapted_helplessness: 'adapted to helplessness', stunned: 'stunned', permanent_injury: 'permanent injury', exhausted: 'exhausted',
      temporary: 'temporary insanity', indefinite: 'indefinite insanity', permanent: 'permanent insanity (SAN 0)', repressed: 'repressed (no episode)',
      breaking_point: 'breaking point reached – new disorder', major_wound: 'major wound', prone: 'falls prone', bout: 'new bout of madness', unconscious: 'unconscious', dying: 'dying', death_fail: 'failed death save', dead: 'dead', seriously_wounded: 'seriously wounded (−2)', emp_down: 'empathy drops', cyberpsychosis: 'cyberpsychosis', limb_lost: 'limb lost', mortal: 'mortally wounded (death saves)', stabilized: 'stabilized',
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
    let s = `${r.label || (de ? 'Schaden' : 'Damage')}${r.source ? ' (' + r.source + ')' : ''}: ${Dice.describe(r.roll)}${r.armor ? (de ? ` − ${r.hpLabel === 'LeP' ? 'RS' : 'Rüstung SP'} ${r.armor.sp} = ${r.amount}${r.armor.after < r.armor.sp ? ` (Rüstung jetzt SP ${r.armor.after})` : ''}` : ` − armor SP ${r.armor.sp} = ${r.amount}${r.armor.after < r.armor.sp ? ` (armor now SP ${r.armor.after})` : ''}`) : ''} → ${r.hpLabel || 'TP'} ${r.before} → ${r.after}`;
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
    if (sys === 'dnd') {
      if (/ausr[üu]stung|werkzeug|pack\b|kit\b|tools/i.test(n)) return { type: 'gear' };
      const w = dndWeapon(n);
      if (w && !/pfeile|bolzen|arrows|bolts|munition/i.test(n)) return { type: 'weapon', skill: w.ranged ? 'attack_ranged' : 'attack_melee', damage: w.damage };
      if (dndArmorOf(n)) return { type: 'armor' };
    }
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
    if (ch.system === 'dnd' && /^attack_(melee|ranged)$/.test(ref.id)) return { ref: Object.assign({}, ref, { value: dndAttackValue(ch, ref.id, it) + it.bonus, gearBonus: it.bonus, label }), spec, gear };
    if (ch.system === 'cp' || !it.bonus) return { ref: Object.assign({}, ref, { label, gearBonus: 0 }), spec: it.bonus ? Object.assign({}, spec, { modifier: (spec.modifier | 0) + it.bonus }) : spec, gear };
    return { ref: Object.assign({}, ref, { value: ref.value + it.bonus * gearScale(ch.system), gearBonus: it.bonus, label }), spec, gear };
  }
  /** Schaden der Waffe nach einem Treffer würfeln */
  function weaponDamage(ch, gear, ref, level, opts) {
    opts = opts || {};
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
    if (ch.system === 'dsa' && ref && ref.id === 'attack') mod += dsaDamageBonus(ch, ref.kt || (ch.combat && ch.combat.melee));
    if (ch.system === 'dsa' && level === 'crit') {
      const e = expr + (mod ? (mod > 0 ? '+' : '') + mod : '');
      const r = Dice.roll(e);
      return { expr: `2×(${e})`, total: Math.max(0, r.total) * 2, text: `2×(${Dice.describe(r)})`, crit: true };
    }
    if (ch.system === 'dnd') return dndWeaponDamage(ch, gear, ref, level, opts, expr, mod);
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
  /** D&D-Waffenschaden: Attribut nach Waffe, Kampfstil, hinterhältiger Angriff, göttlicher Schlag, kritisch = Würfel doppelt */
  function dndWeaponDamage(ch, gear, ref, level, opts, expr, mod) {
    const w = dndWeapon(gear.name) || {};
    const str = abilityMod(ch.stats.STR), dex = abilityMod(ch.stats.DEX);
    const ranged = !!(ref && ref.id === 'attack_ranged');
    mod += ranged && !(w.thrown && !w.ranged) ? dex : w.finesse ? Math.max(str, dex) : w.id ? str : Math.max(str, dex);
    if (!ranged && ch.style === 'dueling' && !w.heavy && !opts.twoHanded) mod += 2;
    const extra = [];
    const occ = occOf(ch) || {};
    const sneak = dndSneakDice(ch);
    if (sneak && (w.finesse || w.ranged) && (opts.sneak || opts.mode === 'adv')) { expr += `+${sneak}d6`; extra.push('sneak'); }
    if (occ.id === 'cleric' && ch.level >= 8) { expr += `+${ch.level >= 14 ? 2 : 1}d8`; extra.push('divine'); }
    const crit = level === 'crit';
    if (crit) expr = expr.replace(/(\d*)d(\d+)/gi, (m, n, d) => `${(parseInt(n || '1', 10)) * 2}d${d}`);
    if (mod) expr += (mod > 0 ? '+' : '') + mod;
    // Kampf mit großen Waffen: 1 und 2 auf Schadenswürfeln einmal neu würfeln
    if (!ranged && ch.style === 'great' && (w.heavy || w.versatile)) {
      let total = 0; const txt = [];
      for (const term of expr.replace(/\s+/g, '').split(/(?=[+-])/)) {
        const m = /^([+-]?)(\d*)d(\d+)$/i.exec(term); const sign = term.startsWith('-') ? -1 : 1;
        if (m) { const rs = []; for (let i = 0; i < (parseInt(m[2] || '1', 10)); i++) { let d = Dice.die(+m[3]); if (d <= 2) { const d2 = Dice.die(+m[3]); rs.push(`${d}→${d2}`); d = d2; } else rs.push(String(d)); total += sign * d; } txt.push(`${term.replace(/^\+/, '')}[${rs.join(',')}]`); }
        else { total += parseInt(term, 10) || 0; txt.push(term.replace(/^\+/, '')); }
      }
      return { expr, total: Math.max(0, total), text: txt.join('+').replace(/\+-/g, '-'), crit, extra, gwf: true };
    }
    const r = Dice.roll(expr);
    return { expr, total: Math.max(0, r.total), text: Dice.describe(r), crit, extra };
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

  // ---------------------------------------------------------------- Eigene Verteilung bei der Erschaffung (nach den Regelwerken)
  // D&D: Standardwerte bzw. Punktekauf (27 Punkte, Werte 8–15) oder gewürfelte Werte frei zuweisen
  const DND_ARRAY = [15, 14, 13, 12, 10, 8];
  const DND_BUY_COST = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };
  const sameSet = (a, b) => a.length === b.length && a.slice().sort((x, y) => x - y).join() === b.slice().sort((x, y) => x - y).join();
  function dndGenCheck(method, stats, rolls) {
    const v = SYSTEMS.dnd.stats.map(k => stats[k] | 0);
    const errs = []; let used = 0; const pool = method === 'buy' ? 27 : 0;
    if (method === 'buy') {
      if (v.some(x => !(x in DND_BUY_COST))) errs.push('buy_range');
      used = v.reduce((a, x) => a + (DND_BUY_COST[x] === undefined ? 9 : DND_BUY_COST[x]), 0);
      if (used > pool) errs.push('over');
    } else if (!sameSet(v, method === 'array' ? DND_ARRAY : (rolls || []))) errs.push('assign');
    return { errs, used, pool };
  }
  // Delta Green: gewürfelte Werte frei zuweisen oder 72 Punkte verteilen (je 3–18)
  function dgGenCheck(method, stats, rolls) {
    const v = SYSTEMS.dg.stats.map(k => stats[k] | 0);
    const errs = []; const used = v.reduce((a, x) => a + x, 0);
    if (method === 'buy') {
      if (v.some(x => x < 3 || x > 18)) errs.push('range');
      if (used > 72) errs.push('over');
    } else if (!sameSet(v, rolls || [])) errs.push('assign');
    return { errs, used, pool: method === 'buy' ? 72 : 0 };
  }
  // Blade Runner: Attribute ab C, Fertigkeiten ab D; Steigerungen nach Dienstjahren (eine Stufe je Steigerung)
  function brGenCheck(occ, years, replicant, stats, skills) {
    const y = BR_YEARS.find(x => x[0] === years) || BR_YEARS[1];
    const st = d => DIE_STEPS.indexOf(d);
    const errs = []; let up = 0, down = 0, upOther = 0;
    for (const k of SYSTEMS.br.stats) {
      const n = st(stats[k]);
      if (n < 1 || n > 4) { errs.push('attr_range'); continue; }
      if (n < 2) down++; else { up += n - 2; if (k === 'INT' || k === 'EMP') upOther += n - 2; }
    }
    if (down > 1) errs.push('attr_down');
    const aPool = y[3] + (replicant ? 1 : 0) + Math.min(1, down);
    if (up > aPool) errs.push('attr_over');
    if ((stats[occ.key] | 0) < 10) errs.push('key_attr');
    // die zusätzliche Steigerung eines Replikanten muss auf Stärke oder Geschicklichkeit gehen
    if (replicant && upOther > aPool - 1) errs.push('rep_attr');
    let sUp = 0;
    for (const [id] of BR_SKILLS) { const n = st(skills[id] || 6); if (n < 1 || n > 4) { errs.push('skill_range'); continue; } sUp += n - 1; }
    if (sUp > y[4]) errs.push('skill_over');
    if (occ.keySkills.some(id => (skills[id] || 6) < 8)) errs.push('key_skill');
    return { errs: [...new Set(errs)], attr: { used: up, pool: aPool }, skill: { used: sUp, pool: y[4] } };
  }
  // Cyberpunk 2020: Charakterpunkte (zufällig 9W10 oder cineastisch), 40 Karrierepunkte, Freizeitpunkte = REF + INT
  const CP_CINEMATIC = [['average', 50], ['minorsup', 60], ['majorsup', 70], ['minorhero', 75], ['majorhero', 80]];
  function cpGenCheck(occ, stats, skills, statPool) {
    const errs = [];
    const sv = CP_STATS.map(k => stats[k] | 0);
    if (sv.some(x => x < 2 || x > 10)) errs.push('stat_range');
    const sUsed = sv.reduce((a, x) => a + x, 0);
    if (statPool && sUsed > statPool) errs.push('stat_over');
    const car = occ.career; let cUsed = 0, pUsed = 0;
    for (const [id, , , , , role] of CP_SKILLS) {
      const v = skills[id] | 0; if (!v) continue;
      if (v < 0 || v > 10) errs.push('skill_max');
      if (car.includes(id)) cUsed += v;
      else { if (role) errs.push('foreign_special'); pUsed += v; }
    }
    const pPool = (stats.REF | 0) + (stats.INT | 0);
    if (cUsed > 40) errs.push('career_over');
    if (pUsed > pPool) errs.push('pickup_over');
    return { errs: [...new Set(errs)], stat: { used: sUsed, pool: statPool || 0 }, career: { used: cUsed, pool: 40 }, pickup: { used: pUsed, pool: pPool } };
  }
  /** Gleichmäßige Verteilung von Charakterpunkten (2–10), Rest auf die Hauptattribute der Rolle */
  function cpSpreadPoints(occ, pool) {
    const order = occ.key.concat(CP_STATS.filter(k => !occ.key.includes(k)));
    const s = {}; for (const k of CP_STATS) s[k] = 2;
    let left = Math.max(0, pool - 18);
    // erst alle auf 5, dann die Hauptattribute bis 10, Rest gleichmäßig
    for (const [ks, cap] of [[order, 5], [occ.key, 10], [order, 10]]) for (let i = 0; left > 0 && !ks.every(x => s[x] >= cap); i++) { const k = ks[i % ks.length]; if (s[k] < cap) { s[k]++; left--; } }
    return s;
  }
  // DSA (Erfahrungsgrad Erfahren): 1100 AP, Eigenschaften 8–14 und Summe ≤ 100, Fertigkeiten ≤ 10, Kampftechniken ≤ 12
  const DSA_EXP = { ap: 1100, attr: 14, sum: 100, skill: 10, kt: 12, spell: 10 };
  const DSA_SPECIES_AP = { human: 0, elf: 18, halfelf: 0, dwarf: 61 };
  function dsaRaiseCost(skt, from, to) { let c = 0; for (let v = from + 1; v <= to; v++) c += dsaCost(skt, v); return c; }
  function dsaGenCheck(ch) {
    const errs = []; const base = ch.baseStats || ch.stats;
    const bv = DSA_STATS.map(k => base[k] | 0);
    if (bv.some(x => x < 8 || x > DSA_EXP.attr)) errs.push('attr_range');
    const sum = bv.reduce((a, x) => a + x, 0);
    if (sum > DSA_EXP.sum) errs.push('attr_sum');
    const parts = { species: DSA_SPECIES_AP[ch.species] || 0, stats: bv.reduce((a, x) => a + dsaRaiseCost('E', 8, x), 0), skills: 0, kt: 0, spells: 0 };
    for (const [id, , , , attrs, skt] of DSA_SKILLS) { if (!attrs) continue; const v = ch.skills[id] | 0; if (v > DSA_EXP.skill) errs.push('skill_max'); parts.skills += dsaRaiseCost(skt, 0, v); }
    for (const [id, , , , skt] of DSA_KT) { const v = ch.kt[id] || 6; if (v > DSA_EXP.kt || v < 6) errs.push('kt_range'); parts.kt += dsaRaiseCost(skt, 6, Math.max(6, v)); }
    for (const [id, v] of Object.entries(ch.spellFw || {})) {
      const d = DSA_SPELLS.find(x => x[0] === id); if (!d) continue;
      if (v > DSA_EXP.spell) errs.push('spell_max');
      parts.spells += dsaCost(d[6], 1) + dsaRaiseCost(d[6], 0, v | 0); // Aktivierung + Steigerung
    }
    const used = Object.values(parts).reduce((a, x) => a + x, 0);
    if (used > DSA_EXP.ap) errs.push('ap_over');
    return { errs: [...new Set(errs)], used, pool: DSA_EXP.ap, sum, parts };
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
    DND_RACES, DND_BACKGROUNDS, DND_STYLES, DND_SPELLS, dndAC, dndShortRest, dndLongRest, dndDeathSave, dndUseFeature, dndResources, dndFeatures, dndSpellPrep, dndToggleSpell, dndSyncSpells, dndHitDice, dndSpellDC, dndSpellAtk, dndAttacks, dndWeapon, dndArmorOf, dndSneakDice, dndCritRange, dndSpellEffect,
    cpHumanity, cpAddIP, cpDeathSave, cpStabilize, cpMigrate, cpWound, cpWoundKey, cpWoundText, cpDamageReport, CP_RANGE, CP_LOCS, CP_LOC_TEXT, CP_DV, occOf, customOccupation,
    dgReactions,
    dsaRaise, dsaCost, dsaRegen, dsaAwardAP, dsaCast, dsaMax, dsaArmor, dsaPain, dsaStabilize, dsaMigrate, dsaAT, dsaPA, dsaFK, dsaLeit, dsaStatePenalty, spendQuality, DSA_KT, DSA_SPECIES, DSA_SPELLS, DSA_CULTURE,
    cocAgeStats, cocAgeMove, cocAutoAlloc, cocAllocCheck, occPoints, occSkillList, occFreeSlots, cocOcc, cocReactions, cocExtremeDamage, recovery, reportRecovery, SOCIAL, COC_LEGACY_OCC,
    DND_ARRAY, DND_BUY_COST, dndGenCheck, cpAutoSkills, dgGenCheck, brGenCheck, cpGenCheck, cpSpreadPoints, CP_CINEMATIC, CP_STATS, dsaGenCheck, dsaRaiseCost, dsaBaseStats, dsaSpeciesApply, dsaPrio, DSA_EXP, DSA_SPECIES_AP, DSA_STATS,
    ITEM_TYPES, normItem, migrateInventory, findItem, addItem, removeItem, updateItem, weaponFor, defenseBonus, weaponDamage, itemText, inventoryText, isCaster, spellsOf, spellName, slotState, castSpell, learnSpell, restSpells,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Rules = api;
})(typeof window !== 'undefined' ? window : globalThis);
