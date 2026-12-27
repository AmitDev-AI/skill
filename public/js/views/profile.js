import { esc, setBusy, showFormError, clearFormError } from '../ui.js';

const MAX_TAGS = 20;
const YEARS = ['Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Graduate', 'Other'];

function yearOptions(current) {
  const values = YEARS.includes(current) || !current ? YEARS : [current, ...YEARS];
  return ['<option value="">Select year</option>']
    .concat(values.map((year) => `<option value="${esc(year)}"${year === current ? ' selected' : ''}>${esc(year)}</option>`))
    .join('');
}

function tagEditor(kind, label, tags) {
  return `
    <fieldset class="field">
      <legend>${esc(label)}</legend>
      <div class="tag-editor" data-editor="${kind}">
        <div class="chips tag-list"></div>
        <div class="tag-input-row">
          <input class="tag-input" type="text" maxlength="40" placeholder="Add a skill and press Enter" aria-label="Add ${esc(label.toLowerCase())}" />
          <button class="btn btn-ghost btn-sm" type="button" data-add>Add</button>
        </div>
        <p class="hint"><span class="tag-count">0</span>/${MAX_TAGS} skills · Enter or comma adds a skill</p>
      </div>
    </fieldset>`;
}

// Tag editor: trims, ignores case-insensitive duplicates, caps at MAX_TAGS.
function createTagEditor(root, initialTags) {
  const list = [...initialTags];
  const chips = root.querySelector('.tag-list');
  const input = root.querySelector('.tag-input');
  const addButton = root.querySelector('[data-add]');
  const counter = root.querySelector('.tag-count');

  function render() {
    chips.innerHTML = list
      .map(
        (name, index) => `
          <span class="chip chip--neutral">
            ${esc(name)}
            <button class="chip-x" type="button" data-remove="${index}" aria-label="Remove ${esc(name)}">×</button>
          </span>`
      )
      .join('');
    counter.textContent = String(list.length);
    addButton.disabled = list.length >= MAX_TAGS;
    input.disabled = list.length >= MAX_TAGS;
  }

  function add(raw) {
    const name = String(raw || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    if (!name) return;
    if (list.length >= MAX_TAGS) return;
    if (list.some((tag) => tag.toLowerCase() === name.toLowerCase())) {
      input.value = '';
      return;
    }
    list.push(name);
    input.value = '';
    render();
  }

  addButton.addEventListener('click', () => {
    add(input.value);
    input.focus();
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      add(input.value);
    }
  });

  input.addEventListener('blur', () => {
    if (input.value.trim()) add(input.value);
  });

  chips.addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove]');
    if (!button) return;
    list.splice(Number(button.dataset.remove), 1);
    render();
  });

  render();
  return { values: () => [...list] };
}

export function renderProfile(container, { user, onSave }) {
  container.innerHTML = `
    <header class="view-head">
      <p class="eyebrow">Your profile</p>
      <h1>${esc(user.name)}</h1>
      <p class="muted">Your skills power the match suggestions. Keep them fresh — you can edit this any time.</p>
    </header>

    <form id="profile-form" class="card profile-form" novalidate>
      <div class="field-row">
        <label class="field">
          <span>Name</span>
          <input name="name" type="text" maxlength="60" required value="${esc(user.name)}" />
        </label>
        <label class="field">
          <span>Department</span>
          <input name="department" type="text" maxlength="80" placeholder="e.g. Computer Science" value="${esc(user.department)}" />
        </label>
        <label class="field">
          <span>Year</span>
          <select name="year">${yearOptions(user.year)}</select>
        </label>
      </div>

      <label class="field">
        <span>Email (used for contact after a swap is accepted)</span>
        <input type="email" value="${esc(user.email || '')}" disabled />
      </label>

      <label class="field">
        <span>Short bio</span>
        <textarea name="bio" rows="3" maxlength="500" placeholder="What do you study? What are you excited to learn?">${esc(user.bio)}</textarea>
        <span class="hint"><span id="bio-count">${user.bio.length}</span>/500 characters</span>
      </label>

      ${tagEditor('teach', 'Skills I can teach', user.teach)}
      ${tagEditor('learn', 'Skills I want to learn', user.learn)}

      <p class="form-error" hidden></p>
      <div>
        <button class="btn btn-primary" type="submit">Save profile</button>
      </div>
    </form>`;

  const form = container.querySelector('#profile-form');
  const bio = form.querySelector('textarea[name="bio"]');
  const bioCount = form.querySelector('#bio-count');
  const teachEditor = createTagEditor(form.querySelector('[data-editor="teach"]'), user.teach);
  const learnEditor = createTagEditor(form.querySelector('[data-editor="learn"]'), user.learn);

  bio.addEventListener('input', () => {
    bioCount.textContent = String(bio.value.length);
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFormError(form);

    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    if (name.length < 2) {
      showFormError(form, 'Name must be at least 2 characters.');
      return;
    }

    const payload = {
      name,
      department: String(data.get('department') || '').trim(),
      year: String(data.get('year') || '').trim(),
      bio: String(data.get('bio') || '').trim(),
      teach: teachEditor.values(),
      learn: learnEditor.values(),
    };

    const button = form.querySelector('button[type="submit"]');
    setBusy(button, true, 'Saving…');
    try {
      const savedUser = await onSave(payload);
      // Re-render with the server's normalized values (trimmed tags, etc.).
      if (savedUser) renderProfile(container, { user: savedUser, onSave });
    } catch (error) {
      showFormError(form, error.message);
    } finally {
      setBusy(button, false);
    }
  });
}
