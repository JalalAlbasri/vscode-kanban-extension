---
id: click-away-save-menu
status: active
priority: medium
---

# Click-Away Save And Menus

## Goal

Ensure click-away save does not interfere with menu buttons, delete actions, or list controls.

## Checks

- Editing a card then opening another card menu commits the edit first.
- Escape still cancels editing.
- Delete does not leave stale edit state.
