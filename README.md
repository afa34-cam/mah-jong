# Mah Jong Scorekeeper

A private scorekeeper for physical mah jong games that run over several days. It runs on any computer, iPad or phone, works offline and can be added to the home screen.

- **Private:** games are stored only in the browser on this device. Nothing is sent anywhere: there are no accounts, analytics or third-party scripts, and a strict Content Security Policy is in place.
- **Backups:** use *Save backup* and *Restore backup* on the home screen to keep a copy or move games to another device. On phones and iPads, *Save backup* opens the Share sheet (Files, iCloud Drive, AirDrop, email). A red dot on the save button shows when games have changed since the last backup; if nothing has been backed up for 12 hours, a reminder appears as well. A backup only counts once the file is really saved. Restoring never overwrites a game with an older copy.
- **Safe deleting:** deleting a game means typing its name, and the game then goes to *Recently deleted* for 30 days. Recording or deleting a turn can be undone straight away from the message at the bottom of the screen.
- **No build step:** plain HTML, CSS and JavaScript modules.

## Scoring rules (defaults, taken from the 2009 app)

- Everyone starts with 1,000 points.
- Each turn, enter every player's hand score and who called Mah Jong (or *Draw*).
- The other players each pay the winner the winner's hand score. East pays and receives double.
- Non-winners pay each other the difference between their hand scores (doubled when East is involved).
- Each player also adds their own hand score to their total.
- East keeps the deal after winning (and, by default, after a drawn hand). Otherwise the deal passes to the right.
- A wind round ends when the deal returns to the first East. The game ends after the North round.

All of these can be changed per game under *House rules*.

## Files

| Path | What it is |
|---|---|
| `index.html` | the page |
| `js/rules.js` | scoring and wind rotation (pure functions) |
| `js/store.js` | on-device storage, Recently deleted, backup and restore |
| `js/app.js` | screens, header buttons, dialogs |
| `js/i18n.js` | English and Dutch text; display preferences |
| `js/theme.js` | light/dark theme, applied before the page appears |
| `js/version.js` | the version number |
| `css/style.css` | styling, including the dark theme |
| `sw.js`, `manifest.webmanifest` | offline support and home-screen install |
| `tests/` | open `tests/index.html` through a local server to run the rules tests |

When you change any file, bump `APP_VERSION` in `js/version.js`. It's shown in the footer and makes installed copies update.

## Publishing on GitHub Pages

1. Create a repository and push this folder.
2. In the repository go to **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`.
3. Open the address GitHub gives you on each device and choose **Add to Home Screen** (Safari: Share button; Chrome: menu).

## Security notes

- Everything the user types is escaped before it is shown, and the Content Security Policy only allows the app's own scripts, styles and images, so injected code can't run.
- Restored backup files are checked field by field and size-limited before anything is saved.
- A GitHub Pages site shares its storage with every other Pages site under the same `username.github.io` address. Only publish your own trusted pages there, or use a separate GitHub account or a custom domain for this app.
