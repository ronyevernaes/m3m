# App features

Behaviour: [app shell](../specs/app-shell.md).

## Note tabs

`openTabs: OpenTab[]` (full `Note` + `isDirty`) and `activeTabPath` in `store/vault.ts`. Store mutations keep `currentNote` and `isDirty` in step with the active tab. `openNote()` reads from disk only for a new tab; `closeTab()` saves first; `saveAllDirtyTabs()` runs on window close. On macOS, `menu.rs` replaces the predefined Quit item, which skips the close event, with one that closes the window; Quit from the Dock and logout still skip it. Tabs belong to one vault: `useVaultRegistry` saves and closes them before the vault is switched, replaced or removed, and stays put if a save fails. UI: `editor/TabBar.tsx`.

`hooks/useTabSession.ts` records each vault's tab paths and active tab in `tabSessions` (`store/ui.ts`) as they change, and reopens them when the vault is opened. Missing files are skipped.

## Note deletion

Deleting a folder is different: see [folders](folders.md).

`delete_note` removes the file. The watcher cleans the index and outbound links. The frontend removes the note and its tab.

## Advanced search

`search/SearchSection.tsx` owns the input row, toggle and panel; `sidebar/TagList.tsx` renders only its label and pills. State: `advancedSearchOpen` in `store/ui.ts`.

## PDF export

`window.print()` with `document.title` set to the note title, restored on `afterprint`. Layout is CSS only: `@media print` in `index.css` plus `print:hidden`, targeting `[data-editor-print-content]`. `@page` margins sit outside the media query. A print-only `<h1>` shows the title. Needs `core:webview:allow-print` in `capabilities/default.json`.

## Onboarding tours

driver.js from npm, so it works offline. Definitions in `lib/tours.ts`, hook `hooks/useTour.ts`, targets marked `data-tour`, completion in `completedTours`.

- IDs are versioned (`general-onboarding-v1`, `editor-onboarding-v1`); bump to re-show.
- A new step needs a `data-tour` attribute and a `DriveStep`; a new tour also needs a factory in `startTour`.
- Popovers are themed by `.driver-m3m-popover`, with z-index above modals. Import driver.js CSS before `index.css` in `main.tsx`.

## Changelog dialog

`CHANGELOG.md` is bundled with `?raw` and parsed by `lib/changelog.ts` (split on `## [`, then `### `, collect `- ` lines). `App.tsx` opens it when `package.json` `version` differs from `lastSeenVersion`.

## Updates

`hooks/useUpdater.ts` checks `tauri-plugin-updater` a few seconds after launch and fails silently offline. Unsaved tabs are saved after the download and before the install; a failed save stops the update. UI: `update/UpdateBanner.tsx`.
