// The screens of the app: home, new game, game, recently deleted, plus the shared
// header, dialogs and messages. Screens are plain HTML strings put into #app;
// every value that comes from the user or from storage goes through esc() first.
//
//   rules.js  scoring and wind rotation (no storage, no screen)
//   store.js  saving games on this device, backups
//   i18n.js   English and Dutch text, and the small preferences store

import { WIND_CHARS, DEFAULT_RULES, normaliseRules, settleHand, replay, ranking } from './rules.js';
import * as store from './store.js';
import { t, locale, windName, roundName, currentLang, setLang, getPrefs, setPref, LANGUAGES } from './i18n.js';

const app = document.getElementById('app');

// A restore file bigger than this is certainly not one of our backups.
const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

// Backup state for the screen being drawn. Read once per render() rather than
// by every part of the page that shows it.
let backup = store.backupStatus();

// ---------- helpers ----------

/** Makes text safe to put inside HTML. */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Numbers and dates in the current language.
const fmt = (n) => n.toLocaleString(locale());
const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '±') + fmt(Math.abs(n));
const tone = (n) => (n > 0 ? 'up' : n < 0 ? 'down' : 'even');
const dayKey = (iso) => iso.slice(0, 10);
const dayLabel = (iso) => new Date(iso).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const shortDate = (iso) => new Date(iso).toLocaleDateString(locale(), { day: 'numeric', month: 'long' });
const timeLabel = (iso) => new Date(iso).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });

/** A small mah jong tile showing one character, drawn in CSS. */
function tile(char, cls = '') {
  return `<span class="tile ${cls}" aria-hidden="true">${char}</span>`;
}

// Shorthand for finding elements, inside #app unless another root is given.
function $(sel, root = app) { return root.querySelector(sel); }
function $$(sel, root = app) { return [...root.querySelectorAll(sel)]; }

/** Goes to a screen, or redraws it when we're already there. */
function navigate(hash) {
  if (location.hash === hash) render(); else location.hash = hash;
}

// ---------- header buttons: language, theme, install, backup, game menu ----------

// Icons are inline SVG so the app needs no extra files or icon fonts.
const FLAGS = {
  nl: '<svg viewBox="0 0 9 6" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="9" height="6" fill="#21468B"/><rect width="9" height="4" fill="#fff"/><rect width="9" height="2" fill="#AE1C28"/></svg>',
  en: '<svg viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="60" height="30" fill="#012169"/><path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" stroke-width="6"/><path d="M0,0 L60,30 M60,0 L0,30" stroke="#C8102E" stroke-width="2"/><path d="M30,0 v30 M0,15 h60" stroke="#fff" stroke-width="10"/><path d="M30,0 v30 M0,15 h60" stroke="#C8102E" stroke-width="6"/></svg>',
};
const SUN_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const MOON_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';
// A phone with an arrow coming down into it: "install on this device".
const INSTALL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M12 6.5v7"/><path d="m9 10.5 3 3 3-3"/><path d="M10.5 18.5h3"/></svg>';
// A floppy disk: "save", so it can't be mistaken for the install icon.
const BACKUP_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M7 3v5h8V3"/><rect x="7" y="13" width="10" height="8" rx="1"/></svg>';

/** The row of round buttons at the top right of every screen. */
function headerActions(withMenu = false) {
  const cur = currentLang();
  const curName = LANGUAGES.find(([code]) => code === cur)[1];
  return `
    <div class="top-actions">
      <div class="lang-menu">
        <button class="icon-btn flag-btn" data-lang-toggle aria-haspopup="menu" aria-expanded="false" aria-label="${esc(t('language'))}: ${curName}" title="${esc(t('language'))}: ${curName}">${FLAGS[cur]}</button>
        <div class="lang-list" role="menu" hidden>
          ${LANGUAGES.map(([code, name]) => `
            <button role="menuitemradio" aria-checked="${code === cur}" class="lang-item ${code === cur ? 'current' : ''}" data-lang="${code}">
              ${FLAGS[code]}<span>${name}</span>${code === cur ? '<span class="tick" aria-hidden="true">✓</span>' : ''}
            </button>`).join('')}
        </div>
      </div>
      ${themeButton()}
      ${isInstalled() ? '' : `<button class="icon-btn" data-install aria-label="${esc(t('installAsApp'))}" title="${esc(t('installAsApp'))}">${INSTALL_ICON}</button>`}
      ${backupButton()}
      ${withMenu ? `<button class="icon-btn" id="menu" aria-label="${esc(t('gameOptions'))}" title="${esc(t('gameOptions'))}">⋯</button>` : ''}
    </div>`;
}

// Shows the current theme's icon; tapping switches to the other one.
function themeButton() {
  const dark = self.mahjongTheme.current() === 'dark';
  const label = esc(t(dark ? 'lightMode' : 'darkMode'));
  return `<button class="icon-btn theme-btn" data-theme-toggle aria-label="${label}" title="${label}">${dark ? MOON_ICON : SUN_ICON}</button>`;
}

// The header backup button gets a red dot while games have changed since the last backup.
function backupButton() {
  const { changed } = backup;
  const label = esc(changed ? `${t('saveBackup')} · ${t('notBackedUp', changed)}` : t('saveBackup'));
  return `<button class="icon-btn backup-btn ${changed ? 'pending' : ''}" data-backup aria-label="${label}" title="${label}">${BACKUP_ICON}</button>`;
}

// One line in "Your data": when the last backup was, and whether anything changed since.
function backupStateLine() {
  const { lastBackupAt, changed } = backup;
  if (!lastBackupAt && !changed) return '';
  const when = lastBackupAt
    ? t('lastBackup', new Date(lastBackupAt).toLocaleString(locale(), { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }))
    : t('noBackupYet');
  const state = changed ? t('notBackedUp', changed) : t('upToDate');
  return `<p class="backup-state ${changed ? 'pending' : 'ok'}"><span class="dot" aria-hidden="true"></span><span>${esc(when)} <strong>${esc(state)}</strong></span></p>`;
}

/** Header for every screen except home: back link, title, buttons. */
function topbar(title, withMenu = false) {
  return `
    <nav class="topbar">
      <a href="#/" class="back" aria-label="${esc(t('backToGames'))}">‹ <span class="back-text">${esc(t('games'))}</span></a>
      <span class="topbar-title">${esc(title)}</span>
      ${headerActions(withMenu)}
    </nav>`;
}

/** Connects the header buttons and the backup reminder after a screen is drawn. */
function wireShared() {
  $$('.lang-menu').forEach((menu) => {
    const toggle = menu.querySelector('[data-lang-toggle]');
    const list = menu.querySelector('.lang-list');
    const close = () => { list.hidden = true; toggle.setAttribute('aria-expanded', 'false'); };
    toggle.onclick = (e) => {
      e.stopPropagation();
      const opening = list.hidden;
      list.hidden = !opening;
      toggle.setAttribute('aria-expanded', String(opening));
      if (opening) list.querySelector('.current')?.focus();
    };
    list.querySelectorAll('[data-lang]').forEach((b) => {
      b.onclick = () => {
        close();
        if (b.dataset.lang !== currentLang()) { setLang(b.dataset.lang); updateFooter(); render(); }
      };
    });
    menu.addEventListener('keydown', (e) => { if (e.key === 'Escape') { close(); toggle.focus(); } });
  });
  $$('[data-backup]').forEach((b) => { b.onclick = saveBackup; });
  $$('[data-install]').forEach((b) => { b.onclick = showInstall; });
  $$('[data-snooze]').forEach((b) => { b.onclick = () => { store.snoozeBackup(12); render(); }; });
  $$('[data-theme-toggle]').forEach((b) => {
    b.onclick = () => {
      self.mahjongTheme.set(self.mahjongTheme.current() === 'dark' ? 'light' : 'dark');
      // Swap in the new icon and label; the click handler stays the same.
      const fresh = document.createElement('template');
      fresh.innerHTML = themeButton();
      const next = fresh.content.firstElementChild;
      b.innerHTML = next.innerHTML;
      b.setAttribute('aria-label', next.getAttribute('aria-label'));
      b.title = next.title;
    };
  });
}

/** Footer text follows the version and the chosen language. */
function updateFooter() {
  document.getElementById('app-version').textContent = self.APP_VERSION || '';
  document.getElementById('built-by').textContent = t('builtBy');
}

// ---------- dialogs ----------

/**
 * Shows a sheet over the page. It closes with Escape, a tap outside it, or
 * dlg.close(), and removes itself afterwards. `html` must already be escaped.
 */
function openDialog(html) {
  const dlg = document.createElement('dialog');
  dlg.className = 'sheet';
  dlg.innerHTML = html;
  document.body.appendChild(dlg);
  dlg.addEventListener('close', () => dlg.remove());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.showModal();
  return dlg;
}

/**
 * Confirmation sheet; resolves to true when confirmed. `body` is HTML and must
 * already be escaped. With `typeToConfirm`, the confirm button only works once
 * that exact text (ignoring case and surrounding spaces) has been typed.
 */
function confirmDialog({ title, body = '', ok = t('confirm'), danger = false, typeToConfirm = null }) {
  return new Promise((resolve) => {
    const dlg = openDialog(`
      <form method="dialog" class="sheet-body">
        <h2>${esc(title)}</h2>
        ${body}
        ${typeToConfirm === null ? '' : `
          <label class="field type-confirm"><span>${t('typeToConfirm', esc(typeToConfirm))}</span>
            <input name="confirm" autocomplete="off" autocapitalize="off" spellcheck="false"></label>`}
        <div class="actions">
          <button value="cancel" class="btn ghost">${esc(t('cancel'))}</button>
          <button value="ok" class="btn ${danger ? 'danger' : 'primary'}" ${typeToConfirm === null ? '' : 'disabled'}>${esc(ok)}</button>
        </div>
      </form>`);
    if (typeToConfirm !== null) {
      const input = dlg.querySelector('input[name="confirm"]');
      const okBtn = dlg.querySelector('button[value="ok"]');
      const matches = () => input.value.trim().toLowerCase() === typeToConfirm.trim().toLowerCase();
      input.addEventListener('input', () => { okBtn.disabled = !matches(); });
      // Enter would otherwise trigger the first button (Cancel).
      input.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        if (matches()) dlg.close('ok');
      });
      dlg.querySelector('form').addEventListener('submit', (e) => { if (!matches()) e.preventDefault(); });
      input.focus();
    }
    dlg.addEventListener('close', () => resolve(dlg.returnValue === 'ok'));
  });
}

let currentToast = null;

/** Short message at the bottom of the screen, optionally with an action such as Undo. */
function toast(msg, { action, onAction, duration } = {}) {
  currentToast?.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  const text = document.createElement('span');
  text.textContent = msg;
  el.appendChild(text);
  if (action) {
    const btn = document.createElement('button');
    btn.className = 'toast-action';
    btn.textContent = action;
    btn.onclick = () => { el.remove(); onAction(); };
    el.appendChild(btn);
  }
  document.body.appendChild(el);
  currentToast = el;
  const ms = duration ?? (action ? 7000 : 2200);
  setTimeout(() => el.classList.add('out'), ms);
  setTimeout(() => { el.remove(); if (currentToast === el) currentToast = null; }, ms + 500);
}

// Error codes from store.js and the message shown for each.
const ERROR_TEXT = { 'storage-full': 'errStorageFull', 'bad-file': 'errBadFile', 'no-games': 'errNoGames' };

// Storage errors (for example a full device) must never pass silently.
const showError = (err) => { if (err?.code === 'storage-full') toast(t('errStorageFull'), { duration: 8000 }); };
window.addEventListener('error', (e) => showError(e.error));
window.addEventListener('unhandledrejection', (e) => showError(e.reason));

// ---------- backups ----------

/**
 * Saves all games as a .json file. The backup only counts as made (and the red
 * dots go away) once we know the file was really kept.
 */
async function saveBackup() {
  const name = `mahjong-backup-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([store.exportAll()], name, { type: 'application/json' });
  const touch = matchMedia('(pointer: coarse)').matches;
  try {
    if (touch && navigator.canShare?.({ files: [file] })) {
      // iPhone, iPad, Android: the Share sheet lets you save to Files/iCloud, AirDrop or email it.
      // Closing the sheet without choosing anything rejects, so only a real share counts.
      await navigator.share({ files: [file], title: t('backupTitle') });
    } else if (self.showSaveFilePicker) {
      // Chrome and Edge on a computer: a Save dialog that tells us the file was really written.
      const handle = await showSaveFilePicker({
        suggestedName: name,
        types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }],
      });
      const out = await handle.createWritable();
      await out.write(file);
      await out.close();
    } else {
      // Safari and Firefox: a plain download. The page can't see whether it was kept,
      // so the backup only counts once someone confirms it.
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      toast(t('backupCheck'), {
        action: t('backupCheckYes'),
        duration: 15000,
        onAction: () => { store.markBackedUp(); render(); toast(t('backupSaved')); },
      });
      return;
    }
  } catch (err) {
    if (err?.name === 'AbortError') return; // closed the Share sheet or Save dialog without saving
    toast(t('backupFailed'));
    return;
  }
  store.markBackedUp();
  render();
  toast(t('backupSaved'));
}

/**
 * The large "Back up your scores" panel. Shown only when games have changed,
 * the last backup is at least 12 hours old (or there is none), and nobody
 * tapped Later in the past 12 hours.
 */
function backupReminder() {
  const st = backup;
  if (!st.changed || st.snoozed) return '';
  if (st.lastBackupAt && Date.now() - Date.parse(st.lastBackupAt) < 12 * 60 * 60 * 1000) return '';
  const since = st.lastBackupAt ? t('reminderSince', shortDate(st.lastBackupAt)) : t('reminderNever');
  return `
    <section class="reminder" role="note">
      <p><strong>${esc(t('reminderTitle'))}</strong> ${esc(t('reminderChanged', st.changed))} ${esc(since)}</p>
      <div class="row">
        <button class="btn primary" data-backup>${esc(t('saveBackup'))}</button>
        <button class="btn ghost" data-snooze>${esc(t('later'))}</button>
      </div>
    </section>`;
}

// ---------- install as an app ----------

// Chrome and Edge offer their own install prompt; we keep it for the "Install now" button.
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; });
window.addEventListener('appinstalled', () => { deferredInstall = null; });

const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

/** Which install steps to show first. iPads report themselves as a Mac, hence the touch check. */
function detectPlatform() {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox/.test(ua)) return 'mac';
  return 'desktop';
}

// Install steps come from i18n.js and contain only fixed <strong> markup.
function stepsHtml(key) {
  const p = t('steps')[key];
  return `<ol class="steps">${p.steps.map((s) => `<li>${s}</li>`).join('')}</ol>`;
}

/** The "Install as an app" popup, with steps for this device first. */
function showInstall() {
  const here = detectPlatform();
  const others = ['ios', 'android', 'desktop', 'mac'].filter((k) => k !== here);
  const steps = t('steps');
  const dlg = openDialog(`
    <div class="sheet-body install">
      <div class="install-head">${tile('中', 'sm red')}<h2>${esc(t('installTitle'))}</h2></div>
      <p class="muted">${esc(t('installWhy'))}</p>
      ${deferredInstall ? `<button class="btn primary block" id="install-now">${esc(t('installNow'))}</button>` : ''}
      <h3>${esc(t('installHere'))}: ${esc(steps[here].name)}</h3>
      ${stepsHtml(here)}
      <details class="other-devices">
        <summary>${esc(t('installOther'))}</summary>
        ${others.map((k) => `<h4>${esc(steps[k].name)}</h4>${stepsHtml(k)}`).join('')}
      </details>
      <div class="actions spread">
        <label class="check"><input type="checkbox" id="dont-show" ${getPrefs().installDismissed ? 'checked' : ''}> ${esc(t('dontShowAgain'))}</label>
        <button class="btn primary" id="install-close">${esc(t('close'))}</button>
      </div>
    </div>`);
  dlg.addEventListener('close', () => setPref('installDismissed', $('#dont-show', dlg).checked));
  $('#install-close', dlg).onclick = () => dlg.close();
  $('#install-now', dlg)?.addEventListener('click', async () => {
    const installPrompt = deferredInstall;
    deferredInstall = null;
    dlg.close();
    installPrompt.prompt();
    await installPrompt.userChoice.catch(() => {});
  });
}

/** Offers the install popup once per visit, until someone ticks "Don't show this again". */
function maybeShowInstall() {
  if (isInstalled() || getPrefs().installDismissed || sessionStorage.getItem('mahjong.installShown')) return;
  sessionStorage.setItem('mahjong.installShown', '1');
  setTimeout(() => { if (!document.querySelector('dialog[open]')) showInstall(); }, 1200);
}

// ---------- router ----------

// Screens: #/ (home), #/new, #/game/<id>, #/deleted.
let lastHash = null;

/** Draws the screen for the current address. Goes back to the top only on a new screen. */
function render() {
  const hash = location.hash || '#/';
  const [, route, id] = hash.split('/');
  if (hash !== lastHash) window.scrollTo(0, 0);
  lastHash = hash;
  backup = store.backupStatus();
  if (route === 'new') renderNew();
  else if (route === 'deleted') renderDeleted();
  else {
    const game = route === 'game' && id ? store.getGame(decodeURIComponent(id)) : null;
    if (game) renderGame(game); else renderHome();
  }
  wireShared();
}

window.addEventListener('hashchange', render);
// Close an open language menu when clicking anywhere else.
document.addEventListener('click', (e) => {
  document.querySelectorAll('.lang-menu').forEach((menu) => {
    if (menu.contains(e.target)) return;
    menu.querySelector('.lang-list').hidden = true;
    menu.querySelector('[data-lang-toggle]').setAttribute('aria-expanded', 'false');
  });
});
store.onOtherTabChange(() => {
  // Another tab or window of the app saved something. Redraw, but never wipe a
  // turn someone is typing or a dialog they have open.
  if (document.activeElement?.matches('input, select')) return;
  if (!document.querySelector('dialog[open]')) render();
});

// ---------- home ----------

function renderHome() {
  const games = store.listGames();
  const reminder = backupReminder();
  const deletedCount = store.listDeleted().length;
  const cards = games.map((g) => {
    const s = replay(g);
    const leader = ranking(s.totals)[0];
    const status = s.finished
      ? `<span class="badge done">${esc(t('finished'))}</span>`
      : `<span class="badge live">${tile(WIND_CHARS[s.windIndex], 'xs')} ${esc(roundName(s.windIndex))}</span>`;
    return `
      <div class="game-card-wrap">
      <a class="game-card" href="#/game/${encodeURIComponent(g.id)}">
        <div class="game-card-top">
          <h3>${esc(g.name)}</h3>
          ${status}
        </div>
        <p class="muted">${g.players.map(esc).join(' · ')}</p>
        <p class="meta">
          <span>${esc(t('hands', s.rows.length))}</span>
          <span>${s.rows.length ? `${esc(s.finished ? t('winner') : t('leading'))}: <strong>${esc(g.players[leader])}</strong> ${fmt(s.totals[leader])}` : esc(t('notStarted'))}</span>
          <span>${esc(new Date(g.updatedAt).toLocaleDateString(locale(), { day: 'numeric', month: 'short' }))}</span>
        </p>
      </a>
      <button class="card-delete" data-delete-game="${esc(g.id)}" aria-label="${esc(t('deleteGame'))}: ${esc(g.name)}" title="${esc(t('deleteGame'))}">×</button>
      </div>`;
  }).join('');

  app.innerHTML = `
    <div class="corner-actions">${headerActions(false)}</div>
    <header class="hero">
      <div class="seal" aria-hidden="true"><span>麻</span><span>將</span></div>
      <h1>Mah Jong</h1>
      <p class="subtitle">${esc(t('subtitle'))}</p>
    </header>
    <main class="wrap">
      ${reminder}
      <a class="btn primary block" href="#/new">${tile('中', 'xs red')} ${esc(t('newGame'))}</a>
      <section class="games">
        ${games.length ? cards : `<div class="empty">${tile('發', 'lg green')}<p>${esc(t('noGames'))}</p></div>`}
      </section>
      <details class="panel quiet data-panel" ${getPrefs().dataOpen && !reminder ? 'open' : ''}>
        <summary><h2>${esc(t('yourData'))}</h2>${backup.changed ? `<span class="pending-dot" title="${esc(t('notBackedUp', backup.changed))}"></span>` : ''}</summary>
        <p class="muted">${esc(t('dataText'))}</p>
        <div class="row">
          <button class="btn ghost" data-backup>${esc(t('saveBackup'))}</button>
          <label class="btn ghost">${esc(t('restoreBackup'))}<input type="file" id="import" accept="application/json,.json" hidden></label>
        </div>
        ${backupStateLine()}
        ${deletedCount ? `<p><a class="link" href="#/deleted">${esc(t('recentlyDeleted'))} (${deletedCount})</a></p>` : ''}
      </details>
    </main>`;

  // Remember whether "Your data" is open, except while the reminder forces it closed.
  $('.data-panel').addEventListener('toggle', (e) => setPref('dataOpen', e.target.open));
  $('#import').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      if (file.size > MAX_BACKUP_BYTES) throw Object.assign(new Error('too big'), { code: 'bad-file' });
      const count = store.importAll(await file.text());
      render();
      toast(t('restoredGames', count));
    } catch (err) {
      toast(t(ERROR_TEXT[err.code] || 'errBadFile'));
    }
  };
  $$('[data-delete-game]').forEach((b) => {
    b.onclick = () => deleteGame(games.find((g) => g.id === b.dataset.deleteGame));
  });
  store.requestPersistence();
}

// ---------- new game ----------

function renderNew() {
  const r = DEFAULT_RULES;
  app.innerHTML = `
    ${topbar(t('newGame'))}
    <main class="wrap">
      <form id="new-game" class="panel" autocomplete="off">
        <label class="field"><span>${esc(t('gameName'))}</span>
          <input name="name" maxlength="60" placeholder="${esc(t('gameNamePlaceholder'))}" required></label>

        <fieldset>
          <legend>${esc(t('players'))}</legend>
          <p class="muted small">${esc(t('playersHelp'))}</p>
          ${[0, 1, 2, 3].map((i) => `
            <label class="field inline"><span class="seat-no">${i + 1}</span>
              <input name="p${i}" maxlength="30" placeholder="${esc(t('player', i + 1))}" required></label>`).join('')}
        </fieldset>

        <label class="field"><span>${esc(t('whoStartsEast'))}</span>
          <select name="firstDealer">
            ${[0, 1, 2, 3].map((i) => `<option value="${i}">${esc(t('player', i + 1))}</option>`).join('')}
            <option value="dice">${esc(t('rollDice'))}</option>
          </select></label>

        <details class="rules">
          <summary>${esc(t('houseRules'))}</summary>
          <label class="field"><span>${esc(t('startingPoints'))}</span>
            <input name="startingPoints" type="number" inputmode="numeric" value="${r.startingPoints}"></label>
          <label class="field"><span>${esc(t('eastPays'))}</span>
            <select name="eastMultiplier"><option value="2" selected>${esc(t('double'))}</option><option value="1">${esc(t('normal'))}</option></select></label>
          <label class="field"><span>${esc(t('gameLength'))}</span>
            <select name="windRounds">
              <option value="4" selected>${esc(t('fourWinds'))}</option>
              <option value="2">${esc(t('twoWinds'))}</option>
              <option value="1">${esc(t('oneWind'))}</option>
            </select></label>
          <label class="check"><input type="checkbox" name="losersSettle" ${r.losersSettle ? 'checked' : ''}> ${esc(t('ruleLosersSettle'))}</label>
          <label class="check"><input type="checkbox" name="addOwnScore" ${r.addOwnScore ? 'checked' : ''}> ${esc(t('ruleOwnScore'))}</label>
          <label class="check"><input type="checkbox" name="dealerStaysOnDraw" ${r.dealerStaysOnDraw ? 'checked' : ''}> ${esc(t('ruleDraw'))}</label>
        </details>

        <button class="btn primary block" type="submit">${esc(t('startGame'))}</button>
      </form>
    </main>`;

  $('#new-game').onsubmit = (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    let firstDealer = f.get('firstDealer');
    firstDealer = firstDealer === 'dice' ? Math.floor(Math.random() * 4) : Number(firstDealer);
    const game = store.saveGame({
      id: store.newId(),
      name: f.get('name').trim() || 'Mah Jong',
      players: [0, 1, 2, 3].map((i) => f.get(`p${i}`).trim() || t('player', i + 1)),
      firstDealer,
      rules: normaliseRules({
        startingPoints: f.get('startingPoints'),
        eastMultiplier: f.get('eastMultiplier'),
        windRounds: f.get('windRounds'),
        losersSettle: f.has('losersSettle'),
        addOwnScore: f.has('addOwnScore'),
        dealerStaysOnDraw: f.has('dealerStaysOnDraw'),
      }),
      createdAt: new Date().toISOString(),
      finishedManually: false,
      hands: [],
    });
    if (f.get('firstDealer') === 'dice') toast(t('diceSay', game.players[firstDealer]));
    navigate(`#/game/${encodeURIComponent(game.id)}`);
  };
}

// ---------- game ----------

// Physical positions around the table: seat 0 at the bottom, play passes to the right.
const POSITIONS = ['bottom', 'right', 'top', 'left'];

/** The game screen: the table, the form for the next turn, and the history. */
function renderGame(game) {
  const s = replay(game);
  const last = s.rows[s.rows.length - 1];
  const order = ranking(s.totals);

  // One player: wind tile (or final place), name, total and last change.
  // ord-N is the order on phones, counted from whoever was East first.
  const seatCard = (i) => {
    const w = s.seatWinds[i];
    const isDealer = !s.finished && i === s.dealer;
    const lastDelta = last ? last.delta[i] : null;
    return `
      <div class="seat ${POSITIONS[i]} ord-${(i - game.firstDealer + 4) % 4} ${isDealer ? 'dealer' : ''}">
        ${s.finished ? `<span class="place">${order.indexOf(i) + 1}</span>` : tile(WIND_CHARS[w], w === 0 ? 'red' : '')}
        <div class="seat-info">
          <span class="seat-name">${esc(game.players[i])}</span>
          <span class="seat-wind">${s.finished ? '' : esc(windName(w))}</span>
        </div>
        <span class="seat-total">${fmt(s.totals[i])}</span>
        ${lastDelta !== null ? `<span class="seat-delta ${tone(lastDelta)}">${signed(lastDelta)}</span>` : ''}
      </div>`;
  };

  // How many of the four players have been East in this wind round, as four pips.
  const pips = [1, 2, 3, 4].map((k) => `<span class="pip ${k <= s.dealerTurn ? 'on' : ''}"></span>`).join('');
  const centre = s.finished
    ? `<div class="table-centre">${tile('龍', 'md red')}<div class="centre-text"><strong>${esc(t('gameComplete'))}</strong></div></div>`
    : `<div class="table-centre">${tile(WIND_CHARS[s.windIndex], 'md red')}
         <div class="centre-text">
           <strong>${esc(roundName(s.windIndex))} · ${esc(t('handN', s.rows.length + 1))}</strong>
           <span class="pips" role="img" aria-label="${esc(t('eastProgress', s.dealerTurn))}" title="${esc(t('eastProgress', s.dealerTurn))}">${pips}</span>
         </div></div>`;

  app.innerHTML = `
    ${topbar(game.name, true)}
    <main class="wrap wide">
      ${s.finished ? finishedBanner(game, s, order) : ''}
      <section class="table" aria-label="${esc(t('scoresAtTable'))}">
        ${[0, 1, 2, 3].map(seatCard).join('')}
        ${centre}
      </section>
      ${s.finished ? '' : handForm(game, s.seatWinds, null, t('recordHandN', s.rows.length + 1))}
      ${backupReminder()}
      ${history(game, s)}
    </main>`;

  if (!s.finished) wireHandForm(game, s);
  $('#menu').onclick = () => gameMenu(game, s);
  // Tap (or Enter on) a row of the history to correct or delete that turn.
  $$('[data-hand]').forEach((el) => {
    el.onclick = () => editHand(game, el.dataset.hand);
    el.onkeydown = (e) => { if (e.key === 'Enter') editHand(game, el.dataset.hand); };
  });
}

/** Winner and final standings, shown above the table once the game is over. */
function finishedBanner(game, s, order) {
  return `
    <section class="panel finished">
      <h2>${tile('中', 'sm red')} ${esc(t('wins', game.players[order[0]]))}</h2>
      <ol class="podium">
        ${order.map((i) => `<li><span>${esc(game.players[i])}</span><strong>${fmt(s.totals[i])}</strong></li>`).join('')}
      </ol>
      <p class="muted small">${esc(playedSummary(s.rows))}</p>
    </section>`;
}

/** "12 turns played over 3 days, from … to …" */
function playedSummary(rows) {
  if (!rows.length) return t('noHandsPlayed');
  const days = [...new Set(rows.map((r) => dayKey(r.hand.at)))].sort();
  const hands = t('hands', rows.length);
  if (days.length === 1) return t('playedOn', hands, dayLabel(days[0]));
  return t('playedOver', hands, days.length, dayLabel(days[0]), dayLabel(days[days.length - 1]));
}

/**
 * Form for one turn: who called Mah Jong and everyone's hand score.
 * With `hand` it is filled in for editing; `heading` and the submit button
 * appear only for a new turn.
 */
function handForm(game, winds, hand = null, heading = '') {
  const scores = hand ? hand.scores : ['', '', '', ''];
  const winner = hand ? (hand.winner === null ? 'draw' : String(hand.winner)) : '';
  return `
    <form class="panel hand-form" id="hand-form" autocomplete="off" novalidate>
      ${heading ? `<h2>${esc(heading)}</h2>` : ''}
      <fieldset class="who-won">
        <legend>${esc(t('whoMahJong'))}</legend>
        <div class="chips">
          ${game.players.map((p, i) => `
            <label class="chip"><input type="radio" name="winner" value="${i}" ${winner === String(i) ? 'checked' : ''}>
              <span>${tile(WIND_CHARS[winds[i]], 'xs')} ${esc(p)}</span></label>`).join('')}
          <label class="chip draw"><input type="radio" name="winner" value="draw" ${winner === 'draw' ? 'checked' : ''}><span>${esc(t('drawChip'))}</span></label>
        </div>
      </fieldset>
      <fieldset class="scores">
        <legend>${esc(t('handScores'))}</legend>
        ${game.players.map((p, i) => `
          <label class="score-row">
            <span class="score-name">${tile(WIND_CHARS[winds[i]], 'xs')} ${esc(p)}</span>
            <input name="s${i}" type="number" inputmode="numeric" min="0" step="1" value="${esc(scores[i])}" placeholder="0">
            <output class="preview" data-preview="${i}"></output>
          </label>`).join('')}
      </fieldset>
      <p class="form-error" id="form-error" role="alert"></p>
      ${hand ? '' : `<button class="btn primary block" type="submit">${esc(t('recordHand'))}</button>`}
    </form>`;
}

/**
 * Reads the turn form. winner: seat number, null for a draw, undefined when
 * nothing is chosen yet. Empty scores count as 0, except the winner's.
 */
function readHandForm(form) {
  const f = new FormData(form);
  const w = f.get('winner');
  const raw = [0, 1, 2, 3].map((i) => String(f.get(`s${i}`) ?? '').trim());
  const scores = raw.map((v) => (v === '' ? 0 : Number(v)));
  let error = '';
  if (w === null) error = t('errChooseWinner');
  else if (scores.some((n) => !Number.isInteger(n) || n < 0)) error = t('errWholeNumbers');
  else if (w !== 'draw' && raw[Number(w)] === '') error = t('errWinnerScore');
  return { winner: w === 'draw' ? null : w === null ? undefined : Number(w), scores, error };
}

/** Shows each player's point change next to their score while typing. */
function wirePreview(form, dealer, rules) {
  const update = () => {
    const { winner, scores } = readHandForm(form);
    const delta = winner === undefined ? null : settleHand(scores, winner, dealer, rules);
    $$('[data-preview]', form).forEach((o) => {
      const i = Number(o.dataset.preview);
      o.textContent = delta ? signed(delta[i]) : '';
      o.className = `preview ${delta ? tone(delta[i]) : ''}`;
    });
    const draw = winner === null;
    $$('.scores input', form).forEach((inp) => { inp.disabled = draw; });
    form.classList.toggle('is-draw', draw);
    $('#form-error', form).textContent = '';
  };
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  update();
}

/** Records a new turn after a confirmation that shows the point changes. */
function wireHandForm(game, s) {
  const form = $('#hand-form');
  wirePreview(form, s.dealer, s.rules);
  form.onsubmit = async (e) => {
    e.preventDefault();
    const { winner, scores, error } = readHandForm(form);
    if (error) { $('#form-error', form).textContent = error; return; }
    const hand = { id: store.newId(), at: new Date().toISOString(), scores: winner === null ? [0, 0, 0, 0] : scores, winner };
    const delta = settleHand(hand.scores, winner, s.dealer, s.rules);
    const ok = await confirmDialog({
      title: winner === null ? t('drawnTitle') : t('calledMahJong', game.players[winner]),
      body: winner === null
        ? `<p class="muted">${esc(t('noPointsChange'))} ${esc(s.rules.dealerStaysOnDraw ? t('staysEastSentence', game.players[s.dealer]) : t('dealPasses'))}</p>`
        : `<ul class="settle">${game.players.map((p, i) => `<li><span>${esc(p)}</span><strong class="${tone(delta[i])}">${signed(delta[i])}</strong></li>`).join('')}</ul>`,
      ok: t('record'),
    });
    if (!ok) return;
    game.hands.push(hand);
    store.saveGame(game);
    const after = replay(game);
    const msg = after.finished ? t('lastHand')
      : after.windIndex !== s.windIndex ? t('roundBegins', roundName(after.windIndex))
      : after.dealer !== s.dealer ? t('nowEast', game.players[after.dealer])
      : t('staysEast', game.players[after.dealer]);
    render();
    toast(msg, { action: t('undo'), onAction: () => undoHand(game.id, hand.id) });
  };
}

/** Undo from the message after recording a turn. */
function undoHand(gameId, handId) {
  const g = store.getGame(gameId);
  if (!g) return;
  g.hands = g.hands.filter((h) => h.id !== handId);
  store.saveGame(g);
  render();
  toast(t('handRemoved'));
}

/** Every turn so far, newest first, grouped by the day it was played. */
function history(game, s) {
  if (!s.rows.length) return '';
  const groups = [];
  for (const row of s.rows) {
    const k = dayKey(row.hand.at);
    if (!groups.length || groups[groups.length - 1].key !== k) groups.push({ key: k, label: dayLabel(row.hand.at), rows: [] });
    groups[groups.length - 1].rows.push(row);
  }
  const head = `<tr><th scope="col">${esc(t('hand'))}</th>${game.players.map((p) => `<th scope="col">${esc(p)}</th>`).join('')}</tr>`;
  return `
    <section class="panel history">
      <h2>${esc(t('history'))}</h2>
      ${groups.slice().reverse().map((g) => `
        <h3 class="day">${esc(g.label)}</h3>
        <div class="table-scroll"><table>
          <thead>${head}</thead>
          <tbody>
            ${g.rows.slice().reverse().map((row) => `
              <tr data-hand="${esc(row.hand.id)}" tabindex="0">
                <th scope="row">
                  <span class="hand-no">${row.number}</span>
                  <span class="round-word">${esc(roundName(row.windIndex))}</span>
                  <span class="muted small time">${esc(timeLabel(row.hand.at))}</span>
                </th>
                ${row.delta.map((d, i) => `
                  <td class="${row.hand.winner === i ? 'won' : ''}">
                    <span class="wind-word">${esc(windName(row.seatWinds[i]))}</span>
                    ${row.hand.winner === null ? `<span class="muted">${esc(t('draw'))}</span>` : `<span class="${tone(d)}">${signed(d)}</span>`}
                    <span class="running">${fmt(row.totals[i])}</span>
                  </td>`).join('')}
              </tr>`).join('')}
          </tbody>
        </table></div>`).join('')}
    </section>`;
}

/** Correct or delete an earlier turn; everything after it is recalculated. */
function editHand(game, handId) {
  const s = replay(game);
  const row = s.rows.find((r) => r.hand.id === handId);
  if (!row) return;
  const hand = row.hand;
  const dlg = openDialog(`
    <div class="sheet-body">
      <h2>${esc(t('handN', row.number))} · ${esc(roundName(row.windIndex))}</h2>
      <p class="muted small">${esc(dayLabel(hand.at))}, ${esc(timeLabel(hand.at))} · ${esc(t('wasEast', game.players[row.dealer]))}</p>
      ${handForm(game, row.seatWinds, hand)}
      <div class="actions">
        <button class="btn danger ghost" id="del">${esc(t('deleteHand'))}</button>
        <span class="spacer"></span>
        <button class="btn ghost" id="cancel">${esc(t('cancel'))}</button>
        <button class="btn primary" id="save">${esc(t('save'))}</button>
      </div>
    </div>`);
  const form = $('#hand-form', dlg);
  wirePreview(form, row.dealer, s.rules);
  $('#cancel', dlg).onclick = () => dlg.close();
  $('#save', dlg).onclick = () => {
    const { winner, scores, error } = readHandForm(form);
    if (error) { $('#form-error', form).textContent = error; return; }
    const h = game.hands.find((x) => x.id === handId);
    h.winner = winner;
    h.scores = winner === null ? [0, 0, 0, 0] : scores;
    store.saveGame(game);
    dlg.close();
    render();
    toast(t('handUpdated', row.number));
  };
  $('#del', dlg).onclick = async () => {
    dlg.close();
    const ok = await confirmDialog({ title: t('deleteHandQ', row.number), body: `<p class="muted">${esc(t('recalcNote'))}</p>`, ok: t('delete'), danger: true });
    if (!ok) return;
    const index = game.hands.findIndex((x) => x.id === handId);
    const [removed] = game.hands.splice(index, 1);
    store.saveGame(game);
    render();
    toast(t('handDeleted', row.number), {
      action: t('undo'),
      onAction: () => {
        const g = store.getGame(game.id);
        if (!g || g.hands.some((h) => h.id === removed.id)) return;
        g.hands.splice(Math.min(index, g.hands.length), 0, removed);
        store.saveGame(g);
        render();
        toast(t('handRestored', row.number));
      },
    });
  };
}

/** The ⋯ menu: this game's rules, finish or reopen, rename, delete. */
function gameMenu(game, s) {
  const r = s.rules;
  const lastRound = roundName(r.windRounds - 1);
  const dlg = openDialog(`
    <div class="sheet-body">
      <h2>${esc(game.name)}</h2>
      <h3>${esc(t('rulesForGame'))}</h3>
      <ul class="rule-list">
        <li>${t('ruleStart', fmt(r.startingPoints))}</li>
        <li>${t('rulePay', r.eastMultiplier)}</li>
        <li>${esc(r.losersSettle ? t('ruleSettleOn') : t('ruleSettleOff'))}</li>
        <li>${esc(r.addOwnScore ? t('ruleOwnOn') : t('ruleOwnOff'))}</li>
        <li>${esc(t('ruleDeal', r.dealerStaysOnDraw))}</li>
        <li>${esc(t('ruleEnd', game.players[game.firstDealer], lastRound))}</li>
      </ul>
      <div class="actions stack">
        ${s.finished
          ? (game.finishedManually ? `<button class="btn ghost" id="reopen">${esc(t('reopen'))}</button>` : '')
          : `<button class="btn ghost" id="finish">${esc(t('finishNow'))}</button>`}
        <button class="btn ghost" id="rename">${esc(t('rename'))}</button>
        <button class="btn danger ghost" id="delete">${esc(t('deleteGame'))}</button>
        <button class="btn primary" id="close">${esc(t('done'))}</button>
      </div>
    </div>`);
  $('#close', dlg).onclick = () => dlg.close();
  $('#rename', dlg).onclick = () => {
    const name = prompt(t('gameName'), game.name);
    if (name && name.trim()) { game.name = name.trim().slice(0, 60); store.saveGame(game); dlg.close(); render(); }
  };
  $('#finish', dlg)?.addEventListener('click', async () => {
    dlg.close();
    if (await confirmDialog({ title: t('finishQ'), body: `<p class="muted">${esc(t('finishBody'))}</p>`, ok: t('finishBtn') })) {
      game.finishedManually = true; store.saveGame(game); render();
    }
  });
  $('#reopen', dlg)?.addEventListener('click', () => { game.finishedManually = false; store.saveGame(game); dlg.close(); render(); });
  $('#delete', dlg).onclick = () => { dlg.close(); deleteGame(game); };
}

/**
 * Moves a game to Recently deleted, after typing its name to confirm.
 * Used by the X on the home screen and by the game's ⋯ menu.
 */
async function deleteGame(game) {
  const ok = await confirmDialog({
    title: t('deleteGameQ', game.name),
    body: `<p class="muted">${t('deleteGameBody', store.BIN_DAYS)}</p>`,
    ok: t('deleteGame'),
    danger: true,
    typeToConfirm: game.name,
  });
  if (!ok) return;
  store.binGame(game.id);
  navigate('#/');
  toast(t('movedToBin', game.name), {
    action: t('undo'),
    onAction: () => { store.restoreGame(game.id); render(); toast(t('gameRestored', game.name)); },
  });
}

// ---------- recently deleted ----------

/** Games in the bin, with how long until each is removed for good. */
function renderDeleted() {
  const games = store.listDeleted();
  app.innerHTML = `
    ${topbar(t('recentlyDeleted'))}
    <main class="wrap">
      <p class="muted">${esc(t('binIntro', store.BIN_DAYS))}</p>
      <section class="games">
        ${games.length ? games.map((g) => {
          const s = replay(g);
          const left = store.daysLeft(g);
          return `
            <div class="game-card binned">
              <div class="game-card-top"><h3>${esc(g.name)}</h3>
                <span class="badge">${esc(left === 0 ? t('removedToday') : t('daysLeft', left))}</span></div>
              <p class="muted">${g.players.map(esc).join(' · ')}</p>
              <p class="meta"><span>${esc(t('hands', s.rows.length))}</span>
                <span>${esc(t('deletedOn', shortDate(g.deletedAt)))}</span></p>
              <div class="row">
                <button class="btn primary" data-restore="${esc(g.id)}">${esc(t('restore'))}</button>
                <button class="btn danger ghost" data-forever="${esc(g.id)}">${esc(t('deleteForever'))}</button>
              </div>
            </div>`;
        }).join('') : `<div class="empty">${tile('白', 'lg')}<p>${esc(t('binEmpty', store.BIN_DAYS))}</p></div>`}
      </section>
    </main>`;

  $$('[data-restore]').forEach((b) => {
    b.onclick = () => {
      const g = games.find((x) => x.id === b.dataset.restore);
      store.restoreGame(g.id);
      navigate(`#/game/${encodeURIComponent(g.id)}`);
      toast(t('gameRestored', g.name));
    };
  });
  $$('[data-forever]').forEach((b) => {
    b.onclick = async () => {
      const g = games.find((x) => x.id === b.dataset.forever);
      const ok = await confirmDialog({
        title: t('deleteForeverQ', g.name),
        body: `<p class="muted">${esc(t('deleteForeverBody'))}</p>`,
        ok: t('deleteForever'),
        danger: true,
        typeToConfirm: g.name,
      });
      if (!ok) return;
      store.deleteForever(g.id);
      render();
      toast(t('deletedForGood'));
    };
  });
}

// ---------- start ----------

updateFooter();
render();
maybeShowInstall();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
