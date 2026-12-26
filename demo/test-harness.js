const FULL_CATEGORY_LABELS = [
  ['necessary', '必須'],
  ['preferences', '機能'],
  ['analytics', '分析'],
  ['marketing', '広告'],
];

const COMPACT_CATEGORY_LABELS = [
  ['necessary', '必須'],
  ['analytics', '任意（一括）'],
];

const ALL_TEST_COOKIES = ['_ga', '_ga_DEMO', '_gid', '_fbp', '_gcl_au', 'session_demo'];

function classifyCookie(name) {
  if (name === 'cjar_consent') {
    return 'consent';
  }
  if (name === '_ga' || name === '_gid' || name === '_gat' || name.startsWith('_ga_')) {
    return 'analytics';
  }
  if (name === '_fbp' || name === '_gcl_au') {
    return 'marketing';
  }
  return 'other';
}

function parseCookies() {
  if (!document.cookie) {
    return [];
  }
  return document.cookie
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const idx = part.indexOf('=');
      const rawName = idx === -1 ? part : part.slice(0, idx);
      const rawVal = idx === -1 ? '' : part.slice(idx + 1);
      let name = rawName;
      let value = rawVal;
      try {
        name = decodeURIComponent(rawName);
        value = decodeURIComponent(rawVal);
      } catch {
        // Keep raw values if decoding fails.
      }
      return { name, category: classifyCookie(name), value };
    });
}

function writeCookie(name, value) {
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; path=/; max-age=3600`;
}

function deleteCookie(name) {
  document.cookie = `${encodeURIComponent(name)}=; path=/; max-age=0`;
}

function renderSummary(consent, cookies) {
  const mode = document.body.dataset.testMode === 'gcm' ? 'gcm' : 'standard';

  const statusEl = document.getElementById('summary-consent');
  if (statusEl) {
    statusEl.textContent = consent ? '同意設定済み' : '未回答（バナー表示中）';
  }

  const catEl = document.getElementById('summary-categories');
  if (catEl) {
    const labels =
      document.documentElement.dataset.cjarEdition === 'compact'
        ? COMPACT_CATEGORY_LABELS
        : FULL_CATEGORY_LABELS;
    catEl.replaceChildren();
    for (const [id, label] of labels) {
      const enabled = id === 'necessary' ? true : Boolean(consent?.categories?.[id]);
      const span = document.createElement('span');
      span.className = 'cat-item';
      span.dataset.state = enabled ? 'on' : 'off';
      span.textContent = `${label}: ${enabled ? 'ON' : 'OFF'}`;
      catEl.append(span);
    }
  }

  const countEl = document.getElementById('summary-cookie-count');
  if (countEl) {
    countEl.textContent = `${cookies.length} 件`;
  }

  const gcmEl = document.getElementById('summary-gcm');
  if (gcmEl) {
    if (mode === 'standard') {
      const hasDataLayer = typeof window.dataLayer !== 'undefined';
      gcmEl.textContent = hasDataLayer
        ? '警告: dataLayer が存在します'
        : '無効（dataLayer 未生成）';
    } else {
      const len = Array.isArray(window.dataLayer) ? window.dataLayer.length : 0;
      gcmEl.textContent = `有効（dataLayer: ${len} 件）`;
    }
  }
}

function renderGateStatus() {
  const analyticsScript = document.querySelector('script[data-cookie-category="analytics"]');
  const marketingScript = document.querySelector('script[data-cookie-category="marketing"]');
  const marketingIframe = document.querySelector('iframe[data-cookie-category="marketing"]');

  const setBadge = (id, active, activeText, blockedText) => {
    const el = document.getElementById(id);
    if (!el) {
      return;
    }
    el.dataset.state = active ? 'active' : 'blocked';
    el.textContent = active ? activeText : blockedText;
  };

  setBadge(
    'status-analytics-script',
    analyticsScript?.getAttribute('data-cookie-activated') === 'true',
    '実行済み',
    'ブロック中（type="text/plain"）',
  );
  setBadge(
    'status-marketing-script',
    marketingScript?.getAttribute('data-cookie-activated') === 'true',
    '実行済み',
    'ブロック中（type="text/plain"）',
  );

  const iframeActive = marketingIframe?.getAttribute('data-cookie-activated') === 'true';
  setBadge(
    'status-marketing-iframe',
    iframeActive,
    '表示中（src 適用済み）',
    'ブロック中（src 未設定）',
  );

  const placeholder = document.getElementById('iframe-placeholder');
  if (placeholder) {
    placeholder.hidden = iframeActive;
  }
}

function renderCookieTable(cookies, onRefresh) {
  const tbody = document.getElementById('cookie-tbody');
  if (!tbody) {
    return;
  }
  tbody.replaceChildren();

  if (cookies.length === 0) {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.scope = 'row';
    th.colSpan = 4;
    th.textContent = '現在保存されている Cookie はありません。';
    tr.append(th);
    tbody.append(tr);
    return;
  }

  for (const item of cookies) {
    const tr = document.createElement('tr');

    const nameCell = document.createElement('th');
    nameCell.scope = 'row';
    nameCell.textContent = item.name;

    const catCell = document.createElement('td');
    catCell.textContent = item.category;

    const valCell = document.createElement('td');
    valCell.className = 'value-cell';
    valCell.textContent = item.value;
    valCell.title = item.value;

    const actionCell = document.createElement('td');
    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.textContent = '削除';
    delBtn.addEventListener('click', () => {
      deleteCookie(item.name);
      onRefresh();
    });
    actionCell.append(delBtn);

    tr.append(nameCell, catCell, valCell, actionCell);
    tbody.append(tr);
  }
}

function renderDebugLogs(consent) {
  const mode = document.body.dataset.testMode === 'gcm' ? 'gcm' : 'standard';

  const stateEl = document.getElementById('consent-state');
  if (stateEl) {
    stateEl.textContent = JSON.stringify(consent, null, 2);
  }

  const dataLayerEl = document.getElementById('datalayer-log');
  if (dataLayerEl) {
    if (mode === 'standard') {
      dataLayerEl.textContent = JSON.stringify(
        {
          mode: 'standard (GCM v2 OFF)',
          typeofDataLayer: typeof window.dataLayer,
          typeofGtag: typeof window.gtag,
        },
        null,
        2,
      );
    } else {
      const entries = (window.dataLayer || []).map((entry) => Array.from(entry));
      dataLayerEl.textContent = JSON.stringify(entries, null, 2);
    }
  }
}

function initHarness() {
  const execLogs = [];
  const execLogEl = document.getElementById('exec-log');

  const refresh = () => {
    const gate = document.querySelector('cjar-consent, cjar-banner');
    const consent = gate?.getConsent() ?? null;
    const cookies = parseCookies();

    renderSummary(consent, cookies);
    renderGateStatus();
    renderCookieTable(cookies, refresh);
    renderDebugLogs(consent);
  };

  window.__cjarTestRefresh = refresh;
  window.__cjarTestAppendLog = (message) => {
    execLogs.push(`${new Date().toLocaleTimeString()} ${message}`);
    if (execLogEl) {
      execLogEl.textContent = execLogs.join('\n');
    }
    window.__cjarNotify?.('外部スクリプト実行', message, 'ok');
  };

  document.getElementById('btn-open-modal')?.addEventListener('click', () => {
    window.Cjar?.openPreferences();
  });

  document.getElementById('btn-seed-cookies')?.addEventListener('click', () => {
    writeCookie('_ga', 'GA1.1.123456');
    writeCookie('_ga_DEMO', 'GS1.1.789012');
    writeCookie('_gid', 'GA1.1.456789');
    writeCookie('_fbp', 'fb.1.123456');
    writeCookie('_gcl_au', '1.1.654321');
    writeCookie('session_demo', 'active');
    refresh();
  });

  document.getElementById('btn-reset-all')?.addEventListener('click', () => {
    for (const name of ALL_TEST_COOKIES) {
      deleteCookie(name);
    }
    window.Cjar?.resetConsent();
    refresh();
  });

  document.getElementById('btn-write-analytics')?.addEventListener('click', () => {
    writeCookie('_ga', 'GA1.1.123456');
    writeCookie('_ga_DEMO', 'GS1.1.789012');
    writeCookie('_gid', 'GA1.1.456789');
    refresh();
  });

  document.getElementById('btn-write-marketing')?.addEventListener('click', () => {
    writeCookie('_fbp', 'fb.1.123456');
    writeCookie('_gcl_au', '1.1.654321');
    refresh();
  });

  document.getElementById('btn-write-other')?.addEventListener('click', () => {
    writeCookie('session_demo', 'active');
    refresh();
  });

  document.getElementById('btn-add-dynamic-script')?.addEventListener('click', () => {
    const dynamicScript = document.createElement('script');
    dynamicScript.type = 'text/plain';
    dynamicScript.dataset.cookieCategory = 'analytics';
    dynamicScript.textContent =
      "window.__cjarTestAppendLog?.('[dynamic] MutationObserver 経由で分析スクリプトを実行しました');";
    document.body.append(dynamicScript);
    window.setTimeout(refresh, 0);
  });

  document.getElementById('btn-refresh-cookies')?.addEventListener('click', refresh);

  document.getElementById('btn-api-accept')?.addEventListener('click', () => {
    window.Cjar?.acceptAll();
    refresh();
  });

  document.getElementById('btn-api-reject')?.addEventListener('click', () => {
    window.Cjar?.rejectAll();
    refresh();
  });

  const langButtons = document.querySelectorAll('[data-lang-choice]');
  for (const btn of langButtons) {
    btn.addEventListener('click', () => {
      const choice = btn.getAttribute('data-lang-choice');
      if (!choice) {
        return;
      }
      window.Cjar?.setLang(choice);
      for (const target of langButtons) {
        const active = target === btn;
        target.setAttribute('aria-pressed', String(active));
        target.classList.toggle('primary', active);
      }
    });
  }

  const skinButtons = document.querySelectorAll('[data-skin-choice]');
  for (const btn of skinButtons) {
    btn.addEventListener('click', () => {
      const choice = btn.getAttribute('data-skin-choice');
      if (!choice) {
        return;
      }
      window.Cjar?.setSkin(choice);
      for (const target of skinButtons) {
        const active = target === btn;
        target.setAttribute('aria-pressed', String(active));
        target.classList.toggle('primary', active);
      }
    });
  }

  const paletteButtons = document.querySelectorAll('[data-palette-choice]');
  for (const btn of paletteButtons) {
    btn.addEventListener('click', () => {
      const choice = btn.getAttribute('data-palette-choice');
      if (!choice) {
        return;
      }
      window.Cjar?.setPalette(choice);
      for (const target of paletteButtons) {
        const active = target === btn;
        target.setAttribute('aria-pressed', String(active));
        target.classList.toggle('primary', active);
      }
    });
  }

  const themeButtons = document.querySelectorAll('[data-theme-choice]');
  for (const btn of themeButtons) {
    btn.addEventListener('click', () => {
      const choice = btn.getAttribute('data-theme-choice');
      if (!choice) {
        return;
      }
      window.Cjar?.setTheme(choice);
      for (const target of themeButtons) {
        const active = target === btn;
        target.setAttribute('aria-pressed', String(active));
        target.classList.toggle('primary', active);
      }
    });
  }

  const positionButtons = document.querySelectorAll('[data-position-choice]');
  for (const btn of positionButtons) {
    btn.addEventListener('click', () => {
      const choice = btn.getAttribute('data-position-choice');
      if (!choice) {
        return;
      }
      window.Cjar?.setPosition(choice);
      for (const target of positionButtons) {
        const active = target === btn;
        target.setAttribute('aria-pressed', String(active));
        target.classList.toggle('primary', active);
      }
    });
  }

  document.addEventListener('cjar:ready', refresh);
  document.addEventListener('cjar:change', refresh);
  refresh();
}

initHarness();
