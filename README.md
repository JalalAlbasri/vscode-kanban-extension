# Markdown Kanban for VS Code

Markdown Kanban renders a Markdown `board.md` file as an editable kanban board in VS Code. The Markdown file remains the source of truth.

## Board Structure

The board uses plain Markdown:

```md
# sprint-name

## list-name

- [ ] Card title [plan](plans/card-title.md) #tag #another-tag
- [x] Completed card [plan](plans/completed-card.md) #done
```

- H1 headings are sprints.
- H2 headings are lists.
- Markdown task list items are cards.
- `[ ]` means active.
- `[x]` means complete.
- `[plan](plans/name.md)` links a card to its plan file.
- Tags are normal Markdown tags such as `#video-sprint`.

Plan files should live in a `plans/` folder next to the board unless the project documents another convention.

New plan files should use this minimal frontmatter by default:

```yaml
---
title: Task title
created: YYYY-MM-DD
---
```

The default card footer displays `created`; configure `markdownKanban.cardFooterMetadataKeys` to show different frontmatter fields.

The default sprint list layout is:

```md
## todo

## doing

## done
```

Projects can use topic-specific lists such as `ui`, `release`, or `documentation` when that better fits the sprint.

## Settings

Settings use the `markdownKanban.*` namespace:

```json
{
  "markdownKanban.planFrontmatterDefaults": {
    "title": "${title}",
    "created": "${date}"
  },
  "markdownKanban.cardFooterMetadataKeys": ["created"],
  "markdownKanban.defaultSprintLists": ["todo", "doing", "done"]
}
```

`planFrontmatterDefaults` defines fields for newly created plan files. `cardFooterMetadataKeys` controls which plan frontmatter fields appear on cards. `defaultSprintLists` defines the default list layout for new sprints.

## Multiline Cards

Card titles can span multiple lines. Keep continuation lines indented with a tab or at least two spaces:

```md
- [ ] First line of a longer card
	continued context line
	another context line
	[plan](plans/long-card.md) #tag
```

When editing a board as Markdown, move the whole task block together, including its indented continuation lines.

## Using The Extension

Open a Markdown board file, then run `Markdown Kanban: Open as Kanban Board`.

In the board view:

- Drag cards within a list, between lists, and across sprints.
- Drag lists within a sprint.
- Click a checkbox to complete or reopen a card.
- Click a card title to edit it inline.
- Press `Cmd+Enter` while editing to save.
- Press `Escape` while editing to cancel.
- Click outside the card while editing to save.
- Click `+` in a list header to add a new blank card at the top of that list and immediately edit it.
- Use the card menu to delete a card.
- Use the `Open Markdown` title-bar icon to open the source file.
- Use the `Refresh Board` title-bar icon to reload the board from disk.

## Agent Editing Guidelines

Agents editing a project board should use the Markdown file directly.

This repo includes a reusable task creation skill at `agent-skills/create-kanban-task/SKILL.md` for agents that support skill-style workflows.

To add a task:

```md
- [ ] Task title [plan](plans/task-title.md)
```

Do not add tags unless the user or project instructions explicitly ask for them.

When adding a card with a new `[plan](...)` link, create the linked plan file if it does not already exist. Use a minimal stub:

```md
---
title: Task title
created: YYYY-MM-DD
---

# problem

Why this task exists.

# plan

# progress
```

Fill only `# problem` unless the user explicitly asks for planning or implementation details. The default displayed card metadata is `created`.

To complete a task, change `[ ]` to `[x]`.

To move a task, move the complete task block to the target sprint/list. Preserve indented continuation lines.

To add a plan link, use `[plan](plans/file-name.md)`. Do not use wiki links or project-specific board metadata.

The extension links to plan files but keeps their contents project-owned. For agent-created tasks, start with the minimal stub above unless local project instructions specify another structure.

## Development

Open this folder in VS Code, press `F5`, open `examples/board.md` in the Extension Development Host, and run `Markdown Kanban: Open as Kanban Board`.

Run the syntax check with:

```sh
npm run check
```

## Local Installation

Build a private VSIX for dogfooding:

```sh
npm install
npm run package
```

Install the generated extension in VS Code:

```sh
npm run install:local
```

On another machine, download or copy `dist/vscode-markdown-kanban.vsix`, then run:

```sh
code --install-extension path/to/vscode-markdown-kanban.vsix --force
```

## v0.1 Limitations

- Not published to the VS Code Marketplace yet.
- Inline editing currently uses click-away and `Cmd+Enter` save behavior.
- The extension links to plan files but does not create or template them yet.
