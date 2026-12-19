// Light or dark theme. Loaded before the page paints so it never flashes the wrong colours.
// Until someone picks a theme with the header button, it follows the device's setting.
(function () {
  const KEY = 'mahjong.prefs';
  const COLORS = { light: '#f5efe2', dark: '#15110f' };
  const system = matchMedia('(prefers-color-scheme: dark)');

  function saved() {
    try { return (JSON.parse(localStorage.getItem(KEY)) || {}).theme || null; } catch { return null; }
  }

  function apply(theme) {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = COLORS[theme];
  }

  const current = () => saved() || (system.matches ? 'dark' : 'light');

  function set(theme) {
    let prefs = {};
    try { prefs = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* start fresh */ }
    prefs.theme = theme;
    localStorage.setItem(KEY, JSON.stringify(prefs));
    apply(theme);
  }

  system.addEventListener('change', () => { if (!saved()) apply(current()); });
  apply(current());
  self.mahjongTheme = { current, set };
}());
