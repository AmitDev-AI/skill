import { api } from './api.js';
import { esc, initials, toast, loading, errorState } from './ui.js';
import { initAuth } from './views/auth.js';
import { renderMatches } from './views/matches.js';
import { renderSearch } from './views/search.js';
import { renderRequests } from './views/requests.js';
import { renderProfile } from './views/profile.js';
import { openRequestModal } from './views/request-modal.js';

const ROUTES = ['matches', 'search', 'requests', 'profile'];

const state = {
  user: null,
  query: '',
  results: null,
  pending: 0,
};

// Guards against a slow response overwriting a newer view.
let renderToken = 0;

const el = {
  auth: document.getElementById('auth-screen'),
  app: document.getElementById('app'),
  main: document.getElementById('main'),
  badge: document.getElementById('pending-badge'),
  chip: document.getElementById('user-chip'),
};

initAuth({ onSuccess: handleAuthSuccess });
document.getElementById('logout-btn').addEventListener('click', handleLogout);
window.addEventListener('hashchange', renderRoute);

// The skip link must not change the hash — the hash is used for routing.
const skipLink = document.querySelector('.skip-link');
if (skipLink) {
  skipLink.addEventListener('click', (event) => {
    event.preventDefault();
    const main = document.getElementById('main');
    if (main) {
      main.focus();
      main.scrollIntoView();
    }
  });
}

async function boot() {
  try {
    const { user } = await api.me();
    state.user = user;
    enterApp();
  } catch {
    showAuth();
  }
}

function handleAuthSuccess(user) {
  state.user = user;
  state.results = null;
  state.query = '';
  enterApp();
}

function showAuth() {
  el.app.hidden = true;
  el.auth.hidden = false;
  el.main.innerHTML = '';
}

function enterApp() {
  el.auth.hidden = true;
  el.app.hidden = false;

  if (!ROUTES.includes(routeName())) {
    history.replaceState(null, '', `${location.pathname}#/matches`);
  }

  updateChip();
  renderRoute();
  refreshPending();
}

function routeName() {
  const raw = location.hash.replace(/^#\/?/, '');
  return raw ? raw.split('?')[0] : 'matches';
}

function updateChip() {
  if (!state.user) return;
  el.chip.innerHTML = `
    <span class="avatar avatar--tiny" aria-hidden="true">${esc(initials(state.user.name))}</span>
    <span class="user-name">${esc(state.user.name)}</span>`;
}

function setPending(count) {
  if (count > 0) {
    el.badge.textContent = count > 99 ? '99+' : String(count);
    el.badge.hidden = false;
  } else {
    el.badge.hidden = true;
    el.badge.textContent = '';
  }
}

async function refreshPending() {
  try {
    const data = await api.requests();
    setPending(data.pendingReceived);
  } catch {
    // Badge is a nicety; ignore failures here.
  }
}

async function renderRoute() {
  if (!state.user) return;

  const route = ROUTES.includes(routeName()) ? routeName() : 'matches';
  const token = ++renderToken;

  document.querySelectorAll('.tab').forEach((tab) => {
    const active = tab.dataset.route === route;
    tab.classList.toggle('is-active', active);
    if (active) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  });

  const dialog = document.getElementById('request-dialog');
  if (dialog.open) dialog.close();

  if (route === 'search') {
    renderSearch(el.main, {
      results: state.results,
      query: state.query,
      onRequest: openSwap,
      onSearch: runSearch,
    });
    return;
  }

  if (route === 'profile') {
    renderProfile(el.main, { user: state.user, onSave: saveProfile });
    return;
  }

  el.main.innerHTML = loading(route === 'matches' ? 'Finding your best swaps…' : 'Loading your requests…');

  try {
    if (route === 'matches') {
      const data = await api.matches();
      if (token !== renderToken) return;
      renderMatches(el.main, { matches: data.matches, me: state.user, onRequest: openSwap });
    } else {
      const data = await api.requests();
      if (token !== renderToken) return;
      setPending(data.pendingReceived);
      renderRequests(el.main, data, { onAction: handleRequestAction });
    }
  } catch (error) {
    if (token !== renderToken) return;
    renderError(error);
  }
}

function renderError(error) {
  if (error.status === 401) {
    state.user = null;
    showAuth();
    toast('Please log in again.', 'error');
    return;
  }

  el.main.innerHTML = errorState(error.message);
  const retry = el.main.querySelector('#retry-btn');
  if (retry) retry.addEventListener('click', renderRoute);
}

async function runSearch(rawQuery) {
  const query = String(rawQuery || '').trim();
  if (!query) {
    toast('Type a skill to search for.', 'error');
    return;
  }

  state.query = query;
  const token = ++renderToken;
  el.main.innerHTML = loading('Searching students…');

  try {
    const data = await api.search(query);
    if (token !== renderToken) return;
    state.results = data.results;
    renderSearch(el.main, {
      results: state.results,
      query: state.query,
      onRequest: openSwap,
      onSearch: runSearch,
    });
  } catch (error) {
    if (token !== renderToken) return;
    renderError(error);
  }
}

function openSwap(target) {
  openRequestModal({ me: state.user, target, onSent: () => refreshPending() });
}

async function handleRequestAction(id, action, button) {
  const labels = { accept: 'Accepting…', reject: 'Rejecting…', cancel: 'Cancelling…' };
  const messages = {
    accept: 'Request accepted — contact details are now shared.',
    reject: 'Request rejected.',
    cancel: 'Request cancelled.',
  };

  button.disabled = true;
  const original = button.textContent;
  button.textContent = labels[action] || 'Working…';

  try {
    await api.actOnRequest(id, action);
    toast(messages[action] || 'Done.', 'success');
    await renderRoute();
  } catch (error) {
    button.disabled = false;
    button.textContent = original;
    toast(error.message, 'error');
    if (error.status === 401) {
      state.user = null;
      showAuth();
    }
  }
}

async function saveProfile(payload) {
  const { user } = await api.updateProfile(payload);
  state.user = user;
  updateChip();
  toast('Profile saved.', 'success');
  return user;
}

async function handleLogout() {
  try {
    await api.logout();
  } catch {
    // Logging out locally still makes sense if the network hiccups.
  }
  state.user = null;
  state.query = '';
  state.results = null;
  setPending(0);
  showAuth();
  toast('You are logged out.', 'info');
}

boot();
