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

## Agent Usage

Agents editing a project board should use the Markdown file directly.

To add a task:

```md
- [ ] Task title [plan](plans/task-title.md) #tag
```

To complete a task, change `[ ]` to `[x]`.

To move a task, move the complete task block to the target sprint/list. Preserve indented continuation lines.

To add a plan link, use `[plan](plans/file-name.md)`. Do not use wiki links or project-specific board metadata.

The extension links to plan files but does not prescribe their contents. Follow the local project convention for plan file structure.

## Development

Open this folder in VS Code, press `F5`, open `examples/board.md` in the Extension Development Host, and run `Markdown Kanban: Open as Kanban Board`.

Run the syntax check with:

```sh
npm run check
```

## v0.1 Limitations

- Not published to the VS Code Marketplace yet.
- Inline editing currently uses click-away and `Cmd+Enter` save behavior.
- The extension links to plan files but does not create or template them yet.
