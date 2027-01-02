# IPC and state

## Tauri IPC

All backend calls go through `#[tauri::command]`. The frontend has no direct filesystem access. The bridge is `src/lib/ipc.ts`.

`openUrl` in the same file adds `https://` to schemeless URLs, then calls `plugin:opener|open_url`.

## Reactive updates

The indexer emits `vault:index-updated`. `useIndexUpdates` (note list) and `useBacklinks` listen and refresh without polling.

## Stores

| Store | Holds | Persisted |
|---|---|---|
| `store/vault.ts` | notes, folders, open tabs, vault list | no |
| `store/ui.ts` | panel widths, pinned state and tab, search panel, collapsed sections, tours, last seen version, note view, expanded folders, open tabs per vault | localStorage `m3m-ui` |
| `store/settings.ts` | app settings | via IPC |
| `store/vaultSettings.ts` | vault settings | via IPC |

Mutations to the current note mark it dirty. Callers that change frontmatter then call `saveCurrentNote()` straight away (fire and forget).

`window.prompt` is unavailable in the Tauri webview; use inline inputs.
