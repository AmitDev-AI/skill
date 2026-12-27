import { esc, avatar, statusBadge, formatDate, emptyState } from '../ui.js';

function requestCard(item) {
  const isReceived = item.direction === 'received';
  const other = item.otherUser;

  const actions = [];
  if (item.status === 'pending') {
    if (isReceived) {
      actions.push(
        `<button class="btn btn-primary btn-sm" type="button" data-id="${item.id}" data-action="accept">Accept</button>`,
        `<button class="btn btn-ghost btn-sm" type="button" data-id="${item.id}" data-action="reject">Reject</button>`
      );
    } else {
      actions.push(
        `<button class="btn btn-ghost btn-sm" type="button" data-id="${item.id}" data-action="cancel">Cancel request</button>`
      );
    }
  }

  const contact =
    item.status === 'accepted' && other.email
      ? `<div class="contact">
           <span class="skill-label">Contact</span>
           <a href="mailto:${esc(other.email)}">${esc(other.email)}</a>
         </div>`
      : '';

  return `
    <article class="card request-card">
      <div class="card-head">
        ${avatar(other.name)}
        <div class="grow">
          <h3 class="card-title">${esc(other.name)}</h3>
          <p class="muted small">
            ${esc(other.department || 'Student')} · ${esc(formatDate(item.createdAt))}
          </p>
        </div>
        ${statusBadge(item.status)}
      </div>

      <div class="swap-row">
        <div class="swap-side">
          <span class="skill-label">${isReceived ? 'They give' : 'You give'}</span>
          <span class="chip chip--teach">${esc(item.giveSkill)}</span>
        </div>
        <span class="swap-arrow" aria-hidden="true">⇄</span>
        <div class="swap-side">
          <span class="skill-label">${isReceived ? 'They get' : 'You get'}</span>
          <span class="chip chip--learn">${esc(item.getSkill)}</span>
        </div>
      </div>

      ${item.message ? `<p class="message">“${esc(item.message)}”</p>` : ''}
      ${contact}
      ${actions.length ? `<div class="request-actions">${actions.join('')}</div>` : ''}
    </article>`;
}

function section(title, items, emptyText, onAction) {
  const body = items.length
    ? `<div class="list">${items.map(requestCard).join('')}</div>`
    : emptyState({ icon: '📭', title: 'Nothing here yet', text: emptyText, small: true });

  return `
    <section>
      <h2 class="section-title">${esc(title)} <span class="count">${items.length}</span></h2>
      ${body}
    </section>`;
}

export function renderRequests(container, data, { onAction }) {
  const pendingCount = data.received.filter((item) => item.status === 'pending').length;

  container.innerHTML = `
    <header class="view-head">
      <p class="eyebrow">Swap requests</p>
      <h1>Requests</h1>
      <p class="muted">
        ${
          pendingCount
            ? `${pendingCount} request${pendingCount === 1 ? '' : 's'} waiting for your answer.`
            : 'Accept a request to share contact details and start swapping skills.'
        }
      </p>
    </header>

    <div class="requests-layout">
      ${section(
        'Received',
        data.received,
        'When someone asks to swap with you, it will show up here.',
        onAction
      )}
      ${section(
        'Sent',
        data.sent,
        'You have not sent any requests yet. Find a match and offer a skill.',
        onAction
      )}
    </div>`;

  container.querySelectorAll('[data-action]').forEach((button) => {
    button.addEventListener('click', () => {
      onAction(Number(button.dataset.id), button.dataset.action, button);
    });
  });
}
