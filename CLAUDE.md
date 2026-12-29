# CLAUDE.md

m3m: local-first, AI-native knowledge base. Tauri (Rust) + React/TypeScript desktop app. Markdown files on disk are the canonical data store; everything else is a cache.

## Hard rules

- `.md` files are the source of truth. Never write app state into them beyond frontmatter.
- Never remove unknown frontmatter keys.
- All SQLite, LanceDB and sync state must be rebuildable from `.md` files alone.
- No network calls from any P0 feature. Offline must always work.
- Vault contents never leave the device unless the user explicitly enables cloud AI or sync.
- All backend access goes through Tauri commands (`src/lib/ipc.ts`). No direct filesystem access from the frontend.
- Every UI element is a React component. One component per file. Reuse and refactor patterns; no repetition or verbosity. SOLID where it makes sense.
- Tailwind only: no inline styles or CSS Modules. Theme tokens for colours, `cn()` for conditional classes, `cva()` for variants, `className` prop on every component.
- Make no reference to Anthropic or Claude in code or commit messages.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/): `type(scope): description`. Types: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `style`, `perf`, `ci`. Imperative, no period, 72 characters at most. No AI tooling references, including trailers.

## Commands

`bun tauri:dev` · `bun test:run` · `bun lint` · `cargo test` (in `src-tauri/`)

## Documentation

Read only what the task needs.

| Task | Read |
|---|---|
| Anything non-trivial | the matching file from [specs](docs/specs/README.md) and [architecture](docs/architecture/README.md) |
| New feature | [roadmap](docs/roadmap/README.md) for its priority level |
| Finding code | [repo layout](docs/architecture/repo-layout.md) |
| UI work | [UI components](docs/architecture/ui-components.md) |
| Writing tests | [testing](docs/architecture/testing.md) |
| Releasing | [build and release](docs/architecture/build-and-release.md) |
| AI, sync, Telegram | [ai](docs/architecture/ai.md), [sync](docs/architecture/sync.md), [telegram](docs/architecture/telegram-bridge.md) |

Update the affected doc in the same change as the code.
