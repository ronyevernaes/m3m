# Build and release

## Development build

```bash
bun install
bun tauri:dev
```

`tauri:dev` passes `--features devtools`, enabling right-click "Inspect Element" without opening it automatically. Never add `devtools` to the default features or to the `tauri` dependency's feature list: production builds must compile it out.

## Window settings

`backgroundThrottling: "disabled"` in `tauri.conf.json` stops macOS 14+ from suspending the webview while the window is off screen, which is meant to keep its Mission Control preview from turning white. The webview keeps running while hidden.

## Updates and versioning

Semantic versioning, with `release-plz`. `tauri-plugin-updater` reads `latest.json` from the latest GitHub Release and verifies signatures.

## One-time setup

1. Generate the signing key: `bunx tauri signer generate -w ~/.tauri/m3m.key -p ""`. Put the printed public key in `src-tauri/tauri.conf.json` under `plugins.updater.pubkey`.
2. Add the repository secret `TAURI_SIGNING_PRIVATE_KEY` (contents of `~/.tauri/m3m.key`). The release workflow passes no key password, so keep it empty.
3. Create a fine-grained GitHub token with **Contents: read and write** and export it as `GITHUB_TOKEN`.
4. `cargo install release-plz`

## Cutting a release

```bash
# 1. Bump Cargo.toml and update CHANGELOG.md from commits
release-plz update --manifest-path src-tauri/Cargo.toml

# 2. Set the same version in package.json (the app displays this one), review, commit
git add package.json src-tauri/Cargo.toml src-tauri/Cargo.lock CHANGELOG.md
git commit -m "chore(release): bump version to X.Y.Z"
git push

# 3. Tag and release
release-plz release --manifest-path src-tauri/Cargo.toml
```

For a first release with no earlier tag, tag manually: `git tag vX.Y.Z && git push origin vX.Y.Z`.

## What the tag triggers

`.github/workflows/release.yml` creates a draft GitHub Release, builds macOS universal (ad-hoc signed by `scripts/macos-build.sh`), Windows and Linux, uploads signed updater artifacts and `latest.json`, then **publishes the release automatically** once every build succeeds.

## Changelog

Entries come from [Conventional Commits](https://www.conventionalcommits.org/); other messages are ignored. `fix:` is a patch, `feat:` a minor, `feat!:` or `BREAKING CHANGE:` a major.

The subject line appears verbatim, so write it for users:

```
# too technical
fix: resolve snake_case/camelCase mismatch in settings deserialization
# better
fix: "reopen last vault" preference now takes effect on app launch
```

Implementation notes go in the commit body. Review the generated entries and add user-visible changes that came from non-conventional commits.

## Planned distribution

| Phase | Mechanism |
|---|---|
| Now | GitHub Releases + Tauri updater |
| Premium | Cloudflare R2 manifest + Worker, reusing sync infrastructure |

Planned channels, switched by a settings toggle that changes the updater URL: `stable` (everyone), `beta` (opt-in), `nightly` (internal).
