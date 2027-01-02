# App shell

## Note tabs

Each opened note gets a tab, and switching is instant. A dot marks unsaved changes. Cmd/Ctrl+W closes the active tab. Unsaved tabs are saved when closed, when the app quits and before an update is installed. Quitting from the macOS Dock or logging out may skip this. Changing or removing the vault saves and closes its tabs; if a note cannot be saved, the vault stays open. Each vault remembers its open tabs and active tab, and reopens them when it is opened again, including after a restart.

## Panels

Sidebar and context panel widths are drag-resizable (180 to 480 px) and remembered.

Each panel can be pinned (the default, takes room in the layout) or unpinned with the pin button in its header. An unpinned panel leaves a thin strip at the window edge and floats over the editor:

- Hovering the strip peeks the panel; it closes when the pointer leaves.
- Clicking the strip or inside a peek, or using its shortcut, keeps it open until Escape, an outside click or the shortcut.
- One floating panel is open at a time. The pin button pins it again.

Pinned state is remembered.

## Shortcuts

| Keys | Action |
|---|---|
| Cmd/Ctrl+S | save |
| Cmd/Ctrl+W | close tab |
| Cmd/Ctrl+K | focus search |
| Cmd/Ctrl+\\ | notes panel: unpin, then open or close |
| Cmd/Ctrl+Shift+\\ | details panel: unpin, then open or close |
| Cmd/Ctrl+, | settings |
| ⌘⇧V | vault switcher |
| Cmd/Ctrl+Alt+1…6 | heading level |

## Updates and changelog

- A banner offers to install a new version found on launch. It can be dismissed.
- "What's New" opens once after each upgrade, and any time from the `m3m vX.Y.Z` button at the bottom of the sidebar. It renders `CHANGELOG.md` with colour-coded sections.

## Onboarding tours

- General tour on the first vault view; editor tour after the first note is created with **+ New**.
- Each runs once. Steps whose target is not on screen are skipped.

Implementation: [app features](../architecture/app-features.md).
