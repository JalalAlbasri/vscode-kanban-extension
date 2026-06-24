const path = require('path');
const vscode = require('vscode');

const VIEW_TYPE = 'markdownKanban.board';

function activate(context) {
  const sessions = new Map();
  let activeSession = null;

  const setActiveSession = (session) => {
    activeSession = session;
    vscode.commands.executeCommand('setContext', 'markdownKanban.active', !!session);
  };

  context.subscriptions.push(
    vscode.commands.registerCommand('markdownKanban.openBoard', async (resource) => {
      const uri = resource || vscode.window.activeTextEditor?.document.uri;

      if (!uri) {
        vscode.window.showWarningMessage('Open a markdown board first.');
        return;
      }

      if (uri.scheme !== 'file' || path.extname(uri.fsPath).toLowerCase() !== '.md') {
        vscode.window.showWarningMessage('Markdown Kanban can only open local .md files.');
        return;
      }

      const key = uri.toString();
      const existing = sessions.get(key);
      if (existing) {
        existing.reveal();
        return;
      }

      const session = new BoardSession(context, uri, () => sessions.delete(key));
      session.onActiveChange = (isActive) => {
        if (isActive) {
          setActiveSession(session);
        } else if (activeSession === session) {
          setActiveSession(null);
        }
      };
      sessions.set(key, session);
      await session.reload();
      setActiveSession(session);
    }),
    vscode.commands.registerCommand('markdownKanban.openSource', async () => {
      if (!activeSession) {
        vscode.window.showWarningMessage('No active kanban board.');
        return;
      }
      await activeSession.openSource();
    }),
    vscode.commands.registerCommand('markdownKanban.refreshBoard', async () => {
      if (!activeSession) {
        vscode.window.showWarningMessage('No active kanban board.');
        return;
      }
      await activeSession.reload();
    })
  );
}

function deactivate() {}

class BoardSession {
  constructor(context, uri, onDispose) {
    this.context = context;
    this.uri = uri;
    this.onDispose = onDispose;
    this.onActiveChange = null;
    this.disposables = [];
    this.lastInternalWrite = 0;

    this.panel = vscode.window.createWebviewPanel(
      VIEW_TYPE,
      `Kanban: ${path.basename(uri.fsPath)}`,
      vscode.ViewColumn.Beside,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'media')],
      }
    );

    this.panel.webview.html = this.getHtml();
    this.panel.onDidDispose(() => this.dispose(), null, this.disposables);
    this.panel.onDidChangeViewState((event) => {
      this.onActiveChange?.(event.webviewPanel.active);
    }, null, this.disposables);
    this.panel.webview.onDidReceiveMessage((message) => this.handleMessage(message), null, this.disposables);

    const watcher = vscode.workspace.createFileSystemWatcher(getMarkdownWatcherPattern(uri));
    watcher.onDidChange((changed) => this.handleFileChange(changed), null, this.disposables);
    watcher.onDidCreate((changed) => this.handleFileChange(changed), null, this.disposables);
    watcher.onDidDelete((changed) => this.handleFileChange(changed), null, this.disposables);
    this.disposables.push(watcher);

    vscode.workspace.onDidSaveTextDocument((document) => {
      if (document.uri.toString() === this.uri.toString()) {
        this.handleFileChange(document.uri);
      }
    }, null, this.disposables);
  }

  reveal() {
    this.panel.reveal(vscode.ViewColumn.Beside);
  }

  dispose() {
    while (this.disposables.length) {
      this.disposables.pop().dispose();
    }
    this.onActiveChange?.(false);
    this.onDispose();
  }

  async handleMessage(message) {
    try {
      if (message?.type === 'save') {
        await this.save(message.text || '');
      } else if (message?.type === 'openLink') {
        await this.openLink(message.target);
      } else if (message?.type === 'openSource') {
        await this.openSource();
      } else if (message?.type === 'reload') {
        await this.reload();
      }
    } catch (error) {
      const text = String(error?.message || error);
      vscode.window.showErrorMessage(`Markdown Kanban: ${text}`);
      this.post({ type: 'error', message: text });
    }
  }

  async handleFileChange(changed) {
    if (changed.toString() === this.uri.toString() && Date.now() - this.lastInternalWrite < 500) {
      return;
    }
    try {
      await this.reload();
    } catch (error) {
      const text = String(error?.message || error);
      this.post({ type: 'error', message: text });
    }
  }

  async reload() {
    const bytes = await vscode.workspace.fs.readFile(this.uri);
    const text = Buffer.from(bytes).toString('utf8');
    const cardFooterMetadataKeys = getCardFooterMetadataKeys(this.uri);
    const planMetadata = await collectPlanMetadata(this.uri, text, cardFooterMetadataKeys);

    this.post({
      type: 'load',
      fileName: path.basename(this.uri.fsPath),
      text,
      cardFooterMetadataKeys,
      planMetadata,
    });
  }

  async save(text) {
    this.lastInternalWrite = Date.now();
    await vscode.workspace.fs.writeFile(this.uri, Buffer.from(text, 'utf8'));
    const planMetadata = await collectPlanMetadata(this.uri, text, getCardFooterMetadataKeys(this.uri));
    this.post({ type: 'saved', planMetadata });
  }

  async openSource() {
    await vscode.window.showTextDocument(this.uri, vscode.ViewColumn.One);
  }

  async openLink(rawTarget) {
    if (!rawTarget || typeof rawTarget !== 'string') return;

    if (/^[a-z][a-z0-9+.-]*:/i.test(rawTarget)) {
      await vscode.env.openExternal(vscode.Uri.parse(rawTarget));
      return;
    }

    const resolved = await resolveMarkdownLink(this.uri, rawTarget);
    if (!resolved) {
      vscode.window.showWarningMessage(`Could not resolve ${rawTarget}`);
      return;
    }

    await vscode.window.showTextDocument(resolved, vscode.ViewColumn.Beside);
  }

  post(message) {
    this.panel.webview.postMessage(message);
  }

  getHtml() {
    const webview = this.panel.webview;
    const nonce = getNonce();
    const bootstrapStyleUri = webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, 'media', 'vendor', 'bootstrap', 'bootstrap.min.css'));
    const bootstrapScriptUri = webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, 'media', 'vendor', 'bootstrap', 'bootstrap.bundle.min.js'));
    const styleUri = webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, 'media', 'board.css'));
    const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(this.context.extensionUri, 'media', 'board.js'));

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource} https: data:; style-src ${webview.cspSource} 'unsafe-inline'; script-src 'nonce-${nonce}';">
  <link href="${bootstrapStyleUri}" rel="stylesheet">
  <link href="${styleUri}" rel="stylesheet">
  <title>Markdown Kanban</title>
</head>
<body>
  <main id="app" class="mkb-app">
    <div class="mkb-loading">Loading board...</div>
  </main>
  <script nonce="${nonce}" src="${bootstrapScriptUri}"></script>
  <script nonce="${nonce}" src="${scriptUri}"></script>
</body>
</html>`;
  }
}

function getMarkdownWatcherPattern(uri) {
  const folder = vscode.workspace.getWorkspaceFolder(uri);
  if (folder) {
    return new vscode.RelativePattern(folder, '**/*.md');
  }

  return new vscode.RelativePattern(vscode.Uri.file(path.dirname(uri.fsPath)), '**/*.md');
}

function getCardFooterMetadataKeys(uri) {
  const configured = vscode.workspace.getConfiguration('markdownKanban', uri).get('cardFooterMetadataKeys');
  if (Array.isArray(configured) && configured.every((key) => typeof key === 'string')) {
    return configured;
  }
  return ['created'];
}

async function collectPlanMetadata(boardUri, boardText, cardFooterMetadataKeys) {
  const result = {};
  const links = extractBoardPlanLinks(boardText);

  await Promise.all(
    links.map(async (target) => {
      const resolved = await resolveMarkdownLink(boardUri, target);
      if (!resolved) return;

      try {
        const bytes = await vscode.workspace.fs.readFile(resolved);
        const frontmatter = parseFrontmatter(Buffer.from(bytes).toString('utf8'));
        const values = {};

        for (const key of cardFooterMetadataKeys) {
          if (frontmatter[key] !== undefined) {
            values[key] = frontmatter[key];
          }
        }

        for (const alias of getLinkAliases(target, boardUri, resolved)) {
          result[alias] = {
            path: vscode.workspace.asRelativePath(resolved, false),
            values,
          };
        }
      } catch {
        // Missing metadata is non-fatal.
      }
    })
  );

  return result;
}

function extractBoardPlanLinks(text) {
  const links = new Set();
  let match;
  const markdown = /!?\[([^\]]*)\]\(([^)#]+)(?:#[^)]+)?\)/g;

  while ((match = markdown.exec(text))) {
    const label = String(match[1] || '').trim().toLowerCase();
    if (label !== 'plan') continue;

    const target = decodeURIComponent(match[2].trim());
    if (!/^[a-z][a-z0-9+.-]*:/i.test(target)) {
      links.add(target);
    }
  }

  return Array.from(links);
}

async function resolveMarkdownLink(boardUri, rawTarget) {
  const target = cleanLinkTarget(rawTarget);
  if (!target) return null;

  const withExtension = path.extname(target) ? target : `${target}.md`;
  const direct = vscode.Uri.file(path.resolve(path.dirname(boardUri.fsPath), withExtension));
  if (await uriExists(direct)) return direct;

  const basename = path.basename(withExtension);
  const matches = await vscode.workspace.findFiles(`**/${escapeGlob(basename)}`, '**/node_modules/**', 50);
  const normalizedTarget = normalizeLinkKey(withExtension);

  return (
    matches.find((uri) => normalizeLinkKey(vscode.workspace.asRelativePath(uri, false)).endsWith(normalizedTarget)) ||
    matches[0] ||
    null
  );
}

function cleanLinkTarget(value) {
  return String(value)
    .split('#')[0]
    .trim();
}

async function uriExists(uri) {
  try {
    await vscode.workspace.fs.stat(uri);
    return true;
  } catch {
    return false;
  }
}

function getLinkAliases(rawTarget, boardUri, resolvedUri) {
  const cleaned = cleanLinkTarget(rawTarget);
  const withExtension = path.extname(cleaned) ? cleaned : `${cleaned}.md`;
  const relativeResolved = vscode.workspace.asRelativePath(resolvedUri, false);
  const relativeFromBoard = path.relative(path.dirname(boardUri.fsPath), resolvedUri.fsPath);

  return Array.from(
    new Set(
      [cleaned, withExtension, relativeResolved, relativeFromBoard, path.basename(cleaned), path.basename(withExtension)]
        .map(normalizeLinkKey)
        .filter(Boolean)
    )
  );
}

function parseFrontmatter(text) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  if (lines[0] !== '---') return {};

  const result = {};
  let currentArrayKey = null;

  for (let index = 1; index < lines.length; index++) {
    const line = lines[index];
    if (line === '---') break;

    const arrayItem = line.match(/^\s*-\s+(.*)$/);
    if (arrayItem && currentArrayKey) {
      result[currentArrayKey].push(parseFrontmatterValue(arrayItem[1]));
      continue;
    }

    const keyValue = line.match(/^([A-Za-z0-9_.-]+):\s*(.*)$/);
    if (!keyValue) {
      currentArrayKey = null;
      continue;
    }

    const [, key, raw] = keyValue;
    if (raw === '') {
      result[key] = [];
      currentArrayKey = key;
    } else {
      result[key] = parseFrontmatterValue(raw);
      currentArrayKey = null;
    }
  }

  return result;
}

function parseFrontmatterValue(raw) {
  const value = raw.trim();
  if (!value) return '';
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    return value.slice(1, -1);
  }
  if (value.startsWith('[') && value.endsWith(']')) {
    return value
      .slice(1, -1)
      .split(',')
      .map((part) => parseFrontmatterValue(part))
      .filter((part) => part !== '');
  }
  return value;
}

function normalizeLinkKey(value) {
  return String(value)
    .replace(/\\/g, '/')
    .replace(/^\.\//, '')
    .replace(/\.md$/i, '')
    .toLowerCase();
}

function escapeGlob(value) {
  return value.replace(/[{}[\]*?]/g, (char) => `[${char}]`);
}

function getNonce() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let value = '';
  for (let index = 0; index < 32; index++) {
    value += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return value;
}

module.exports = {
  activate,
  deactivate,
};
