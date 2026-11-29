const MAX_VISIBLE_TOASTS = 4;
const MAX_HISTORY_ITEMS = 50;
const AUTO_DISMISS_MS = 5500;
const TOAST_GAP_PX = 8;
const TOAST_TOP_OFFSET_PX = 16;

const SUPPORTS_POPOVER =
  typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover');

const activeToasts = [];
const pendingQueue = [];
const historyEntries = [];

let toastCounter = 0;
let modalOpen = false;
let regionEl = null;
let liveRegionEl = null;
let domReadyHooked = false;

function formatTime(date = new Date()) {
  return date.toLocaleTimeString('ja-JP', { hour12: false });
}

function ensureRegions() {
  if (!document.body) {
    if (!domReadyHooked) {
      domReadyHooked = true;
      document.addEventListener(
        'DOMContentLoaded',
        () => {
          ensureRegions();
          renderHistory();
          flushPendingQueue();
        },
        { once: true },
      );
    }
    return false;
  }

  if (!regionEl) {
    regionEl = document.createElement('div');
    regionEl.className = 'event-toast-region';
    regionEl.setAttribute('role', 'region');
    regionEl.setAttribute('aria-label', 'イベント検証通知');
    document.body.append(regionEl);
  }

  if (!liveRegionEl) {
    const contextLabel = document.createElement('p');
    contextLabel.className = 'visually-hidden';
    contextLabel.textContent = 'イベント検証通知';

    liveRegionEl = document.createElement('div');
    liveRegionEl.className = 'visually-hidden';
    liveRegionEl.setAttribute('aria-live', 'polite');
    liveRegionEl.setAttribute('aria-atomic', 'true');

    document.body.append(contextLabel, liveRegionEl);
  }

  return true;
}

function announceText(text) {
  if (typeof document.ariaNotify === 'function') {
    document.ariaNotify(text);
    return;
  }
  if (ensureRegions() && liveRegionEl) {
    liveRegionEl.textContent = '';
    window.requestAnimationFrame(() => {
      if (liveRegionEl) {
        liveRegionEl.textContent = text;
      }
    });
  }
}

function renderHistory() {
  const logEl = document.getElementById('event-log');
  if (!logEl) {
    return;
  }
  logEl.textContent = historyEntries.length > 0 ? historyEntries.join('\n') : 'イベント待機中...';
}

function appendHistory(title, message) {
  historyEntries.unshift(`[${formatTime()}] ${title} — ${message}`);
  if (historyEntries.length > MAX_HISTORY_ITEMS) {
    historyEntries.length = MAX_HISTORY_ITEMS;
  }
  renderHistory();
}

function repositionToasts() {
  let offset = TOAST_TOP_OFFSET_PX;
  for (const item of activeToasts) {
    item.el.style.top = `${offset}px`;
    offset += item.el.offsetHeight + TOAST_GAP_PX;
  }
}

function clearTimer(item) {
  if (item.timerId !== null) {
    window.clearTimeout(item.timerId);
    item.timerId = null;
  }
}

function scheduleDismiss(item) {
  clearTimer(item);
  if (item.paused) {
    return;
  }
  item.timerId = window.setTimeout(() => {
    closeToast(item, false);
  }, AUTO_DISMISS_MS);
}

function finalizeRemoval(item, manual) {
  if (item.removed) {
    return;
  }
  item.removed = true;
  clearTimer(item);

  const hadFocus = item.el.contains(document.activeElement);
  const index = activeToasts.indexOf(item);
  if (index !== -1) {
    activeToasts.splice(index, 1);
  }

  item.el.remove();
  repositionToasts();

  if (manual && hadFocus) {
    const nextItem = activeToasts[index] ?? activeToasts[activeToasts.length - 1];
    if (nextItem) {
      nextItem.closeBtn.focus();
    } else if (item.previousFocus && typeof item.previousFocus.focus === 'function') {
      item.previousFocus.focus();
    }
  }
}

function closeToast(item, manual) {
  if (item.removed) {
    return;
  }
  clearTimer(item);
  if (SUPPORTS_POPOVER) {
    try {
      if (item.el.matches(':popover-open')) {
        item.el.hidePopover();
        return;
      }
    } catch {
      // Fallback to direct removal when popover state is unavailable.
    }
  } else {
    item.el.classList.remove(':popover-open');
  }
  finalizeRemoval(item, manual);
}

function showToast({ title, message, variant = 'info' }) {
  if (modalOpen || !ensureRegions() || !regionEl) {
    pendingQueue.push({ title, message, variant });
    return;
  }

  while (activeToasts.length >= MAX_VISIBLE_TOASTS) {
    const oldest = activeToasts[0];
    if (oldest) {
      closeToast(oldest, false);
    }
  }

  toastCounter += 1;
  const toastId = `cjar-toast-${toastCounter}`;
  const toast = document.createElement('div');
  toast.id = toastId;
  toast.className = 'event-toast';
  toast.dataset.variant = variant;
  toast.setAttribute('popover', 'manual');

  const header = document.createElement('div');
  header.className = 'event-toast-header';

  const titleEl = document.createElement('strong');
  titleEl.className = 'event-toast-title';
  titleEl.textContent = title;

  const meta = document.createElement('div');
  meta.className = 'event-toast-meta';

  const timeEl = document.createElement('time');
  timeEl.className = 'event-toast-time';
  timeEl.textContent = formatTime();

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'event-toast-close';
  closeBtn.setAttribute('popovertarget', toastId);
  closeBtn.setAttribute('popovertargetaction', 'hide');
  closeBtn.setAttribute('aria-label', '通知を閉じる');
  closeBtn.innerHTML =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>';

  meta.append(timeEl, closeBtn);
  header.append(titleEl, meta);

  const bodyEl = document.createElement('p');
  bodyEl.className = 'event-toast-message';
  bodyEl.textContent = message;

  toast.append(header, bodyEl);
  regionEl.append(toast);

  const item = {
    el: toast,
    closeBtn,
    timerId: null,
    paused: false,
    removed: false,
    manualClose: false,
    previousFocus: document.activeElement instanceof HTMLElement ? document.activeElement : null,
  };

  closeBtn.addEventListener('click', () => {
    item.manualClose = true;
    if (!SUPPORTS_POPOVER) {
      closeToast(item, true);
    }
  });

  toast.addEventListener('toggle', (event) => {
    if (event.newState === 'closed') {
      finalizeRemoval(item, item.manualClose);
    }
  });

  toast.addEventListener('mouseenter', () => {
    item.paused = true;
    clearTimer(item);
  });

  toast.addEventListener('mouseleave', () => {
    item.paused = false;
    scheduleDismiss(item);
  });

  toast.addEventListener('focusin', () => {
    item.paused = true;
    clearTimer(item);
  });

  toast.addEventListener('focusout', (event) => {
    const nextTarget = event.relatedTarget;
    if (!nextTarget || !toast.contains(nextTarget)) {
      item.paused = false;
      scheduleDismiss(item);
    }
  });

  activeToasts.push(item);

  if (SUPPORTS_POPOVER) {
    toast.showPopover();
  } else {
    toast.classList.add(':popover-open');
  }

  repositionToasts();
  scheduleDismiss(item);
  announceText(`${title}。${message}`);
}

function flushPendingQueue() {
  if (modalOpen || !ensureRegions()) {
    return;
  }
  while (pendingQueue.length > 0) {
    const next = pendingQueue.shift();
    if (next) {
      showToast(next);
    }
  }
}

function notify(title, message, variant = 'info', { toast = true } = {}) {
  appendHistory(title, message);
  if (toast) {
    showToast({ title, message, variant });
  }
}

function formatEnabledCategories(categories) {
  if (!categories || typeof categories !== 'object') {
    return 'なし';
  }
  const enabled = Object.entries(categories)
    .filter(([, allowed]) => Boolean(allowed))
    .map(([id]) => id);
  return enabled.length > 0 ? enabled.join(', ') : 'なし';
}

function bindClearButtons() {
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) {
      return;
    }
    if (target.closest('[data-event-log-clear]')) {
      historyEntries.length = 0;
      renderHistory();
    }
  });
}

function bindResize() {
  window.addEventListener('resize', repositionToasts, { passive: true });
}

function bindConsentEvents() {
  document.addEventListener('cjar:ready', (event) => {
    const detail = event.detail ?? {};
    const saved = detail.hasSavedConsent ? 'あり' : 'なし';
    const enabled = formatEnabledCategories(detail.categories);
    notify('cjar:ready', `初期化完了（保存済み同意: ${saved} / 許可: ${enabled}）`, 'info');
  });

  document.addEventListener('cjar:change', (event) => {
    const detail = event.detail ?? {};
    const changed =
      Array.isArray(detail.changedCategories) && detail.changedCategories.length > 0
        ? detail.changedCategories.join(', ')
        : 'なし';
    const enabled = formatEnabledCategories(detail.categories);
    notify(
      'cjar:change',
      `source: ${detail.source ?? 'unknown'} / 変更: ${changed} / 許可: ${enabled}`,
      'ok',
    );
  });

  document.addEventListener('cjar:reset', () => {
    notify('cjar:reset', '同意状態をリセットしました', 'warn');
  });

  document.addEventListener('cjar:open', () => {
    modalOpen = true;
    notify('cjar:open', '設定モーダルを開きました', 'info', { toast: false });
  });

  document.addEventListener('cjar:close', (event) => {
    modalOpen = false;
    const reason = event.detail?.reason ?? 'dismiss';
    notify('cjar:close', `設定モーダルを閉じました（reason: ${reason}）`, 'info');
    flushPendingQueue();
  });

  document.addEventListener('cjar:theme-change', (event) => {
    const theme = event.detail?.theme ?? 'auto';
    notify('cjar:theme-change', `バナー配色を変更（theme: ${theme}）`, 'info');
  });

  document.addEventListener('cjar:skin-change', (event) => {
    const skin = event.detail?.skin ?? 'minimal';
    notify('cjar:skin-change', `スキンを変更（skin: ${skin}）`, 'info');
  });

  document.addEventListener('cjar:palette-change', (event) => {
    const palette = event.detail?.palette ?? 'navy';
    notify('cjar:palette-change', `パレットを変更（palette: ${palette}）`, 'info');
  });

  document.addEventListener('cjar:position-change', (event) => {
    const position = event.detail?.position ?? 'bottom';
    notify('cjar:position-change', `配置を変更（position: ${position}）`, 'info');
  });

  document.addEventListener('cjar:lang-change', (event) => {
    const lang = event.detail?.lang ?? 'ja';
    notify('cjar:lang-change', `表示言語を変更（lang: ${lang}）`, 'info');
  });
}

window.__cjarNotify = (title, message, variant = 'info') => {
  notify(title, message, variant);
};

bindConsentEvents();
bindClearButtons();
bindResize();
ensureRegions();
renderHistory();
