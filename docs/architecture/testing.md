# Testing

## Frontend (Vitest)

- Files: `src/**/*.{test,spec}.{ts,tsx}`
- Cover pure logic: `src/lib/`, `src/store/`, `src/hooks/`
- Skip component tests unless behaviour is non-trivial (low value in a Tauri app)
- Mock IPC: `vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }))`
- Commands: `bun test:run`, `bun test:ui`, `bun test:coverage`, `bun lint`

## Rust (cargo test)

- Files: `src-tauri/src/tests/`, one per domain module
- Keep commands thin and test the functions they call
- Priorities: indexer, frontmatter parser, registry, later CRDT merge and encryption round-trips
- Command: `cargo test` from `src-tauri/`

## Do not test

- Tauri command wrappers (need the runtime)
- React markup snapshots
- Third-party library behaviour

CI (`.github/workflows/ci.yml`) runs frontend tests, lint and `cargo test` on pushes and pull requests to `main`.
