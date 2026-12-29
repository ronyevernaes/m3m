# Stack

## Desktop (macOS, Windows, Linux)

| Layer | Choice |
|---|---|
| Shell | Tauri v2 |
| Frontend | React + TypeScript, Zustand, Tailwind CSS v4 |
| Editor | TipTap (ProseMirror) |
| Backend | Rust, Tauri commands |
| Local DB | SQLite via sqlx, one per vault |
| Graph UI | React Flow (planned) |
| Vector DB | LanceDB, Rust SDK, one per vault (planned) |
| AI runtime | Ollama sidecar (planned) |

## Mobile (iOS, Android), planned

| Layer | Choice |
|---|---|
| Shell | Capacitor, same React code (about 90% reuse) |
| Filesystem | Capacitor Filesystem plugin |
| AI | cloud API with the user's key |
| App data (registry) | `Filesystem.Directory.Data` → `m3m/` (iOS `<sandbox>/Library/Application Support/m3m/`, Android `<app-data>/files/m3m/`) |

## Sync and cloud, planned (premium)

| Layer | Choice |
|---|---|
| Sync engine | Automerge (CRDT) |
| Free sync | bring your own storage: S3, Dropbox, iCloud |
| Premium relay | Cloudflare Workers + R2 |
| Encryption | libsodium secretbox, client-side, Argon2id key derivation |
| Auth | Clerk, Better Auth or Supabase Auth (undecided) |
| Billing | Stripe |
| Telegram bridge | Cloudflare Worker + Telegram Bot API |
