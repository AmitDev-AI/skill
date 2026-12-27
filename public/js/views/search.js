import { esc, avatar, tagChips, emptyState } from '../ui.js';

function resultCard(student) {
  return `
    <article class="card">
      <div class="card-head">
        ${avatar(student.name)}
        <div class="grow">
          <h2 class="card-title">${esc(student.name)}</h2>
          <p class="muted small">
            ${esc([student.department, student.year].filter(Boolean).join(' · ') || 'Student')}
          </p>
        </div>
      </div>
      ${student.bio ? `<p class="explain">${esc(student.bio)}</p>` : ''}
      <div class="skill-groups">
        <div>
          <span class="skill-label">Teaches</span>
          <div class="chips">${tagChips(student.teach, 'teach')}</div>
        </div>
        <div>
          <span class="skill-label">Wants to learn</span>
          <div class="chips">${tagChips(student.learn, 'learn')}</div>
        </div>
      </div>
      <button class="btn btn-primary btn-block" type="button" data-target="${student.id}">
        Send swap request
      </button>
    </article>`;
}

export function renderSearch(container, { results, query, onRequest, onSearch }) {
  container.innerHTML = `
    <header class="view-head">
      <p class="eyebrow">Find a student</p>
      <h1>Search by skill</h1>
      <p class="muted">Searches both the skills people teach and the skills they want to learn.</p>
    </header>

    <form class="search-bar" id="search-form" role="search">
      <input
        id="search-input"
        name="skill"
        type="search"
        maxlength="40"
        placeholder="Try Python, Figma, video…"
        aria-label="Search by skill"
        value="${esc(query || '')}"
      />
      <button class="btn btn-primary" type="submit">Search</button>
    </form>

    <div id="search-results" class="results"></div>
  `;

  const form = container.querySelector('#search-form');
  const input = container.querySelector('#search-input');
  const resultsBox = container.querySelector('#search-results');

  function showResults() {
    if (!Array.isArray(results)) {
      resultsBox.innerHTML = emptyState({
        icon: '🔍',
        title: 'Search for a skill',
        text: 'Type part of a skill name — “py”, “figma”, “video” — to find students who teach it or want to learn it.',
      });
      return;
    }

    if (!results.length) {
      resultsBox.innerHTML = emptyState({
        icon: '🙈',
        title: 'No students found',
        text: `Nobody teaches or wants to learn “${query}” yet. Try a shorter word or a different skill.`,
        action: '<a class="btn btn-ghost" href="#/matches">See your matches</a>',
      });
      return;
    }

    resultsBox.innerHTML =
      `<p class="results-summary">${results.length} result${results.length === 1 ? '' : 's'} for “${esc(query)}”.</p>` +
      `<div class="grid">${results.map(resultCard).join('')}</div>`;

    resultsBox.querySelectorAll('[data-target]').forEach((button) => {
      button.addEventListener('click', () => {
        const target = results.find((student) => student.id === Number(button.dataset.target));
        if (target) onRequest(target);
      });
    });
  }

  showResults();

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    onSearch(input.value);
  });

  if (!Array.isArray(results)) input.focus();
}
