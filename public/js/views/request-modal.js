import { api } from '../api.js';
import { esc, setBusy, toast, showFormError, clearFormError } from '../ui.js';

const eq = (a, b) => a.toLowerCase() === b.toLowerCase();

function options(skills, preferred) {
  return skills
    .map(
      (skill) =>
        `<option value="${esc(skill)}"${preferred && eq(skill, preferred) ? ' selected' : ''}>${esc(skill)}</option>`
    )
    .join('');
}

export function openRequestModal({ me, target, onSent }) {
  const dialog = document.getElementById('request-dialog');
  dialog.innerHTML = '';
  dialog.onclick = (event) => {
    if (event.target === dialog) dialog.close();
  };

  const teach = Array.isArray(me.teach) ? me.teach : [];
  const theirTeach = Array.isArray(target.teach) ? target.teach : [];

  if (!teach.length) {
    dialog.innerHTML = `
      <div class="dialog-card">
        <div class="dialog-head">
          <h2>Add a teaching skill first</h2>
          <button class="icon-btn" type="button" data-close aria-label="Close">×</button>
        </div>
        <p class="muted">
          To swap, you need at least one skill listed under “Skills I can teach”. Add one and come back.
        </p>
        <div class="dialog-actions">
          <button class="btn btn-ghost" type="button" data-close>Close</button>
          <a class="btn btn-primary" href="#/profile" data-profile-link>Go to my profile</a>
        </div>
      </div>`;
  } else if (!theirTeach.length) {
    dialog.innerHTML = `
      <div class="dialog-card">
        <div class="dialog-head">
          <h2>Nothing to learn yet</h2>
          <button class="icon-btn" type="button" data-close aria-label="Close">×</button>
        </div>
        <p class="muted">${esc(target.name)} has not listed any skills they can teach yet.</p>
        <div class="dialog-actions">
          <button class="btn btn-ghost" type="button" data-close>Close</button>
        </div>
      </div>`;
  } else {
    // Preselect a two-way swap when one exists.
    const givePreferred = (target.learn || []).find((skill) => teach.some((mine) => eq(mine, skill)));
    const getPreferred = (me.learn || []).find((skill) => theirTeach.some((theirs) => eq(theirs, skill)));

    dialog.innerHTML = `
      <form class="dialog-card" id="swap-form" novalidate>
        <div class="dialog-head">
          <div>
            <p class="eyebrow">Swap request</p>
            <h2>Swap with ${esc(target.name)}</h2>
          </div>
          <button class="icon-btn" type="button" data-close aria-label="Close">×</button>
        </div>

        <div class="dialog-swap">
          <span>You teach <strong>${esc(givePreferred || teach[0])}</strong></span>
          <span aria-hidden="true">⇄</span>
          <span>They teach <strong>${esc(getPreferred || theirTeach[0])}</strong></span>
        </div>

        <label class="field">
          <span>Skill you will teach</span>
          <select name="giveSkill" required>${options(teach, givePreferred)}</select>
        </label>

        <label class="field">
          <span>Skill you want to learn from ${esc(target.name)}</span>
          <select name="getSkill" required>${options(theirTeach, getPreferred)}</select>
        </label>

        <label class="field">
          <span>Message (optional)</span>
          <textarea name="message" rows="3" maxlength="500" placeholder="Say hi, suggest a time or place…"></textarea>
        </label>

        <p class="form-error" hidden></p>

        <div class="dialog-actions">
          <button class="btn btn-ghost" type="button" data-close>Cancel</button>
          <button class="btn btn-primary" type="submit">Send request</button>
        </div>
      </form>`;
  }

  dialog.querySelectorAll('[data-close]').forEach((button) => {
    button.addEventListener('click', () => dialog.close());
  });

  const profileLink = dialog.querySelector('[data-profile-link]');
  if (profileLink) profileLink.addEventListener('click', () => dialog.close());

  const form = dialog.querySelector('#swap-form');
  if (form) {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearFormError(form);

      const data = new FormData(form);
      const payload = {
        toUser: target.id,
        giveSkill: String(data.get('giveSkill') || '').trim(),
        getSkill: String(data.get('getSkill') || '').trim(),
        message: String(data.get('message') || '').trim(),
      };

      if (!payload.giveSkill || !payload.getSkill) {
        showFormError(form, 'Choose which skill you will teach and which one you want to learn.');
        return;
      }

      const button = form.querySelector('button[type="submit"]');
      setBusy(button, true, 'Sending…');
      try {
        const result = await api.sendRequest(payload);
        dialog.close();
        toast(`Request sent to ${target.name}.`, 'success');
        if (onSent) onSent(result.request);
      } catch (error) {
        showFormError(form, error.message);
      } finally {
        setBusy(button, false);
      }
    });
  }

  dialog.showModal();
}
