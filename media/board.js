const vscode = acquireVsCodeApi();
const app = document.getElementById('app');

const state = {
  fileName: 'board.md',
  text: '',
  board: null,
  detailMetadata: {},
  metadataKeys: [],
  collapsedLists: new Set(),
  saveTimer: 0,
};

window.addEventListener('message', (event) => {
  const message = event.data;

  if (message.type === 'load') {
    state.fileName = message.fileName || 'board.md';
    state.text = message.text || '';
    state.metadataKeys = Array.isArray(message.metadataKeys) ? message.metadataKeys : [];
    state.detailMetadata = message.detailMetadata || {};
    state.board = parseBoard(state.text);
    render();
  } else if (message.type === 'saved') {
    state.detailMetadata = message.detailMetadata || state.detailMetadata;
    render();
  } else if (message.type === 'error') {
    showError(message.message || 'Unknown error');
  }
});

function parseBoard(text) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const board = { frontmatterLines: [], archiveLines: [], settingsLines: [], lists: [] };
  let cursor = 0;

  if (lines[0] === '---') {
    const end = lines.findIndex((line, index) => index > 0 && line === '---');
    if (end > 0) {
      board.frontmatterLines = lines.slice(0, end + 1);
      cursor = end + 1;
      while (lines[cursor] === '') cursor++;
    }
  }

  const settingsStart = lines.findIndex((line, index) => index >= cursor && line.trim() === '%% kanban:settings');
  let contentEnd = settingsStart >= 0 ? settingsStart : lines.length;
  if (settingsStart >= 0) {
    const settingsEnd = lines.findIndex((line, index) => index > settingsStart && line.trim() === '%%');
    board.settingsLines = lines.slice(settingsStart, settingsEnd >= 0 ? settingsEnd + 1 : lines.length);
  }

  const archiveStart = lines.findIndex((line, index) => index >= cursor && index < contentEnd && line.trim() === '***');
  if (archiveStart >= 0) {
    board.archiveLines = lines.slice(archiveStart, contentEnd);
    contentEnd = archiveStart;
  }

  let currentList = null;
  let currentLane = null;

  const ensureList = () => {
    if (!currentList) {
      currentList = { id: '', title: 'Kanban', lanes: [] };
      board.lists.push(currentList);
    }
    return currentList;
  };

  for (let index = cursor; index < contentEnd; index++) {
    const line = lines[index];
    const h1 = line.match(/^#\s+(.+)$/);
    const h2 = line.match(/^##\s+(.+)$/);
    const task = line.match(/^\s*[-+*]\s+\[([^\]])\]\s?(.*)$/);

    if (h1) {
      currentList = { id: '', title: h1[1].trim(), lanes: [] };
      board.lists.push(currentList);
      currentLane = null;
      continue;
    }

    if (h2) {
      currentLane = { id: '', title: h2[1].trim(), cards: [] };
      ensureList().lanes.push(currentLane);
      continue;
    }

    if (task) {
      if (!currentLane) {
        currentLane = { id: '', title: 'Inbox', cards: [] };
        ensureList().lanes.push(currentLane);
      }

      const contentLines = [task[2] || ''];
      while (index + 1 < contentEnd && /^\s{2,}\S/.test(lines[index + 1])) {
        contentLines.push(lines[index + 1]);
        index++;
      }
      currentLane.cards.push(makeCard(task[1], contentLines));
    }
  }

  if (!board.lists.length) board.lists.push({ id: '', title: 'Kanban', lanes: [] });
  refreshIds(board);
  return board;
}

function makeCard(check, contentLines) {
  const text = contentLines.join('\n');
  return {
    id: '',
    check,
    contentLines,
    links: extractLinks(text),
    tags: extractTags(text),
  };
}

function serializeBoard(board) {
  const lines = [];
  if (board.frontmatterLines.length) lines.push(...board.frontmatterLines, '');

  board.lists.forEach((list) => {
    lines.push(`# ${list.title}`, '');
    list.lanes.forEach((lane) => {
      lines.push(`## ${lane.title}`, '');
      lane.cards.forEach((card) => {
        const [first = '', ...rest] = card.contentLines;
        lines.push(`- [${card.check}] ${first}`, ...rest);
      });
      lines.push('');
    });
  });

  if (board.archiveLines.length) {
    trimBlankEnd(lines);
    lines.push('', ...board.archiveLines);
  }
  if (board.settingsLines.length) {
    trimBlankEnd(lines);
    lines.push('', ...board.settingsLines);
  }

  trimBlankEnd(lines);
  return `${lines.join('\n')}\n`;
}

function render() {
  if (!state.board) return;
  refreshIds(state.board);

  app.innerHTML = `
    <section class="mkb-shell">
      <header class="mkb-topbar">
        <div>
          <h1>${escapeHtml(state.fileName)}</h1>
          <p>${state.board.lists.length} ${state.board.lists.length === 1 ? 'list' : 'lists'}</p>
        </div>
        <div class="mkb-actions">
          <button type="button" data-action="open-source">Open Markdown</button>
          <button type="button" data-action="reload">Refresh</button>
        </div>
      </header>
      <div class="mkb-board">${state.board.lists.map(renderList).join('')}</div>
    </section>
  `;

  bindEvents();
}

function renderList(list, listIndex) {
  const collapsed = state.collapsedLists.has(list.id);
  const cardCount = list.lanes.reduce((sum, lane) => sum + lane.cards.length, 0);

  return `
    <section class="mkb-list ${collapsed ? 'is-collapsed' : ''}" data-list-index="${listIndex}" data-list-id="${list.id}">
      <header class="mkb-list-header">
        <button type="button" class="mkb-icon-button" data-action="toggle-list" aria-label="Toggle list">${collapsed ? '>' : 'v'}</button>
        <div class="mkb-list-title">${escapeHtml(list.title)}</div>
        <div class="mkb-list-count">${list.lanes.length} lanes / ${cardCount} cards</div>
      </header>
      ${
        collapsed
          ? ''
          : `<div class="mkb-lanes" data-lane-rail="${listIndex}">
              ${list.lanes.map((lane, laneIndex) => renderLane(lane, listIndex, laneIndex)).join('')}
            </div>`
      }
    </section>
  `;
}

function renderLane(lane, listIndex, laneIndex) {
  return `
    <section class="mkb-lane" data-lane-path="${listIndex}:${laneIndex}">
      <header class="mkb-lane-header" draggable="true" data-drag-lane="${listIndex}:${laneIndex}">
        <span class="mkb-grip">::</span>
        <h2>${escapeHtml(lane.title)}</h2>
        <span>${lane.cards.length}</span>
      </header>
      <button type="button" class="mkb-add-card" data-action="add-card" data-lane-path="${listIndex}:${laneIndex}">+ Add a card</button>
      <div class="mkb-card-stack" data-card-stack="${listIndex}:${laneIndex}">
        ${lane.cards.map((card, cardIndex) => renderCard(card, listIndex, laneIndex, cardIndex)).join('')}
      </div>
    </section>
  `;
}

function renderCard(card, listIndex, laneIndex, cardIndex) {
  const metadata = getCardMetadata(card)?.values || {};
  const status = metadata.status ? String(metadata.status).toLowerCase() : '';
  const checked = card.check !== ' ';

  return `
    <article class="mkb-card ${checked ? 'is-complete' : ''}" draggable="true" data-card-path="${listIndex}:${laneIndex}:${cardIndex}" data-status="${escapeAttribute(status)}">
      <div class="mkb-card-main">
        <button type="button" class="mkb-checkbox ${checked ? 'is-checked' : ''}" data-action="toggle-card" data-card-path="${listIndex}:${laneIndex}:${cardIndex}" aria-label="Toggle card"></button>
        <div class="mkb-card-content">${renderInlineMarkdown(card.contentLines.join('\n').trim())}</div>
        <button type="button" class="mkb-card-menu" data-action="delete-card" data-card-path="${listIndex}:${laneIndex}:${cardIndex}" aria-label="Delete card">x</button>
      </div>
      ${renderTags(card.tags)}
      ${renderMetadata(metadata)}
    </article>
  `;
}

function renderTags(tags) {
  if (!tags.length) return '';
  return `<div class="mkb-tags">${tags.map((tag) => `<span>${escapeHtml(tag)}</span>`).join('')}</div>`;
}

function renderMetadata(values) {
  const keys = state.metadataKeys.filter((key) => values[key] !== undefined);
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
  app.querySelectorAll('[data-open-link]').forEach((element) => {
    element.addEventListener('click', (event) => {
      event.preventDefault();
      vscode.postMessage({ type: 'openLink', target: element.dataset.openLink });
    });
  });
  app.querySelectorAll('[draggable="true"]').forEach((element) => {
    element.addEventListener('dragstart', handleDragStart);
    element.addEventListener('dragend', (event) => event.currentTarget.classList.remove('is-dragging'));
  });
  app.querySelectorAll('[data-card-path], [data-card-stack], [data-lane-path], [data-lane-rail]').forEach((element) => {
    element.addEventListener('dragover', handleDragOver);
    element.addEventListener('drop', handleDrop);
  });
}

function handleAction(event) {
  const target = event.currentTarget;
  const action = target.dataset.action;

  if (action === 'open-source') vscode.postMessage({ type: 'openSource' });
  else if (action === 'reload') vscode.postMessage({ type: 'reload' });
  else if (action === 'toggle-list') {
    const list = state.board.lists[Number(target.closest('[data-list-index]').dataset.listIndex)];
    if (state.collapsedLists.has(list.id)) state.collapsedLists.delete(list.id);
    else state.collapsedLists.add(list.id);
    render();
  } else if (action === 'toggle-card') {
    const card = getCard(target.dataset.cardPath);
    card.check = card.check === ' ' ? 'x' : ' ';
    saveAndRender();
  } else if (action === 'delete-card') {
    const [listIndex, laneIndex, cardIndex] = parsePath(target.dataset.cardPath);
    state.board.lists[listIndex].lanes[laneIndex].cards.splice(cardIndex, 1);
    saveAndRender();
  } else if (action === 'add-card') {
    const content = window.prompt('Card text');
    if (!content?.trim()) return;
    const [listIndex, laneIndex] = parsePath(target.dataset.lanePath);
    state.board.lists[listIndex].lanes[laneIndex].cards.push(makeCard(' ', [content.trim()]));
    saveAndRender();
  }
}

function handleDragStart(event) {
  const cardPath = event.currentTarget.dataset.cardPath;
  const lanePath = event.currentTarget.dataset.dragLane;
  const payload = cardPath ? { type: 'card', path: parsePath(cardPath) } : { type: 'lane', path: parsePath(lanePath) };

  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('application/json', JSON.stringify(payload));
  event.currentTarget.classList.add('is-dragging');
}

function handleDragOver(event) {
  if (event.dataTransfer.types.includes('application/json')) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }
}

function handleDrop(event) {
  event.preventDefault();
  let payload;
  try {
    payload = JSON.parse(event.dataTransfer.getData('application/json'));
  } catch {
    return;
  }

  if (payload.type === 'card') dropCard(payload.path, event.currentTarget);
  if (payload.type === 'lane') dropLane(payload.path, event.currentTarget);
}

function dropCard(sourcePath, targetElement) {
  const cardTarget = targetElement.closest('[data-card-path]');
  const stackTarget = targetElement.closest('[data-card-stack]');
  let targetPath;

  if (cardTarget) targetPath = parsePath(cardTarget.dataset.cardPath);
  else if (stackTarget) {
    const [listIndex, laneIndex] = parsePath(stackTarget.dataset.cardStack);
    targetPath = [listIndex, laneIndex, state.board.lists[listIndex].lanes[laneIndex].cards.length];
  } else return;

  moveCard(sourcePath, targetPath);
  saveAndRender();
}

function dropLane(sourcePath, targetElement) {
  const laneTarget = targetElement.closest('[data-lane-path]');
  const railTarget = targetElement.closest('[data-lane-rail]');
  let targetPath;

  if (laneTarget) targetPath = parsePath(laneTarget.dataset.lanePath);
  else if (railTarget) {
    const listIndex = Number(railTarget.dataset.laneRail);
    targetPath = [listIndex, state.board.lists[listIndex].lanes.length];
  } else return;

  moveLane(sourcePath, targetPath);
  saveAndRender();
}

function moveCard(sourcePath, targetPath) {
  const sourceLane = state.board.lists[sourcePath[0]]?.lanes[sourcePath[1]];
  const targetLane = state.board.lists[targetPath[0]]?.lanes[targetPath[1]];
  if (!sourceLane || !targetLane) return;

  const [card] = sourceLane.cards.splice(sourcePath[2], 1);
  if (!card) return;

  let targetIndex = targetPath[2] ?? targetLane.cards.length;
  if (sourceLane === targetLane && sourcePath[2] < targetIndex) targetIndex--;
  targetLane.cards.splice(targetIndex, 0, card);
}

function moveLane(sourcePath, targetPath) {
  const sourceList = state.board.lists[sourcePath[0]];
  const targetList = state.board.lists[targetPath[0]];
  if (!sourceList || !targetList) return;

  const [lane] = sourceList.lanes.splice(sourcePath[1], 1);
  if (!lane) return;

  let targetIndex = targetPath[1] ?? targetList.lanes.length;
  if (sourceList === targetList && sourcePath[1] < targetIndex) targetIndex--;
  targetList.lanes.splice(targetIndex, 0, lane);
}

function saveAndRender() {
  refreshIds(state.board);
  state.text = serializeBoard(state.board);
  window.clearTimeout(state.saveTimer);
  state.saveTimer = window.setTimeout(() => vscode.postMessage({ type: 'save', text: state.text }), 80);
  render();
}

function getCard(pathValue) {
  const [listIndex, laneIndex, cardIndex] = parsePath(pathValue);
  return state.board.lists[listIndex].lanes[laneIndex].cards[cardIndex];
}

function parsePath(value) {
  return String(value).split(':').map(Number);
}

function refreshIds(board) {
  board.lists.forEach((list, listIndex) => {
    list.id = `list-${listIndex}-${hashText(list.title)}`;
    list.lanes.forEach((lane, laneIndex) => {
      lane.id = `lane-${listIndex}-${laneIndex}-${hashText(lane.title)}`;
      lane.cards.forEach((card, cardIndex) => {
        card.id = `card-${listIndex}-${laneIndex}-${cardIndex}-${hashText(card.contentLines.join('\n'))}`;
      });
    });
  });
}

function getCardMetadata(card) {
  for (const target of card.links) {
    const key = normalizeLinkKey(target);
    if (state.detailMetadata[key]) return state.detailMetadata[key];
  }
  return null;
}

function extractLinks(text) {
  const links = new Set();
  let match;
  const wiki = /!?\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|[^\]]+)?\]\]/g;
  const markdown = /!?\[[^\]]*\]\(([^)#]+)(?:#[^)]+)?\)/g;
  while ((match = wiki.exec(text))) links.add(match[1].trim());
  while ((match = markdown.exec(text))) {
    const target = decodeURIComponent(match[1].trim());
    if (!/^[a-z][a-z0-9+.-]*:/i.test(target)) links.add(target);
  }
  return Array.from(links);
}

function extractTags(text) {
  return Array.from(new Set((text.match(/(^|\s)(#[A-Za-z0-9/_-]+)/g) || []).map((value) => value.trim())));
}

function renderInlineMarkdown(markdown) {
  let html = escapeHtml(markdown);
  html = html.replace(/!?\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|([^\]]+))?\]\]/g, (_match, target, alias) => {
    return `<a href="#" data-open-link="${escapeAttribute(target)}">${escapeHtml(alias || basename(target))}</a>`;
  });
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
    .replace(/^!?\[\[/, '')
    .replace(/\]\]$/, '')
    .split('|')[0]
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

function basename(value) {
  return String(value).split(/[\\/]/).pop();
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
