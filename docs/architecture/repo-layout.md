# Repo layout

Repository: https://github.com/ronyevernaes/m3m

```
src-tauri/src/
  lib.rs              # app setup, state, command registration
  commands/           # #[tauri::command] handlers, one file per domain
  folders.rs          # folder listing and operations; no Tauri types
  vault_move.rs       # moves between vaults; no Tauri types
  wikilinks.rs        # updates links to a renamed note; no Tauri types
  indexer.rs          # SQLite schema, indexing, search, backlinks
  frontmatter.rs      # custom YAML frontmatter parser (read only)
  registry.rs         # registry.json; no Tauri types
  app_settings.rs     # app-settings.json
  vault_settings.rs   # .vault/settings.json
  models/             # shared structs
  tests/              # one file per domain
src/
  App.tsx             # app shell and layout
  components/         # changelog, context-panel, editor, graph, icons, layout,
                      # note, search, settings, sidebar, ui, update, vault
  hooks/              # useVault, useVaultRegistry, useFolders, useVaultMove, useIndexUpdates, useBacklinks, useSearch, useTour, useUpdater
  store/              # Zustand: vault, ui, settings, vaultSettings
  types/              # TypeScript interfaces
  lib/                # ipc, noteSaving, notePath, folderTree, dragItem, moveLinks, markdown, frontmatter, wikilinkSync, tours, changelog, ulid, cn
  index.css           # theme tokens, editor and print styles
```

Empty placeholders for planned work: `ai.rs`, `sync.rs`, `commands/ai.rs`, `commands/sync.rs`, `hooks/useAI.ts`, `types/graph.ts`, `components/graph/GraphView.tsx`.

`.vault/` is generated at runtime and never committed.
