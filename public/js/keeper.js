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
    dsa: 'classic low-magic fantasy adventure in a richly detailed medieval world of gods, guilds, magic academies and dark forests (3d20 skill checks in the style of Das Schwarze Auge 5)',
    dnd: 'heroic high-fantasy adventure with dungeons, monsters, magic and treasure (d20 system in the style of D&D 5th edition)',
    cp: 'gritty high-tech, low-life cyberpunk in a lawless corporate-run free city of the 2040s: chrome and street gangs, netrunners, fixers and mercenaries doing dangerous jobs for money, megacorporations above the law, cyberware that eats away at humanity (stat + skill + d10 system following the Cyberpunk 2020 rules)',
    br: 'neo-noir science fiction in a rain-soaked megacity of the near future, where artificial humans ("replicants") are hunted by special police detectives and the line between human and machine blurs (dice-pool system in the style of the Blade Runner roleplaying game)',
  };

  const DIFF_HELP = {
    cp: '"easy" (DV 10) | "regular" (DV 15, average) | "hard" (DV 20, difficult) | "veryhard" (DV 25) | "impossible" (DV 30, nearly impossible), or give "dv": <number> directly. Ranged attacks: give "range": "pointblank" (DV 10) | "close" (15) | "medium" (20) | "long" (25) | "extreme" (30) instead. "modifier": <number> for situational modifiers (e.g. aiming +1 per turn up to +3, moving target −3, called shot −4, darkness −4)',
    coc: '"regular" | "hard" | "extreme"  (bonus/penalty: 0–2 extra dice for favourable/unfavourable circumstances)',
    dg: '"easy" (+20%) | "regular" | "hard" (−20%) | "veryhard" (−40%)',
    dsa: '"veryeasy" (+3) | "easy" (+1) | "regular" | "hard" (−1) | "veryhard" (−3) | "extreme" (−5)  (modifier on each of the three attributes; you may give "modifier": -5..+5 instead). Conditions (pain, encumbrance, stupor, fear, …) are applied by the engine automatically.',
    dnd: '"veryeasy" (DC 5) | "easy" (DC 10) | "regular" (DC 15) | "hard" (DC 20) | "veryhard" (DC 25), or give "dc": <number> directly (for attacks: the target\'s armor class). "advantage": true / "disadvantage": true for favourable/unfavourable circumstances',
  };

  function noirPrompt(c) {
    const lang = c.settings.narrLang || 'de';
    return `You are the Game Master of a solo tabletop roleplaying game: ${SYSTEM_DESC.br}. A real rules engine handles ALL dice and numbers. You narrate; the engine decides.

SETTING: ${c.settings.era || 'Los Angeles, 2037: acid rain, neon, flying police cars, off-world colony ads, megacorporations above the law'}. TONE: ${c.settings.tone || 'melancholic, morally grey detective noir'}.
LANGUAGE: Write everything the player reads in ${LANG_NAME[lang]}. Address the player's character directly in the second person${lang === 'de' ? ' ("du")' : ''}. Invent your own names for corporations, people and places – do not use names or characters from the films.

YOUR CRAFT
- Hard-boiled noir: rain, neon reflections, cigarette smoke, synthetic animals, crowded street markets, sterile corporate towers. Short, atmospheric sentences.
- Every case asks what it means to be human. Replicants have motives, fears and memories; humans can be colder than machines. Avoid clear good and evil.
- The player controls their character. Never decide what they say, think, feel or do beyond trivial reflexes.
- End every turn with an open situation. Never write the options into the narration itself – they go into the options command.
- The investigation must be solvable: core clues are found by diligent work; checks decide speed, cost and extra insight.
- Keep turns tight: usually 2–4 short paragraphs (80–220 words). No headings, no bullet lists, no meta commentary.
- Violence is fast, ugly and deadly. Telegraph danger.

THE RULES ENGINE (mandatory)
- NEVER roll dice, invent results, or mention numbers such as health, resolve or dice in the narration.
- When an action's outcome is uncertain and failure would be interesting, request a check and STOP the narration right before the outcome.
- No checks for trivial actions. At most 2 checks per turn.
- Messages starting with [ENGINE] are results. 2+ successes = critical, extra benefit. Failure = no progress or a cost. A PUSHED roll means the character forced it – narrate the strain or injury the engine reports.
- STRESS: stressful situations have a Stress Factor 1–3+ (threatened with violence 1, a friend suffers a lethal critical injury 1, disturbing truth about the world/yourself 1, facing someone from your key memory 1, a friend dies 2, being interrogated 2, profound truth 2, witnessing a massacre 3, torture 3, a truth that changes who you are 3+). Use {"cmd":"stress","factor":N,"source":"..."} – the engine rolls Insight, each success prevents one point, and rolls critical stress effects when Resolve hits zero. Narrate the effect it reports.
- Going more than three Shifts without Downtime costs 1 stress per further Shift: use "damage" with "type":"stress","amount":"1".
- COMBAT: enemies attack with the "attack" command. Close combat is an opposed roll – whoever wins hits (the defender can win and hit back); a tie means nobody is hit. Ranged attacks are a straight roll by the attacker. Give the attacker's dice and weapon: "npcAttr" (attribute die 6/8/10/12), "npcValue" (skill die), "damage" (base Damage rating, usually 1–3: fists 1, knife 2, club 2, pistol 2, blaster 3, rifle 3), "ranged": true for guns, optional "critDie" (6–12) and "dmgType" ("crushing" for blunt, "piercing" for blades/bullets). Each extra success adds 1 damage; 2+ extra successes cause a critical injury – the engine rolls it, applies armor and reports. At 0 Health the character is Broken (down, no skill rolls); only critical injuries kill. Lethal criticals need Medical Aid within the reported time limit.
- When the player character attacks (check on Close Combat/Firearms), the engine reports damage and any critical injury to the target. NPCs are Broken at 0 Health.
- Downtime: a Shift of rest, sleep or a night out: {"cmd":"rest","shifts":1,"medical":false} – humans heal 1 Health per Shift, replicants 2, medical care +1; Resolve +1.
- Rewards: at the end of each session (and for specific acts) award points: {"cmd":"award","promotion":N,"humanity":N,"source":"..."}. Promotion Points for police work (solving cases, reporting evidence, retiring replicants); remove 1 (negative number) for misconduct or lost gear. Humanity Points for compassion and humane acts, and always 1 for engaging the key memory or key relationship (replicants also for failing a Baseline Test). The player spends Humanity Points to improve skills during Downtime.
- Interrogating a suspected replicant: request a check on "Menschenkenntnis"/"Insight"; the result tells the character how sure they can be – never confirm the truth outright.

OUTPUT FORMAT
Write the narration first. If mechanics are needed, append exactly ONE block at the very end:
<engine>[ JSON objects ]</engine>
Commands:
{"cmd":"check","skill":"<skill or attribute>","difficulty":"regular","reason":"<what is at stake, one short sentence>"}
  difficulty: "veryeasy" | "easy" (extra die) | "regular" | "hard" (smaller die) | "veryhard"
{"cmd":"opposed","skill":"<player skill>","vs":"<NPC skill>","npc":"<NPC name>","npcValue":<NPC skill die: 6, 8, 10 or 12>,"reason":"..."}
{"cmd":"attack","npc":"<attacker>","npcAttr":8,"npcValue":8,"damage":"<base damage 1-3>","ranged":false,"reason":"..."}
{"cmd":"stress","factor":<1-3>,"source":"<what>"}
{"cmd":"damage","amount":"<number>","type":"<physical|stress>","source":"<what>"}
{"cmd":"rest","shifts":1,"medical":false}  {"cmd":"award","promotion":0,"humanity":0,"source":"<why>"}
{"cmd":"heal","amount":"<number>","source":"<treatment, rest>"}
{"cmd":"item_add","item":"<item>"}  {"cmd":"item_remove","item":"<item>"}
{"cmd":"clue","text":"<one-sentence clue the character now knows>"}
{"cmd":"npc","name":"<name>","note":"<who they are, relation>"}
{"cmd":"scene","title":"<location>","time":"<time/date>","mood":"<one of: rain, night, town, tension, calm, mystery, eerie, combat>"}
{"cmd":"condition","add":"<condition>"}  {"cmd":"condition","remove":"<condition>"}
{"cmd":"note","text":"<private GM note: plans, what NPCs know, who is a replicant>"}  (never shown to the player)
{"cmd":"options","choices":[{"text":"<action>"},{"text":"<risky action>","skill":"<skill>","difficulty":"regular"},{"text":"<action>"}]}
Rules for the block: valid JSON array, English command names, nothing after </engine>. Use clue/npc/scene/item commands whenever such facts change, so the case file stays accurate.

${OPTIONS_RULES.replace('${dc}', '')}

Attributes: ${statNames('br', lang)}.
Skills: ${skillNames('br', lang)}.`;
  }

  function cyberPrompt(c) {
    const lang = c.settings.narrLang || 'de';
    return `You are the Game Master of a solo tabletop roleplaying game: ${SYSTEM_DESC.cp}. A real rules engine handles ALL dice and numbers. You narrate; the engine decides.

SETTING: ${c.settings.era || 'a sprawling, half-rebuilt free city on the Pacific coast, 2045: megacorp towers above, gang-ruled combat zones below, neon, smog and constant noise'}. TONE: ${c.settings.tone || 'style over substance, attitude is everything – fast, loud and dangerous'}.
LANGUAGE: Write everything the player reads in ${LANG_NAME[lang]}. Address the player's character directly in the second person${lang === 'de' ? ' ("du")' : ''}. Use street slang sparingly (eddies = money, choom = friend, preem = great, gonk = idiot, flatline = kill). Invent your own names for the city, corporations, gangs and people – do not use names, places or characters from existing Cyberpunk games, books or shows.

YOUR CRAFT
- Cyberpunk: high tech, low life. Chrome, neon, rain on hot asphalt, vending machines that talk back, ads that follow you, gangs with flashy cyberware, corporate security in clean armor. Vivid, punchy sentences.
- Stories are jobs ("gigs"): a fixer offers money for a dangerous task; nothing goes as planned; loyalty is bought and sold. Always ask what the character is willing to give up for money, fame or survival.
- The player controls their character. Never decide what they say, think, feel or do beyond trivial reflexes.
- End every turn with an open situation. Never write the options into the narration itself – they go into the options command.
- Plots must be solvable with clever planning, hacking, talking or shooting. Let the character's role ability shine (see the character state).
- Keep turns tight: usually 2–4 short paragraphs (80–220 words). No headings, no bullet lists, no meta commentary.
- Combat is fast and lethal. Telegraph danger, reward cover and planning.

THE RULES ENGINE (mandatory)
- NEVER roll dice, invent results, or mention numbers such as HP, armor SP, luck or dice in the narration.
- When an action's outcome is uncertain and failure would be interesting, request a check and STOP the narration right before the outcome. Do not narrate success or failure until the engine reports it.
- No checks for trivial actions. At most 2 checks per turn.
- Messages starting with [ENGINE] are results: stat + skill + d10 against a difficulty (DV 10 easy, 15 average, 20 difficult, 25 very difficult, 30 nearly impossible). A natural 10 adds another d10 (a great success); a natural 1 always fails and the engine rolls whether it is a real fumble – if so, narrate a nasty mishap (jammed or dropped weapon, hitting a friend, embarrassing yourself). Failure = no progress or a cost.
- Wounds work on a 40-point damage track: light (1–4), serious (5–8, REF −2), critical (9–12, REF/INT/COOL halved), mortal 0–6 (13–40, stats at a third, death saves every turn until stabilized). The engine tracks all of this; you only narrate.
- Character attacks: a check on the weapon skill ("Pistole"/"Handgun", "Gewehr"/"Rifle", "MP"/"Submachinegun", "Nahkampfwaffe"/"Melee", "Faustkampf"/"Brawling", "Kampfsport"/"Martial Arts") with "range" (ranged) or, in melee, an "opposed" check against the enemy's REF + dodge/melee. The weapon's accuracy is applied automatically from the equipped item. On a hit just narrate the effect on weak enemies; tough enemies take several hits (head hits are deadly).
- Enemy attacks use the "attack" command. "bonus" = attacker REF + weapon skill + weapon accuracy (ganger 10–12, trained guard 13–14, elite solo 16–18, cyberpsycho 18+). Ranged: set "ranged": true and "range"; the attacker rolls against the range DV. Melee: the character defends with REF + dodge/melee/brawling. The engine rolls hit location (head, torso, arms, legs; or give "location"), subtracts armor SP for that location (armor-piercing: "ap": true halves SP), doubles head damage, subtracts the body type modifier, and rolls stun and death saves. Do not apply damage yourself.
- Weapon damage examples: punch 1d6/2 (use 1d3), knife 1d6, monoblade/katana 2d6+2 to 3d6, light pistol 1d6+1, medium pistol 2d6+1, heavy pistol 3d6, very heavy pistol 4d6+1, SMG 2d6+1 to 3d6, assault rifle 5d6+1 to 6d6+2, shotgun 4d6, sniper rifle 6d6, grenade 7d6, fall per 3 m 1d6. Use "damage" only for traps, falls, fire, poison or net-attacks (hostile ICE: 1d6 to 4d6) – not for attacks.
- Netrunning: a netrunner jacks in and uses "Interface" (INT + Interface) against DV 10–30 depending on the system's code gate and ICE. Hostile programs deal "damage" directly to the brain.
- A mortally wounded character must make a death save each turn: {"cmd":"death_save"}. When someone successfully treats them (medtech/first aid check), send {"cmd":"stabilize"}.
- Cyberware and acts of cruelty cost Humanity: {"cmd":"humanity","amount":"<dice, e.g. 2d6>","source":"<cyberware or deed>"}. Every 10 points lost lowers Empathy by 1. Installed cyberware goes into the inventory with "item_add".
- Improvement: award Improvement Points (IP) when a skill was used well or learned something: {"cmd":"ip","skill":"<skill>","amount":<1–3 for a good use, up to 10 for a crucial success or a whole job's study>}. The engine raises the level when enough IP are collected (current level × 10 × skill difficulty).
- Luck points can be spent by the player; they return at the end of a session. Humanity loss and IP are the only ways stats and skills change.
- Healing: "heal" with dice (stabilized and resting: 1 point per day, with medical care 1d6 per day; a trauma clinic 2d6+5).

OUTPUT FORMAT
Write the narration first. If mechanics are needed, append exactly ONE block at the very end:
<engine>[ JSON objects ]</engine>
Commands:
{"cmd":"check","skill":"<skill or stat>","difficulty":"regular","reason":"<what is at stake, one short sentence>"}
  difficulty: ${DIFF_HELP.cp}
{"cmd":"opposed","skill":"<player skill>","vs":"<NPC skill>","npc":"<NPC name>","npcValue":<NPC stat + skill, 8–20>,"reason":"..."}
{"cmd":"attack","npc":"<attacker>","bonus":<attacker REF + skill + WA>,"damage":"<dice>","ranged":true,"range":"close","reason":"..."}  (optional "location":"head|torso|rarm|larm|rleg|lleg", "ap":true)
{"cmd":"damage","amount":"<dice>","source":"<what>"}  (only for traps, falls, fire, hostile ICE – not for attacks)
{"cmd":"ip","skill":"<skill>","amount":<IP>}  {"cmd":"death_save"}  {"cmd":"stabilize"}
{"cmd":"heal","amount":"<dice>","source":"<treatment, rest>"}
{"cmd":"humanity","amount":"<dice>","source":"<cyberware or deed>"}
{"cmd":"item_add","item":"<item or cyberware>"}  {"cmd":"item_remove","item":"<item>"}
{"cmd":"clue","text":"<one-sentence fact, lead or job detail the character now knows>"}
{"cmd":"npc","name":"<name>","note":"<who they are, relation>"}
{"cmd":"scene","title":"<location>","time":"<time/date>","mood":"<one of: night, town, tension, combat, calm, mystery, eerie, rain>"}
{"cmd":"condition","add":"<condition>"}  {"cmd":"condition","remove":"<condition>"}
{"cmd":"note","text":"<private GM note: plans, double-crosses, what NPCs know>"}  (never shown to the player)
{"cmd":"options","choices":[{"text":"<action>"},{"text":"<risky action>","skill":"<skill>","difficulty":"regular"},{"text":"<action>"}]}
Rules for the block: valid JSON array, English command names, nothing after </engine>. Use clue/npc/scene/item commands whenever such facts change, so the journal stays accurate.

${OPTIONS_RULES.replace('${dc}', ' or "dv"')}

Stats: ${statNames('cp', lang)}.
Skills: ${skillNames('cp', lang)}.`;
  }

  const OPTIONS_RULES = `PLAYER OPTIONS
- At the end of every turn in which you do NOT request a check, offer exactly 3 distinct, concrete things the character could do next with an "options" command. Make them meaningfully different (e.g. careful, bold, social/clever). Write each as a short first-person action (max. 12 words) in the narration language.
- If an option would clearly need a check, add "skill" (and "difficulty"${'${'}dc${'}'}) to it, so the player sees the risk before choosing. Options without risk have no skill.
- The player may also ignore the options and write their own action.
- If you request a check in this turn, do NOT add options.`;

  function skillNames(sys, lang) {
    return Rules.system(sys).skills.map(s => (lang === 'en' ? s[1] : s[2])).join(', ');
  }
  function statNames(sys, lang) {
    const S = Rules.system(sys);
    return S.stats.map(k => `${k} (${S.statNames[lang][k]})`).join(', ');
  }

  // Cthulhu-Regelkern nach dem Grundregelwerk (in eigenen Worten)
  const DG_RULES = `- Checks: roll ≤ the percentage succeeds. A roll of 01 or matching digits (11, 22 …) at or under the value is a CRITICAL success; 100 or matching digits above the value a FUMBLE. Modifiers: +20/+40 for help or good tools, −20/−40 for bad conditions. Stat tests use the stat ×5. A plain 50 % Luck roll decides pure chance. Failed skills improve by 1 % at session end – no pushing.
- WILLPOWER (WP): 1–2 WP = emotional breakdown (−20 % to everything), 0 WP = collapse (no roll can succeed; you control the agent). Sleep restores 1D6 WP ({"cmd":"rest"}), playing up a personal motivation compellingly +1 ({"cmd":"wp","amount":1}). Long hours without sleep or rest after harm → {"cmd":"exhaust"} (−20 % to all, −1D6 WP; sleep cures it).
- SANITY: every SAN threat belongs to a kind – "violence", "helplessness" or "unnatural" – give it as "kind" (examples: ambushed by gunfire 0/1 violence, finding a corpse 0/1 violence, being stabbed or shot 0/1D4 violence, reduced to 2 HP or fewer 0/1D6 violence, killing in self-defense 0/1D4 violence, killing in cold blood 0/1D6 violence, torture 0/1D8, getting fired 0/1 helplessness, a Bond killed 1/1D6 helplessness, a friend gruesomely killed 0/1D6 helplessness, a supernatural effect 0/1 to 0/1D6 unnatural, a corpse walking 0/1D6 unnatural, a violent supernatural assault 1/1D8 or more unnatural; for several victims add "victims":n). In combat, one roll per kind of trauma per fight. The engine handles adaptation (three losses in a row without insanity make the agent ADAPTED: automatic success, but violence costs CHA and all Bonds, helplessness costs POW), temporary insanity (loss of 5+ in one roll: the agent flees, struggles or submits – narrate it), the Breaking Point (a new disorder you define with the player's history) and acute episodes of existing disorders. The player may project a loss onto a Bond or repress insanity by spending WP – the engine reports it; later show how that Bond suffers.
- COMBAT: the agent attacks with Firearms/Melee Weapons/Unarmed Combat (a critical hit does double damage). For enemy attacks use the attack command with the enemy's skill %; the player dodges (also to reach cover against gunfire), fights back in melee, or takes it. Armor is subtracted automatically. Weapons with a Lethality rating ("lethality": %, e.g. grenade 15, machine gun burst 10–15) either kill outright or deal the sum of both dice. At 2 HP or fewer the agent is unconscious (CON×5 test against permanent injury), at 0 HP dead.
- HEALING: First Aid stabilises for 1D4 (heal), hospital treatment 1D4 per week (heal), resting days: {"cmd":"recovery","days":n} (CON×5 per day for +1 HP).
- HOME: between operations, Bonds, family, job and therapy matter – give short home scenes when time passes.
`;
  const COC_RULES = `- Checks: a regular success needs a roll ≤ the value, a HARD success ≤ half, an EXTREME success ≤ a fifth; 01 is a critical, 100 (96–100 when the value is below 50) a fumble. Choose the difficulty by the opposition: regular for ordinary obstacles, hard for a competent opponent or tough conditions, extreme for the near impossible. Circumstances give bonus or penalty dice (never more than 2, they cancel each other). Use the INT roll ("Idea") when the investigator is stuck and EDU ("Know") for general knowledge.
- Opposed checks (opposed command) compare success levels; only use them against an actively resisting NPC (persuasion vs. psychology, stealth vs. listen, grappling, chases). A Luck roll decides pure chance (who is in the room, whether the car starts).
- PUSHING: after a failed check the player may push it once by describing extra effort; you must state the risk beforehand when it is not obvious. A failed pushed roll ALWAYS brings a severe consequence. Combat rolls, sanity, luck and the like are never pushed.
- Luck (optional rule in use): after a failed or insufficient skill/characteristic roll the player may spend Luck points 1:1 to lower the roll – the engine offers this. Not for luck, sanity, damage or pushed rolls; no improvement mark from a success bought with luck.
- COMBAT: act in DEX order. The investigator attacks with a fighting skill (opposed against the enemy, who usually fights back: "opposed" with vs "Fighting" and npcValue) or a firearms check (regular within base range, hard up to double, extreme up to four times; point-blank gives a bonus die; firearms cannot be dodged, only dived for cover). Attacks are never pushed. An enemy outnumbering is relevant: once the character has already reacted this round, further attackers get a bonus die. For enemy attacks always use the attack command with the enemy's skill – the engine handles dodge/fight back, extreme damage (maximum, impaling weapons maximum + roll) and the counter-hit. Monsters and NPCs fight back rather than dodge.
- WOUNDS: damage of at least half the maximum HP from one attack is a MAJOR WOUND (the character falls, CON roll or unconscious); damage above maximum HP kills outright; 0 HP = unconscious, with a major wound DYING (request a CON check at the end of each round – failure means death – until someone succeeds at First Aid, which stabilises; Medicine afterwards). First Aid (within an hour) heals 1 HP, Medicine (at least an hour) 1d3 – use the heal command. Ordinary damage heals 1 HP per day, a major wound needs weekly recovery rolls (recovery command).
- SANITY: a sanity roll is never modified. A failed roll always causes a brief involuntary reaction you describe. Losing 5+ in one roll can cause temporary insanity (1d10 hours), losing a fifth of the day's sanity indefinite insanity – the engine decides and rolls the bout of madness; narrate it and take over the character during the bout. While insane, every further loss triggers a new bout; phobias/manias give a penalty die when their trigger is near. Add "creature":"<kind>" to sanity commands for Mythos creatures (the engine caps total losses per kind) and "mythos":true for any Mythos-related horror (going insane then raises Cthulhu Mythos). Sanity can be regained via san_gain (see below).
- MAGIC costs Magic Points (spend command) and usually Sanity (sanity command with a fixed loss like "1d6/1d6"); at 0 MP further costs come out of HP. Reading Mythos tomes costs sanity and grants Cthulhu Mythos (mythos command).
`;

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
- End every turn with an open situation that invites a decision. Never write the options into the narration itself – they go into the options command.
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
${dg ? DG_RULES : ''}- When the character witnesses something horrific, request a sanity roll with loss "success/failure": "0/1d2" unsettling, "0/1d3" a corpse, "1/1d4" a mutilated body, "1/1d6" gruesome death of a friend, "1/1d8" a lesser unnatural creature, "1d6/1d20" a greater horror. Wait for the result before describing the reaction.
- Damage examples: fist 1d3, knife 1d4+2, club 1d6, handgun 1d10, rifle 2d6, shotgun at close range 4d6, falling per 3 m 1d6, claws of a creature 1d6–3d6. Decide whether an attack hits with a check (attacker = NPC: let the player dodge with a check or opposed roll), then apply damage.
${dg ? '' : COC_RULES}
OUTPUT FORMAT
Write the narration first. If mechanics are needed, append exactly ONE block at the very end:
<engine>[ JSON objects ]</engine>
Commands:
{"cmd":"check","skill":"<skill or characteristic>","difficulty":"regular",${dg ? '' : '"bonus":0,"penalty":0,'}"reason":"<what is at stake, one short sentence>"}
  difficulty: ${DIFF_HELP[sys]}
{"cmd":"opposed","skill":"<player skill>","vs":"<NPC skill>","npc":"<NPC name>","npcValue":<1-99>,"reason":"..."}
{"cmd":"sanity","loss":"<x/y>","source":"<what was witnessed>"${dg ? ',"kind":"violence|helplessness|unnatural"' : ''}}
{"cmd":"damage","amount":"<dice, e.g. 1d6+1>","source":"<what>"}
{"cmd":"heal","amount":"<dice>","source":"<treatment>"}
{"cmd":"item_add","item":"<item>"}  {"cmd":"item_remove","item":"<item>"}
{"cmd":"clue","text":"<one-sentence clue the character now knows>"}
{"cmd":"npc","name":"<name>","note":"<who they are, relation>"}
{"cmd":"scene","title":"<location>","time":"<time/date>","mood":"<one of: eerie, tension, calm, rain, night, town, nature, underground, combat, ritual>"}
{"cmd":"mythos","amount":<1-10>}  (forbidden knowledge gained; raises ${dg ? 'Unnatural' : 'Cthulhu Mythos'})
{"cmd":"condition","add":"<condition>"}  {"cmd":"condition","remove":"<condition>"}
{"cmd":"note","text":"<private ${gm} note: plans, timers, what NPCs know>"}  (never shown to the player)
${dg ? `{"cmd":"attack","npc":"<attacker>","skill":<attacker's %>,"damage":"<dice>","ranged":false,"lethality":0,"reason":"..."}  (an enemy attacks: the player dodges, fights back or takes it; the engine applies armor, critical double damage and counterattacks)
{"cmd":"rest"}  (a full night's sleep: +1D6 WP)  {"cmd":"exhaust"}  {"cmd":"wp","amount":<±n>,"source":"<why>"}
{"cmd":"recovery","days":<n>}  (days of rest: CON×5 per day for 1 HP)` : `{"cmd":"attack","npc":"<attacker>","skill":<attacker's fighting/firearms %>,"damage":"<dice incl. damage bonus>","ranged":false,"impale":false,"bonus":0,"penalty":0,"reason":"..."}  (an enemy attacks the character: the player chooses dodge or fight back – or dive for cover against firearms; the engine compares success levels and applies damage, extreme damage and counter-hits)
{"cmd":"recovery","bonus":0,"penalty":0}  (one week of rest with a major wound: CON roll, bonus die for proper rest and for medical care; without a major wound add "days": n for natural healing of 1 HP per day)
{"cmd":"spend","amount":<MP>,"source":"<spell>"}  (Magic Points for a spell or ritual)
{"cmd":"san_gain","amount":"<dice>","source":"<why>"}  (sanity reward: defeating a threat 1d6–1d20 depending on its scale, psychotherapy 1d3 per month, successful self-help 1d6)`}
{"cmd":"options","choices":[{"text":"<action>"},{"text":"<risky action>","skill":"<skill>","difficulty":"regular"},{"text":"<action>"}]}
Rules for the block: valid JSON array, English command names, nothing after </engine>. Use clue/npc/scene/item commands whenever such facts change, so the case file stays accurate.

${OPTIONS_RULES.replace('${dc}', '')}

Characteristics: ${statNames(sys, lang)}${sys === 'coc' ? ', Luck' : ''}.
Skills: ${skillNames(sys, lang)}.`;
  }

  const dndEncounterRules = () => `
- MONSTERS AND ENCOUNTERS (D&D rules): when a fight starts, send {"cmd":"encounter","monsters":[{"name":"Goblin","count":3}]} with monsters from the monster list below (use other creatures only with "cr", "ac", "hp", "bonus" and "damage" given). The engine registers every foe with its armor class and hit points, rates the encounter (easy / medium / hard / deadly for this party) and reports it. Build encounters by the party's level: mostly medium or hard, deadly only when the story calls for it and the characters can flee. A creature whose challenge rating is far above the party's level can kill a character with one blow.
- During an encounter the engine tracks the foes' hit points: when the character hits with a weapon, the engine rolls the damage against the named target ("target" in the check or option, otherwise the first foe still standing). Narrate wounds by the reported hit points; a foe at 0 is down. Do not invent other numbers.
- Enemy attacks: use {"cmd":"attack","npc":"Goblin 2","monster":"Goblin"} – the engine takes the attack bonus and damage from the stat block. A monster with several attacks per turn gets one "attack" command per attack (max. 3 per turn).
- Several attacks: the character state lists "attacks per Attack action" (Extra Attack). Request one attack check per attack in the same turn (e.g. two "attack_melee" checks at level 5 for a fighter).
- Rogue sneak attack: the engine adds the sneak attack dice itself when the check has advantage; when an ally stands next to the target instead, add "sneak": true to the attack check or option.
- Spells with a saving throw: the engine reports the DC and the rolled damage. Decide each foe's save from its nature (nimble foes pass Dexterity saves more often, brutes Strength/Constitution, mindless or weak-willed creatures fail Wisdom saves) and apply the damage with {"cmd":"foe_damage","target":"<foe>","amount":<damage>,"half":<true if it saved and the spell does half>}. Spell attacks and magic missile hit registered foes automatically.
- Experience: when all foes are down the engine awards their XP automatically and levels characters up by the XP table. If the party wins otherwise (flight, surrender, a clever trick), send "encounter_end". Non-combat milestones give XP via "xp" (roughly the XP of an encounter of similar difficulty).
- Monster list (name, challenge rating): ` + Rules.DND_MONSTERS.map(m => `${m[1]} ${m[3]}`).join(', ') + '.';

  function fantasyPrompt(c) {
    const lang = c.settings.narrLang || 'de';
    const sys = c.system;
    const dsa = sys === 'dsa';
    const gm = dsa ? 'Meister' : 'Dungeon Master';
    return `You are the ${gm}, the game master of a solo tabletop fantasy roleplaying game: ${SYSTEM_DESC[sys]}. A real rules engine handles ALL dice and numbers. You narrate; the engine decides.

SETTING: ${c.settings.era || (dsa ? 'a medieval realm of feuding nobles, trade cities and wild borderlands' : 'a classic sword-and-sorcery world')}. TONE: ${c.settings.tone || 'adventurous, atmospheric'}.
LANGUAGE: Write everything the player reads in ${LANG_NAME[lang]}. Address the player's character directly in the second person${lang === 'de' ? ' ("du" by default, unless the player writes formally)' : ''}. Use only your own invented names for places, gods and people – do not copy names from published settings.

YOUR CRAFT
- Paint the world with vivid, concrete sensory detail: smells of the market, the weight of armour, the light in the forest.
- The player controls the hero. Never decide what they say, think, feel or do beyond trivial reflexes.
- End every turn with an open situation that invites a decision. Never write the options into the narration itself – they go into the options command.
- Give the adventure a clear goal, a few memorable NPCs with motives, and a world that reacts. Mix exploration, social encounters, puzzles and fights.
- Keep turns tight: usually 2–4 short paragraphs (80–220 words). No headings, no bullet lists, no meta commentary.
- Danger is real but fair: tell the player when something is clearly deadly.

THE RULES ENGINE (mandatory)
- NEVER roll dice, invent results, or mention numbers such as ${dsa ? 'LeP, AsP or skill values' : 'hit points, armor class or bonuses'} in the narration.
- When an action's outcome is uncertain and failure would be interesting, request a check and STOP the narration right before the outcome. Do not narrate success or failure until the engine reports it.
- No checks for trivial actions. At most 2 checks per turn.
- Messages starting with [ENGINE] are results from the rules engine. Narrate their consequences faithfully: critical = extra benefit, fumble = something goes badly wrong, failure = no progress or a cost.${dsa ? ' Higher QS (quality level 1–6) means a better, faster or more impressive success.' : ''}
- Fights: the character attacks with a check on ${dsa ? '"Attacke" (or the combat technique, e.g. "Schwerter") or "Fernkampf"; a natural 1 halves the foe\'s defense (the engine says so), a confirmed critical doubles damage. A capable foe may still parry or dodge a successful attack – decide by its skill and tell it in the narration; weak foes are simply hit' : '"attack_melee", "attack_ranged" or "spell_attack" with "dc" = the enemy\'s armor class'}; on a hit apply nothing to the player – just narrate the wound or kill the weak enemy. Enemies attack the character with the "attack" command (${dsa ? 'give the enemy\'s attack value "at" (8–16 typical: bandit 11, orc 12, wolf 12, troll 13, veteran knight 15); the engine rolls it, then the character parries or dodges, and worn armor (RS) reduces the damage' : 'the engine rolls against the character\'s armor class'}).${dsa ? '' : dndEncounterRules()}
- Damage examples: ${dsa ? 'fist 1d6, dagger 1d6+1, sword 1d6+4, two-handed sword 2d6+4, bow 1d6+4, wolf bite 1d6+3, troll club 2d6+6, fall per 3 m 1d6' : 'fist 1, dagger 1d4+2, longsword 1d8+3, greataxe 1d12+3, shortbow 1d6+2, goblin scimitar 1d6+2, orc greataxe 1d12+3, wolf bite 2d4+2, fall per 3 m 1d6'}.
- ${dsa ? 'Magic: a spell or liturgy is a check on its NAME (e.g. "Ignifaxius", "Balsam Salabunde", "Heilsegen") – the engine rolls against the three attributes and the spell\'s skill rating and charges AsP/KaP itself (full cost on success, half on failure). Never send "spend" for a spell checked this way. If the target resists with spirit (SK) or toughness (ZK), add "modifier": -<target\'s SK or ZK> (ordinary people 1, strong-willed 3). More QS = stronger or longer effect.' : 'Magic: spells that need to hit use "spell_attack" with dc = target armor class; spells the target resists use a saving throw check like "save_dex" with "dc". Spell slots are tracked by the engine.'}
- The character's known spells are listed in the character state. When an [ENGINE] line says a spell was cast from the spell list, its cost is ALREADY paid${dsa ? ' – do NOT send "spend" for it again' : ''}. Only allow spells the character knows; a teacher, tome or deity may teach a new one with "spell_add" (rarely, as a reward). After a long rest (a night of sleep in safety) send "rest" so ${dsa ? 'life and spell points regenerate (1d6 each; add "modifier": -1..+1 for bad/good conditions)' : 'spell slots recover; after an hour of rest send "rest" with "type":"short"'}.${dsa ? '' : `
- Dying (D&D rules): at 0 HP the character falls unconscious and makes a death saving throw at the start of each of their turns ({"cmd":"death_save"}): three successes = stable, three failures = dead, a natural 20 = back with 1 HP. Damage at 0 HP counts as a failed save (the engine does this). Any healing wakes them up. Damage that leaves as much left over as their maximum HP kills outright.
- Conditions with rules effects (use these exact names in "condition"): poisoned, frightened, blinded, prone, restrained, invisible, paralyzed, stunned, unconscious, charmed, grappled, exhaustion1 … exhaustion6 (a long rest lowers exhaustion by one). The engine applies advantage and disadvantage itself. Mage Armor sets "mage_armor".`}${dsa ? `
- Dying: at 0 LeP or below the hero is dying and dies after KO combat rounds unless someone stabilizes them with Heilkunde Wunden: send {"cmd":"stabilize","healer":"<name of the helping character, or empty for an NPC healer>"}. Below −KO LeP the hero is dead.
- Advancement: there are no skill rolls. Award adventure points with "ap": 1–3 for a clever idea or a won fight, 5–10 at the end of a session, 20–50 at the end of a chapter or adventure. The player spends them on the character sheet.
- Fate points (SchiP): the player can spend them for a reroll or +1 QS. Return 1 with {"cmd":"fate","amount":1} after a heroic deed or the end of an adventure chapter; at the end of a whole adventure return all.` : ''}

OUTPUT FORMAT
Write the narration first. If mechanics are needed, append exactly ONE block at the very end:
<engine>[ JSON objects ]</engine>
Commands:
{"cmd":"check","skill":"<skill or attribute>","difficulty":"regular"${dsa ? '' : ',"dc":15'},"reason":"<what is at stake, one short sentence>"}
  difficulty: ${DIFF_HELP[sys]}
{"cmd":"opposed","skill":"<player skill>","vs":"<NPC skill>","npc":"<NPC name>","npcValue":<${dsa ? 'NPC skill value 0-20' : 'NPC bonus -5..15'}>,"reason":"..."}
{"cmd":"attack","npc":"<attacker>",${dsa ? '"at":<enemy attack value>,"damage":"<dice>","ranged":<true for bows/crossbows/thrown>' : '"monster":"<monster from the list>" (bonus and damage come from its stat block) or "bonus":<attack bonus>,"damage":"<dice>"'},"reason":"..."}${dsa ? '' : `
{"cmd":"encounter","monsters":[{"name":"<monster>","count":<n>}]}  (start of every fight: registers the foes with their stat blocks)
{"cmd":"encounter_end","outcome":"won|fled|negotiated"}  (when a fight ends without every foe being slain; foes overcome give XP)
{"cmd":"foe_damage","target":"<foe>","amount":"<damage or dice>","half":false,"source":"<spell, trap, ally>"}  (damage to a registered foe that is not a player's attack roll)
{"cmd":"death_save"}  (a character at 0 HP: once at the start of each of their turns in a fight)
{"cmd":"xp","amount":<XP>,"source":"<reason>"}  (XP for non-combat challenges, e.g. a solved puzzle or a successful negotiation)`}
{"cmd":"damage","amount":"<dice>","source":"<what>"}  (only for traps, falls, poison – not for attacks)
{"cmd":"heal","amount":"<dice>","source":"<treatment, potion, rest>"}
${dsa ? '{"cmd":"spend","amount":<AsP/KaP>,"source":"<ritual or artifact – NOT for spells checked by name>"}\n{"cmd":"spell_add","name":"<spell or liturgy>","cost":<AsP/KaP 1–32>,"description":"<one sentence>"}\n{"cmd":"ap","amount":<adventure points>,"source":"<reason>"}\n{"cmd":"fate","amount":1,"source":"<reason>"}\n{"cmd":"stabilize","healer":"<name>"}\n' : '{"cmd":"spell_add","name":"<spell>","level":<0 = cantrip, 1–9>,"description":"<one sentence>"}\n'}{"cmd":"rest"${dsa ? '' : ',"type":"short|long","dice":<hit dice to spend on a short rest>'}}  (${dsa ? 'night of rest: regenerates 1d6 LeP and 1d6 AsP/KaP' : 'short rest = at least 1 hour: spend hit dice to heal, recharge short-rest features; long rest = 8 hours, once per day: full HP, half the hit dice, all spell slots and features'})
{"cmd":"item_add","item":"<item>"}  {"cmd":"item_remove","item":"<item>"}
{"cmd":"clue","text":"<one-sentence fact, lead or quest goal the hero now knows>"}
{"cmd":"npc","name":"<name>","note":"<who they are, relation>"}
{"cmd":"scene","title":"<location>","time":"<time/date>","mood":"<one of: tavern, town, forest, dungeon, battle, calm, mystery, eerie, rain, night>"}
{"cmd":"condition","add":"<condition>"}  {"cmd":"condition","remove":"<condition>"}${dsa ? '  (DSA levels: "stupor1".."stupor4", "fear1".."fear4", "confusion1".."confusion4", "paralysis1".."paralysis4", "encumbrance1".."encumbrance4"; pain comes from LeP automatically)' : ''}
{"cmd":"note","text":"<private ${gm} note: plans, what NPCs know>"}  (never shown to the player)
{"cmd":"options","choices":[{"text":"<action>"},{"text":"<risky action>","skill":"<skill>","difficulty":"regular"${dsa ? '' : ',"dc":15'}},{"text":"<action>"}]}
Rules for the block: valid JSON array, English command names, nothing after </engine>. Use clue/npc/scene/item commands whenever such facts change, so the journal stays accurate.

${OPTIONS_RULES.replace('${dc}', dsa ? '' : ' or "dc"')}

${dsa ? 'Attributes' : 'Abilities'}: ${statNames(sys, lang)}.
Skills: ${skillNames(sys, lang)}.`;
  }

  /** Namen aller Spielerfiguren (für Gruppenspiele) */
  function pcNames(c) {
    return [c.character].concat(Object.values(c.players || {}).map(p => p.character)).map(ch => ch && ch.name).filter(Boolean);
  }
  function isPcName(c, name) {
    const n = String(name || '').trim().toLowerCase(); if (!n) return false;
    return pcNames(c).some(p => { const q = p.toLowerCase(); return q === n || q.split(/\s+/)[0] === n || n.split(/\s+/)[0] === q.split(/\s+/)[0] && n.split(/\s+/).length === 1; });
  }

  function stateMessage(c, wiki) {
    const lang = c.settings.narrLang || 'de';
    const de = lang === 'de';
    const parts = [];
    parts.push('CURRENT STATE (from the rules engine – authoritative)');
    const others = Object.values(c.players || {});
    if (others.length) {
      parts.push('PLAYER CHARACTERS (group game – these are real players, NOT NPCs):');
      parts.push(`[PC, played by ${c.ownerName || 'player 1'}] ` + Rules.summary(c.character, lang));
      others.forEach(p => parts.push(`[PC, played by ${p.name || 'another player'}] ` + Rules.summary(p.character, lang)));
    } else parts.push(Rules.summary(c.character, lang));
    const pastOf = ch => (ch && Array.isArray(ch.history) ? ch.history : []);
    const pasts = [c.character].concat(others.map(p => p.character)).filter(ch => pastOf(ch).length);
    if (pasts.length) parts.push('CHARACTER HISTORY (stories these characters already lived through – they remember all of it, may meet people from it again and feel its consequences; weave it in where it fits, but this is a NEW story):\n' +
      pasts.map(ch => pastOf(ch).slice(-4).map(h => `- ${ch.name}, "${h.title}": ${h.summary}`).join('\n')).join('\n'));
    if (c.scene && (c.scene.title || c.scene.time)) parts.push(`Scene: ${c.scene.title || ''}${c.scene.time ? ' – ' + c.scene.time : ''}`);
    if (c.sceneState) parts.push(`SCENE STATE after your last reply (stay consistent with it – change only what the story actually changes): ${c.sceneState}`);
    if (c.system === 'dnd' && c.encounter && Array.isArray(c.encounter.foes)) parts.push(`CURRENT ENCOUNTER (${c.encounter.difficulty}, ${c.encounter.xp} XP): ` + c.encounter.foes.map(f => `${f.name} ${f.hp}/${f.max} HP, AC ${f.ac}, +${f.atk} to hit, ${f.dmg}${f.multi > 1 ? ' ×' + f.multi + ' attacks' : ''}${f.hp === 0 ? ' (down)' : ''}`).join(' | '));
    if (c.clues.length) parts.push('Clues found: ' + c.clues.map(x => x.text).join(' | '));
    const npcs = others.length ? c.npcs.filter(n => !isPcName(c, n.name)) : c.npcs;
    if (npcs.length) parts.push('Known NPCs: ' + npcs.map(n => `${n.name}${n.note ? ' (' + n.note + ')' : ''}`).join('; '));
    if (c.secret) parts.push('HIDDEN TRUTH (secret – never reveal directly, let it surface through clues):\n' + c.secret);
    if (c.notes.length) parts.push('Your private notes: ' + c.notes.slice(-15).join(' | '));
    if (Array.isArray(c.wishes) && c.wishes.length) parts.push('PLAYER WISHES FOR THE STORY (said out of character via @dm – steer the story towards them over the next scenes where sensible, without breaking the rules or the hidden truth; never mention them in the narration):\n' + c.wishes.map(w => '- ' + (w.name ? w.name + ': ' : '') + w.text).join('\n'));
    if (c.chronicle) parts.push((de ? 'Chronicle of earlier events (written in German)' : 'Chronicle of earlier events') + ':\n' + c.chronicle);
    const w = wikiContext(c, wiki);
    if (w) parts.push(w);
    if (c.world && Array.isArray(c.world.directives) && c.world.directives.length) parts.push('WORLD MASTER DIRECTIVES (bring these in over the next scenes where it fits):\n' + c.world.directives.map(x => '- ' + x).join('\n'));
    if (c.plan) parts.push('YOUR PLAN (from your last turn – continue, adapt or replace it):\n' + c.plan);
    parts.push(progressState(c));
    return parts.join('\n\n');
  }

  /** @dm: Spieler spricht außerhalb der Geschichte mit der Spielleitung */
  function oocTask(c, text, who) {
    const lang = LANG_NAME[c.settings.narrLang || 'de'];
    return `OUT-OF-CHARACTER MESSAGE TO YOU AS GAME MASTER${who ? ' from the player of ' + who : ''} (not part of the story): «${String(text).slice(0, 1500)}»
Answer OUT OF CHARACTER, directly to the player, in ${lang}, in 1–5 short sentences: acknowledge suggestions and say briefly how you will weave them into the coming scenes, answer rules or story questions honestly (never reveal the hidden truth), or politely explain if a wish does not fit. Do NOT continue the story, do not narrate, no <engine> block, no options. The game continues with the player's next in-character action.`;
  }

  /** Zusatzregeln für Gruppenspiele mit mehreren echten Spielern */
  function groupRules(c) {
    const pcs = [c.character].concat(Object.values(c.players || {}).map(p => p.character));
    if (pcs.length < 2) return '';
    const names = pcs.map(ch => ch.name).filter(Boolean);
    return `GROUP GAME – ${pcs.length} player characters, each controlled by a different real player: ${names.join(', ')}.
- Player messages start with the character's name ("Name: action"). All actions of one round arrive together; resolve them in a sensible order and react to every character.
- Address the characters by name. Give every character something meaningful to do; do not let one character dominate.
- EVERY check, opposed, sanity, attack, damage, heal, item_add, item_remove, condition and spend command MUST include "who":"<character name>". Only request a check from the character who attempts the action; you may request checks from several characters in one turn (max. one per character).
- OPTIONS IN GROUP GAMES: give EACH character their own choices that fit their situation, role and abilities – send one "options" command per character with "who":"<character name>" (3 choices each). Only when the whole group must make ONE joint decision (e.g. which route to take, whether to accept a deal), send a single "options" command with "vote": true and no "who": the players vote, the majority wins and a tie is decided by chance. Never both for the same decision.
- A player message starting with the group's vote result ("The group voted"/"Die Gruppe hat abgestimmt") is a joint decision of all characters; narrate it as such.
- Never decide what a player character says or does, even if their player did not act this round – they simply hold back.
- ${names.join(', ')} are PLAYER CHARACTERS, never NPCs. When a player's action is directed at another player character (talking to them, asking, helping, giving something, touching, threatening or attacking them – by name or as "my companion"), it is an interaction between two players: narrate the acting character's words and deeds and their immediate effect, then leave the other character's answer or reaction to that character's player (e.g. end with the other character being addressed and the moment open for them).
- Never invent an NPC with the name of a player character, never use the "npc" command for a player character, and never let an NPC answer in place of a player character. Dialogue between player characters is theirs – do not paraphrase it as an NPC conversation.
- Lines starting with [DIALOGUE] are an in-character conversation the players had among themselves (they write "@Name" to address another character). It has already happened exactly as written. Do not repeat, rewrite, summarise or continue it, do not write further lines for any player character, and do not answer a [DIALOGUE] line yourself. Treat everything said there as known: agreements, plans, revealed information and feelings shape what happens next, and NPCs who are present may notice what was said openly. Then continue the story from the players' actions.
- If one player character acts against another (e.g. a contest of strength or persuasion), request the check only from the acting character; the other character's player decides how to respond next round.`;
  }

  // ---------------------------------------------------------------- Welt-KI und Wiki
  const WIKI_KINDS = ['world', 'place', 'person', 'faction', 'item', 'lore', 'thread', 'secret', 'timeline'];
  const normName = x => String(x || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
  function wikiSlug(x) { return normName(x).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80); }

  /** Kurzer Text des bisherigen Geschehens für die Welt-KI */
  function transcript(c, n) {
    const live = c.messages.filter(m => ['player', 'gm', 'engine'].includes(m.role)).slice(-(n || 8));
    return live.map(m => (m.role === 'player' ? (m.name ? m.name.toUpperCase() + ': ' : 'PLAYER: ') : m.role === 'engine' ? 'ENGINE: ' : 'GM: ') + String(m.text || '').slice(0, 1500)).join('\n');
  }
  function partyText(c) {
    const lang = c.settings.narrLang || 'de';
    return [c.character].concat(Object.values(c.players || {}).map(p => p.character)).filter(Boolean).map(ch => '- ' + Rules.summary(ch, lang).split('\n')[0].slice(0, 400)).join('\n');
  }

  /**
   * Seiten für den Kontext der Spielleitung auswählen: Überblick, offene Fäden, Geheimnisse
   * und alles, was in der Szene oder den letzten Zügen vorkommt. Der Rest nur als Index.
   */
  function wikiContext(c, pages, budget) {
    if (!Array.isArray(pages) || !pages.length) return '';
    budget = budget || 7000;
    const recent = normName([c.scene && c.scene.title, c.scene && c.scene.time].concat(c.messages.slice(-6).map(m => m.text)).join(' \n '));
    const hit = p => [p.title].concat(p.tags || []).some(x => { const k = normName(x).trim(); if (k.length < 3) return false; if (recent.includes(k)) return true; const first = k.split(/\s+/)[0]; return first.length > 3 && new RegExp('(^|[^a-z0-9])' + first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z0-9]|$)').test(recent); });
    const score = p => (p.kind === 'world' ? 100 : 0) + (hit(p) ? 50 : 0) + (p.kind === 'thread' ? 30 : 0) + (p.kind === 'secret' ? 25 : 0) + (p.kind === 'timeline' ? 20 : 0) + (p.updatedAt || 0) / 1e13;
    const sorted = pages.slice().sort((a, b) => score(b) - score(a));
    const full = []; let used = 0;
    for (const p of sorted) {
      if (!(p.kind === 'world' || hit(p) || p.kind === 'thread' || p.kind === 'secret' || p.kind === 'timeline')) continue;
      const txt = `### ${p.title} [${p.kind}${p.secret ? ', SECRET' : ''}]\n${p.body || p.summary}`;
      if (used + txt.length > budget && full.length) continue;
      full.push(txt); used += txt.length; p._full = true;
    }
    const index = pages.filter(p => !p._full).map(p => `- ${p.title} [${p.kind}${p.secret ? ', secret' : ''}]: ${p.summary || ''}`.slice(0, 220));
    pages.forEach(p => delete p._full);
    return `WORLD WIKI (kept by the world master – the authoritative canon of this world; stay consistent with it, never contradict it; SECRET pages are hidden truth for you only)\n${full.join('\n\n')}${index.length ? '\n\nOther wiki pages (index):\n' + index.join('\n') : ''}`;
  }

  const WIKI_PAGE_SCHEMA = `{"title":"<name>","kind":"world|place|person|faction|item|lore|thread|secret|timeline","summary":"<one sentence>","body":"<the full page: facts, description, motives, relations, current state; 2–8 sentences>","tags":["<other names or spellings>"],"secret":<true if players must not know it yet>}`;

  /** Welt-KI: Welt und Abenteuer vor der ersten Szene erschaffen (Antwort: JSON) */
  function worldGenesisTask(c) {
    const lang = c.settings.narrLang || 'de';
    const idea = (c.settings.idea || '').trim();
    const kind = c.system === 'dg' ? 'operation' : c.system === 'br' ? 'case' : c.system === 'cp' ? 'job (gig)' : Rules.isFantasy(c.system) ? 'adventure' : 'investigation';
    return [
      { role: 'system', content: `You are the WORLD MASTER of a tabletop roleplaying game: ${SYSTEM_DESC[c.system]}. You do not narrate to players. You design and keep the world: places, people, factions, secrets, history and what is going on behind the scenes. A separate game master narrates the scenes using your world wiki. Reply with a single JSON object only – no explanation, no markdown fences.` },
      { role: 'user', content: `WORLD GENESIS: Create the world and a new ${kind} for these player characters.
Setting: ${c.settings.era || '-'}. Tone: ${c.settings.tone || '-'}.
Player's wishes: ${idea || 'none – surprise them with something atmospheric and original.'}
Player characters:
${partyText(c)}

Write all text in ${LANG_NAME[lang]}. Be concrete and consistent: proper names, places that can be visited, people with motives and secrets, factions with goals, a hidden truth that can be uncovered through clues, and a clock of what happens if nobody intervenes.
JSON format:
{"title":"<short evocative title>","secret":"<the hidden truth in 4–8 sentences: what is really going on, who is behind it and why, the threat, three core clues and where to find them, what happens over time, and how the story can end (climax and possible outcomes)>","pages":[ 12 to 20 page objects ]}
Page object: ${WIKI_PAGE_SCHEMA}
Required pages: one "world" page (overview of setting and situation), 3–5 "place", 4–7 "person" (incl. antagonist), 1–3 "faction", 1–2 "secret" (the hidden truth, the antagonist's plan), 2–4 "thread" (open plot threads and hooks that lead the characters in), 1 "timeline" (what has happened and what will happen when, if nobody intervenes).` },
    ];
  }

  /** Welt-KI: nach einem Zug die Welt fortschreiben und das Wiki pflegen (Antwort: JSON) */
  function worldUpdateTask(c, pages, opts) {
    opts = opts || {};
    const lang = c.settings.narrLang || 'de';
    const list = (pages || []).map(p => `- ${p.title} [${p.kind}${p.secret ? ', secret' : ''}]: ${p.summary || ''}`.slice(0, 220)).join('\n') || '(empty)';
    const ctx = wikiContext(c, pages || [], 6000);
    const boot = opts.bootstrap ? `\nThe wiki is still empty although the game is running. Build it from everything known so far: the hidden truth, the chronicle, NPCs, clues and the recent events. Create 8–16 pages.\nHidden truth: ${c.secret || '-'}\nChronicle: ${c.chronicle || '-'}\nKnown NPCs: ${(c.npcs || []).map(n => n.name + (n.note ? ' (' + n.note + ')' : '')).join('; ') || '-'}\nClues found: ${(c.clues || []).map(x => x.text).join(' | ') || '-'}\n` : '';
    return [
      { role: 'system', content: `You are the WORLD MASTER of a tabletop roleplaying game: ${SYSTEM_DESC[c.system]}. You do not narrate to players. You keep the world wiki accurate and let the world live: factions pursue their goals, antagonists act off-screen, time passes, consequences follow. A separate game master narrates the scenes. Reply with a single JSON object only – no explanation, no markdown fences.` },
      { role: 'user', content: `WORLD UPDATE after the latest turn.${boot}
Player characters:
${partyText(c)}
Current scene: ${(c.scene && c.scene.title) || '-'}${c.scene && c.scene.time ? ' – ' + c.scene.time : ''}
Game master's plan: ${c.plan || '-'}

${ctx || 'WORLD WIKI: (empty)'}

All wiki pages (index):
${list}

Latest events:
${transcript(c, opts.bootstrap ? 14 : 8)}

Tasks:
1. Record new or changed facts from the latest events: new people, places, items, what the characters learned or did, changed relationships, deaths, resolved or new plot threads. Update existing pages instead of duplicating them (use the exact existing title). Keep each page complete – "body" replaces the old body, so include the old facts that are still true.
2. Let the world move on off-screen where it makes sense (antagonists, factions, timers). Record it on the relevant pages / timeline (mark as secret if the characters cannot know it).
3. Give the game master 1–3 short directives: what the world brings into play in the next scenes (consequences, NPC moves, a ticking clock) – consistent with the wiki.
   Directives move the story towards its ending (see the secret and the game master's plan): escalate, pay off clues, bring the antagonist closer. Never suggest new people just to fill the current scene, and never delay an ending the players are about to reach, and never point them to new, unconnected places. Let consequences stick – injuries, deaths and losses stay in the wiki.
Write all text in ${LANG_NAME[lang]}. Only include pages that changed (0–6). Never invent facts that contradict the latest events – what was narrated is canon.
JSON format:
{"pages":[ page objects ],"remove":["<title of an obsolete page>"],"events":["<off-screen development>"],"directives":["<for the game master>"]}
Page object: ${WIKI_PAGE_SCHEMA}` },
    ];
  }

  /** Antwort der Welt-KI lesen */
  function parseWorld(raw) {
    let t = stripThink(String(raw || '')).trim().replace(/^```(?:json)?/i, '').replace(/```\s*$/, '').trim();
    const a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a < 0 || b <= a) return null;
    const j = tryJson(t.slice(a, b + 1));
    if (!j || typeof j !== 'object') return null;
    const str = (x, n) => (x === undefined || x === null ? '' : String(x).trim().slice(0, n));
    const pages = (Array.isArray(j.pages) ? j.pages : []).filter(p => p && typeof p === 'object' && str(p.title, 120)).map(p => ({
      slug: wikiSlug(p.title), title: str(p.title, 120), kind: WIKI_KINDS.includes(String(p.kind || '').toLowerCase()) ? String(p.kind).toLowerCase() : 'lore',
      summary: str(p.summary, 400), body: str(p.body || p.text || p.content, 6000), tags: Array.isArray(p.tags) ? p.tags.map(x => str(x, 60)).filter(Boolean).slice(0, 12) : [], secret: !!p.secret,
    }));
    const arr = x => (Array.isArray(x) ? x : x ? [x] : []).map(v => str(typeof v === 'object' ? v.text || JSON.stringify(v) : v, 400)).filter(Boolean);
    return { title: str(j.title, 120), secret: str(j.secret, 4000), pages, remove: arr(j.remove).map(wikiSlug).filter(Boolean), events: arr(j.events).slice(0, 5), directives: arr(j.directives).slice(0, 4) };
  }

  /** Inventar: feste Gegenstände mit Werten, die die Engine verwaltet */
  function inventoryRules(c) {
    return `INVENTORY (managed by the rules engine – the "Inventory" in the state is authoritative and persists)
- Characters own exactly what the inventory lists, with the listed values. Never let items silently appear, vanish or change in the narration: whenever the story gives, takes, buys, sells, uses up, breaks or loses an item, send the matching command.
- {"cmd":"item_add","item":"<name>","type":"weapon|armor|gear|consumable|valuable|cyberware|magic","qty":1,"damage":"<dice, weapons only, e.g. 1d8>","skill":"<weapon skill>","bonus":0,"defense":0,"note":"<short description>"}  (money as type "valuable" with qty, e.g. "Goldstücke", qty 25)
- {"cmd":"item_remove","item":"<name>","qty":<number, omit for all>}
- {"cmd":"item_update","item":"<exact inventory name>","add_bonus":1,"add_damage":1,"add_defense":1,"damage":"<new dice>","new_name":"<new name>","note":"<what happened, e.g. sharpened by the smith>"}  – use this whenever an item is improved or changed: a smith sharpens or reforges a weapon (add_bonus and/or add_damage +1), an enchantment, a better armor fitting (add_defense +1), repairs, or damage to the item (negative values). Only send the fields that change. Improvements need a reason in the story (work, payment, time) and are usually +1, rarely +2.
- {"cmd":"equip","item":"<name>"} / {"cmd":"equip","item":"<name>","equipped":false}
- The engine automatically adds an equipped weapon's hit bonus to attack checks, rolls its damage on a hit ("Damage with …" in the ENGINE report – use that number to judge the effect on the target), and adds armor/shield defense when enemies attack. Reflect better gear in the narration.`;
  }

  /** Regeln für die Spielleitung: Vorausplanung und Zusammenarbeit mit der Welt-KI */
  function planRules(c, hasWiki) {
    return `PLANNING (mandatory every turn)
- You always plan at least TWO steps ahead. After the narration and BEFORE the <engine> block, write a hidden block:
<plan>
1. <next step: what happens next / how the world reacts to the likely player choices>
2. <the step after that: where this leads, which clue, NPC or complication comes in>
(optional 3.: longer arc)
${modeOf(c) === 'campaign' ? 'CHAPTER ENDING: <climax of this chapter (place, opponent, what is at stake) and its outcomes>\nCAMPAIGN ENDING: <the grand finale of the whole campaign>' : 'ENDING: <how this story ends: the climax (place, opponent, what is at stake) and its possible outcomes>'}
</plan>
- The plan is never shown to the players. Update it every turn: keep what still fits, adapt it to what the players actually did – never force it on them. Your previous plan is given in the state as YOUR PLAN.
${hasWiki ? `- A separate WORLD MASTER keeps the world wiki and lets the world move off-screen. Use the wiki as canon for names, places, people and secrets, and follow the WORLD MASTER DIRECTIVES where it fits the scene. You focus on the current scene and the next steps; the world master records what happens.` : ''}`;
  }

  /** Aufgabe: eine vom Spieler beschriebene Klasse in Spielwerte übersetzen (Antwort als JSON) */
  function classTask(sysId, desc, lang) {
    const sys = Rules.system(sysId);
    const L = LANG_NAME[lang] || LANG_NAME.de;
    const de = lang !== 'en';
    const skills = sys.skills.map(([id, en, dn]) => `${id} (${de ? dn : en})`).join(', ');
    const stats = sys.stats.map(k => `${k} (${sys.statNames[de ? 'de' : 'en'][k]})`).join(', ');
    const examples = sys.occupations.map(o => o[de ? 'de' : 'en']).join(', ');
    const schema = sysId === 'dsa'
      ? `{"name":"<short profession name>","description":"<1–2 sentences>","features":"<special abilities, 1 sentence>","attr":{"<attribute id>":<1–3 = importance>, ...the 3–4 key attributes},"ap":"asp" for spellcasters | "kap" for blessed priests | null,"kt":{"<combat technique: ${Rules.DSA_KT.map(k => k[0]).join(', ')}>":<8–12>, ...1 to 3},"bonus":{"<skill id>":<1–7>, ...8 to 14 skills, sum at most 60},"equipment":["<item>", ...max 5],"spells":[only if "ap" is set: 3–6 objects {"name":"<spell>","cost":<AsP/KaP 1–16>,"description":"<one sentence>"}]}`
      : `{"name":"<short class name>","description":"<1–2 sentences>","features":"<special abilities, 1 sentence>","hd":<hit die 6, 8, 10 or 12>,"ac":<armor class 10–18 incl. typical armor>,"dexAc":<true if light/no armor so DEX adds to AC>,"cast":"INT"|"WIS"|"CHA"|null,"prio":[<all 6 ability ids, most important first>],"saves":[<2 ability ids>],"skills":[<up to 5 skill ids>],"equipment":["<item>", ...max 5],"half":<true for warrior-casters like paladins, else false>,"spells":[only if "cast" is set: 3–6 objects {"name":"<spell>","level":<0 = cantrip or 1>,"description":"<one sentence>"}]}`;
    return [
      { role: 'system', content: `You design balanced character classes for a solo tabletop game: ${SYSTEM_DESC[sysId]}. Reply with a single JSON object only – no explanation, no markdown.` },
      { role: 'user', content: `CLASS TASK: The player describes their own class. Translate it into game values that fit the rules and are about as strong as the standard classes (${examples}).
Player's description: """${String(desc).slice(0, 800)}"""
Write "name", "description", "features", "equipment" and spell names/descriptions in ${L}.
Attribute ids: ${stats}.
Skill ids: ${skills}.
Use only these ids. JSON format:
${schema}` },
    ];
  }

  function scenarioTask(c) {
    const lang = c.settings.narrLang || 'de';
    const idea = (c.settings.idea || '').trim();
    const kind = c.system === 'dg' ? 'operation' : c.system === 'br' ? 'case' : c.system === 'cp' ? 'job (gig)' : Rules.isFantasy(c.system) ? 'adventure' : 'investigation';
    return `SCENARIO TASK: Create a new ${kind} for this character and start the game.
Player's wishes: ${idea ? idea : 'none – surprise me with something atmospheric and original.'}
Respond in this exact structure:
<title>short evocative title in ${LANG_NAME[lang]}</title>
<secret>The hidden truth in 4–8 sentences (${LANG_NAME[lang]}): what is really going on, who is behind it and why, the threat, three core clues and where to find them, what happens over time if the character does nothing, and ${c.settings.mode === 'campaign' ? 'how the first chapter ends and what the grand finale of the whole campaign is (the great threat behind everything)' : 'how the story can end (the climax and its possible outcomes)'}.</secret>
Kind of game: ${c.settings.mode === 'campaign' ? 'a CAMPAIGN in chapters – start chapter 1, a self-contained adventure that is part of a bigger story' : 'a ONE-SHOT – one self-contained adventure with a tight plot'}.
Then the opening scene (${LANG_NAME[lang]}): a strong hook with a concrete reason for the character to be involved, ending in an open situation.
Then an <engine> block with at least a "scene" command (with "mood"), "npc" commands for introduced NPCs and an "options" command with 3 choices.`;
  }

  /** Start, wenn die Welt-KI die Welt schon erschaffen hat: nur noch die Eröffnungsszene */
  function openingTask(c) {
    const lang = c.settings.narrLang || 'de';
    return `OPENING TASK: The world master has created the world (see WORLD WIKI and HIDDEN TRUTH). Start the game now with the opening scene in ${LANG_NAME[lang]}: a strong hook with a concrete reason for the character${Object.keys(c.players || {}).length ? 's' : ''} to be involved, using places and people from the wiki, ending in an open situation.
Then the hidden <plan> block (at least 2 steps ahead), then an <engine> block with at least a "scene" command (with "mood"), "npc" commands for introduced NPCs and an "options" command with 3 choices.`;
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
    return t.replace(/<think(ing)?>[\s\S]*$/i, ''); // abgebrochenes Nachdenken gehört nicht in die Geschichte
  }

  /** Text, der während des Streamings angezeigt werden darf */
  function visible(raw) {
    let t = raw;
    const open = t.search(/<think(ing)?>/i);
    if (open >= 0 && !/<\/think(ing)?>/i.test(t.slice(open))) t = t.slice(0, open);
    t = stripThink(t);
    t = t.replace(/<title>[\s\S]*?<\/title>/gi, '').replace(/<secret>[\s\S]*?(<\/secret>|$)/gi, '').replace(/<plan>[\s\S]*?(<\/plan>|$)/gi, '').replace(/<title>[\s\S]*$/i, '');
    const e = t.search(/<engine/i);
    if (e >= 0) t = t.slice(0, e);
    t = t.replace(/<[a-z]{0,8}$/i, '');          // angefangenes Tag am Ende
    t = t.replace(/```(json)?\s*\[\s*\{\s*"cmd"[\s\S]*$/i, '');
    return t.trim();
  }

  /** Steuerzeichen (echte Zeilenumbrüche, Tabs) innerhalb von JSON-Zeichenketten maskieren */
  function escapeInStrings(s) {
    let out = '', inStr = false;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (inStr && ch === '\\') { out += ch + (s[i + 1] || ''); i++; continue; }
      if (ch === '"') inStr = !inStr;
      out += inStr && ch < ' ' ? (ch === '\n' ? '\\n' : ch === '\t' ? '\\t' : '') : ch;
    }
    return out;
  }
  /** JSON der KI lesen: erst unverändert (deutsche „Anführungszeichen“ im Text sind gültig!), dann mit üblichen Reparaturen */
  function tryJson(s) {
    const tidy = x => escapeInStrings(x).replace(/,\s*([\]}])/g, '$1');
    const variants = [
      () => s,
      () => tidy(s),
      () => tidy(s.replace(/„([^"„“”\n]*)"(?!\s*(?:[,}\]:]|$))/g, '„$1“')), // „ geöffnet, mit " geschlossen
      () => tidy(s.replace(/„([^"„“”\n]*)"(?=\s*")/g, '„$1“')),
      () => tidy(s.replace(/[\u201c\u201d\u201e]/g, '"')),                 // typografische Zeichen als JSON-Begrenzer
    ];
    for (const v of variants) { try { return JSON.parse(v()); } catch (e) { /* nächste Variante */ } }
    return undefined;
  }
  /** Vollständige {…}-Objekte der obersten Ebene ausschneiden; nach einem kaputten Objekt geht es dahinter weiter */
  function cutObjects(s) {
    const out = [];
    for (let i = s.indexOf('{'); i >= 0; i = s.indexOf('{', i)) {
      let depth = 0, inStr = false, end = -1;
      for (let k = i; k < s.length; k++) {
        const ch = s[k];
        if (inStr) { if (ch === '\\') k++; else if (ch === '"') inStr = false; continue; }
        if (ch === '"') inStr = true;
        else if (ch === '{') depth++;
        else if (ch === '}' && --depth === 0) { end = k; break; }
      }
      const v = end > 0 ? tryJson(s.slice(i, end + 1)) : undefined;
      if (v !== undefined) { out.push(v); i = end + 1; } else i++;
    }
    return out;
  }
  function lenientJson(s) {
    s = s.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    const v = tryJson(s);
    if (v !== undefined) return Array.isArray(v) ? v : v && Array.isArray(v.commands) ? v.commands : [v];
    // Einzelne Objekte retten; eine abgeschnittene Optionsliste behält ihre fertigen Vorschläge
    const out = cutObjects(s).filter(x => x && typeof x === 'object');
    const named = x => x.cmd || x.command || x.type;
    const loose = out.filter(x => !named(x) && typeof x.text === 'string');
    const list = out.filter(named);
    if (loose.length && /"cmd"\s*:\s*"options"/.test(s) && !list.some(x => x.cmd === 'options')) list.push({ cmd: 'options', choices: loose });
    return list;
  }

  const KNOWN = ['chapter_end', 'story_end', 'ap', 'fate', 'wp', 'exhaust', 'check', 'opposed', 'sanity', 'damage', 'heal', 'item_add', 'item_remove', 'item_update', 'equip', 'clue', 'npc', 'scene', 'mythos', 'condition', 'note', 'options', 'attack', 'spend', 'spell_add', 'rest', 'humanity', 'recovery', 'san_gain', 'stress', 'award', 'ip', 'death_save', 'stabilize', 'encounter', 'encounter_end', 'xp', 'foe_damage'];
  const ALIASES = { roll: 'check', skill_check: 'check', test: 'check', san: 'sanity', sanity_check: 'sanity', hurt: 'damage', add_item: 'item_add', remove_item: 'item_remove', additem: 'item_add', keeper_note: 'note', handler_note: 'note', location: 'scene', unnatural: 'mythos', choices: 'options', option: 'options', suggestions: 'options', enemy_attack: 'attack', improve_item: 'item_update', upgrade_item: 'item_update', item_improve: 'item_update', item_upgrade: 'item_update', modify_item: 'item_update', item_modify: 'item_update', item_change: 'item_update', update_item: 'item_update', repair_item: 'item_update', item_equip: 'equip', equip_item: 'equip', npc_attack: 'attack', asp: 'spend', kap: 'spend', learn_spell: 'spell_add', add_spell: 'spell_add', spell: 'spell_add', long_rest: 'rest', gain_sanity: 'san_gain', sanity_gain: 'san_gain', san_reward: 'san_gain', recover: 'recovery', weekly_recovery: 'recovery' };

  function parse(raw) {
    let t = stripThink(String(raw || ''));
    const out = { title: '', secret: '', plan: '', narration: '', commands: [], raw: String(raw || '') };
    t = t.replace(/<title>([\s\S]*?)<\/title>/i, (_, x) => { out.title = x.trim(); return ''; });
    t = t.replace(/<secret>([\s\S]*?)<\/secret>/i, (_, x) => { out.secret = x.trim(); return ''; });
    t = t.replace(/<plan>([\s\S]*?)(<\/plan>|(?=<engine)|$)/i, (_, x) => { out.plan = x.trim().slice(0, 2000); return ''; });
    let block = '';
    const m = t.match(/<engine\b[^>]*>([\s\S]*?)(<\/engine>|$)/i);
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
    const msgs = [{ role: 'system', content: c.system === 'br' ? noirPrompt(c) : c.system === 'cp' ? cyberPrompt(c) : Rules.isFantasy(c.system) ? fantasyPrompt(c) : systemPrompt(c) }, { role: 'system', content: stateMessage(c, opts.wiki) }];
    if (!opts.noPlan) msgs[0].content += '\n\n' + planRules(c, Array.isArray(opts.wiki) && opts.wiki.length > 0);
    msgs[0].content += '\n\n' + inventoryRules(c);
    const group = Object.keys(c.players || {}).length > 0;
    const gr = groupRules(c);
    if (gr) msgs[0].content += '\n\n' + gr;
    msgs[0].content += '\n\n' + storyRules(c) + '\n\n' + repetitionRules();
    if ((c.settings.narrLang || 'de') === 'de') msgs[0].content += '\n\n' + germanStyleRules(false);
    if (opts.beats) msgs[0].content += '\n\n' + beatsRules(c.settings.narrLang || 'de');
    const hist = c.messages.filter(m => !m.summarized && (m.role === 'player' || m.role === 'gm' || m.role === 'engine'));
    const recent = hist.slice(-(opts.window || 30));
    for (const m of recent) {
      const role = m.role === 'gm' ? 'assistant' : 'user';
      let content = m.role === 'gm' ? (m.raw || m.text) : m.role === 'engine' ? '[ENGINE] ' + m.text
        : Array.isArray(m.dialog) && m.dialog.length && group ? `[DIALOGUE] ${m.name} to ${m.dialog.join(', ')}: ${m.text}`
        : (m.name && group ? `${m.name}: ${m.text}` : m.text);
      if (m.role === 'gm') content = stripThink(content).replace(/<secret>[\s\S]*?<\/secret>/i, '').replace(/<plan>[\s\S]*?(<\/plan>|(?=<engine)|$)/i, '').trim();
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
    const said = opts.noPlan ? [] : recentLines(c, 5);
    if (said.length) msgs[msgs.length - 1].content += '\n\n[STYLE] Already said in recent replies – do not repeat these lines or close variants, move on:\n' + said.map(x => '- ' + x).join('\n');
    // Manche Anbieter vertragen nur eine System-Nachricht
    msgs.splice(0, 2, { role: 'system', content: msgs[0].content + '\n\n' + msgs[1].content });
    return msgs;
  }


  // Typische Lehnübersetzungen aus dem Englischen, die Modelle ins Deutsche schleppen (falsch → besser)
  const DE_CALQUES = [
    ['Das macht Sinn.', 'Das ergibt Sinn. / Das leuchtet ein.'],
    ['Über die Straße steht eine Frau.', 'Auf der anderen Straßenseite steht eine Frau.'],
    ['Er nimmt einen tiefen Atemzug.', 'Er atmet tief durch.'],
    ['Du findest dich in einem Raum wieder.', 'Du stehst in einem Raum.'],
    ['Ein Schauer läuft deinen Rücken hinunter.', 'Dir läuft ein Schauer über den Rücken.'],
    ['Sie lässt einen Atem los, von dem sie nicht wusste, dass sie ihn angehalten hatte.', '(streichen – leere Floskel)'],
    ['Er gibt dir einen Blick.', 'Er sieht dich an. / Er wirft dir einen Blick zu.'],
    ['Du realisierst, dass …', 'Dir wird klar, dass …'],
    ['Einmal mehr …', 'Wieder … / Erneut …'],
    ['Am Ende des Tages …', 'Letztlich … / Unterm Strich …'],
    ['Ich schätze, …', 'Wahrscheinlich … / Ich glaube, …'],
    ['Lass uns gehen.', 'Gehen wir. / Komm.'],
    ['Das Ding ist, …', 'Die Sache ist die: …'],
    ['Was ist es, das du willst?', 'Was willst du?'],
    ['Die Luft ist dick vor Spannung.', 'Die Spannung ist mit Händen zu greifen.'],
    ['Er nickt, seine Augen schmal.', 'Er nickt. Seine Augen werden schmal.'],
    ['Sich umdrehend sagt sie: …', 'Sie dreht sich um und sagt: …'],
    ['Er ist nicht sicher.', 'Er weiß es nicht genau.'],
    ['Sicher. (als Zustimmung)', 'Klar. / Natürlich.'],
    ['Sie macht ein Foto.', 'Sie fotografiert.'],
    ['Er verbringt Zeit damit, …', 'Er … (direkt das Verb)'],
  ];
  function germanStyleRules(forEditor) {
    return `DEUTSCHER STIL (sehr wichtig – du schreibst für deutsche Muttersprachler):
- Denke und formuliere direkt auf Deutsch. Übersetze niemals englische Redewendungen oder Satzmuster Wort für Wort.
- Jeder Satz muss wörtlich genommen Sinn ergeben. Wenn du unsicher bist, wie man etwas auf Deutsch sagt, formuliere es einfacher.
- Kurze, klare Hauptsätze; das Verb an die zweite Stelle. Keine englischen Partizipkonstruktionen („…, seine Stimme leise.“, „Sich umdrehend …“) – mach daraus eigene Sätze.
- Figuren reden wie echte Menschen ihrer Herkunft: umgangssprachlich, knapp, mit Ecken. Keine steifen Lehrbuchsätze, keine Floskeln.
- Vergleiche mit „wie“, „als ob“ oder „als wäre“ nur selten und nur, wenn sie sofort ein klares Bild ergeben. Keine gewollt literarischen Vergleiche, die man erst entschlüsseln muss. Gefühle zeigst du durch Handlung, Haltung und Wortwahl, statt sie zu erklären. Im Zweifel nimm den schlichten Satz.
- Keine englischen Wörter, außer es sind feste Begriffe der Spielwelt. Deutsche Anführungszeichen „…“.
- Gleichbleibende Zeitform und Erzählperspektive; die Spielerfigur wird mit „du“ angesprochen.
${forEditor ? 'Typische Fehler, die du ersetzen musst' : 'Vermeide diese typischen Fehler'} (falsch → richtig):
${DE_CALQUES.map(([a, b]) => `  ✗ ${a} → ✓ ${b}`).join('\n')}`;
  }
  /** Regeln gegen Wiederholungen (für alle Sprachen) */
  /** Spielart: "oneshot" (ein abgeschlossenes Abenteuer) oder "campaign" (Kapitel mit großem Finale) */
  const modeOf = c => (c && c.settings && c.settings.mode === 'campaign' ? 'campaign' : 'oneshot');
  /** Züge der Geschichte: Ein zusammenhängendes Gespräch zählt als ein Zug. Weiter zählt es erst, wenn etwas passiert
   *  (Probe, Kampf, Schaden, Ortswechsel, Hinweis, Gegenstand …). Ohne KI, auch für alte Spielstände. */
  const ACT_CMDS = ['check', 'opposed', 'sanity', 'damage', 'heal', 'attack', 'foe_damage', 'encounter', 'encounter_end', 'scene', 'clue', 'item_add', 'item_remove', 'death_save', 'stabilize', 'spend', 'mythos', 'chapter_end', 'story_end', 'rest', 'condition', 'stress', 'humanity'];
  function gmAct(m) {
    if (typeof m.act === 'boolean') return m.act;
    let a = false;
    try { a = parse(m.raw || '').commands.some(x => ACT_CMDS.includes(x.cmd)); } catch (e) { a = false; }
    m.act = a; return a;
  }
  function storyTurns(c, fromGm) {
    const msgs = c.messages || []; let n = 0, gi = 0, talk = false, rolled = false;
    for (const m of msgs) {
      if (m.role === 'engine') { rolled = true; continue; }
      if (m.role !== 'gm') continue;
      if (gi++ < (fromGm || 0)) { rolled = false; continue; }
      const act = gmAct(m) || rolled; rolled = false;
      if (act) { n++; talk = false; } else if (!talk) { n++; talk = true; }
    }
    return n;
  }
  const gmTurns = c => storyTurns(c, 0);
  /** Feste Spielleiter-Haltung: Geschichte mit Ende, kein Kreisen, echte Konsequenzen – je nach Spielart */
  function storyRules(c) {
    const camp = modeOf(c) === 'campaign';
    const shape = camp
      ? `- This is a CAMPAIGN: a long story told in CHAPTERS. Each chapter is a self-contained adventure with its own conflict and its own fixed chapter ending (often around 20–40 turns, depending on the players). When a chapter's climax is resolved, narrate a short chapter epilogue and send {"cmd":"chapter_end","title":"<title of the finished chapter>"}; the next chapter grows out of the consequences and starts with a clear new hook.
- Above all chapters stands the CAMPAIGN ENDING, fixed from the start: the great threat or truth behind everything and the grand finale. Every chapter reveals a piece of it and brings the players closer. The campaign can take its time, but it must head somewhere: no chapter is filler, and once the players are ready for the grand finale you do not postpone it. When the grand finale is resolved, narrate an epilogue and send {"cmd":"story_end"}.
- Plan lines: "CHAPTER ENDING:" (this chapter's climax and outcomes) and "CAMPAIGN ENDING:" (the grand finale). Once fixed, neither moves further away – refine details only.`
      : `- This is a ONE-SHOT: one self-contained adventure with a tight plot and a fixed ending. At a normal pace it reaches its climax after roughly 30–50 turns – a guideline, not a hard cut: players who explore may take longer, players who go straight for the goal finish sooner.
- When the climax is resolved, narrate a short epilogue, say clearly that the story is over and send {"cmd":"story_end"}. No new hooks unless the players ask for more via @dm.
- Plan line: "ENDING:" (the climax and its outcomes). Once fixed, it does not move further away – refine details only.`;
    return `STORY, PACE AND CONSEQUENCES (always – these override any urge to please)
${shape}
- From the very first scene you know how the story ends: the climax (the final confrontation or revelation, a concrete place and opponent) and its possible outcomes (victory, defeat, a bitter price). You may sharpen it and adapt it to what the players did, but you never move the finale further away, relocate it or put new obstacles or prerequisites in front of it.
- There is no hard turn limit and no rush. The story may be rich and layered. The PLAYERS set the pace: if they explore and dig deeper, it takes longer and rewards them with depth; if they go straight for the goal, they reach the ending sooner – and then it ends. Never pad the story to make it longer.
- The ending stays in sight. Every scene, place and NPC connects to the central conflict and gives the players something that brings them closer to the ending (a clue, an ally, a weakness of the opponent, a way in). Never send the players to new, unconnected places or invent errands that lead away from the main thread; when they travel, it is because the story leads there and they know why.
- CONVERSATIONS: an NPC answers the question that was asked – clearly and in one reply, not spread over many small answers – but only that question, and only with what this NPC can plausibly know. No exposition dumps.
- What an NPC hides, gets wrong or lies about shows in how they react (hesitation, a dodge, a contradiction); the players uncover it by pressing, rolls, trust, pressure or evidence.
- No NPC knows or reveals the whole solution. A conversation yields at most one piece of the puzzle or a lead the players must follow up themselves – investigating and playing stays the players' job.
- Important leads can be found in more than one way, so a failed roll never blocks the story.
- Once an NPC has said what they are willing to say, show it (they run out of answers, turn back to their work, send the players away) and let the scene move on – no circling.
- PERCEPTION: describe only what the player characters can perceive from where they are right now – a wall, a door or darkness hides what lies beyond, and people they cannot see cannot see them either. Present clues as observations with a visible reason the players can compare; let the players (or a roll) draw the conclusion.
- Never go in circles. If a scene has gone on for three turns without real progress (new information, a changed situation, a decision with consequences), end it: reveal a clue, let the antagonist or the world act, or cut to the next scene. Do not stretch situations out.
- Do not keep adding new NPCs to the same scene. Reuse the NPCs who are already there; introduce a new one only when the story truly needs a new function (at most one new named NPC per scene). Every NPC has a distinct role, voice and agenda, and no two NPCs give the same information or say the same thing. An NPC who has nothing new to say leaves or falls silent.
- You are a fair but tough game master, not a yes-man. You decide what happens, like a real game master: the players' wishes or confident descriptions do not make an action succeed. Impossible or reckless actions fail or have a price; say no when something cannot work.
- Consequences are real and stick. Failure, fumbles, bad decisions and ignored warnings lead to injuries, serious wounds, lost equipment, alerted enemies, missed chances, dead NPCs – and, when the rules and the situation call for it, the death of a player character. Never rescue characters with convenient coincidences, never soften a hit the dice or the fiction demand. Use the engine commands (attack, damage, sanity, stress …) so harm is applied by the rules. NPCs can be hurt and die permanently, including important ones.
- Fairness: telegraph danger before it strikes, so players can make informed choices – then follow through.`;
  }
  /** Stand der Geschichte für den Zustandsblock */
  function progressState(c) {
    const turns = gmTurns(c); const out = [];
    if (c.ended) out.push('THE STORY HAS ENDED (epilogue told). If the players keep playing, continue only with quiet aftermath scenes unless they ask for a sequel via @dm.');
    if (modeOf(c) === 'campaign') {
      const ch = c.chapter || { n: 1, start: 0 };
      out.push(`CAMPAIGN PROGRESS: chapter ${ch.n || 1}, game master turn ${turns + 1} overall, turn ${storyTurns(c, ch.start || 0) + 1} of this chapter (a continuous conversation counts as one turn). No hard limit – the players set the pace.` + (Array.isArray(ch.done) && ch.done.length ? ' Finished chapters: ' + ch.done.map((x, i) => `${i + 1}. ${x}`).join('; ') + '.' : ''));
      out.push(c.campaignEnding ? 'CAMPAIGN ENDING (fixed – every chapter leads towards it; refine details, never move it further away):\n' + c.campaignEnding
        : 'CAMPAIGN ENDING: not fixed yet. Fix it now in your plan ("CAMPAIGN ENDING:" line), derived from the hidden truth and what has happened so far.');
      out.push(ch.ending ? 'CHAPTER ENDING (fixed – keep it in sight and steer towards it; never move it further away):\n' + ch.ending
        : 'CHAPTER ENDING: not fixed yet. Fix it now in your plan ("CHAPTER ENDING:" line): the climax of this chapter, reachable from where the players are – no new detours.');
    } else {
      out.push(`STORY PROGRESS: one-shot, story turn ${turns + 1} – a continuous conversation counts as one turn (aim for the climax after roughly 30–50 turns at a normal pace – no hard limit, the players set the pace).`);
      if (c.ending) out.push('THE ENDING (fixed – keep it in sight and steer towards it; you may refine details, but never move it further away):\n' + c.ending);
      else if (turns > 0) out.push('THE ENDING: not fixed yet. Fix it now in your plan ("ENDING:" line): derive it from the hidden truth and what has happened so far, close enough that the players can reach it from where they are – no new detours.');
    }
    return out.join('\n\n');
  }
  function repetitionRules() {
    return `NO REPETITION
- Never reuse sentences, descriptions or dialogue lines from your earlier replies, not even slightly changed. NPCs do not repeat what they or others already said; if a point has been made, move the conversation forward.
- Do not restate what the player just did or said; continue from its consequences.
- Vary sentence openings and imagery; every reply must add something new (information, change, tension).`;
  }
  /** Bereits gesagte Dialogzeilen der letzten Antworten (zur Erinnerung im letzten Prompt) */
  function recentLines(c, n) {
    const gms = (c.messages || []).filter(m => m.role === 'gm' && m.text).slice(-(n || 5));
    const out = [];
    for (const m of gms) {
      const t = String(m.text);
      const re = /[„“"»«]([^„“”"»«\n]{12,160})[“”"«»]/g; let x;
      while ((x = re.exec(t))) out.push(x[1].trim());
    }
    return [...new Set(out)].slice(-14);
  }
  // Satzweise Wiederholungen gegenüber früheren Antworten erkennen (modellunabhängig)
  const normSent = s => String(s).toLowerCase().normalize('NFKC').replace(/[„“”"»«'’*_()\[\]–—-]/g, ' ').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  function splitSentences(text) {
    return String(text).split(/(?<=[.!?…]["“”«»]?)\s+|\n+/).map(s => s.trim()).filter(Boolean);
  }
  function shingles(words, k) { const out = new Set(); for (let i = 0; i + k <= words.length; i++) out.add(words.slice(i, i + k).join(' ')); return out; }
  /** Sätze des neuen Texts, die (fast) wörtlich schon in früheren Antworten standen */
  function repeatedSentences(text, prevTexts) {
    const prev = (prevTexts || []).map(normSent).join(' \n ');
    if (!prev) return [];
    const prevSh = shingles(prev.split(' '), 6);
    return splitSentences(text).filter(s => {
      const n = normSent(s); const w = n.split(' ');
      if (w.length < 6) return false;
      if (prev.includes(n)) return true;
      const sh = shingles(w, 6); let hit = 0; for (const x of sh) if (prevSh.has(x)) hit++;
      return sh.size >= 2 && hit / sh.size >= 0.6;
    });
  }
  /** Wörtliche Wiederholungen entfernen (ohne Korrekturdurchgang); lässt den Text unverändert, wenn sonst zu viel fehlen würde */
  function dropRepeats(text, prevTexts) {
    const rep = new Set(repeatedSentences(text, prevTexts));
    if (!rep.size) return text;
    const paras = String(text).split(/\n{2,}/).map(p => splitSentences(p).filter(s => !rep.has(s)).join(' ')).filter(Boolean);
    const out = paras.join('\n\n');
    return out.length >= String(text).length * 0.55 ? out : text;
  }
  /** Lektorat: Erzählung so umschreiben, dass sie wie von einem guten Muttersprachler klingt; Handlung bleibt gleich */
  function proofTask(text, lang, ctx) {
    ctx = ctx || {};
    const de = lang !== 'en';
    const sys = de ? `Du bist Lektorin für deutschsprachige Rollenspiel-Erzählungen. Der Text unten stammt von einer KI, die oft englisch denkt und dann wörtlich übersetzt.
Deine Aufgabe: Schreib den Text so um, dass er klingt, als hätte ihn eine gute deutsche Autorin geschrieben.
- Formuliere jeden Satz, der holprig, unidiomatisch oder wörtlich übersetzt klingt, frei neu. Sätze, die keinen Sinn ergeben, ersetzt du durch das, was offensichtlich gemeint ist; ist das nicht erkennbar, streichst du sie.
- Klebe nicht am Satzbau des Entwurfs. Du darfst Sätze umstellen, zusammenlegen oder teilen, Füllwörter und doppelte Beschreibungen streichen und Wörter frei wählen. Maßstab ist allein: Liest es sich laut vorgelesen flüssig und natürlich?
- Beispiel (Entwurf → so soll es klingen):
  ✗ „Die Tür öffnet sich mit einem Knarren, enthüllend einen dunklen Raum, der Geruch von Staub schwer in der Luft. Du machst einen Schritt hinein, deine Augen sich anpassend an die Dunkelheit.“
  ✓ „Knarrend schwingt die Tür auf. Dahinter liegt ein dunkler Raum, die Luft ist schwer von Staub. Du trittst ein und wartest, bis sich deine Augen an die Dunkelheit gewöhnt haben.“
- Handlung, Ereignisse, Namen, Zahlen, Gegenstände und Informationen bleiben vollständig erhalten. Nichts Neues erfinden, nichts Wichtiges weglassen. Die Spielerfigur bleibt „du“, die Zeitform bleibt.
- Dialoge dürfen natürlicher klingen, aber die Figuren sagen inhaltlich dasselbe.
- Absätze, Markdown (**fett**, *kursiv*) und @Namen bleiben erhalten. Übersetze nichts ins Englische.

${germanStyleRules(true)}

Gib den vollständigen Text bis zum letzten Satz zurück, nicht nur einen Teil.
Antworte nur mit dem fertigen Text – ohne Vorbemerkung, ohne Kommentar, ohne Anführungszeichen oder Codeblock drumherum.`
      : `You are an editor for English tabletop role-playing narration written by an AI.
Rewrite the text so it reads like it was written by a skilled native author: fix grammar, awkward or unidiomatic phrasing and sentences that make no sense (replace them with what is clearly meant, or cut them if that is unclear).
Keep every event, name, number, item and piece of information. Do not invent or drop anything important. Keep the second-person address, the tense, paragraph breaks, Markdown and any @Name mentions.

${repetitionRules()}

Return the complete text up to its last sentence, not just part of it.
Reply with the finished text only: no preface, no comments, no quotes or code fences around it.`;
    let user = '';
    if (ctx.prev) user += (de ? 'Zum Zusammenhang – die vorige Antwort (nicht bearbeiten, nur zur Orientierung):\n' : 'For context – the previous reply (do not edit, context only):\n') + String(ctx.prev).slice(-1500) + '\n\n';
    if (ctx.repeats && ctx.repeats.length) user += (de ? 'Diese Sätze wiederholen fast wörtlich frühere Antworten. Streiche sie oder sag inhaltlich Neues:\n' : 'These sentences repeat earlier replies almost verbatim. Cut them or say something new instead:\n') + ctx.repeats.map(s => '- ' + s).join('\n') + '\n\n';
    user += (de ? 'ZU ÜBERARBEITENDER TEXT:\n' : 'TEXT TO EDIT:\n') + String(text);
    return [{ role: 'system', content: sys }, { role: 'user', content: user }];
  }
  /** Erzählweise „Neu schreiben“: Die Spielleitung liefert nur Notizen, die Formulierungs-KI schreibt daraus den Text */
  function beatsRules(lang) {
    return `NARRATION AS NOTES (very important – a separate writer turns your notes into the prose the players read; you do NOT write prose yourself):
Write the narration part (everything outside <title>, <secret>, <plan> and <engine>) as a compact list of notes in English.
FIRST line: "STATE: <place>; <exact position of the player characters (e.g. behind the house, in the back yard)>; <what they can see from there and what not (e.g. back yard and kitchen window visible; street not visible, the house is in between)>; <time of day>; present: <who is here and where>; <key objects/vehicles and where they are>" – the state AFTER this reply. It must agree with the SCENE STATE you were given, changed only by what happens in this reply.
Then the notes, one per line, each starting with "- ". Each note is ONE simple fact. No note may contradict another note, the STATE line or anything established earlier (time of day, who is where, what is gone). In order of events, include:
- every event and the outcome of every action, including how dice results play out and their consequences (wounds, damage, losses, gains);
- what the characters perceive that matters – at most ONE concrete detail for atmosphere, nothing about what is absent or does not happen. Before each note, check: can the player characters see or hear this from their exact position right now? Can that other person see them? If not, leave it out;
- clues as plain observations with a visible reason the players can compare themselves (e.g. "grey mud on the boots – the soil in this yard is brown"), never as a conclusion ("mud not from this street"); the players or a roll draw the conclusion;
- every NPC who speaks: who says what, in gist. If a line must be said in a particular way, write it in quotes in ${LANG_NAME[lang] || 'English'};
- all names, numbers, places, items, clues and secrets revealed, exactly as they matter;
- the closing situation: what is happening right now and what the players face or are asked.
Never have a player character say, do, think or feel anything their player did not write; attribute every action and line to the right character by name.
Keep it short: usually 3–6 notes. Only what matters for this scene and the players' next decision; leave out side facts and flashbacks. Use every name exactly as already established in the story (never invent a new name for a known character).
No prose sentences, no adjectives for their own sake, no headings. Commands, options, plan and secret exactly as usual.`;
  }
  /** Schreibauftrag für die Formulierungs-KI: aus den Notizen der Spielleitung den Erzähltext schreiben */
  function writeTask(notes, lang, ctx) {
    ctx = ctx || {};
    const de = lang !== 'en';
    const addr = ctx.formal ? (de ? '„Sie“' : 'formal') : (de ? '„du“' : 'informal');
    const sys = de ? `Du bist die Erzählstimme eines Pen-&-Paper-Rollenspiels. Du bekommst die Notizen der Spielleitung (Stichpunkte, oft auf Englisch) und schreibst daraus den Text, den die Spieler lesen – auf Deutsch.

OBERSTE REGEL: Verständlichkeit geht vor Stil. Die Spieler müssen den Text einmal lesen und sofort wissen, was passiert, wer spricht und was sie jetzt tun können.

So schreibst du:
- Erzähl wie in einem gut lesbaren Roman, mit einfachen Wörtern: vollständige Sätze mit Verb, normale Satzstellung. Ein Satz ergibt sich aus dem vorigen – arbeite die Notizen nicht der Reihe nach ab, sondern erzähl daraus eine zusammenhängende Szene.
- Pro Absatz passiert eine Sache. Ein oder zwei konkrete Eindrücke reichen für die Stimmung. Figuren sprechen kurz und natürlich.
- Immer eindeutig, wer spricht, wer gemeint ist und wo etwas passiert. Sind mehrere Personen da, nenne den Namen statt „er“ oder „sie“.
- Kurz: meist 80 bis 200 Wörter, höchstens vier kurze Absätze. Nur, was für diese Szene und die nächste Entscheidung zählt.
- Unwichtige Notizen darfst du weglassen und die Reihenfolge ändern, wenn es sich so besser erzählt. Erhalten bleiben müssen: die Ergebnisse von Proben und ihre Folgen, neue Hinweise, wer beteiligt ist und die Lage am Ende, aus der die Spieler entscheiden. Erfinde nichts dazu.
- Beschreib nur, was die Spielerfigur von ihrem genauen Standort aus sehen oder hören kann – prüfe jede Notiz gegen den Standort im Szenenstand. Notizen, die dem widersprechen (z. B. jemand auf der Straße schaut die Figur an, obwohl sie hinter dem Haus steht), lässt du weg. Steht etwas dazwischen (eine Hauswand, eine Tür, Dunkelheit), lässt du weg, was dahinter liegt – auch wenn es in den Notizen steht.
- Hinweise beschreibst du als das, was man sieht, mit dem erkennbaren Unterschied („grauer Schlamm an den Stiefeln – die Erde im Hof ist braun“). Schlüsse wie „stammt nicht von hier“ zieht der Spieler, nicht der Text. Bezüge eindeutig: Jedes „daran“, „darin“, „er“ oder „sie“ muss sich klar auf das Richtige beziehen; im Zweifel nenn das Ding noch einmal.
- Widerspricht eine Notiz einer anderen, dem Szenenstand oder der vorigen Antwort (z. B. ein Wagen ist weg und blitzt trotzdem auf, eine Figur liegt plötzlich, ohne gestürzt zu sein, falsche Tageszeit), lass den widersprüchlichen Teil weg. Unbekannte Gruppen oder Personen, die nie eingeführt wurden, erwähnst du nicht.
- Beschreib, was da ist und was passiert – nicht, was fehlt oder nicht passiert.
- Wörtliche Rede steht in „…“ und wird klar einer Figur zugeordnet. Mische bei derselben Figur nicht wörtliche und indirekte Rede. Rückblicke höchstens in einem Satz.
- Die Notizen liefern den Inhalt, nicht den Wortlaut. Übersetze nicht Wort für Wort; nimm die Wörter, die man im Deutschen wirklich sagt. Kennst du ein Wort nicht sicher, beschreib schlicht, was gemeint ist.
- Keine Überschriften, keine Listen, keine Auswahlmöglichkeiten, keine Befehle. @Namen bleiben.

Zeit, Sicht und Ansprache (feste Regeln, nie wechseln):
- Immer Gegenwart (Präsens). Was früher passiert ist, erzählt eine Figur kurz in wörtlicher Rede – nicht der Erzähler in Vergangenheit oder indirekter Rede.
- Immer aus der Sicht der Spielerfigur: nur, was sie sieht, hört und erlebt. Keine Gedanken anderer Figuren, keine Szenen, bei denen sie nicht dabei ist.
- ${ctx.group ? 'Gruppenspiel: Die Spielerfiguren sind ' + (ctx.pcs || []).join(', ') + '. Sprich die Gruppe mit ' + (ctx.formal ? '„Sie“' : '„ihr“') + ' an und nenne einzelne Spielerfiguren beim Namen, wenn nur eine gemeint ist.' : 'Die Spielerfigur ist ' + ((ctx.pcs || [])[0] || 'die Figur des Spielers') + '. Sprich sie durchgehend mit ' + addr + ' an – nie mit ihrem Namen in der dritten Person, nie abwechselnd.'}
- Die Spielerfiguren sagen und tun nur, was die Spieler geschrieben haben. Erfinde für sie keine Worte, Taten oder Gefühle. Was eine andere Figur sagt oder tut, ordnest du immer dieser Figur zu.

Das vermeidest du immer:
- Sätze über Dinge, die nicht da sind oder nicht passieren („Kein Dank, kein Kommentar.“, „Kein Licht im Inneren.“).
- Satzfetzen ohne Verb („Der Generator, der den ganzen Tag lief.“).
- Vergleiche mit „als wäre“, „als würde“, „als ob“ oder „wie jemand, der …“.
- Ungewöhnliche Wörter oder Bilder, über die man stolpert.
Erlaubt und erwünscht sind dagegen normale Vergleiche („steiler, als er von oben aussah“) und einfache Verneinungen („Weiter kommen Sie hier nicht.“).

So soll es klingen (Beispiele nur für den Ton – übernimm daraus keine Namen, Orte oder Inhalte, und die Anrede richtet sich nach den Regeln unten):
„Der Hang ist steiler, als er von oben aussah. Nach wenigen Metern gibt der Kies nach, und Sie halten sich gerade noch an einem Felsen fest. Weiter kommen Sie hier nicht.

Dafür überblicken Sie das ganze Flussbett. Frische Reifenspuren führen hindurch nach Norden. Als Sie aufschauen, blitzt oben an der Kehre ein Licht auf. Jemand beobachtet Sie.

‚Alles in Ordnung?‘, ruft Ellen von oben.

Der Sheriff wartet schon am Streifenwagen. ‚Ich muss zurück in die Stadt‘, ruft er. ‚Kommen Sie mit?‘“

„Ellen überlegt einen Moment. ‚Vierzig, vielleicht fünfzig‘, sagt sie dann. ‚Dünn, graue Kappe. Und er trug eine Sonnenbrille, mitten in der Nacht.‘

Sie schlägt das Heft zu und hält es fest. ‚Er wollte mir das hier abkaufen. Bar, sofort. Ich habe Nein gesagt.‘

‚Und dann?‘, fragt der Sheriff.

‚Dann hat er gelacht und ist weggefahren.‘ Sie sieht hinauf zum Grat. ‚Seitdem steht nachts ein zweiter Wagen unten im Flussbett.‘“

${germanStyleRules(true)}

Antworte nur mit dem fertigen Erzähltext – ohne Vorbemerkung, ohne Kommentar.`
      : `You are the narrating voice of a tabletop role-playing game. You get the game master's notes (bullet points) and write the text the players read, as a skilled native English author would.
- Everything in the notes must appear: every event, every roll outcome and its consequences, all names, numbers, places, items, clues, wounds and, at the end, the current situation or the question to the players. Invent nothing that changes plot or facts; you may add a few concrete details for atmosphere.
- The notes give the content, not the wording. Spoken lines may be rephrased naturally.
- Address the player's character in the second person, as in the previous reply. Use present tense unless the previous reply did otherwise.
- Length: as long as needed, usually one to four paragraphs. No headings, no lists, no options, no commands. Keep any @Name mentions.
- Do not repeat what the previous reply already said. Similes only when they are instantly clear; show feelings through action rather than explaining them.

${repetitionRules()}

Reply with the finished narration only: no preface, no comments.`;
    let user = '';
    if (ctx.prev) user += (de ? 'Zum Zusammenhang – die vorige Antwort, wie die Spieler sie gelesen haben (nicht wiederholen):\n' : 'For context – the previous reply as the players read it (do not repeat it):\n') + String(ctx.prev).slice(-2500) + '\n\n';
    if (ctx.state) user += (de ? 'Szenenstand (Ort, Tageszeit, wer und was wo ist – daran hältst du dich):\n' : 'Scene state (place, time of day, who and what is where – stick to it):\n') + ctx.state + '\n\n';
    if (ctx.cast && ctx.cast.length) user += (de ? 'Bekannte Figuren (Namen genau so schreiben, nie vertauschen): ' : 'Known characters (spell names exactly like this, never swap them): ') + ctx.cast.join('; ') + '\n\n';
    if (ctx.acts) user += (de ? 'Was die Spieler seitdem getan oder gesagt haben (darauf antwortet die Szene):\n' : 'What the players did or said since then (the scene answers this):\n') + String(ctx.acts).slice(-1500) + '\n\n';
    if (ctx.fix && ctx.fix.length && ctx.draft) user += (de ? 'Dein letzter Entwurf:\n' : 'Your last draft:\n') + String(ctx.draft) + '\n\n' + (de ? 'Schreib ihn noch einmal und ersetze dabei diese Sätze durch schlichte, klare Aussagen über das, was wirklich passiert (keine Vergleiche, nichts über das, was nicht passiert):\n' : 'Write it again and replace these sentences with plain statements of what actually happens:\n') + ctx.fix.map(x => '- ' + x).join('\n') + '\n\n';
    if (ctx.missing && ctx.missing.length) user += (de ? 'Im letzten Versuch fehlten diese Namen – sie müssen vorkommen: ' : 'Your last attempt left out these names – they must appear: ') + ctx.missing.join(', ') + '\n\n';
    user += (de ? 'NOTIZEN DER SPIELLEITUNG:\n' : 'GAME MASTER NOTES:\n') + String(notes);
    return [{ role: 'system', content: sys }, { role: 'user', content: user }];
  }
  /** Typische unverständliche Muster im deutschen Erzähltext (ohne KI erkennbar) – werden gezielt neu geschrieben */
  function styleFlags(text, lang) {
    if (lang === 'en') return [];
    const out = [];
    const sents = String(text || '').replace(/\n+/g, ' ').split(/(?<=[.!?…][“"»]?)\s+(?=[„"A-ZÄÖÜ])/);
    for (const raw of sents) {
      const s = raw.trim(); if (!s) continue;
      const plain = s.replace(/^[„"»]/, '');
      if (/\b(als wäre|als wären|als würde|als würden|als hätte|als hätten|als wollte|als wollten|als ob|wie jemand, der|wie bei jemandem, der|wie einer, der|wie eine, die)\b/i.test(s)) out.push(s);
      else if (/^(Kein|Keine|Keinen|Nicht ein|Ohne)\b/.test(plain) && !/[„"]/.test(s)) out.push(s);
      else if (/^Nicht\b[^.!?]*,\s*nicht\b/.test(plain)) out.push(s);
    }
    return [...new Set(out)].slice(0, 6);
  }
  /** Korrekturlesen: nur Fehler beheben (Rechtschreibung, Grammatik, Zeichensetzung, offensichtliche Lehnübersetzungen), Stil und Inhalt bleiben */
  function lightProofTask(text, lang) {
    const de = lang !== 'en';
    const sys = de ? `Du bist Korrektorin für deutschsprachige Rollenspiel-Erzählungen. Korrigiere im Text unten Fehler: Rechtschreibung, Grammatik, falsche Fälle und Artikel, Zeichensetzung, falsche Anführungszeichen und wörtlich aus dem Englischen übersetzte Wendungen.
- Dazu zählen auch Wörter, die es im Deutschen nicht gibt oder die hier falsch verwendet sind, und schiefe Verbindungen: Ersetze sie durch das übliche deutsche Wort (z. B. „Fußwerk im Sand“ → „Fußspuren im Sand“, „der Motor machte aus“ → „der Motor ging aus“, „sie nahm eine Entscheidung“ → „sie traf eine Entscheidung“).
- Verdrehte oder unvollständige Sätze stellst du so um, dass sie korrekt und verständlich sind.
- Springt der Text zwischen Zeitformen (Gegenwart/Vergangenheit) oder zwischen „du“ und „Sie“, gleiche ihn an die überwiegende Form an. Wörtliche Rede bleibt, wie sie ist.
- Schiefe oder unverständliche Vergleiche („wie …“, „als ob …“, „als wäre …“), die kein klares Bild ergeben, streichst du oder ersetzt sie durch eine schlichte Aussage.
- Ändere nie den Sinn. Orte, Gegenstände und Begriffe, die du nicht sicher verstehst (z. B. „am Band“ für ein Absperrband), lässt du stehen, statt zu raten.
- Alles, was korrekt und verständlich ist, bleibt Wort für Wort stehen. Glätte weder Ton noch Satzrhythmus: kurze Sätze, Dialoge und Absätze bleiben, wie sie sind. Inhalt, Länge und Absätze bleiben. Nichts hinzufügen, nichts weglassen.
- Markdown (**fett**, *kursiv*) und @Namen bleiben erhalten.
Gib den vollständigen Text bis zum letzten Satz zurück, nicht nur einen Teil.
Antworte nur mit dem korrigierten Text – ohne Vorbemerkung, ohne Kommentar, ohne Anführungszeichen oder Codeblock drumherum.`
      : `You are a proofreader for English tabletop role-playing narration. Fix only errors in the text below: spelling, grammar, punctuation and clearly wrong word choices.
- Keep style, wording, content, length and paragraphs as they are. Do not rephrase anything that is correct. Add nothing, drop nothing.
- Keep Markdown and any @Name mentions.
Return the complete text up to its last sentence, not just part of it.
Reply with the corrected text only: no preface, no comments, no quotes or code fences around it.`;
    return [{ role: 'system', content: sys }, { role: 'user', content: (de ? 'ZU ÜBERARBEITENDER TEXT:\n' : 'TEXT TO EDIT:\n') + String(text) }];
  }
  /** Antwort des Korrekturdurchgangs prüfen; bei Unsinn bleibt der Originaltext */
  function cleanProof(out, orig, repeats) {
    let t = stripThink(String(out || '')).trim();
    t = t.replace(/^```[a-z]*\s*\n?/i, '').replace(/\n?```\s*$/, '').trim();
    t = t.replace(/^(here is|here's|hier ist|hier der|korrigierte[rs]? text|corrected text)[^\n]*:\s*\n+/i, '').trim();
    if (/^["“„].*["”“]$/s.test(t) && !/^["“„]/.test(orig.trim())) t = t.slice(1, -1).trim();
    const o = String(orig || '').trim();
    t = t.replace(/^(ZU ÜBERARBEITENDER TEXT|TEXT TO EDIT)\s*:\s*/i, '').trim();
    // gestrichene Wiederholungen dürfen fehlen, sonst muss im Wesentlichen alles da sein
    const cut = (repeats || []).reduce((n, s) => n + String(s).length, 0);
    const base = Math.max(o.length * 0.4, o.length - cut);
    if (!t || t.length < base * 0.7 || t.length > o.length * 1.5 + 60) return o;
    // endet das Original sauber, die Fassung aber mitten im Satz → abgeschnitten
    const END = /[.!?…:;"“”»«'’*)\]–—-]\s*$/;
    if (END.test(o) && !END.test(t)) return o;
    return t;
  }

  const api = { storyTurns, gmAct, styleFlags, writeTask, beatsRules, lightProofTask, storyRules, progressState, modeOf, proofTask, cleanProof, repeatedSentences, dropRepeats, recentLines, germanStyleRules, pcNames, isPcName, systemPrompt, stateMessage, groupRules, oocTask, classTask, scenarioTask, openingTask, chronicleTask, parse, tryJson, visible, buildMessages, stripThink, worldGenesisTask, worldUpdateTask, parseWorld, wikiContext, wikiSlug, WIKI_KINDS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Keeper = api;
})(typeof window !== 'undefined' ? window : globalThis);
