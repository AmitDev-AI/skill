import { api } from '../api.js';
import { setBusy, showFormError, clearFormError } from '../ui.js';

export function initAuth({ onSuccess }) {
  const loginForm = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');
  const loginTab = document.getElementById('tab-login');
  const signupTab = document.getElementById('tab-signup');
  const authScreen = document.getElementById('auth-screen');

  function selectMode(mode) {
    const isLogin = mode === 'login';
    loginForm.hidden = !isLogin;
    signupForm.hidden = isLogin;
    loginTab.classList.toggle('is-active', isLogin);
    signupTab.classList.toggle('is-active', !isLogin);
    loginTab.setAttribute('aria-selected', String(isLogin));
    signupTab.setAttribute('aria-selected', String(!isLogin));
    clearFormError(loginForm);
    clearFormError(signupForm);
  }

  loginTab.addEventListener('click', () => selectMode('login'));
  signupTab.addEventListener('click', () => selectMode('signup'));

  // Show the sign-up tab when the app starts logged out and the person has no account.
  if (authScreen.dataset.mode === 'signup') selectMode('signup');

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = loginForm.querySelector('button[type="submit"]');
    const data = new FormData(loginForm);
    const email = String(data.get('email') || '').trim();
    const password = String(data.get('password') || '');

    clearFormError(loginForm);
    if (!email || !password) {
      showFormError(loginForm, 'Enter your email and password.');
      return;
    }

    setBusy(button, true, 'Logging in…');
    try {
      const result = await api.login({ email, password });
      loginForm.reset();
      onSuccess(result.user);
    } catch (error) {
      showFormError(loginForm, error.message);
    } finally {
      setBusy(button, false);
    }
  });

  signupForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = signupForm.querySelector('button[type="submit"]');
    const data = new FormData(signupForm);
    const name = String(data.get('name') || '').trim();
    const email = String(data.get('email') || '').trim();
    const password = String(data.get('password') || '');

    clearFormError(signupForm);
    if (name.length < 2) {
      showFormError(signupForm, 'Please enter your name (at least 2 characters).');
      return;
    }
    if (!email) {
      showFormError(signupForm, 'Enter your email address.');
      return;
    }
    if (password.length < 8) {
      showFormError(signupForm, 'Password must be at least 8 characters.');
      return;
    }

    setBusy(button, true, 'Creating account…');
    try {
      const result = await api.signup({ name, email, password });
      signupForm.reset();
      onSuccess(result.user);
    } catch (error) {
      showFormError(signupForm, error.message);
    } finally {
      setBusy(button, false);
    }
  });
}
