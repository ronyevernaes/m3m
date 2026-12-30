# Folders and moving notes

Implementation: [folders architecture](../architecture/folders.md).

## Folders

- A folder is a real directory in the vault, with no metadata file. Empty folders are shown.
- Hidden (dot) folders are ignored.
- Create (also nested), rename and move into another folder, with inline name inputs.
- Invalid names are rejected, as are names that differ from a sibling only by case.
- A folder that contains a registered vault cannot be renamed, moved or deleted.
- Delete moves the folder and everything in it to the OS trash. The confirmation gives the note count and warns about non-markdown files.

## Tree and flat views

A toggle in the sidebar, remembered across launches.

| View | Shows |
|---|---|
| Tree (default) | folders first, then notes; expanded folders are remembered per vault |
| Flat | every note from every folder, newest first, each labelled with its folder |

The tag filter applies to both; in the tree, only folders with matching notes remain. Text search is unchanged.

A new note is created in the selected folder, or at the vault root if none is selected.

## Move a note to another folder

- "Move to…" with a searchable folder list, or drag and drop in the tree (folders too).
- The file name does not change and an existing file is never overwritten.
- Links are unaffected.

## Move a note or folder to another vault

- "Move to vault…": choose a registered vault and a folder in it (default: root).
- A folder moves with everything in it: subfolders, notes and other files.
- Unsaved changes are saved first.
- The confirmation gives the note count and the incoming and outgoing links that will stop resolving. Links between notes that move together keep working. No note content is edited, so broken links resolve again if the notes are reunited.
- Blocked as a whole, never partly moved, if the destination already has a file or folder of that name or any of the same note ids, or is unavailable.
- A folder that contains a registered vault cannot be moved.
- Tabs for moved notes close and the active vault does not change.
- One note or folder at a time.

Links that keep working across vaults are [not decided](../architecture/folders.md#cross-vault-links-future-not-decided).
