// Saving games on this device (in the browser's localStorage), the Recently
// deleted bin, and backups. Nothing leaves the device unless the user saves a backup.
//
// Stored under KEY as: { version: 1, games: [game, …], meta: { lastBackupAt, snoozeUntil } }
// A game: { id, name, players[4], firstDealer, rules, createdAt, updatedAt,
//           finishedManually, deletedAt?, hands: [{ id, at, scores[4], winner }] }
// Totals, winds and dealer are never stored: rules.js works them out from the hands.
import { normaliseRules } from './rules.js';

const KEY = 'mahjong.v1';
export const BIN_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;

// Limits for restored files, so a damaged or hostile file can't fill the device.
const MAX_GAMES = 500;
const MAX_HANDS = 2000;
const MAX_SCORE = 1_000_000;

// Errors carry a code; the screens show the message in the user's language.
function codedError(code) {
  return Object.assign(new Error(code), { code });
}

/** Reads everything from storage. A missing or damaged entry gives an empty store. */
function read() {
  let data;
  try { data = JSON.parse(localStorage.getItem(KEY)); } catch { /* corrupted: handled below */ }
  if (!data || !Array.isArray(data.games)) data = { version: 1, games: [] };
  if (!data.meta || typeof data.meta !== 'object') data.meta = {};
  return data;
}

/** Saves everything; throws 'storage-full' if the browser refuses. */
function write(data) {
  // Games in the bin for longer than BIN_DAYS are removed for good.
  const cutoff = Date.now() - BIN_DAYS * DAY;
  data.games = data.games.filter((g) => !g.deletedAt || Date.parse(g.deletedAt) > cutoff);
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    throw codedError('storage-full');
  }
}

/**
 * Calls fn when another open tab or window of the app saves. Changes made in
 * this tab don't call it: the screen redraws itself after its own changes.
 */
export function onOtherTabChange(fn) {
  window.addEventListener('storage', (e) => { if (e.key === KEY) fn(); });
}

/** A random id for a game or turn. */
export function newId() {
  return crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
}

const byUpdated = (a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '');

/** Games not in the bin, most recently played first. */
export function listGames() {
  return read().games.filter((g) => !g.deletedAt).sort(byUpdated);
}

/** Games in the bin, most recently deleted first. */
export function listDeleted() {
  const cutoff = Date.now() - BIN_DAYS * DAY;
  return read().games
    .filter((g) => g.deletedAt && Date.parse(g.deletedAt) > cutoff)
    .sort((a, b) => b.deletedAt.localeCompare(a.deletedAt));
}

/** days left before a binned game is removed for good */
export function daysLeft(game) {
  return Math.max(0, Math.ceil((Date.parse(game.deletedAt) + BIN_DAYS * DAY - Date.now()) / DAY));
}

/** One game by id, or null if it doesn't exist or is in the bin. */
export function getGame(id) {
  return read().games.find((g) => g.id === id && !g.deletedAt) || null;
}

/** Adds or replaces a game and stamps it with the time. */
export function saveGame(game) {
  const data = read();
  game.updatedAt = new Date().toISOString();
  const i = data.games.findIndex((g) => g.id === game.id);
  if (i >= 0) data.games[i] = game; else data.games.push(game);
  write(data);
  return game;
}

function setDeleted(id, deletedAt) {
  const data = read();
  const g = data.games.find((x) => x.id === id);
  if (!g) return;
  if (deletedAt) g.deletedAt = deletedAt; else delete g.deletedAt;
  g.updatedAt = new Date().toISOString();
  write(data);
}

/** Moves a game to the Recently deleted bin. */
export function binGame(id) { setDeleted(id, new Date().toISOString()); }

/** Takes a game back out of the bin. */
export function restoreGame(id) { setDeleted(id, null); }

/** Permanently removes a game that is already in the bin. */
export function deleteForever(id) {
  const data = read();
  data.games = data.games.filter((g) => !(g.id === id && g.deletedAt));
  write(data);
}

// Asks the browser not to clear our storage under pressure (and, in Safari,
// home-screen installs are exempt from the 7-day cleanup of website data).
export async function requestPersistence() {
  try {
    if (navigator.storage && navigator.storage.persist) {
      if (await navigator.storage.persisted()) return true;
      return await navigator.storage.persist();
    }
  } catch { /* not supported */ }
  return false;
}

// ---- Backup reminders ----

/** Games changed since the last backup (including binned ones, which a backup also holds). */
export function backupStatus() {
  const data = read();
  const last = data.meta.lastBackupAt || '';
  const changed = data.games.filter((g) => (g.updatedAt || '') > last && (g.hands?.length || g.deletedAt));
  const snoozed = (data.meta.snoozeUntil || '') > new Date().toISOString();
  return { lastBackupAt: last || null, changed: changed.length, snoozed };
}

/** Records that a backup was just saved. */
export function markBackedUp() {
  const data = read();
  data.meta.lastBackupAt = new Date().toISOString();
  delete data.meta.snoozeUntil;
  write(data);
}

/** "Later" on the reminder: hide it for a while. */
export function snoozeBackup(hours = 12) {
  const data = read();
  data.meta.snoozeUntil = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
  write(data);
}

// ---- Backup and restore ----

/** All games, including those in the bin, as the text of a backup file. */
export function exportAll() {
  const { games } = read();
  return JSON.stringify({ app: 'mahjong-scorekeeper', version: 1, exportedAt: new Date().toISOString(), games }, null, 2);
}

/** Validates an imported file and merges its games in. Returns number of games imported. */
export function importAll(text) {
  let parsed;
  try { parsed = JSON.parse(text); } catch { throw codedError('bad-file'); }
  if (!parsed || !Array.isArray(parsed.games)) throw codedError('bad-file');
  const clean = parsed.games.slice(0, MAX_GAMES).map(sanitiseGame).filter(Boolean);
  if (!clean.length) throw codedError('no-games');
  const data = read();
  const index = new Map(data.games.map((g, i) => [g.id, i]));
  for (const g of clean) {
    const i = index.get(g.id);
    // Never let an older backup overwrite newer play on this device.
    if (i === undefined) { index.set(g.id, data.games.length); data.games.push(g); }
    else if (g.updatedAt >= (data.games[i].updatedAt || '')) data.games[i] = g;
  }
  write(data);
  return clean.length;
}

// A string of at most `max` characters, or '' for anything that isn't a string.
function str(v, max = 60) {
  return typeof v === 'string' ? v.slice(0, max) : '';
}

// A date-time string, or `fallback` if it isn't one.
function isoDate(v, fallback) {
  const s = str(v, 40);
  return s && !Number.isNaN(Date.parse(s)) ? s : fallback;
}

/**
 * Rebuilds a game from a restored file, keeping only known fields with the
 * right types and sizes. Returns null if it can't be a game.
 */
function sanitiseGame(g) {
  if (!g || typeof g !== 'object' || !Array.isArray(g.players) || g.players.length !== 4) return null;
  const hands = Array.isArray(g.hands) ? g.hands : [];
  const now = new Date().toISOString();
  const clean = {
    id: str(g.id, 80) || newId(),
    name: str(g.name) || 'Imported game',
    players: g.players.map((p) => str(p, 30) || 'Player'),
    firstDealer: [0, 1, 2, 3].includes(g.firstDealer) ? g.firstDealer : 0,
    rules: normaliseRules(g.rules),
    createdAt: isoDate(g.createdAt, now),
    updatedAt: isoDate(g.updatedAt, now),
    finishedManually: !!g.finishedManually,
    hands: hands
      .slice(0, MAX_HANDS)
      .filter((h) => h && Array.isArray(h.scores) && h.scores.length === 4)
      .map((h) => ({
        id: str(h.id, 80) || newId(),
        at: isoDate(h.at, now),
        scores: h.scores.map(score),
        winner: [0, 1, 2, 3].includes(h.winner) ? h.winner : null,
      })),
  };
  const deletedAt = isoDate(g.deletedAt, '');
  if (deletedAt) clean.deletedAt = deletedAt;
  return clean;
}

// A hand score: a whole number from 0 to MAX_SCORE.
function score(v) {
  const n = Math.trunc(Number(v));
  return Number.isFinite(n) ? Math.min(MAX_SCORE, Math.max(0, n)) : 0;
}
