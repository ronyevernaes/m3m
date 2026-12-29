# Vault manager

One vault is active at a time. The editor, links, tags and search all apply to it.

## Switcher

In the sidebar header: vault name and colour dot. Click it, or press ⌘⇧V, for a searchable list of vaults with last-opened times.

| Action | Where | Behaviour |
|---|---|---|
| Create | switcher, welcome screen | creates the folder and `.vault/meta.json`, registers it |
| Open existing folder | welcome screen only | registers the folder, creating `.vault/` if missing |
| Switch | switcher | loads that vault's index and settings |
| Rename | switcher | changes the registry name only, not the folder |
| Remove | switcher | unregisters only; files are untouched |
| Reveal | switcher | opens the folder in the file manager |

## First launch

With no registered vaults, a welcome screen offers "Create new vault" and "Open existing folder". There is no wizard.
