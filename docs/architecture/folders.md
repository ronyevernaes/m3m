# Folders and moving notes

Behaviour: [specs](../specs/folders.md).

`folders.rs` (within one vault) and `vault_move.rs` (between vaults) hold the logic, with thin commands on top.

## Commands

| Command | Does |
|---|---|
| `list_notes` | recursive, reusing `indexer::walk_md_files`; returns each note's folder |
| `list_folders` | all folders, including empty ones |
| `create_folder` | creates a directory |
| `move_folder` | renames or moves; a folder cannot move into itself |
| `delete_folder` | moves to the OS trash with the `trash` crate (no Finder "Put Back" on macOS) |
| `inspect_folder` | note and other-file counts for the delete confirmation |
| `move_note` | moves a note within the vault |
| `check_vault_move` | what a move to another vault would take, and why it is blocked |
| `move_to_vault` | moves a note, or a folder and its contents, to another registered vault |

Each has a wrapper in `src/lib/ipc.ts`.

## Safety

- Folder paths are relative and checked by `folders::resolve_inside`: no `..`, hidden names or symlinked folders.
- An existing destination is refused, ignoring case. A case-only rename is allowed.
- Symlinked folders are not followed; a moved symlink stays a symlink.
- All conflicts are checked before anything moves.
- Across filesystems: copy into a dot-prefixed staging folder, verify hashes, rename into place, then delete the source. If copying fails, the staging copy is removed and the source is kept.

## Index

Folder and move commands call `indexer::reconcile`, which indexes every visible note and then prunes rows whose file is gone or hidden. Indexing first keeps a moved note's links.

## Frontend

- Paths: `lib/notePath.ts`. Note paths are native and absolute; folders are vault-relative and `/`-separated.
- `hooks/useFolders.ts` and `hooks/useVaultMove.ts` save dirty tabs first (`useFlushTabs`) and abort if a save fails. Autosave skips a clean note, so a pending timer cannot recreate a moved file.
- Vault move link counts: `lib/moveLinks.ts`.
- View mode and expanded folders are persisted in `store/ui.ts`; the selected folder is not.
- Drag and drop is HTML5 (`hooks/useDragAndDrop.ts`), so the window sets `dragDropEnabled: false` (needed on Windows).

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
