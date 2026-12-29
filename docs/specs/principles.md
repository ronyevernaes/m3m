# Principles and scope

m3m is a local-first, AI-native knowledge base. Markdown files are the source of truth and the user always owns their data.

## Core principles

1. `.md` files on disk are the source of truth. SQLite, LanceDB and sync state are derived caches, always rebuildable.
2. Everything works offline. Cloud sync is an enhancement, never a dependency.
3. No telemetry. No account required for local features. Vaults are portable to any markdown editor.
4. AI runs on-device via Ollama by default. Cloud AI is an opt-in, bring-your-own-key fallback.
5. Each vault is self-contained and independently portable. The app manages vaults; it does not contain them.

## Non-goals (v1)

- Multiplayer or real-time collaboration
- Web-only or browser app
- Public note sharing
- Plugin system
- Mobile-native UI (a Capacitor WebView is acceptable)
- Editing multiple vaults at once (one active vault at a time)
