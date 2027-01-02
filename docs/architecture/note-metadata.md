# Note metadata

## Ids and file names

- `frontmatter.id` is a ULID, generated if absent and never changed. It is not shown in the UI.
- File name: `{slug}-{last 8 characters of the id}.md`. The file is renamed on save when the title changes, in the folder it is in (`useVault.ts`).

## Parsing

The frontend reads and writes frontmatter with `gray-matter` (`lib/frontmatter.ts`), preserving unknown keys. The Rust parser (`frontmatter.rs`) only reads, for the index and note list; it is line-based and does not interpret YAML quoting.

## Wikilinks

`[[Note Title]]` in the body is canonical. On save, `useVault.ts` uses `extractWikilinkTitles` and `resolveLinksToIds` (`lib/wikilinkSync.ts`) to rewrite `links[]`, which the indexer turns into `note_links`. Never set `links[]` by hand.

### Renaming

`updateCurrentNoteTitle` records the title other notes link to in the tab's `linkedTitle`. A committing save (`lib/noteSaving.ts`) saves every unsaved tab, calls `rename_wikilinks` (`wikilinks.rs`) and rereads the open notes it changed. The command edits only link titles in note bodies, outside code. `links[]` holds ids, so it does not change.

## Tags

`frontmatter.tags: string[]` is the source of truth. `TagEditorSection` edits them through `addTagToCurrentNote` / `removeTagFromCurrentNote`. Suggestions come from all notes in the vault.

## Custom properties

Edited through `updateCurrentNoteFrontmatterKey` / `deleteCurrentNoteFrontmatterKey`. `SYSTEM_KEYS` (the reserved keys) is defined in both `AddPropertyRow.tsx` and `DetailsTab.tsx`; keep them in step.
