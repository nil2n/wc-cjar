import { APP_VERSION, CATEGORY_LABELS, CATEGORY_ORDER, CHANGELOG } from './changelog.js';

const STORAGE_KEY = 'color-scheme';
const CJAR_PREFS_KEY = 'cjar_demo_prefs_v1';
const EDITION_KEY = 'cjar_demo_edition_v1';
let isApplyingCjarPrefs = false;

function readStoredCjarPrefs() {
  try {
    const raw = localStorage.getItem(CJAR_PREFS_KEY);
    if (!raw) {
      return {};
    }
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeStoredCjarPref(key, value) {
  if (isApplyingCjarPrefs || typeof value !== 'string') {
    return;
  }
  try {
    const prefs = readStoredCjarPrefs();
    if (
      key === 'theme' &&
      ((value === 'light' && prefs.theme === 'light-only') ||
        (value === 'dark' && prefs.theme === 'dark-only'))
    ) {
      return;
    }
    prefs[key] = value;
    localStorage.setItem(CJAR_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors.
  }
}

const CJAR_OPTION_GROUPS = [
  {
    key: 'lang',
    attr: 'data-lang-choice',
    label: '言語',
    labelId: 'shared-cjar-lang-label',
    apply: (v) => window.Cjar?.setLang(v),
    choices: [
      ['ja', 'JA'],
      ['en', 'EN'],
    ],
  },
  {
    key: 'theme',
    attr: 'data-theme-choice',
    label: 'バナー配色',
    labelId: 'shared-cjar-theme-label',
    apply: (v) => window.Cjar?.setTheme(v),
    choices: [
      ['auto', '自動'],
      ['light-only', 'ライト固定'],
      ['dark-only', 'ダーク固定'],
    ],
  },
  {
    key: 'skin',
    attr: 'data-skin-choice',
    label: 'スキン',
    labelId: 'shared-cjar-skin-label',
    apply: (v) => window.Cjar?.setSkin(v),
    choices: [
      ['minimal', '標準'],
      ['soft', 'ソフト'],
      ['glass', 'ガラス'],
    ],
  },
  {
    key: 'palette',
    attr: 'data-palette-choice',
    label: 'パレット',
    labelId: 'shared-cjar-palette-label',
    apply: (v) => window.Cjar?.setPalette(v),
    choices: [
      ['navy', 'ネイビー'],
      ['green', 'グリーン'],
      ['neutral', 'ニュートラル'],
    ],
  },
  {
    key: 'position',
    attr: 'data-position-choice',
    label: '配置',
    labelId: 'shared-cjar-position-label',
    apply: (v) => window.Cjar?.setPosition(v),
    choices: [
      ['bottom', '下部'],
      ['bottom-left', '左下'],
      ['bottom-right', '右下'],
    ],
  },
];

function populateOptionGroup(container) {
  for (const group of CJAR_OPTION_GROUPS) {
    const item = document.createElement('div');
    item.className = 'toolbar-item';

    const label = document.createElement('span');
    label.className = 'toolbar-label';
    label.id = group.labelId;
    label.textContent = group.label;

    const sw = document.createElement('div');
    sw.className = 'segmented-switch';
    sw.setAttribute('role', 'group');
    sw.setAttribute('aria-labelledby', group.labelId);

    group.choices.forEach(([value, text], idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute(group.attr, value);
      btn.setAttribute('aria-pressed', String(idx === 0));
      if (idx === 0) {
        btn.classList.add('primary');
      }
      btn.textContent = text;
      sw.append(btn);
    });

    item.append(label, sw);
    container.append(item);
  }
}

function renderOptionPlaceholders() {
  for (const host of document.querySelectorAll('[data-cjar-options]')) {
    if (host.childElementCount > 0) {
      continue;
    }
    const toolbar = document.createElement('div');
    toolbar.className = 'action-toolbar';

    const actionGroup = document.createElement('div');
    actionGroup.className = 'toolbar-group';
    const openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.className = 'primary';
    openBtn.textContent = '設定モーダルを開く';
    openBtn.addEventListener('click', () => window.Cjar?.openPreferences());
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.textContent = '同意をリセット';
    resetBtn.addEventListener('click', () => window.Cjar?.resetConsent());
    actionGroup.append(openBtn, resetBtn);

    const optionsGroup = document.createElement('div');
    optionsGroup.className = 'toolbar-group';
    populateOptionGroup(optionsGroup);

    toolbar.append(actionGroup, optionsGroup);
    host.append(toolbar);
  }

  for (const groupHost of document.querySelectorAll('[data-cjar-options-group]')) {
    if (groupHost.childElementCount > 0) {
      continue;
    }
    populateOptionGroup(groupHost);
  }
}

function syncOptionButtons(group, activeChoice) {
  for (const target of document.querySelectorAll(`[${group.attr}]`)) {
    const active = target.getAttribute(group.attr) === activeChoice;
    target.setAttribute('aria-pressed', String(active));
    target.classList.toggle('primary', active);
  }
}

function bindOptionButtons() {
  for (const group of CJAR_OPTION_GROUPS) {
    for (const btn of document.querySelectorAll(`[${group.attr}]`)) {
      btn.addEventListener('click', () => {
        const choice = btn.getAttribute(group.attr);
        if (!choice) {
          return;
        }
        writeStoredCjarPref(group.key, choice);
        isApplyingCjarPrefs = true;
        try {
          group.apply(choice);
        } finally {
          isApplyingCjarPrefs = false;
        }
        syncOptionButtons(group, choice);
      });
    }
  }
}

function applyStoredCjarPrefs() {
  const cjar = window.Cjar;
  const prefs = readStoredCjarPrefs();
  for (const group of CJAR_OPTION_GROUPS) {
    const saved = typeof prefs[group.key] === 'string' ? prefs[group.key] : null;
    if (saved) {
      syncOptionButtons(group, saved);
    }
  }
  if (!cjar || !document.querySelector('cjar-consent, cjar-banner')) {
    return;
  }
  isApplyingCjarPrefs = true;
  try {
    if (typeof prefs.lang === 'string') {
      cjar.setLang(prefs.lang);
    }
    if (typeof prefs.theme === 'string') {
      cjar.setTheme(prefs.theme);
    }
    if (typeof prefs.skin === 'string') {
      cjar.setSkin(prefs.skin);
    }
    if (typeof prefs.palette === 'string') {
      cjar.setPalette(prefs.palette);
    }
    if (typeof prefs.position === 'string') {
      cjar.setPosition(prefs.position);
    }
  } finally {
    isApplyingCjarPrefs = false;
  }
}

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

function getActiveEdition() {
  return document.documentElement.dataset.cjarEdition === 'compact' ? 'compact' : 'full';
}

function initEditionSwitch() {
  const themeSwitch = document.querySelector('.page-theme-switch');
  const active = getActiveEdition();

  for (const el of document.querySelectorAll('[data-full-label][data-compact-label]')) {
    const label = active === 'compact' ? el.dataset.compactLabel : el.dataset.fullLabel;
    if (label) {
      el.textContent = label;
    }
  }

  if (!themeSwitch || !themeSwitch.parentElement) {
    return;
  }

  let controls = themeSwitch.closest('.page-header-controls');
  if (!controls) {
    controls = document.createElement('div');
    controls.className = 'page-header-controls';
    themeSwitch.parentElement.insertBefore(controls, themeSwitch);
    controls.append(themeSwitch);
  }

  if (controls.querySelector('[data-edition-switch]')) {
    return;
  }

  const group = document.createElement('div');
  group.className = 'segmented-switch';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'エディション切り替え');
  group.dataset.editionSwitch = 'true';

  const items = [
    ['full', '通常版'],
    ['compact', 'バナー版'],
  ];

  for (const [edition, label] of items) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.editionChoice = edition;
    const isActive = edition === active;
    if (isActive) {
      btn.className = 'primary';
    }
    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    btn.textContent = label;
    btn.addEventListener('click', () => {
      if (edition === active) {
        return;
      }
      try {
        localStorage.setItem(EDITION_KEY, edition);
      } catch {
        // Ignore storage errors.
      }
      const path = location.pathname;
      if (edition === 'compact' && path.endsWith('/policy-sample.html')) {
        location.href = './policy-sample-compact.html';
        return;
      }
      if (edition === 'full' && path.endsWith('/policy-sample-compact.html')) {
        location.href = './policy-sample.html';
        return;
      }
      const url = new URL(location.href);
      url.searchParams.delete('edition');
      if (url.toString() !== location.href) {
        location.href = url.toString();
      } else {
        location.reload();
      }
    });
    group.append(btn);
  }

  controls.prepend(group);
}

function initPageTheme() {
  initEditionSwitch();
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
    if (event.key === CJAR_PREFS_KEY || event.key === null) {
      applyStoredCjarPrefs();
    }
  });

  document.addEventListener('cjar:ready', applyStoredCjarPrefs);
  document.addEventListener('cjar:lang-change', (event) => {
    writeStoredCjarPref('lang', event.detail?.lang);
    if (!isApplyingCjarPrefs && typeof event.detail?.lang === 'string') {
      syncOptionButtons(CJAR_OPTION_GROUPS[0], event.detail.lang);
    }
  });
  document.addEventListener('cjar:theme-change', (event) => {
    writeStoredCjarPref('theme', event.detail?.theme);
  });
  document.addEventListener('cjar:skin-change', (event) => {
    writeStoredCjarPref('skin', event.detail?.skin);
    if (!isApplyingCjarPrefs && typeof event.detail?.skin === 'string') {
      syncOptionButtons(CJAR_OPTION_GROUPS[2], event.detail.skin);
    }
  });
  document.addEventListener('cjar:palette-change', (event) => {
    writeStoredCjarPref('palette', event.detail?.palette);
    if (!isApplyingCjarPrefs && typeof event.detail?.palette === 'string') {
      syncOptionButtons(CJAR_OPTION_GROUPS[3], event.detail.palette);
    }
  });
  document.addEventListener('cjar:position-change', (event) => {
    writeStoredCjarPref('position', event.detail?.position);
    if (!isApplyingCjarPrefs && typeof event.detail?.position === 'string') {
      syncOptionButtons(CJAR_OPTION_GROUPS[4], event.detail.position);
    }
  });
  renderOptionPlaceholders();
  bindOptionButtons();
  applyStoredCjarPrefs();
  render();

  const updateModeNavFade = initModeNavOverflow();

  const activeTab = document.querySelector('.mode-nav a[aria-current="page"]');
  if (activeTab instanceof HTMLElement) {
    requestAnimationFrame(() => {
      activeTab.scrollIntoView({ block: 'nearest', inline: 'center' });
      updateModeNavFade();
    });
  }

  initChangelogDialog();
}

function initModeNavOverflow() {
  const navs = Array.from(document.querySelectorAll('.mode-nav'));
  if (navs.length === 0) {
    return () => {};
  }

  const updateAll = () => {
    for (const nav of navs) {
      const hasLeft = nav.scrollLeft > 2;
      const hasRight = nav.scrollWidth - nav.clientWidth - nav.scrollLeft > 2;
      nav.toggleAttribute('data-fade-left', hasLeft);
      nav.toggleAttribute('data-fade-right', hasRight);
    }
  };

  for (const nav of navs) {
    nav.addEventListener('scroll', updateAll, { passive: true });
    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(updateAll).observe(nav);
    }
  }
  window.addEventListener('resize', updateAll, { passive: true });
  updateAll();

  return updateAll;
}

function createChangelogDialog() {
  const dialog = document.createElement('dialog');
  dialog.id = 'changelog-dialog';
  dialog.className = 'changelog-dialog';
  dialog.setAttribute('aria-labelledby', 'changelog-dialog-title');

  const header = document.createElement('header');
  header.className = 'changelog-dialog-header';

  const heading = document.createElement('div');
  const title = document.createElement('h2');
  title.id = 'changelog-dialog-title';
  title.className = 'changelog-dialog-title';
  title.textContent = '改定歴';

  const subtitle = document.createElement('p');
  subtitle.className = 'changelog-dialog-subtitle';
  subtitle.textContent = '@nil2n/cjar のバージョン履歴と主な変更点';
  heading.append(title, subtitle);

  const closeIconBtn = document.createElement('button');
  closeIconBtn.type = 'button';
  closeIconBtn.className = 'changelog-close';
  closeIconBtn.setAttribute('aria-label', '改定歴を閉じる');
  closeIconBtn.textContent = '×';
  closeIconBtn.addEventListener('click', () => dialog.close());
  header.append(heading, closeIconBtn);

  const body = document.createElement('div');
  body.className = 'changelog-dialog-body';
  for (const release of CHANGELOG) {
    const article = document.createElement('article');
    article.className = 'changelog-release';

    const meta = document.createElement('div');
    meta.className = 'changelog-release-head';
    const ver = document.createElement('span');
    ver.className = 'changelog-release-version';
    ver.textContent = `v${release.version}`;
    const date = document.createElement('time');
    date.dateTime = release.date;
    date.textContent = release.date;
    meta.append(ver, date);

    const relTitle = document.createElement('h3');
    relTitle.className = 'changelog-release-title';
    relTitle.textContent = release.title;

    const summary = document.createElement('p');
    summary.className = 'changelog-release-summary';
    summary.textContent = release.summary;

    article.append(meta, relTitle, summary);

    for (const category of CATEGORY_ORDER) {
      const items = release.changes.filter((item) => item.category === category);
      if (items.length === 0) {
        continue;
      }
      const catHeading = document.createElement('h4');
      catHeading.className = 'changelog-cat-heading';
      catHeading.textContent = CATEGORY_LABELS[category];

      const list = document.createElement('ul');
      list.className = 'changelog-list';
      for (const item of items) {
        const li = document.createElement('li');
        li.textContent = item.text;
        list.append(li);
      }
      article.append(catHeading, list);
    }

    body.append(article);
  }

  const footer = document.createElement('footer');
  footer.className = 'changelog-dialog-footer';
  const current = document.createElement('span');
  current.textContent = `現在のバージョン: v${APP_VERSION}`;
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = '閉じる';
  closeBtn.addEventListener('click', () => dialog.close());
  footer.append(current, closeBtn);

  dialog.append(header, body, footer);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });
  document.body.append(dialog);
  return dialog;
}

function initChangelogDialog() {
  const triggers = document.querySelectorAll('[data-changelog-open]');
  if (triggers.length === 0) {
    return;
  }
  let dialog = null;
  let lastTrigger = null;
  let prevOverflow = '';

  for (const btn of triggers) {
    btn.addEventListener('click', () => {
      if (!dialog) {
        dialog = createChangelogDialog();
        dialog.addEventListener('close', () => {
          document.documentElement.style.overflow = prevOverflow;
          if (lastTrigger instanceof HTMLElement) {
            lastTrigger.focus();
          }
        });
      }
      lastTrigger = btn;
      if (!dialog.open) {
        prevOverflow = document.documentElement.style.overflow;
        document.documentElement.style.overflow = 'hidden';
        dialog.showModal();
      }
    });
  }
}

initPageTheme();
