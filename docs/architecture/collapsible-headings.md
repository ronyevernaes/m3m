# Collapsible headings and outline

## Extension

`CollapsibleHeadingExtension.ts` replaces the `heading` node, so it re-provides `addCommands` (`setHeading`, `toggleHeading`), `Mod-Alt-1…6` shortcuts and the `#` input rules.

It uses a **DOM NodeView, not React**: React NodeViews call `flushSync`, which React forbids inside the passive effects where `setContent()` runs.

- The chevron is always visible, positioned in the left padding (`absolute -left-6`).
- A plugin adds `heading-is-collapsed` to a folded heading (CSS rotates the chevron) and hides the section's blocks with `pm-section-hidden`. Folding never modifies the document.
- `Enter` at the end of a folded heading inserts a sibling heading after the section (default Enter would type into hidden content) and shifts the later section keys.
- Anything else that adds or removes headings dispatches through `dispatchKeepingFolds`, which moves the keys and unfolds a section that would otherwise take in visible content.
- Moves dispatch through `dispatchMovingFolds`, which follows the heading nodes (positions do not survive a move) and unfolds on the same condition.
- Print CSS hides chevrons and shows hidden blocks.

## State

`useUiStore.collapsedSections: Record<noteKey, string[]>`, persisted.

- Note key: `frontmatter.id ?? path`.
- Section key: the heading's ordinal position (`'0'`, `'1'`, …), so renames and duplicate titles are safe.
- `Editor.tsx` fills `editor.storage.heading` (`extension.storage` is only a copy) **before** the `setContent` effect. The order of those two effects matters.

## Outline tab

`OutlineTab.tsx` parses `currentNote.body` with `^(#{1,6})\s+(.+)$` and numbers headings the same way as `findSections()`. It calls `useUiStore.getState().scrollToHeading?.(key)`, which `Editor.tsx` registers (not persisted) to move the cursor and scroll.
