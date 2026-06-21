const vscode = acquireVsCodeApi();
const app = document.getElementById('app');

const state = {
  fileName: 'board.md',
  text: '',
  board: null,
  planMetadata: {},
  cardFooterMetadataKeys: [],
  collapsedSprints: new Set(),
  openSprintMenu: null,
  drag: null,
  editingCard: null,
  editingList: null,
  saveTimer: 0,
};

const sprintColors = [
  { id: 'red', value: '#ff453a' },
  { id: 'orange', value: '#ff9f0a' },
  { id: 'yellow', value: '#ffd60a' },
  { id: 'green', value: '#30d158' },
  { id: 'sky', value: '#64d2ff' },
  { id: 'blue', value: '#0a84ff' },
  { id: 'purple', value: '#bf5af2' },
];

// Bootstrap Icons SVG paths, bundled inline to keep the webview dependency-free.
const bootstrapIcons = {
  'chevron-down':
    '<path fill-rule="evenodd" d="M1.646 4.646a.5.5 0 0 1 .708 0L8 10.293l5.646-5.647a.5.5 0 0 1 .708.708l-6 6a.5.5 0 0 1-.708 0l-6-6a.5.5 0 0 1 0-.708z"/>',
  'chevron-right':
    '<path fill-rule="evenodd" d="M4.646 1.646a.5.5 0 0 1 .708 0l6 6a.5.5 0 0 1 0 .708l-6 6a.5.5 0 0 1-.708-.708L10.293 8 4.646 2.354a.5.5 0 0 1 0-.708z"/>',
  'plus-lg':
    '<path fill-rule="evenodd" d="M8 2a.5.5 0 0 1 .5.5v5h5a.5.5 0 0 1 0 1h-5v5a.5.5 0 0 1-1 0v-5h-5a.5.5 0 0 1 0-1h5v-5A.5.5 0 0 1 8 2"/>',
  'three-dots':
    '<path d="M3 9.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3m5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3m5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3"/>',
  trash3:
    '<path d="M6.5 1h3a.5.5 0 0 1 .5.5v1H6v-1a.5.5 0 0 1 .5-.5M11 2.5v-1A1.5 1.5 0 0 0 9.5 0h-3A1.5 1.5 0 0 0 5 1.5v1H1.5a.5.5 0 0 0 0 1h.538l.853 10.66A2 2 0 0 0 4.885 16h6.23a2 2 0 0 0 1.994-1.84l.853-10.66h.538a.5.5 0 0 0 0-1zm1.958 1-.846 10.58a1 1 0 0 1-.997.92h-6.23a1 1 0 0 1-.997-.92L3.042 3.5zm-7.487 1a.5.5 0 0 1 .528.47l.5 8.5a.5.5 0 0 1-.998.06L5 5.03a.5.5 0 0 1 .47-.53Zm5.058 0a.5.5 0 0 1 .47.53l-.5 8.5a.5.5 0 1 1-.998-.06l.5-8.5a.5.5 0 0 1 .528-.47M8 4.5a.5.5 0 0 1 .5.5v8.5a.5.5 0 0 1-1 0V5a.5.5 0 0 1 .5-.5"/>',
};

window.addEventListener('message', (event) => {
  const message = event.data;

  if (message.type === 'load') {
    state.fileName = message.fileName || 'board.md';
    state.text = message.text || '';
    state.cardFooterMetadataKeys = Array.isArray(message.cardFooterMetadataKeys) ? message.cardFooterMetadataKeys : [];
    state.planMetadata = message.planMetadata || {};
    state.board = parseBoard(state.text);
    render();
  } else if (message.type === 'saved') {
    state.planMetadata = message.planMetadata || state.planMetadata;
    render(captureScrollSnapshot());
  } else if (message.type === 'error') {
    showError(message.message || 'Unknown error');
  }
});

function parseBoard(text) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const board = { frontmatterLines: [], sprints: [] };
  let cursor = 0;

  if (lines[0] === '---') {
    const end = lines.findIndex((line, index) => index > 0 && line === '---');
    if (end > 0) {
      board.frontmatterLines = lines.slice(0, end + 1);
      cursor = end + 1;
      while (lines[cursor] === '') cursor++;
    }
  }

  const contentEnd = lines.length;

  let currentSprint = null;
  let currentList = null;

  const ensureSprint = () => {
    if (!currentSprint) {
      currentSprint = { id: '', title: 'Kanban', color: '', lists: [] };
      board.sprints.push(currentSprint);
    }
    return currentSprint;
  };

  for (let index = cursor; index < contentEnd; index++) {
    const line = lines[index];
    const h1 = line.match(/^#\s+(.+)$/);
    const h2 = line.match(/^##\s+(.+)$/);
    const task = line.match(/^\s*[-+*]\s+\[([^\]])\]\s?(.*)$/);

    if (h1) {
      currentSprint = { id: '', ...parseSprintHeading(h1[1]), lists: [] };
      board.sprints.push(currentSprint);
      currentList = null;
      continue;
    }

    if (h2) {
      currentList = { id: '', title: h2[1].trim(), cards: [] };
      ensureSprint().lists.push(currentList);
      continue;
    }

    if (task) {
      if (!currentList) {
        currentList = { id: '', title: 'Inbox', cards: [] };
        ensureSprint().lists.push(currentList);
      }

      const contentLines = [task[2] || ''];
      while (isTaskContinuation(lines, index + 1, contentEnd)) {
        contentLines.push(lines[index + 1]);
        index++;
      }
      currentList.cards.push(makeCard(task[1], contentLines));
    }
  }

  if (!board.sprints.length) board.sprints.push({ id: '', title: 'Kanban', color: '', lists: [] });
  refreshIds(board);
  return board;
}

function parseSprintHeading(rawTitle) {
  const match = String(rawTitle || '').match(/^(.*?)\s*<!--\s*mkb-color:\s*([a-z0-9_-]+)\s*-->\s*$/i);
  const color = match && sprintColors.some((option) => option.id === match[2]) ? match[2] : '';
  return {
    title: String(match ? match[1] : rawTitle).trim(),
    color,
  };
}

function makeCard(check, contentLines) {
  const parsed = parseCardText(contentLines);
  return {
    id: '',
    check,
    title: parsed.title,
    planLink: parsed.planLink,
    tags: parsed.tags,
    contentLines: serializeCardContentLines(parsed),
  };
}

function isTaskContinuation(lines, index, contentEnd) {
  if (index >= contentEnd) return false;

  const line = lines[index];
  if (/^(?:\t| {2,})/.test(line)) return true;
  if (!/^\s*$/.test(line)) return false;

  for (let cursor = index + 1; cursor < contentEnd; cursor++) {
    const nextLine = lines[cursor];
    if (/^\s*$/.test(nextLine)) continue;
    if (/^#{1,2}\s+/.test(nextLine) || /^\s*[-+*]\s+\[[^\]]\]\s?/.test(nextLine)) return false;
    return /^(?:\t| {2,})/.test(nextLine);
  }

  return false;
}

function parseCardText(content) {
  let working = normalizeCardContent(content).join('\n');
  const tags = extractTags(working);
  let planLink = '';

  working = working.replace(/!?\[([^\]]*)\]\(([^)]+)\)/g, (match, label, target) => {
    const cleanTarget = target.trim();
    if (!planLink && isPlanLinkLabel(label)) {
      planLink = cleanTarget;
      return ' ';
    }
    return match;
  });

  working = working.replace(/(^|\s)#[A-Za-z0-9/_-]+/g, '$1');

  return {
    title: trimBlankLines(
      working
        .split('\n')
        .map((line) => line.replace(/[ \t]+/g, ' ').trim())
        .join('\n')
    ),
    planLink,
    tags,
  };
}

function normalizeCardContent(content) {
  const lines = Array.isArray(content) ? content : String(content).replace(/\r\n?/g, '\n').split('\n');
  return lines.map((line, index) => {
    if (index === 0) return String(line || '').trim();
    return stripTaskContinuationIndent(String(line || '')).trimEnd();
  });
}

function stripTaskContinuationIndent(line) {
  if (line.startsWith('\t')) return line.slice(1);
  if (line.startsWith('    ')) return line.slice(4);
  return line.replace(/^ {2,3}/, '');
}

function trimBlankLines(value) {
  const lines = String(value).split('\n');
  while (lines.length && lines[0].trim() === '') lines.shift();
  while (lines.length && lines[lines.length - 1].trim() === '') lines.pop();
  return lines.join('\n');
}

function isPlanLinkLabel(value) {
  const label = String(value || '').trim().toLowerCase();
  return label === 'plan';
}

function serializeCardText(card) {
  const title = trimBlankLines(card.title || '');
  const metadata = [];
  if (card.planLink) metadata.push(`[plan](${card.planLink})`);
  metadata.push(...card.tags);

  if (!metadata.length) return title;
  if (!title) return metadata.join(' ');
  if (title.includes('\n')) return `${title}\n${metadata.join(' ')}`;
  return [title, ...metadata].join(' ');
}

function serializeCardContentLines(card) {
  return serializeCardText(card).split('\n');
}

function serializeCardMarkdown(card) {
  const [firstLine = '', ...continuationLines] = serializeCardContentLines(card);
  return [`- [${card.check}] ${firstLine}`, ...continuationLines.map((line) => `\t${line}`)];
}

function serializeBoard(board) {
  const lines = [];
  if (board.frontmatterLines.length) lines.push(...board.frontmatterLines, '');

  board.sprints.forEach((sprint) => {
    lines.push(`# ${serializeSprintHeading(sprint)}`, '');
    sprint.lists.forEach((list) => {
      lines.push(`## ${list.title}`, '');
      list.cards.forEach((card) => {
        lines.push(...serializeCardMarkdown(card));
      });
      lines.push('');
    });
  });

  trimBlankEnd(lines);
  return `${lines.join('\n')}\n`;
}

function serializeSprintHeading(sprint) {
  const title = String(sprint.title || '').trim() || 'Kanban';
  if (!sprint.color) return title;
  return `${title} <!-- mkb-color: ${sprint.color} -->`;
}

function icon(name, className = '') {
  const paths = bootstrapIcons[name];
  if (!paths) return '';
  const classAttribute = className ? ` mkb-icon ${className}` : ' mkb-icon';
  return `<svg class="${classAttribute.trim()}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false">${paths}</svg>`;
}

function render(scrollSnapshot) {
  if (!state.board) return;
  refreshIds(state.board);

  app.innerHTML = `
    <section class="mkb-shell">
      <div class="mkb-board">${state.board.sprints.map(renderSprint).join('')}</div>
    </section>
  `;

  bindEvents();
  restoreScrollSnapshot(scrollSnapshot);
  focusEditingCard();
  focusEditingList();
}

function captureScrollSnapshot() {
  const snapshot = {
    windowX: window.scrollX,
    windowY: window.scrollY,
    board: null,
    listRails: {},
  };
  const boardEl = app.querySelector('.mkb-board');
  if (boardEl) {
    snapshot.board = {
      left: boardEl.scrollLeft,
      top: boardEl.scrollTop,
    };
  }

  app.querySelectorAll('[data-list-rail]').forEach((element) => {
    snapshot.listRails[element.dataset.listRail] = {
      left: element.scrollLeft,
      top: element.scrollTop,
    };
  });

  return snapshot;
}

function restoreScrollSnapshot(snapshot) {
  if (!snapshot) return;

  const apply = () => {
    window.scrollTo(snapshot.windowX, snapshot.windowY);

    const boardEl = app.querySelector('.mkb-board');
    if (boardEl && snapshot.board) {
      boardEl.scrollLeft = snapshot.board.left;
      boardEl.scrollTop = snapshot.board.top;
    }

    Object.entries(snapshot.listRails).forEach(([listRail, scroll]) => {
      const element = app.querySelector(`[data-list-rail="${listRail}"]`);
      if (!element) return;
      element.scrollLeft = scroll.left;
      element.scrollTop = scroll.top;
    });
  };

  apply();
  window.requestAnimationFrame(apply);
}

function renderSprint(sprint, sprintIndex) {
  const collapsed = state.collapsedSprints.has(sprint.id);
  const cardCount = sprint.lists.reduce((sum, list) => sum + list.cards.length, 0);
  const color = getSprintColorValue(sprint.color);

  return `
    <section class="mkb-sprint ${collapsed ? 'is-collapsed' : ''}" data-sprint-index="${sprintIndex}" data-sprint-id="${sprint.id}" ${color ? `style="--mkb-sprint-color: ${escapeAttribute(color)};"` : ''}>
      <header class="mkb-sprint-header">
        <button type="button" class="mkb-icon-button" data-action="toggle-sprint" aria-label="Toggle sprint">${icon(collapsed ? 'chevron-right' : 'chevron-down')}</button>
        <div class="mkb-sprint-title-wrap">
          <button type="button" class="mkb-sprint-title" data-action="toggle-sprint-menu" data-sprint-index="${sprintIndex}" aria-label="Edit sprint">${escapeHtml(sprint.title)}</button>
          ${renderSprintMenu(sprint, sprintIndex)}
        </div>
        <div class="mkb-sprint-count">${sprint.lists.length} lists &middot; ${cardCount} cards</div>
      </header>
      ${
        collapsed
          ? ''
          : `<div class="mkb-lists" data-list-rail="${sprintIndex}">
              ${sprint.lists.map((list, listIndex) => renderList(list, sprintIndex, listIndex)).join('')}
            </div>`
      }
    </section>
  `;
}

function renderSprintMenu(sprint, sprintIndex) {
  const isOpen = state.openSprintMenu === sprint.id;
  const defaultSwatch = `<button type="button" class="mkb-sprint-color is-default ${!sprint.color ? 'is-selected' : ''}" data-action="select-sprint-color" data-sprint-index="${sprintIndex}" data-sprint-color="" aria-label="Default sprint color"></button>`;

  return `
    <div class="mkb-sprint-menu" ${isOpen ? '' : 'hidden'}>
      <input class="mkb-sprint-title-input" data-sprint-title-input="${sprintIndex}" value="${escapeAttribute(sprint.title)}" aria-label="Sprint title">
      <div class="mkb-sprint-colors" aria-label="Sprint color">
        ${defaultSwatch}
        ${sprintColors
          .map(
            (option) =>
              `<button type="button" class="mkb-sprint-color ${sprint.color === option.id ? 'is-selected' : ''}" style="--mkb-swatch-color: ${escapeAttribute(option.value)};" data-action="select-sprint-color" data-sprint-index="${sprintIndex}" data-sprint-color="${escapeAttribute(option.id)}" aria-label="${escapeAttribute(option.id)} sprint color"></button>`
          )
          .join('')}
      </div>
    </div>
  `;
}

function getSprintColorValue(colorId) {
  return sprintColors.find((option) => option.id === colorId)?.value || '';
}

function renderList(list, sprintIndex, listIndex) {
  const listPath = `${sprintIndex}:${listIndex}`;
  const isEditing = state.editingList === listPath;

  return `
    <section class="mkb-list" data-list-path="${listPath}">
      <header class="mkb-list-header" draggable="${isEditing ? 'false' : 'true'}" data-drag-list="${listPath}">
        ${
          isEditing
            ? `<input class="mkb-list-title-input" data-list-title-input="${listPath}" value="${escapeAttribute(list.title)}" aria-label="List title">`
            : `<h2 data-edit-list-title="${listPath}" title="Double-click to rename list">${escapeHtml(list.title)}</h2>`
        }
        <button type="button" class="mkb-list-add-card" data-action="add-card" data-list-path="${listPath}" aria-label="Add card">${icon('plus-lg')}</button>
      </header>
      <div class="mkb-card-stack" data-card-stack="${listPath}">
        ${list.cards.map((card, cardIndex) => renderCard(card, sprintIndex, listIndex, cardIndex)).join('')}
      </div>
    </section>
  `;
}

function renderCard(card, sprintIndex, listIndex, cardIndex) {
  const metadata = getCardMetadata(card)?.values || {};
  const checked = card.check !== ' ';
  const cardPath = `${sprintIndex}:${listIndex}:${cardIndex}`;
  const isEditing = state.editingCard === cardPath;

  return `
    <article class="mkb-card ${checked ? 'is-complete' : ''} ${isEditing ? 'is-editing' : ''}" draggable="${isEditing ? 'false' : 'true'}" data-card-path="${cardPath}">
      <div class="mkb-card-main">
        <button type="button" class="mkb-checkbox ${checked ? 'is-checked' : ''}" data-action="toggle-card" data-card-path="${cardPath}" aria-label="Toggle card"></button>
        ${isEditing ? renderCardTitleEditor(card, cardPath) : renderCardTitle(card, cardPath)}
        <div class="mkb-card-actions">
          <button type="button" class="mkb-card-menu" data-action="toggle-card-menu" data-card-path="${cardPath}" aria-label="Card actions" aria-haspopup="menu" aria-expanded="false">${icon('three-dots')}</button>
          <div class="mkb-card-menu-popover" role="menu" hidden>
            <button type="button" data-action="delete-card" data-card-path="${cardPath}" role="menuitem">${icon('trash3', 'mkb-menu-icon')}<span>Delete card</span></button>
          </div>
        </div>
      </div>
      ${renderCardFooter(card, metadata)}
    </article>
  `;
}

function renderCardTitle(card, cardPath) {
  return `<div class="mkb-card-content" data-edit-card-title="${escapeAttribute(cardPath)}" title="Edit card text">${renderInlineMarkdown(card.title)}</div>`;
}

function renderCardTitleEditor(card, cardPath) {
  return `
    <div class="mkb-card-editor" data-card-editor="${escapeAttribute(cardPath)}">
      <div class="mkb-card-title-input" data-card-edit-input="${escapeAttribute(cardPath)}" data-placeholder="Card text" contenteditable="plaintext-only" role="textbox" aria-multiline="true" spellcheck="true">${escapeHtml(card.title)}</div>
    </div>
  `;
}

function renderCardFooter(card, metadata) {
  const renderedMetadata = renderMetadata(metadata);
  if (!card.planLink && !card.tags.length && !renderedMetadata) return '';
  return `<div class="mkb-card-footer">${renderTags(card.tags)}${renderPlanLink(card.planLink)}${renderedMetadata}</div>`;
}

function renderPlanLink(target) {
  if (!target) return '';
  return `<div class="mkb-card-plan"><a class="mkb-plan-link" href="#" data-open-link="${escapeAttribute(target)}">plan</a></div>`;
}

function renderTags(tags) {
  if (!tags.length) return '';
  return `<div class="mkb-tags">${tags.map((tag) => `<span>${escapeHtml(tag)}</span>`).join('')}</div>`;
}

function renderMetadata(values) {
  const keys = state.cardFooterMetadataKeys.filter((key) => values[key] !== undefined);
  if (!keys.length) return '';

  return `<dl class="mkb-metadata">${keys
    .map((key) => {
      const value = Array.isArray(values[key]) ? values[key].join(', ') : String(values[key]);
      return `<div data-meta-key="${escapeAttribute(key)}" data-meta-value="${escapeAttribute(value)}"><dt>${escapeHtml(key)}</dt><dd>${escapeHtml(value)}</dd></div>`;
    })
    .join('')}</dl>`;
}

function bindEvents() {
  app.querySelectorAll('[data-action]').forEach((element) => element.addEventListener('click', handleAction));
  app.removeEventListener('click', handleAppClick);
  app.addEventListener('click', handleAppClick);
  window.removeEventListener('keydown', handleKeyDown);
  window.addEventListener('keydown', handleKeyDown);
  app.querySelectorAll('[data-edit-card-title]').forEach((element) => {
    element.addEventListener('click', handleCardTitleEditRequest);
    element.addEventListener('dblclick', handleCardTitleEditRequest);
  });
  app.querySelectorAll('[data-edit-list-title]').forEach((element) => {
    element.addEventListener('dblclick', handleListTitleEditRequest);
  });
  app.querySelectorAll('[data-card-edit-input]').forEach((element) => {
    element.addEventListener('keydown', handleCardTitleInputKeyDown);
  });
  app.querySelectorAll('[data-list-title-input]').forEach((element) => {
    element.addEventListener('keydown', handleListTitleInputKeyDown);
  });
  app.querySelectorAll('[data-sprint-title-input]').forEach((element) => {
    element.addEventListener('keydown', handleSprintTitleInputKeyDown);
  });
  app.querySelectorAll('[data-open-link]').forEach((element) => {
    element.addEventListener('click', (event) => {
      event.preventDefault();
      vscode.postMessage({ type: 'openLink', target: element.dataset.openLink });
    });
  });
  app.querySelectorAll('[draggable="true"]').forEach((element) => {
    element.addEventListener('dragstart', handleDragStart);
    element.addEventListener('dragend', handleDragEnd);
  });
  app.querySelectorAll('[data-card-path], [data-card-stack], [data-list-path], [data-list-rail]').forEach((element) => {
    element.addEventListener('dragover', handleDragOver);
    element.addEventListener('drop', handleDrop);
  });
}

function handleAction(event) {
  const target = event.currentTarget;
  const action = target.dataset.action;
  commitCardTitleEditIfOutside(target, { renderAfter: false });
  commitListTitleEditIfOutside(target, { renderAfter: false });

  if (action === 'open-source') vscode.postMessage({ type: 'openSource' });
  else if (action === 'reload') vscode.postMessage({ type: 'reload' });
  else if (action === 'toggle-sprint') {
    const sprint = state.board.sprints[Number(target.closest('[data-sprint-index]').dataset.sprintIndex)];
    if (state.collapsedSprints.has(sprint.id)) state.collapsedSprints.delete(sprint.id);
    else state.collapsedSprints.add(sprint.id);
    render(captureScrollSnapshot());
  } else if (action === 'toggle-sprint-menu') {
    event.stopPropagation();
    closeCardMenus();
    toggleSprintMenu(Number(target.dataset.sprintIndex));
  } else if (action === 'select-sprint-color') {
    event.stopPropagation();
    commitSprintTitleInput(target.closest('.mkb-sprint-menu'));
    const sprint = state.board.sprints[Number(target.dataset.sprintIndex)];
    if (!sprint) return;
    sprint.color = target.dataset.sprintColor || '';
    saveAndRender();
  } else if (action === 'toggle-card') {
    const card = getCard(target.dataset.cardPath);
    card.check = card.check === ' ' ? 'x' : ' ';
    saveAndRender();
  } else if (action === 'toggle-card-menu') {
    event.stopPropagation();
    toggleCardMenu(target);
  } else if (action === 'delete-card') {
    event.stopPropagation();
    const [sprintIndex, listIndex, cardIndex] = parsePath(target.dataset.cardPath);
    state.board.sprints[sprintIndex].lists[listIndex].cards.splice(cardIndex, 1);
    if (state.editingCard === target.dataset.cardPath) state.editingCard = null;
    closeCardMenus();
    saveAndRender();
  } else if (action === 'add-card') {
    event.stopPropagation();
    const [sprintIndex, listIndex] = parsePath(target.dataset.listPath);
    state.board.sprints[sprintIndex].lists[listIndex].cards.unshift(makeCard(' ', ['']));
    state.editingCard = `${sprintIndex}:${listIndex}:0`;
    closeCardMenus();
    saveAndRender();
  }
}

function handleCardTitleEditRequest(event) {
  if (event.target instanceof Element && event.target.closest('a')) return;
  event.preventDefault();
  event.stopPropagation();
  startCardTitleEdit(event.currentTarget.dataset.editCardTitle);
}

function startCardTitleEdit(cardPath) {
  if (!cardPath || state.editingCard === cardPath) return;
  const hadActiveEdit = Boolean(state.editingCard);
  if (hadActiveEdit) commitCardTitleEdit({ renderAfter: false });
  closeCardMenus();
  state.editingCard = cardPath;
  if (hadActiveEdit) saveAndRender();
  else render(captureScrollSnapshot());
}

function commitCardTitleEdit({ renderAfter = true } = {}) {
  const cardPath = state.editingCard;
  const editor = cardPath ? app.querySelector(`[data-card-editor="${cardPath}"]`) : null;
  const input = editor?.querySelector('[data-card-edit-input]');
  if (!cardPath || !input) return;

  const card = getCard(cardPath);
  if (!card) return;

  card.title = trimBlankLines(getCardTitleInputValue(input));
  card.contentLines = serializeCardContentLines(card);
  state.editingCard = null;
  if (renderAfter) saveAndRender();
  else persistBoard();
}

function commitCardTitleEditIfOutside(target, options) {
  if (!state.editingCard || !(target instanceof Element)) return false;
  const editingCard = app.querySelector(`[data-card-path="${state.editingCard}"]`);
  if (editingCard?.contains(target)) return false;
  commitCardTitleEdit(options);
  return true;
}

function handleListTitleEditRequest(event) {
  event.preventDefault();
  event.stopPropagation();
  startListTitleEdit(event.currentTarget.dataset.editListTitle);
}

function startListTitleEdit(listPath) {
  if (!listPath || state.editingList === listPath) return;
  if (state.editingCard) commitCardTitleEdit({ renderAfter: false });
  if (state.editingList) commitListTitleEdit({ renderAfter: false });
  closeCardMenus();
  state.editingList = listPath;
  render(captureScrollSnapshot());
}

function commitListTitleEdit({ renderAfter = true } = {}) {
  const listPath = state.editingList;
  const input = listPath ? app.querySelector(`[data-list-title-input="${listPath}"]`) : null;
  if (!listPath || !input) return false;

  const [sprintIndex, listIndex] = parsePath(listPath);
  const list = state.board.sprints[sprintIndex]?.lists[listIndex];
  if (!list) return false;

  const title = String(input.value || '').trim();
  state.editingList = null;
  if (!title || title === list.title) {
    if (renderAfter) render(captureScrollSnapshot());
    return false;
  }

  list.title = title;
  if (renderAfter) saveAndRender();
  else persistBoard();
  return true;
}

function commitListTitleEditIfOutside(target, options) {
  if (!state.editingList || !(target instanceof Element)) return false;
  const editingList = app.querySelector(`[data-list-path="${state.editingList}"]`);
  if (editingList?.contains(target)) return false;
  commitListTitleEdit(options);
  return true;
}

function focusEditingCard() {
  if (!state.editingCard) return;
  const input = app.querySelector(`[data-card-edit-input="${state.editingCard}"]`);
  if (!input) return;

  window.requestAnimationFrame(() => {
    input.focus();
    moveCursorToEnd(input);
  });
}

function focusEditingList() {
  if (!state.editingList) return;
  const input = app.querySelector(`[data-list-title-input="${state.editingList}"]`);
  if (!input) return;

  window.requestAnimationFrame(() => {
    input.focus();
    input.select();
  });
}

function getCardTitleInputValue(input) {
  return String(input.innerText || input.textContent || '').replace(/\u00a0/g, ' ');
}

function moveCursorToEnd(element) {
  const selection = window.getSelection();
  if (!selection) return;

  const range = document.createRange();
  range.selectNodeContents(element);
  range.collapse(false);
  selection.removeAllRanges();
  selection.addRange(range);
}

function handleCardTitleInputKeyDown(event) {
  event.stopPropagation();
  if (event.key === 'Enter' && event.metaKey) {
    event.preventDefault();
    commitCardTitleEdit();
    return;
  }

  if (event.key === 'Escape') {
    state.editingCard = null;
    render(captureScrollSnapshot());
  }
}

function handleListTitleInputKeyDown(event) {
  event.stopPropagation();
  if (event.key === 'Enter') {
    event.preventDefault();
    commitListTitleEdit();
  } else if (event.key === 'Escape') {
    event.preventDefault();
    state.editingList = null;
    render(captureScrollSnapshot());
  }
}

function toggleCardMenu(button) {
  const actions = button.closest('.mkb-card-actions');
  const popover = actions?.querySelector('.mkb-card-menu-popover');
  if (!actions || !popover) return;

  const shouldOpen = popover.hidden;
  closeCardMenus(actions);
  popover.hidden = !shouldOpen;
  actions.classList.toggle('is-open', shouldOpen);
  actions.closest('.mkb-card')?.classList.toggle('has-open-menu', shouldOpen);
  button.setAttribute('aria-expanded', String(shouldOpen));
}

function closeCardMenus(exceptActions) {
  app.querySelectorAll('.mkb-card-actions.is-open').forEach((actions) => {
    if (actions === exceptActions) return;
    actions.classList.remove('is-open');
    actions.closest('.mkb-card')?.classList.remove('has-open-menu');
    actions.querySelector('.mkb-card-menu-popover')?.setAttribute('hidden', '');
    actions.querySelector('.mkb-card-menu')?.setAttribute('aria-expanded', 'false');
  });
}

function toggleSprintMenu(sprintIndex) {
  const sprint = state.board.sprints[sprintIndex];
  if (!sprint) return;
  state.openSprintMenu = state.openSprintMenu === sprint.id ? null : sprint.id;
  render(captureScrollSnapshot());
}

function closeSprintMenu() {
  if (!state.openSprintMenu) return;
  const menu = app.querySelector('.mkb-sprint-menu:not([hidden])');
  commitSprintTitleInput(menu, { renderAfter: false });
  state.openSprintMenu = null;
  render(captureScrollSnapshot());
}

function commitSprintTitleInput(menu, { renderAfter = true } = {}) {
  const input = menu?.querySelector('[data-sprint-title-input]');
  if (!input) return false;
  const sprint = state.board.sprints[Number(input.dataset.sprintTitleInput)];
  if (!sprint) return false;
  const title = String(input.value || '').trim();
  if (!title || title === sprint.title) return false;
  sprint.title = title;
  if (renderAfter) saveAndRender();
  else persistBoard();
  return true;
}

function handleSprintTitleInputKeyDown(event) {
  event.stopPropagation();
  if (event.key === 'Enter') {
    event.preventDefault();
    commitSprintTitleInput(event.currentTarget.closest('.mkb-sprint-menu'));
    state.openSprintMenu = null;
    render(captureScrollSnapshot());
  } else if (event.key === 'Escape') {
    event.preventDefault();
    state.openSprintMenu = null;
    render(captureScrollSnapshot());
  }
}

function handleAppClick(event) {
  if (commitCardTitleEditIfOutside(event.target, { renderAfter: true })) {
    return;
  }

  if (commitListTitleEditIfOutside(event.target, { renderAfter: true })) {
    return;
  }

  if (event.target instanceof Element && event.target.closest('.mkb-sprint-menu, .mkb-sprint-title')) return;
  closeSprintMenu();
  if (event.target instanceof Element && event.target.closest('.mkb-card-actions')) return;
  closeCardMenus();
}

function handleKeyDown(event) {
  if (event.key === 'Escape') {
    if (state.editingList) {
      state.editingList = null;
      render(captureScrollSnapshot());
    }
    closeSprintMenu();
    closeCardMenus();
  }
}

function handleDragStart(event) {
  const cardPath = event.currentTarget.dataset.cardPath;
  const listPath = event.currentTarget.dataset.dragList;
  const payload = cardPath ? { type: 'card', path: parsePath(cardPath) } : { type: 'list', path: parsePath(listPath) };
  const previewElement = payload.type === 'list' ? event.currentTarget.closest('[data-list-path]') || event.currentTarget : event.currentTarget;
  const previewRect = previewElement.getBoundingClientRect();

  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('application/json', JSON.stringify(payload));
  state.drag = {
    ...payload,
    previewHeight: Math.max(1, Math.round(previewRect.height)),
    previewWidth: Math.max(1, Math.round(previewRect.width)),
  };
  event.currentTarget.classList.add('is-dragging');
}

function handleDragEnd(event) {
  event.currentTarget.classList.remove('is-dragging');
  state.drag = null;
  clearDropPreview();
}

function handleDragOver(event) {
  if (event.dataTransfer.types.includes('application/json')) {
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = 'move';
    if (state.drag?.type === 'card') {
      updateCardDropPreview(event);
    } else if (state.drag?.type === 'list') {
      updateListDropPreview(event);
    }
  }
}

function handleDrop(event) {
  event.preventDefault();
  event.stopPropagation();
  let payload;
  try {
    payload = JSON.parse(event.dataTransfer.getData('application/json'));
  } catch {
    return;
  }

  if (payload.type === 'card') dropCard(payload.path, event.currentTarget);
  if (payload.type === 'list') dropList(payload.path, event.currentTarget);
  state.drag = null;
  clearDropPreview();
}

function dropCard(sourcePath, targetElement) {
  const preview = app.querySelector('.mkb-card-placeholder');
  if (preview?.dataset.dropPath) {
    const targetPath = parsePath(preview.dataset.dropPath);
    clearDropPreview();
    moveCard(sourcePath, targetPath);
    saveAndRender();
    return;
  }

  const cardTarget = targetElement.closest('[data-card-path]');
  const stackTarget = targetElement.closest('[data-card-stack]');
  let targetPath;

  if (cardTarget) targetPath = parsePath(cardTarget.dataset.cardPath);
  else if (stackTarget) {
    const [sprintIndex, listIndex] = parsePath(stackTarget.dataset.cardStack);
    targetPath = [sprintIndex, listIndex, state.board.sprints[sprintIndex].lists[listIndex].cards.length];
  } else return;

  moveCard(sourcePath, targetPath);
  saveAndRender();
}

function updateCardDropPreview(event) {
  const insertion = getCardInsertion(event);
  if (!insertion) {
    clearDropPreview();
    return;
  }

  if (isNoopCardInsertion(state.drag.path, insertion.path)) {
    clearDropPreview();
    return;
  }

  const dropPath = insertion.path.join(':');
  const existing = app.querySelector('.mkb-card-placeholder');
  if (existing?.dataset.dropPath === dropPath) {
    return;
  }

  clearDropPreview();

  const placeholder = document.createElement('div');
  placeholder.className = 'mkb-card-placeholder';
  placeholder.dataset.dropPath = dropPath;
  placeholder.style.height = '0px';
  placeholder.style.width = `${state.drag.previewWidth}px`;

  insertion.stack.insertBefore(placeholder, insertion.beforeElement);
  window.requestAnimationFrame(() => {
    placeholder.style.height = `${state.drag.previewHeight}px`;
  });
}

function getCardInsertion(event) {
  const target = event.target instanceof Element ? event.target : event.currentTarget;
  const stack = getTargetCardStack(target, event.currentTarget);
  if (!stack) return null;

  const [sprintIndex, listIndex] = parsePath(stack.dataset.cardStack);
  const list = state.board.sprints[sprintIndex]?.lists[listIndex];
  if (!list) return null;

  const sourcePathText = state.drag?.path?.join(':');
  const cards = Array.from(stack.children).filter((child) => {
    return child.classList.contains('mkb-card') && child.dataset.cardPath !== sourcePathText;
  });

  let targetIndex = list.cards.length;
  let beforeElement = null;

  for (const card of cards) {
    const rect = card.getBoundingClientRect();
    if (event.clientY < rect.top + rect.height / 2) {
      targetIndex = parsePath(card.dataset.cardPath)[2];
      beforeElement = card;
      break;
    }
  }

  return {
    stack,
    beforeElement,
    path: [sprintIndex, listIndex, targetIndex],
  };
}

function getTargetCardStack(target, currentTarget) {
  const stack = target.closest('[data-card-stack]') || currentTarget.closest('[data-card-stack]');
  if (stack) return stack;

  const list = target.closest('[data-list-path]') || currentTarget.closest('[data-list-path]');
  return list?.querySelector('[data-card-stack]') || null;
}

function isNoopCardInsertion(sourcePath, targetPath) {
  if (!sourcePath || sourcePath[0] !== targetPath[0] || sourcePath[1] !== targetPath[1]) {
    return false;
  }

  let adjustedTargetIndex = targetPath[2];
  if (sourcePath[2] < adjustedTargetIndex) adjustedTargetIndex--;
  return adjustedTargetIndex === sourcePath[2];
}

function clearDropPreview() {
  app
    .querySelectorAll('.mkb-card-placeholder, .mkb-list-placeholder')
    .forEach((element) => element.remove());
}

function dropList(sourcePath, targetElement) {
  const preview = app.querySelector('.mkb-list-placeholder');
  if (preview?.dataset.dropPath) {
    const targetPath = parsePath(preview.dataset.dropPath);
    clearDropPreview();
    moveList(sourcePath, targetPath);
    saveAndRender();
    return;
  }

  const listTarget = targetElement.closest('[data-list-path]');
  const railTarget = targetElement.closest('[data-list-rail]');
  let targetPath;

  if (listTarget) targetPath = parsePath(listTarget.dataset.listPath);
  else if (railTarget) {
    const sprintIndex = Number(railTarget.dataset.listRail);
    targetPath = [sprintIndex, state.board.sprints[sprintIndex].lists.length];
  } else return;

  moveList(sourcePath, targetPath);
  saveAndRender();
}

function updateListDropPreview(event) {
  const insertion = getListInsertion(event);
  if (!insertion) {
    clearDropPreview();
    return;
  }

  if (isNoopListInsertion(state.drag.path, insertion.path)) {
    clearDropPreview();
    return;
  }

  const dropPath = insertion.path.join(':');
  const existing = app.querySelector('.mkb-list-placeholder');
  if (existing?.dataset.dropPath === dropPath) {
    return;
  }

  clearDropPreview();

  const placeholder = document.createElement('div');
  placeholder.className = 'mkb-list-placeholder';
  placeholder.dataset.dropPath = dropPath;
  placeholder.style.width = '0px';
  placeholder.style.height = `${state.drag.previewHeight}px`;
  placeholder.style.flexBasis = '0px';

  insertion.rail.insertBefore(placeholder, insertion.beforeElement);
  window.requestAnimationFrame(() => {
    placeholder.style.width = `${state.drag.previewWidth}px`;
    placeholder.style.flexBasis = `${state.drag.previewWidth}px`;
  });
}

function getListInsertion(event) {
  const target = event.target instanceof Element ? event.target : event.currentTarget;
  const rail = getTargetListRail(target, event.currentTarget);
  if (!rail) return null;

  const sprintIndex = Number(rail.dataset.listRail);
  const sprint = state.board.sprints[sprintIndex];
  if (!sprint) return null;

  const sourcePathText = state.drag?.path?.join(':');
  const lists = Array.from(rail.children).filter((child) => {
    return child.classList.contains('mkb-list') && child.dataset.listPath !== sourcePathText;
  });

  let targetIndex = sprint.lists.length;
  let beforeElement = null;

  for (const list of lists) {
    const rect = list.getBoundingClientRect();
    if (event.clientX < rect.left + rect.width / 2) {
      targetIndex = parsePath(list.dataset.listPath)[1];
      beforeElement = list;
      break;
    }
  }

  return {
    rail,
    beforeElement,
    path: [sprintIndex, targetIndex],
  };
}

function getTargetListRail(target, currentTarget) {
  const rail = target.closest('[data-list-rail]') || currentTarget.closest('[data-list-rail]');
  if (rail) return rail;

  const list = target.closest('[data-list-path]') || currentTarget.closest('[data-list-path]');
  return list?.closest('[data-list-rail]') || null;
}

function isNoopListInsertion(sourcePath, targetPath) {
  if (!sourcePath || sourcePath[0] !== targetPath[0]) {
    return false;
  }

  let adjustedTargetIndex = targetPath[1];
  if (sourcePath[1] < adjustedTargetIndex) adjustedTargetIndex--;
  return adjustedTargetIndex === sourcePath[1];
}

function moveCard(sourcePath, targetPath) {
  const sourceList = state.board.sprints[sourcePath[0]]?.lists[sourcePath[1]];
  const targetList = state.board.sprints[targetPath[0]]?.lists[targetPath[1]];
  if (!sourceList || !targetList) return;

  const [card] = sourceList.cards.splice(sourcePath[2], 1);
  if (!card) return;

  let targetIndex = targetPath[2] ?? targetList.cards.length;
  if (sourceList === targetList && sourcePath[2] < targetIndex) targetIndex--;
  targetList.cards.splice(targetIndex, 0, card);
}

function moveList(sourcePath, targetPath) {
  const sourceSprint = state.board.sprints[sourcePath[0]];
  const targetSprint = state.board.sprints[targetPath[0]];
  if (!sourceSprint || !targetSprint) return;

  const [list] = sourceSprint.lists.splice(sourcePath[1], 1);
  if (!list) return;

  let targetIndex = targetPath[1] ?? targetSprint.lists.length;
  if (sourceSprint === targetSprint && sourcePath[1] < targetIndex) targetIndex--;
  targetSprint.lists.splice(targetIndex, 0, list);
}

function saveAndRender() {
  const scrollSnapshot = captureScrollSnapshot();
  persistBoard();
  render(scrollSnapshot);
}

function persistBoard() {
  refreshIds(state.board);
  state.text = serializeBoard(state.board);
  window.clearTimeout(state.saveTimer);
  state.saveTimer = window.setTimeout(() => vscode.postMessage({ type: 'save', text: state.text }), 80);
}

function getCard(pathValue) {
  const [sprintIndex, listIndex, cardIndex] = parsePath(pathValue);
  return state.board.sprints[sprintIndex].lists[listIndex].cards[cardIndex];
}

function parsePath(value) {
  return String(value).split(':').map(Number);
}

function refreshIds(board) {
  board.sprints.forEach((sprint, sprintIndex) => {
    sprint.id = `sprint-${sprintIndex}-${hashText(sprint.title)}`;
    sprint.lists.forEach((list, listIndex) => {
      list.id = `list-${sprintIndex}-${listIndex}-${hashText(list.title)}`;
      list.cards.forEach((card, cardIndex) => {
        card.id = `card-${sprintIndex}-${listIndex}-${cardIndex}-${hashText(serializeCardText(card))}`;
      });
    });
  });
}

function getCardMetadata(card) {
  if (!card.planLink) return null;
  const key = normalizeLinkKey(card.planLink);
  if (state.planMetadata[key]) return state.planMetadata[key];
  return null;
}

function extractTags(text) {
  return Array.from(new Set((text.match(/(^|\s)(#[A-Za-z0-9/_-]+)/g) || []).map((value) => value.trim())));
}

function renderInlineMarkdown(markdown) {
  let html = escapeHtml(markdown);
  html = html.replace(/!?\[([^\]]*)\]\(([^)]+)\)/g, (_match, label, target) => {
    return `<a href="#" data-open-link="${escapeAttribute(target)}">${escapeHtml(label || target)}</a>`;
  });
  html = html.replace(/(^|\s)(#[A-Za-z0-9/_-]+)/g, (_match, prefix, tag) => `${prefix}<span class="mkb-inline-tag">${escapeHtml(tag)}</span>`);
  html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  return html.replace(/\n/g, '<br>');
}

function normalizeLinkKey(value) {
  return String(value)
    .split('#')[0]
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\.\//, '')
    .replace(/\.md$/i, '')
    .toLowerCase();
}

function trimBlankEnd(lines) {
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
}

function hashText(text) {
  let hash = 0;
  for (let index = 0; index < text.length; index++) {
    hash = (hash << 5) - hash + text.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function escapeAttribute(value) {
  return escapeHtml(value).replace(/`/g, '&#096;');
}

function showError(message) {
  app.innerHTML = `<section class="mkb-error"><h1>Markdown Kanban</h1><p>${escapeHtml(message)}</p><button type="button" data-action="reload">Refresh</button></section>`;
  bindEvents();
}
