---
kanbanTagColors:
  agents: blue
  docs: blue
  packaging: green
  ux: red
---

# v0.1.1 <!-- mkb-color: red; mkb-icon: rocket -->

## todo

- [x] tag colors, remove tags #tag #accessibility
- [x] Cant click on empty card to add text
- [ ] change checkbox icons
- [ ] Sprint Icons
- [ ] Add sprint list templates [plan](plans/sprint-list-templates.md)

## doing


## done

- [ ] Define plan frontmatter defaults [plan](plans/plan-frontmatter-defaults.md)

# example-v0.1-polish <!-- mkb-color: orange; mkb-icon: package -->

## inbox

- [ ] Tighten empty-card edit placeholder behavior [plan](plans/empty-card-edit-placeholder.md) #ux #docs #accessibility
- [ ] Verify click-away save does not conflict with card menu actions [plan](plans/click-away-save-menu.md) #editing #regression

## doing

- [ ] Confirm canonical board format in README and AGENTS files [plan](plans/canonical-board-format.md) #docs #agents
- [ ] Review drag placeholder sizing across card heights [plan](plans/drag-placeholder-sizing.md) #drag-drop #ux

## review

- [x] Package local development workflow
	document Extension Development Host launch steps
	document local VSIX install path once packaging exists
	[plan](plans/local-development-workflow.md) #docs #agents #editing

## done

- [x] Rename card link label to plan [plan](plans/rename-plan-link.md) #accessibility #agents #docs
- [x] Add new card at top and immediately enter edit mode [plan](plans/add-card-top-edit.md) #editing #v0-1

# example-v0.2-foundation

## inbox

- [ ] Add explicit save and cancel controls for inline card editing [plan](plans/edit-save-cancel-controls.md) #editing #ux
- [ ] Create a local packaging script for manual installation [plan](plans/local-package-script.md)

## ready

- [ ] Consider configurable board filename conventions [plan](plans/board-filename-conventions.md) #settings
- [ ] Add keyboard navigation for cards and lists [plan](plans/keyboard-navigation.md) #accessibility #ux

## later

- [ ] Decide plan-file creation workflow
	keep extension behavior minimal
	document optional agent workflow separately
	[plan](plans/plan-file-workflow.md) #plans #agents
- [ ] Explore test harness for parser and serializer round trips [plan](plans/parser-round-trip-tests.md) #testing

# example-backlog

## ideas

- [ ] Support optional card filtering by tag [plan](plans/tag-filtering.md) #ideas #tags
- [ ] Add command to create a plan file from the selected card [plan](plans/create-plan-command.md) #ideas #plans

## parked

- [ ] Preserve multiline card text during drag and checkbox saves [plan](plans/preserve-multiline-cards.md) #regression #done
