# Folders and moving notes (planned)

Not implemented. Behaviour: [roadmap](../roadmap/p0-folders.md).

## Commands

| Command | Does |
|---|---|
| `list_notes` (changed) | recursive, reusing `indexer::walk_md_files`; returns each note's folder |
| `list_folders` | all folders, including empty ones |
| `create_folder` | creates a directory |
| `move_folder` | renames or moves; a folder cannot move into itself |
| `delete_folder` | moves to the OS trash with the `trash` crate (no Finder "Put Back" on macOS) |
| `inspect_folder` | note and other-file counts for the delete confirmation |
| `move_note` | moves a note within the vault |
| `check_vault_move` | what a move to another vault would take, and why it is blocked |
| `move_to_vault` | moves a note, or a folder and its contents, to another registered vault |

Each gets a wrapper in `src/lib/ipc.ts`. Link counts for a vault move come from `get_backlinks` and `extractWikilinkTitles`, ignoring links between notes that move together.

## Safety

- Resolved paths must stay inside the source or destination vault.
- An existing destination is refused. A case-only rename is allowed on case-insensitive filesystems.
- Symlinked folders are not followed; a moved symlink stays a symlink.
- All conflicts are checked before anything moves.
- Across filesystems: copy the whole note or folder, verify, then delete the source. If copying fails, remove the partial copy and keep the source.

## Required fixes to existing code

| Where | Problem | Fix |
|---|---|---|
| `useVault.ts`: `saveCurrentNote`, `saveNoteTab`, `newNote` | paths are built at the vault root, so saving a note in a folder would move it | one path and slug helper that keeps the parent folder |
| watcher in `commands/vault.rs`, `indexer::index_vault` | folder events are ignored and nothing is pruned, leaving stale rows | reconcile the index after folder operations and on open |
| `indexer::remove_file` | deletes links by note id; if a moved note's new path is indexed first, its links are lost | delete links only when no other row has that id |
| walker and watcher | only `.vault/` is skipped | skip every dot folder |

## State

Drag and drop is HTML5, so the window sets `dragDropEnabled: false` (needed on Windows).

View mode and expanded folders go in `store/ui.ts`. Open tab paths are remapped after a move.

## Delivery order

1. Path and index fixes, recursive listing
2. Tree and flat views
3. Folder create, rename, move, delete
4. Move note between folders
5. Move note or folder to another vault

## Cross-vault links (future, not decided)

A vault move currently leaves links unresolved. Keeping them working is a separate feature:

| Area | Implication |
|---|---|
| Syntax | a new link form or URI |
| Editing notes | a move rewrites linking notes and the moved note's own links |
| Backlinks and autocomplete | must read the indexes of closed vaults, which may be stale, or use an app-wide index |
| Missing target | removed, unplugged or unsynced vaults need an "unavailable" link state |
| Principles | weakens "each vault is self-contained" |
| Privacy | a synced vault carries titles of notes from another vault |
| Navigation | following a link switches the active vault and its tabs |

No open standard covers this, and CommonMark has no `[[wikilinks]]`. Options:

| Option | For | Against |
|---|---|---|
| `[Title](m3m://note/<ulid>)` (preferred candidate) | ordinary markdown link; survives renames and moves; no vault id needed | only m3m can follow it; it must search every registered vault |
| `[Title](../OtherVault/file.md)` | works in most markdown editors | breaks when a vault or file moves |
| `[Title](file:///…)` | a standard URI (RFC 8089) | breaks on other devices; exposes local paths |
| `[[Vault::Title]]` | reads like today's links | other editors cannot follow it; needs a stable vault id in `.vault/meta.json` (today it lives only in the registry) |

A related alternative is offering "copy" next to "move", with a new id for the copy.
