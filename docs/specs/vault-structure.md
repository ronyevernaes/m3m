# Vault structure

A vault is a plain folder, anywhere on the filesystem.

```
~/Documents/WorkVault/
├── note-title-9xq2k7mz.md     # {slug}-{last 8 characters of the note ULID}.md
└── .vault/
    ├── meta.json              # vault name and created date
    ├── settings.json          # per-vault settings, written once one is changed
    ├── embeddings.lance       # planned (AI)
    └── sync.bin               # planned (sync)
```

The search index is **not** in the vault. It lives in the app data folder (see [storage and indexer](../architecture/storage-and-indexer.md)).

The note list shows only the `.md` files at the vault root. The indexer also reads subfolders, so search can return notes that the list does not show.

## Registry

The list of known vaults is `m3m/registry.json` inside the platform app data folder, which includes the app identifier:

| Platform | Folder |
|---|---|
| macOS | `~/Library/Application Support/com.ronyevernaes.m3m/m3m/` |
| Windows | `%APPDATA%\com.ronyevernaes.m3m\m3m\` |
| Linux | `~/.local/share/com.ronyevernaes.m3m/m3m/` |

Development builds use the identifier `com.ronyevernaes.m3m.dev`, so they have a separate registry.

```json
{
  "vaults": [
    { "id": "<ulid>", "name": "Work", "path": "/path/to/WorkVault", "lastOpened": "ISO8601", "color": "#hex" }
  ],
  "lastActiveVault": "<ulid>"
}
```

The same folder holds `app-settings.json`. Deleting the registry loses vault history, not notes: point the app at a folder to register it again.

## Note frontmatter

```yaml
---
id: <ulid>              # assigned once, never changed, not shown in the UI
title: Note Title
created: 2025-01-01T12:00:00Z
modified: 2025-01-01T12:00:00Z
tags: [tag1, tag2]
links: [<target-ulid>]  # filled from [[wikilinks]] on save
---
```

Unknown frontmatter keys are preserved and never removed.
