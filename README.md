# Markdown Kanban for VS Code

Fresh VS Code extension for rendering a markdown `board.md` as a kanban board.

This project uses the customized Obsidian board as requirements input, not as implementation. It keeps the markdown file as the source of truth and renders a VS Code webview with new class names and styling.

## Features

- H1 headings render as lists.
- H2 headings render as lanes.
- Markdown task list items render as cards.
- Drag cards within a lane, between lanes, and across lists.
- Reorder lanes within and across lists.
- Collapse and expand lists.
- Toggle checkboxes.
- Add and delete cards.
- Save changes back to the markdown file.
- Read configured frontmatter keys from linked markdown detail files.

## Test

Open this folder in VS Code, press `F5`, open `examples/board.md` in the Extension Development Host, and run `Markdown Kanban: Open as Kanban Board`.
