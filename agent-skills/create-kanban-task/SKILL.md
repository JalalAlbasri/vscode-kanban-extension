---
name: create-kanban-task
description: Create or update Markdown kanban task cards with linked plan stubs. Use when an agent is asked to add a new task, card, bug, feature, refactor, follow-up, or work item to a Markdown Kanban board that uses H1 sprints, H2 lists, Markdown task items, and `[plan](plans/file.md)` links.
---

# Create Kanban Task

Use this skill to add a task to a Markdown Kanban board while preserving the board as the source of truth.

## Workflow

1. Find the target board file. Prefer the board the user names or the open project board. In this extension repo, the manual test board is `examples/board.md`.
2. Read the board before editing. Identify existing H1 sprints and H2 lists.
3. Determine the target sprint and list. Use an explicit user instruction when provided. If the target is ambiguous, ask. If the current sprint is clear and no list is specified, use `todo`.
4. Generate a plan filename from the task title: lowercase, hyphen-separated, recognizable from the first important words, and ending in `.md`.
5. Add the card at the top of the target list using:

```md
- [ ] Task title [plan](plans/task-title.md)
```

6. Create the linked plan file if it does not already exist.
7. Preserve all existing Markdown, including multiline card continuation lines and unrelated user-authored content.

## Plan Stub

New plan links point into `plans/` by default. Use workspace `markdownKanban.planFrontmatterDefaults` if it is configured; otherwise create a minimal stub:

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

Fill only `# problem` during task creation unless the user explicitly asks for planning or implementation details. Leave `# plan` and `# progress` empty.

## Rules

- Do not add tags unless the user or project instructions explicitly ask for them.
- Do not invent project-specific metadata.
- Do not use wiki links or hidden Obsidian comments for plan links.
- Treat `[plan](...)` as the only structured card link.
- If a referenced plan file already exists, do not overwrite it. Add the card only.
- Keep task titles concise and human-readable.
- Prefer `plans/{slug}.md` for new plan links unless local instructions specify another folder.

## Example

For the request "Add sprint list templates as a feature" in sprint `v0.1.1`, list `todo`:

```md
## todo

- [ ] Add sprint list templates [plan](plans/sprint-list-templates.md)
```

Create `plans/sprint-list-templates.md`:

```md
---
title: Add sprint list templates
created: YYYY-MM-DD
---

# problem

The board needs a way to create new sprints with reusable list layouts.

# plan

# progress
```
