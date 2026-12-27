// Shared UI helpers. Everything user-generated goes through esc() before it hits innerHTML.

const ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
}

export function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}

export function avatar(name, extraClass = '') {
  return `<div class="avatar ${extraClass}" aria-hidden="true">${esc(initials(name))}</div>`;
}

export function tagChips(tags, kind, emptyLabel = 'Nothing listed yet') {
  if (!Array.isArray(tags) || tags.length === 0) {
    return `<span class="muted small">${esc(emptyLabel)}</span>`;
  }
  return tags.map((tag) => `<span class="chip chip--${kind}">${esc(tag)}</span>`).join('');
}

const STATUS_LABELS = {
  pending: 'Pending',
  accepted: 'Accepted',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
};

export function statusBadge(status) {
  const safeStatus = STATUS_LABELS[status] ? status : 'pending';
  return `<span class="status status--${safeStatus}">${STATUS_LABELS[safeStatus]}</span>`;
}

export function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function loading(message = 'Loading…') {
  return `<div class="loading" role="status"><span class="spinner" aria-hidden="true"></span><span>${esc(message)}</span></div>`;
}

// Note: `action` is trusted HTML built by our own views (never raw user input).
export function emptyState({ icon = '✦', title, text, action = '', small = false }) {
  return `
    <div class="empty ${small ? 'empty--sm' : ''}">
      <div class="empty-icon" aria-hidden="true">${esc(icon)}</div>
      <h2>${esc(title)}</h2>
      <p class="muted">${esc(text)}</p>
      ${action}
    </div>`;
}

export function errorState(message) {
  return `
    <div class="empty">
      <div class="empty-icon" aria-hidden="true">!</div>
      <h2>Something went wrong</h2>
      <p class="muted">${esc(message)}</p>
      <button class="btn btn-ghost" id="retry-btn" type="button">Try again</button>
    </div>`;
}

export function toast(message, kind = 'info') {
  const region = document.getElementById('toast-region');
  if (!region) return;

  const node = document.createElement('div');
  node.className = `toast toast--${kind}`;
  node.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  node.textContent = message;
  region.appendChild(node);

  setTimeout(() => {
    node.classList.add('is-out');
    setTimeout(() => node.remove(), 300);
  }, 4000);
}

// Keeps the button label, disables it while a request is in flight.
export function setBusy(button, busy, label = 'Working…') {
  if (!button) return;
  if (busy) {
    button.dataset.label = button.textContent;
    button.disabled = true;
    button.textContent = label;
  } else {
    button.disabled = false;
    if (button.dataset.label) button.textContent = button.dataset.label;
  }
}

export function showFormError(form, message) {
  const box = form.querySelector('.form-error');
  if (!box) return;
  box.textContent = message;
  box.hidden = false;
}

export function clearFormError(form) {
  const box = form.querySelector('.form-error');
  if (!box) return;
  box.textContent = '';
  box.hidden = true;
}
