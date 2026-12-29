# m3m

> Local-first, AI-native knowledge base. Your markdown files, your data, your machine.

m3m is a desktop knowledge base that treats `.md` files on disk as the one true source of truth. Indexes and caches are always rebuildable, and everything works offline.

## Philosophy

- **Files first.** Notes are plain `.md` files you can open in any editor, commit to git, or take elsewhere at any time.
- **Offline by default.** No account and no cloud dependency.
- **AI on your hardware.** Planned AI features run locally via [Ollama](https://ollama.com); cloud AI will be opt-in with your own key.
- **No telemetry.** Nothing leaves your machine unless you explicitly enable sync or cloud AI.
- **Vaults are portable.** Each vault is a self-contained folder.

## Features

**Available now**

- Markdown editor with tables, task lists, code highlighting and collapsible sections
- Wikilinks, backlinks, tags and custom note properties
- Offline full-text search and tag filtering
- Multiple vaults, note tabs, outline, PDF export
- Light and dark themes, in-app updates

**Planned:** daily notes, graph view, local AI (semantic search, suggested links, synthesis), encrypted sync and Telegram capture.

Details: [specs](docs/specs/README.md) · [roadmap](docs/roadmap/README.md)

## Development

Prerequisites: [Rust](https://rustup.rs/) (stable), [Bun](https://bun.sh/) and the [Tauri prerequisites](https://tauri.app/start/prerequisites/) for your platform.

```bash
git clone https://github.com/ronyevernaes/m3m
cd m3m
bun install
bun tauri:dev
```

Test:

```bash
bun test:run                  # frontend
cd src-tauri && cargo test    # Rust
```

## Documentation

[docs/](docs/README.md) covers [specs](docs/specs/README.md), [architecture](docs/architecture/README.md) and the [roadmap](docs/roadmap/README.md). To cut a release, see [build and release](docs/architecture/build-and-release.md).

## License

MIT. See [LICENSE](LICENSE).
