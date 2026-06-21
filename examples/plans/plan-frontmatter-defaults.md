---
title: Define plan frontmatter defaults
created: 2026-06-21
---

# problem

Plan files can use frontmatter, and cards can display selected frontmatter fields. The extension needs a default plan frontmatter shape for newly created plans and a configurable way to choose which frontmatter fields appear on cards.

# plan

# progress

- Set the default plan frontmatter to `title` and `created`.
- Set displayed card metadata to `created` by default.
- Removed `status` as a default frontmatter field and as a card coloring source.
- Added settings for `planFrontmatterDefaults`, `cardFooterMetadataKeys`, and `defaultSprintLists`.
