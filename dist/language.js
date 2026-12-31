// An explicit choice takes precedence over the first supported browser language.
// Automatic mode stays automatic on later visits. Storage may be disabled.
(() => {
  const key = 'pendu-marin.language';
  const available = ['fr', 'en'];
  const browser = () =>
    [...(navigator.languages || []), navigator.language]
      .map((code) => String(code).toLowerCase().split(/[-_]/)[0])
      .find((code) => available.includes(code)) || 'en';
  let choice = 'auto';
  try {
    const stored = localStorage.getItem(key);
    if (available.includes(stored)) choice = stored;
  } catch {}
  window.DiveLanguage = {
    get choice() {
      return choice;
    },
    get active() {
      return choice === 'auto' ? browser() : choice;
    },
    get detected() {
      return browser();
    },
    set(value) {
      if (!available.includes(value) && value !== 'auto') return;
      choice = value;
      try {
        if (value === 'auto') localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      } catch {}
    },
  };
  document.documentElement.lang = DiveLanguage.active === 'fr' ? 'fr-CA' : 'en';
})();
