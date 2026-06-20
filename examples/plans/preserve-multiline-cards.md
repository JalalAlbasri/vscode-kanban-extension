---
id: preserve-multiline-cards
status: done
priority: high
---

# Preserve Multiline Cards

## Result

Multiline task text is preserved when cards are moved, checked, and serialized back to Markdown.

## Regression Risk

Any parser or serializer change should be tested against indented continuation lines.
