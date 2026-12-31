# Storage and indexer

Files on disk are canonical ([vault structure](../specs/vault-structure.md)). Everything here must be rebuildable from the `.md` files.

## Index location

`<app_data_dir>/m3m/vaults/<first 16 hex of SHA-256 of the vault path>/index.db`, in WAL mode. It is kept out of the vault to avoid permission problems (macOS TCC). If it cannot be opened, it is deleted and rebuilt.

## Schema

```sql
CREATE TABLE notes (
  id TEXT, path TEXT UNIQUE, title TEXT,   -- path is relative to the vault
  created TEXT, modified TEXT,
  tags TEXT,                               -- JSON array
  body TEXT, body_hash TEXT, indexed_at TEXT
);
CREATE VIRTUAL TABLE notes_fts USING fts5(title, body, tags, content='notes', content_rowid='rowid');
-- kept in step by insert, update and delete triggers

CREATE TABLE note_links (source_id TEXT, target_id TEXT, PRIMARY KEY (source_id, target_id));
CREATE INDEX idx_note_links_target ON note_links (target_id);
```

## Indexing

- `open_vault` runs `reconcile`: it indexes every `.md` file recursively, skipping dot folders, then prunes rows without a file. A content hash skips unchanged files.
- A recursive `notify` watcher re-indexes on change and calls `remove_file` on remove events, reconciles on folder events, then emits `vault:index-updated`. Indexing is idempotent.
- If watching fails (for example, denied permission), the vault still opens without live updates.
- `list_notes` is separate: it walks the vault the same way, directly from disk.

## Registry

`registry.rs` loads, mutates and saves `registry.json` on every write, with no cache. Commands resolve the path with `registry_path(app_handle.path().app_data_dir())`.
