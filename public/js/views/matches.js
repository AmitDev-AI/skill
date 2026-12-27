import { esc, avatar, tagChips, emptyState } from '../ui.js';

function matchCard(match) {
  return `
    <article class="card match-card">
      <div class="card-head">
        ${avatar(match.name)}
        <div class="grow">
          <h2 class="card-title">${esc(match.name)}</h2>
          <p class="muted small">
            ${esc([match.department, match.year].filter(Boolean).join(' · ') || 'Student')}
          </p>
        </div>
        <span class="pill pill--${match.perfect ? 'perfect' : 'oneway'}">${esc(match.label)}</span>
      </div>

      <p class="explain">${esc(match.explanation)}</p>
      <p class="score">Match score <strong>${Number(match.score) || 0}</strong></p>

      <div class="skill-groups">
        <div>
          <span class="skill-label">Teaches</span>
          <div class="chips">${tagChips(match.teach, 'teach')}</div>
        </div>
        <div>
          <span class="skill-label">Wants to learn</span>
          <div class="chips">${tagChips(match.learn, 'learn')}</div>
        </div>
      </div>

      <button class="btn btn-primary btn-block" type="button" data-target="${match.id}">
        Send swap request
      </button>
    </article>`;
}

export function renderMatches(container, { matches, me, onRequest }) {
  if (!me.teach.length && !me.learn.length) {
    container.innerHTML = emptyState({
      icon: '⇄',
      title: 'Add your skills first',
      text: 'List what you can teach and what you want to learn. Then we can find students who match you both ways.',
      action: '<a class="btn btn-primary" href="#/profile">Open my profile</a>',
    });
    return;
  }

  const header = `
    <header class="view-head">
      <p class="eyebrow">Smart matches</p>
      <h1>Your best swaps</h1>
      <p class="muted">Ranked by how much you and each student can teach each other. Perfect swaps work both ways.</p>
    </header>`;

  if (!matches.length) {
    container.innerHTML =
      header +
      emptyState({
        icon: '🔍',
        title: 'No matches yet',
        text: 'Nobody matches your skills right now. Try searching for a specific skill, or add more skills to your profile.',
        action:
          '<a class="btn btn-ghost" href="#/search">Search students</a> <a class="btn btn-primary" href="#/profile">Edit profile</a>',
      });
    return;
  }

  container.innerHTML =
    header +
    `<p class="results-summary">${matches.length} student${matches.length === 1 ? '' : 's'} can swap with you.</p>` +
    `<div class="grid">${matches.map(matchCard).join('')}</div>`;

  container.querySelectorAll('[data-target]').forEach((button) => {
    button.addEventListener('click', () => {
      const target = matches.find((match) => match.id === Number(button.dataset.target));
      if (target) onRequest(target);
    });
  });
}
