const STORAGE_KEY = 'color-scheme';

function getStoredScheme() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : 'system';
  } catch {
    return 'system';
  }
}

function setStoredScheme(mode) {
  try {
    if (mode === 'light' || mode === 'dark') {
      localStorage.setItem(STORAGE_KEY, mode);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors.
  }
}

function applyMetaScheme(mode) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (!meta) {
    return;
  }
  meta.content = mode === 'light' || mode === 'dark' ? mode : 'light dark';
}

function syncButtons(mode, darkQuery) {
  const buttons = document.querySelectorAll('[data-page-theme]');
  for (const btn of buttons) {
    const value = btn.getAttribute('data-page-theme');
    const active = value === mode;
    btn.setAttribute('aria-pressed', String(active));
    btn.classList.toggle('primary', active);
    if (value === 'system') {
      btn.title = `OS の設定に連動（現在: ${darkQuery.matches ? 'ダーク' : 'ライト'}）`;
    }
  }
}

function initPageTheme() {
  const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

  const render = () => {
    const current = getStoredScheme();
    applyMetaScheme(current);
    syncButtons(current, darkQuery);
  };

  for (const btn of document.querySelectorAll('[data-page-theme]')) {
    btn.addEventListener('click', () => {
      const choice = btn.getAttribute('data-page-theme');
      if (choice === 'light' || choice === 'dark' || choice === 'system') {
        setStoredScheme(choice);
        render();
      }
    });
  }

  darkQuery.addEventListener('change', () => {
    syncButtons(getStoredScheme(), darkQuery);
  });

  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      render();
    }
  });

  render();
}

initPageTheme();
