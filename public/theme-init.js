/* Runs before first paint: sets theme, language and direction without flashing. */
(function () {
  var root = document.documentElement;
  root.classList.remove('no-js');
  root.classList.add('js');

  var theme = 'system';
  var language = 'ar';
  try {
    var storedTheme = localStorage.getItem('salhab.theme');
    if (storedTheme === 'light' || storedTheme === 'dark' || storedTheme === 'system') {
      theme = storedTheme;
    }
    var storedLanguage = localStorage.getItem('salhab.lang');
    if (storedLanguage === 'en' || storedLanguage === 'ar') language = storedLanguage;
  } catch (error) {
    /* Storage can be unavailable in private modes; defaults remain valid. */
  }

  var systemDark = false;
  try {
    systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch (error) {
    /* matchMedia is universally available in supported browsers. */
  }

  var resolved = theme === 'dark' || (theme === 'system' && systemDark) ? 'dark' : 'light';
  root.setAttribute('data-theme', resolved);
  root.setAttribute('data-theme-pref', theme);
  root.style.colorScheme = resolved;
  root.setAttribute('lang', language);
  root.setAttribute('dir', language === 'ar' ? 'rtl' : 'ltr');
  root.setAttribute('data-lang', language);

  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', resolved === 'dark' ? '#020617' : '#f8fafc');

  // A preliminary motion profile lets CSS defer off-screen layout before the
  // main module runs. app.js refines it with device-capability checks.
  try {
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var coarsePointer = window.matchMedia('(pointer: coarse)').matches;
    root.setAttribute(
      'data-motion',
      reducedMotion ? 'off' : coarsePointer || window.innerWidth < 760 ? 'lite' : 'full',
    );
  } catch (error) {
    /* matchMedia is available in all supported browsers. */
  }
})();
