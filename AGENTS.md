# Agent Notes

## Project Intent

This repository is a fresh VS Code extension for rendering and editing Markdown kanban boards.

The Markdown board file is the source of truth. The webview must preserve user-authored Markdown content when cards are moved, edited, checked, added, or deleted.

Development has two audiences: the default workflow for general extension users and the maintainer's personal workflow. When adding features or choosing behavior, consider both tracks explicitly. Prefer defaults that work for a broad published extension, and keep personal workflow shortcuts opt-in, local, configurable, or clearly documented.

## Terminology

Use these terms consistently:

- Board: the Markdown file.
- Sprint: an H1 section.
- List: an H2 section inside a sprint.
- Card: a Markdown task item inside a list.
- Plan: the Markdown file linked from a card with `[plan](plans/file.md)`.

## Canonical Board Format

```md
# sprint-name

## list-name

- [ ] Card title [plan](plans/card-title.md) #tag
- [x] Completed card [plan](plans/completed-card.md) #done
```

Multiline cards are task items with indented continuation lines:

```md
- [ ] First line of a longer card
	continued context line
	[plan](plans/long-card.md) #tag
```

New plan links should point into `plans/` by default. New plan files should include `title` and `created` frontmatter by default, matching `markdownKanban.planFrontmatterDefaults`.

## File Map

- `src/extension.js`: VS Code activation, commands, webview lifecycle, file watching, save/reload, link opening, plan metadata collection.
- `media/board.js`: Markdown parsing, board rendering, card/list drag and drop, inline editing, card actions, serialization.
- `media/board.css`: Webview layout and styling.
- `package.json`: contributed commands, menus, settings, version, scripts.
- `examples/board.md`: small canonical board for manual testing.
- `agent-skills/create-kanban-task/SKILL.md`: reusable multi-agent workflow for adding board cards and linked plan stubs.

## Implementation Rules

- Preserve multiline task bodies. Never serialize a card by dropping indented continuation lines.
- Keep parser and serializer behavior symmetric.
- Treat `[plan](...)` as the only structured card link. Other Markdown links may render in card text, but they are not card plans.
- When adding a card with a new `[plan](...)` link, create the linked plan file with `title` and `created` frontmatter plus a minimal `# problem`, `# plan`, `# progress` stub.
- Do not add tags unless the user or project instructions explicitly ask for them.
- Use VS Code product icons for editor title actions.
- Use bundled Bootstrap SVG icon paths for controls inside the webview.
- Keep styling scoped to `mkb-*` classes.
- Keep the webview dependency-free unless there is a strong reason to add a build step.
- Do not introduce a framework without an explicit decision.

## Manual Test Checklist

Before handing off changes, run:

```sh
npm run check
```

Also verify in the Extension Development Host when behavior changes:

- Open `examples/board.md` with `Markdown Kanban: Open as Kanban Board`.
- Add a card with `+`; it appears at the top and starts editing immediately.
- Edit card text; `Enter` creates a newline, `Cmd+Enter` saves, `Escape` cancels, click-away saves.
- Drag cards within a list, between lists, and across sprints.
- Drag lists and confirm the placeholder matches the dragged list size.
- Toggle a checkbox and confirm scroll position does not reset.
- Move a multiline card and confirm all continuation lines are preserved in Markdown.
- Confirm `[plan](plans/file.md)` renders as a `plan` link and opens the linked Markdown file.

## Packaging Notes

This is currently a local-development extension at v0.1. The packaging/publishing workflow is not finalized. Do not assume marketplace publishing or generated VSIX artifacts exist unless the repository adds those scripts.
