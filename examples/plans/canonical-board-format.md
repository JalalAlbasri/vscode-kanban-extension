---
id: canonical-board-format
status: review
priority: high
---

# Canonical Board Format

## Goal

Keep the public board format simple enough for humans and agents to edit safely.

## Format

```md
# sprint

## list

- [ ] Card title [plan](plans/card.md) #tag
```

## Acceptance

- No legacy syntax is documented.
- Multiline cards are documented.
- Plans live in `plans/` by convention.
