// English and Dutch text, and the small store of display preferences.
// Entries are strings, or functions taking parameters. A few entries contain
// fixed <strong> markup; those are inserted as HTML, so any parameter that
// comes from the user must be escaped by the caller before it goes in.

// Preferences: { lang, theme, dataOpen, installDismissed }, kept apart from the games.
const PREFS_KEY = 'mahjong.prefs';

export function getPrefs() {
  try { return JSON.parse(localStorage.getItem(PREFS_KEY)) || {}; } catch { return {}; }
}

export function setPref(key, value) {
  const p = getPrefs();
  p[key] = value;
  localStorage.setItem(PREFS_KEY, JSON.stringify(p));
}

const plural = (n, one, many) => (n === 1 ? one : many);

const en = {
  locale: 'en-GB',
  winds: ['East', 'South', 'West', 'North'],
  round: (w) => `${w} round`,

  games: 'Games',
  backToGames: 'Back to games',
  subtitle: 'Scorekeeper',
  newGame: 'New game',
  noGames: 'No games yet. Start one to begin keeping score.',
  finished: 'Finished',
  hands: (n) => `${n} ${plural(n, 'turn', 'turns')}`,
  winner: 'Winner',
  leading: 'Leading',
  notStarted: 'Not started',

  yourData: 'Your data',
  dataText: 'Everything is stored only on this device. Save a backup after each session, and before clearing your browser.',
  saveBackup: 'Save backup',
  restoreBackup: 'Restore backup',
  lastBackup: (d) => `Last backup: ${d}.`,
  noBackupYet: 'No backup saved yet.',
  notBackedUp: (n) => `${n} ${plural(n, 'game', 'games')} changed since — save a backup.`,
  upToDate: 'Everything is backed up.',
  recentlyDeleted: 'Recently deleted',
  installAsApp: 'Install as an app',
  reminderTitle: 'Back up your scores.',
  reminderChanged: (n) => `${n} ${plural(n, 'game has', 'games have')} changed`,
  reminderSince: (d) => `since your last backup on ${d}.`,
  reminderNever: 'and you have never saved a backup.',
  later: 'Later',
  backupSaved: 'Backup saved',
  backupCheck: 'Did the backup file save?',
  backupCheckYes: 'Yes, saved',
  backupFailed: 'Could not save the backup',
  backupTitle: 'Mah Jong backup',
  restoredGames: (n) => `Restored ${n} ${plural(n, 'game', 'games')}`,
  errStorageFull: 'Could not save: this device’s storage is full or blocked. Save a backup now.',
  errBadFile: 'This is not a Mah Jong backup file.',
  errNoGames: 'No games found in this file.',

  gameName: 'Game name',
  gameNamePlaceholder: 'e.g. Christmas 2026',
  players: 'Players',
  playersHelp: 'Enter players in seating order, going round the table to the right.',
  player: (n) => `Player ${n}`,
  whoStartsEast: 'Who starts as East?',
  rollDice: 'Roll the dice for me',
  houseRules: 'House rules',
  startingPoints: 'Starting points',
  eastPays: 'East pays and receives',
  double: 'Double',
  normal: 'Normal',
  gameLength: 'Game length',
  fourWinds: 'Four winds (East to North)',
  twoWinds: 'Two winds (East and South)',
  oneWind: 'One wind (East only)',
  ruleLosersSettle: 'Players without Mah Jong pay each other the difference in their hand scores',
  ruleOwnScore: 'Each player also adds their own hand score to their total',
  ruleDraw: 'If nobody gets Mah Jong, East stays East for the next turn',
  startGame: 'Start game',
  diceSay: (name) => `The dice say ${name} starts as East`,

  gameOptions: 'Game options',
  scoresAtTable: 'Scores at the table',
  gameComplete: 'Game complete',
  handN: (n) => `Turn ${n}`,
  eastProgress: (k) => `${k} of the 4 players has been East this round`,
  wins: (name) => `${name} wins`,
  noHandsPlayed: 'No turns were played.',
  playedOn: (hands, day) => `${hands} played on ${day}.`,
  playedOver: (hands, n, from, to) => `${hands} played over ${n} days, from ${from} to ${to}.`,
  recordHandN: (n) => `Record turn ${n}`,
  whoMahJong: 'Who called Mah Jong?',
  drawChip: 'Draw · no Mah Jong',
  handScores: 'Hand scores',
  recordHand: 'Record turn',
  errChooseWinner: 'Choose who called Mah Jong, or choose Draw.',
  errWholeNumbers: 'Scores must be whole numbers of 0 or more.',
  errWinnerScore: 'Enter the score of the Mah Jong hand.',
  drawnTitle: 'Record a drawn turn?',
  calledMahJong: (name) => `${name} called Mah Jong`,
  noPointsChange: 'No points change.',
  staysEastSentence: (name) => `${name} stays East.`,
  dealPasses: 'The next player becomes East.',
  record: 'Record',
  cancel: 'Cancel',
  confirm: 'Confirm',
  lastHand: 'That was the last turn — game complete!',
  roundBegins: (round) => `${round} begins`,
  nowEast: (name) => `${name} is now East`,
  staysEast: (name) => `${name} stays East`,
  undo: 'Undo',
  handRemoved: 'Turn removed',
  history: 'History',
  hand: 'Turn',
  draw: 'draw',
  wasEast: (name) => `${name} was East`,
  deleteHand: 'Delete turn',
  save: 'Save',
  handUpdated: (n) => `Turn ${n} updated`,
  deleteHandQ: (n) => `Delete turn ${n}?`,
  recalcNote: 'Scores and winds after it will be recalculated.',
  delete: 'Delete',
  handDeleted: (n) => `Turn ${n} deleted`,
  handRestored: (n) => `Turn ${n} restored`,

  rulesForGame: 'Rules for this game',
  ruleStart: (p) => `Everyone starts with <strong>${p}</strong> points.`,
  rulePay: (mult) => `The other players each pay the Mah Jong winner their hand score${mult > 1 ? `; East pays and receives <strong>×${mult}</strong>` : ''}.`,
  ruleSettleOn: 'Players without Mah Jong pay each other the difference between their hand scores.',
  ruleSettleOff: 'Players without Mah Jong do not pay each other.',
  ruleOwnOn: 'Each player also adds their own hand score to their total.',
  ruleOwnOff: 'Players do not add their own hand score.',
  ruleDeal: (draw) => `East stays East after getting Mah Jong${draw ? ', or when nobody gets Mah Jong' : ''}. Otherwise the next player to the right becomes East.`,
  ruleEnd: (name, last) => `A wind round ends once all four players have been East and it is ${name}’s turn again. The game ends after the ${last}.`,
  finishNow: 'Finish game now',
  reopen: 'Reopen game',
  rename: 'Rename game',
  deleteGame: 'Delete game',
  done: 'Done',
  finishQ: 'Finish this game now?',
  finishBody: 'The current totals become the final result. You can reopen it later.',
  finishBtn: 'Finish game',
  deleteGameQ: (name) => `Delete “${name}”?`,
  deleteGameBody: (days) => `The game moves to <strong>Recently deleted</strong> on the home screen, where you can restore it for ${days} days.`,
  typeToConfirm: (name) => `Type <strong>${name}</strong> to confirm`,
  movedToBin: (name) => `“${name}” moved to Recently deleted`,
  gameRestored: (name) => `“${name}” restored`,

  binIntro: (days) => `Deleted games stay here for ${days} days, then are removed for good. They are also kept in any backup you save.`,
  daysLeft: (n) => `${n} ${plural(n, 'day', 'days')} left`,
  removedToday: 'Removed today',
  deletedOn: (d) => `Deleted ${d}`,
  restore: 'Restore',
  deleteForever: 'Delete forever',
  deleteForeverQ: (name) => `Delete “${name}” forever?`,
  deleteForeverBody: 'This cannot be undone. The game can only be recovered from a backup you saved earlier.',
  deletedForGood: 'Deleted for good',
  binEmpty: (days) => `Nothing here. Deleted games appear here for ${days} days.`,

  builtBy: 'Built by Arwen with Claude Opus 5.5',
  language: 'Language',
  lightMode: 'Switch to light mode',
  darkMode: 'Switch to dark mode',

  installTitle: 'Install Mah Jong as an app',
  installWhy: 'Installed, it opens full-screen from your home screen or dock, works without internet, and your device keeps your games more safely.',
  installHere: 'On this device',
  installOther: 'Other devices',
  installNow: 'Install now',
  dontShowAgain: 'Don’t show this again',
  close: 'Close',
  steps: {
    ios: { name: 'iPhone and iPad (Safari)', steps: ['Open this page in <strong>Safari</strong>.', 'Tap the <strong>Share</strong> button (a square with an arrow pointing up). On iPhone it is at the bottom, on iPad at the top.', 'Scroll down and tap <strong>Add to Home Screen</strong>.', 'Tap <strong>Add</strong>.'] },
    android: { name: 'Android (Chrome)', steps: ['Tap the <strong>⋮</strong> menu at the top right.', 'Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.', 'Tap <strong>Install</strong>.'] },
    desktop: { name: 'Computer (Chrome or Edge)', steps: ['Click the <strong>install</strong> icon at the right of the address bar (a screen with a down arrow). If you don’t see it, open the <strong>⋮</strong> or <strong>…</strong> menu.', 'Choose <strong>Install Mah Jong</strong> (Edge: <strong>Apps › Install this site as an app</strong>).', 'Click <strong>Install</strong>.'] },
    mac: { name: 'Mac (Safari)', steps: ['In the menu bar choose <strong>File › Add to Dock</strong>.', 'Click <strong>Add</strong>.'] },
  },
};

const nl = {
  locale: 'nl-NL',
  winds: ['Oost', 'Zuid', 'West', 'Noord'],
  round: (w) => `${w}ronde`,

  games: 'Spellen',
  backToGames: 'Terug naar spellen',
  subtitle: 'Scorebord',
  newGame: 'Nieuw spel',
  noGames: 'Nog geen spellen. Begin een spel om de score bij te houden.',
  finished: 'Afgelopen',
  hands: (n) => `${n} ${plural(n, 'beurt', 'beurten')}`,
  winner: 'Winnaar',
  leading: 'Aan kop',
  notStarted: 'Nog niet begonnen',

  yourData: 'Jouw gegevens',
  dataText: 'Alles wordt alleen op dit apparaat bewaard. Maak na elke speelavond een back-up, en ook voordat je je browsergegevens wist.',
  saveBackup: 'Back-up maken',
  restoreBackup: 'Back-up terugzetten',
  lastBackup: (d) => `Laatste back-up: ${d}.`,
  noBackupYet: 'Nog geen back-up gemaakt.',
  notBackedUp: (n) => `${n} ${plural(n, 'spel', 'spellen')} sindsdien gewijzigd — maak een back-up.`,
  upToDate: 'Alles staat in de back-up.',
  recentlyDeleted: 'Recent verwijderd',
  installAsApp: 'Installeren als app',
  reminderTitle: 'Maak een back-up van je scores.',
  reminderChanged: (n) => `${n} ${plural(n, 'spel is', 'spellen zijn')} gewijzigd`,
  reminderSince: (d) => `sinds je laatste back-up op ${d}.`,
  reminderNever: 'en je hebt nog nooit een back-up gemaakt.',
  later: 'Later',
  backupSaved: 'Back-up gemaakt',
  backupCheck: 'Is het back-upbestand opgeslagen?',
  backupCheckYes: 'Ja, opgeslagen',
  backupFailed: 'De back-up kon niet worden gemaakt',
  backupTitle: 'Mah Jong back-up',
  restoredGames: (n) => `${n} ${plural(n, 'spel', 'spellen')} teruggezet`,
  errStorageFull: 'Opslaan mislukt: de opslag van dit apparaat is vol of geblokkeerd. Maak nu een back-up.',
  errBadFile: 'Dit is geen Mah Jong back-upbestand.',
  errNoGames: 'Geen spellen gevonden in dit bestand.',

  gameName: 'Naam van het spel',
  gameNamePlaceholder: 'bijv. Kerst 2026',
  players: 'Spelers',
  playersHelp: 'Vul de spelers in volgens de zitplaatsen, rechtsom rond de tafel.',
  player: (n) => `Speler ${n}`,
  whoStartsEast: 'Wie begint als Oost?',
  rollDice: 'Gooi de dobbelstenen voor mij',
  houseRules: 'Huisregels',
  startingPoints: 'Startpunten',
  eastPays: 'Oost betaalt en ontvangt',
  double: 'Dubbel',
  normal: 'Normaal',
  gameLength: 'Lengte van het spel',
  fourWinds: 'Vier winden (Oost t/m Noord)',
  twoWinds: 'Twee winden (Oost en Zuid)',
  oneWind: 'Eén wind (alleen Oost)',
  ruleLosersSettle: 'Spelers zonder Mah Jong betalen elkaar het verschil in hun handscores',
  ruleOwnScore: 'Elke speler telt ook zijn eigen handscore bij zijn totaal op',
  ruleDraw: 'Als niemand Mah Jong heeft, blijft Oost ook de volgende beurt Oost',
  startGame: 'Start spel',
  diceSay: (name) => `De dobbelstenen zeggen: ${name} begint als Oost`,

  gameOptions: 'Spelopties',
  scoresAtTable: 'Scores aan tafel',
  gameComplete: 'Spel afgelopen',
  handN: (n) => `Beurt ${n}`,
  eastProgress: (k) => `${k} van de 4 spelers is deze ronde Oost geweest`,
  wins: (name) => `${name} wint`,
  noHandsPlayed: 'Er zijn geen beurten gespeeld.',
  playedOn: (hands, day) => `${hands} gespeeld op ${day}.`,
  playedOver: (hands, n, from, to) => `${hands} gespeeld over ${n} dagen, van ${from} tot ${to}.`,
  recordHandN: (n) => `Beurt ${n} invoeren`,
  whoMahJong: 'Wie heeft Mah Jong?',
  drawChip: 'Remise · geen Mah Jong',
  handScores: 'Handscores',
  recordHand: 'Opslaan',
  errChooseWinner: 'Kies wie Mah Jong heeft, of kies Remise.',
  errWholeNumbers: 'Scores moeten hele getallen van 0 of meer zijn.',
  errWinnerScore: 'Vul de score van de Mah Jong-hand in.',
  drawnTitle: 'Remise invoeren?',
  calledMahJong: (name) => `${name} heeft Mah Jong`,
  noPointsChange: 'Er veranderen geen punten.',
  staysEastSentence: (name) => `${name} blijft Oost.`,
  dealPasses: 'De volgende speler wordt Oost.',
  record: 'Invoeren',
  cancel: 'Annuleren',
  confirm: 'Bevestigen',
  lastHand: 'Dat was de laatste beurt — het spel is afgelopen!',
  roundBegins: (round) => `De ${round.toLowerCase()} begint`,
  nowEast: (name) => `${name} is nu Oost`,
  staysEast: (name) => `${name} blijft Oost`,
  undo: 'Ongedaan maken',
  handRemoved: 'Beurt verwijderd',
  history: 'Geschiedenis',
  hand: 'Beurt',
  draw: 'remise',
  wasEast: (name) => `${name} was Oost`,
  deleteHand: 'Beurt verwijderen',
  save: 'Opslaan',
  handUpdated: (n) => `Beurt ${n} aangepast`,
  deleteHandQ: (n) => `Beurt ${n} verwijderen?`,
  recalcNote: 'Scores en winden daarna worden opnieuw berekend.',
  delete: 'Verwijderen',
  handDeleted: (n) => `Beurt ${n} verwijderd`,
  handRestored: (n) => `Beurt ${n} teruggezet`,

  rulesForGame: 'Regels voor dit spel',
  ruleStart: (p) => `Iedereen begint met <strong>${p}</strong> punten.`,
  rulePay: (mult) => `De andere spelers betalen de winnaar elk zijn handscore${mult > 1 ? `; Oost betaalt en ontvangt <strong>×${mult}</strong>` : ''}.`,
  ruleSettleOn: 'Spelers zonder Mah Jong betalen elkaar het verschil tussen hun handscores.',
  ruleSettleOff: 'Spelers zonder Mah Jong betalen elkaar niet.',
  ruleOwnOn: 'Elke speler telt ook zijn eigen handscore bij zijn totaal op.',
  ruleOwnOff: 'Spelers tellen hun eigen handscore niet op.',
  ruleDeal: (draw) => `Oost blijft Oost na Mah Jong${draw ? ', of als niemand Mah Jong heeft' : ''}. Anders wordt de volgende speler rechts Oost.`,
  ruleEnd: (name, last) => `Een windronde is klaar als alle vier spelers Oost zijn geweest en ${name} weer Oost zou worden. Het spel eindigt na de ${last.toLowerCase()}.`,
  finishNow: 'Spel nu beëindigen',
  reopen: 'Spel heropenen',
  rename: 'Naam wijzigen',
  deleteGame: 'Spel verwijderen',
  done: 'Klaar',
  finishQ: 'Dit spel nu beëindigen?',
  finishBody: 'De huidige stand wordt de eindstand. Je kunt het spel later heropenen.',
  finishBtn: 'Spel beëindigen',
  deleteGameQ: (name) => `“${name}” verwijderen?`,
  deleteGameBody: (days) => `Het spel gaat naar <strong>Recent verwijderd</strong> op het beginscherm, waar je het ${days} dagen lang kunt terugzetten.`,
  typeToConfirm: (name) => `Typ <strong>${name}</strong> om te bevestigen`,
  movedToBin: (name) => `“${name}” staat nu bij Recent verwijderd`,
  gameRestored: (name) => `“${name}” teruggezet`,

  binIntro: (days) => `Verwijderde spellen blijven hier ${days} dagen staan en worden daarna definitief verwijderd. Ze staan ook in elke back-up die je maakt.`,
  daysLeft: (n) => `nog ${n} ${plural(n, 'dag', 'dagen')}`,
  removedToday: 'Wordt vandaag verwijderd',
  deletedOn: (d) => `Verwijderd op ${d}`,
  restore: 'Terugzetten',
  deleteForever: 'Definitief verwijderen',
  deleteForeverQ: (name) => `“${name}” definitief verwijderen?`,
  deleteForeverBody: 'Dit kan niet ongedaan worden gemaakt. Het spel is alleen terug te halen uit een eerder gemaakte back-up.',
  deletedForGood: 'Definitief verwijderd',
  binEmpty: (days) => `Niets te zien. Verwijderde spellen staan hier ${days} dagen.`,

  builtBy: 'Gemaakt door Arwen met Claude Opus 5.5',
  language: 'Taal',
  lightMode: 'Naar lichte modus',
  darkMode: 'Naar donkere modus',

  installTitle: 'Installeer Mah Jong als app',
  installWhy: 'Als webapp opent het scorebord schermvullend vanaf je beginscherm of Dock en werkt zonder internet. Je apparaat bewaart je spellen dan ook veiliger.',
  installHere: 'Op dit apparaat',
  installOther: 'Andere apparaten',
  installNow: 'Nu installeren',
  dontShowAgain: 'Niet meer tonen',
  close: 'Sluiten',
  steps: {
    ios: { name: 'iPhone en iPad (Safari)', steps: ['Open deze pagina in <strong>Safari</strong>.', 'Tik op de <strong>Deel</strong>-knop (een vierkant met een pijl omhoog). Op de iPhone staat die onderaan, op de iPad bovenaan.', 'Scroll omlaag en tik op <strong>Zet op beginscherm</strong>.', 'Tik op <strong>Voeg toe</strong>.'] },
    android: { name: 'Android (Chrome)', steps: ['Tik rechtsboven op het menu <strong>⋮</strong>.', 'Tik op <strong>App installeren</strong> of <strong>Toevoegen aan startscherm</strong>.', 'Tik op <strong>Installeren</strong>.'] },
    desktop: { name: 'Computer (Chrome of Edge)', steps: ['Klik rechts in de adresbalk op het <strong>installatie</strong>-icoon (een scherm met een pijl omlaag). Zie je het niet, open dan het menu <strong>⋮</strong> of <strong>…</strong>.', 'Kies <strong>Mah Jong installeren</strong> (Edge: <strong>Apps › Deze site installeren als app</strong>).', 'Klik op <strong>Installeren</strong>.'] },
    mac: { name: 'Mac (Safari)', steps: ['Kies in de menubalk <strong>Archief › Voeg toe aan Dock</strong>.', 'Klik op <strong>Voeg toe</strong>.'] },
  },
};

// To add a language: copy `en`, translate it, and add it here and to LANGUAGES.
const DICTS = { en, nl };
export const LANGUAGES = [['en', 'English'], ['nl', 'Nederlands']];

/** The chosen language, or the browser's language when none is chosen. */
export function currentLang() {
  const saved = getPrefs().lang;
  if (DICTS[saved]) return saved;
  return (navigator.language || '').toLowerCase().startsWith('nl') ? 'nl' : 'en';
}

let dict = DICTS[currentLang()];

export function setLang(lang) {
  if (!DICTS[lang]) return;
  setPref('lang', lang);
  dict = DICTS[lang];
  document.documentElement.lang = lang;
}

document.documentElement.lang = currentLang();

/** Translate: t('key') or t('key', arg1, arg2) for entries that take parameters. */
export function t(key, ...args) {
  const v = dict[key] ?? en[key];
  return typeof v === 'function' ? v(...args) : v;
}

export const locale = () => dict.locale;
export const windName = (i) => dict.winds[i];
export const roundName = (i) => dict.round(dict.winds[i]);
