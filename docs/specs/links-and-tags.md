# Links, tags and properties

## Wikilinks and backlinks

- `[[Note Title]]` links to a note by title (case-insensitive).
- Typing `[[` opens autocomplete. Links render as chips, styled by whether the note exists.
- On save, resolved targets are written to `links[]` in frontmatter.
- Backlinks update live as files change.

## Tags

- Stored in frontmatter `tags`, shown as pills.
- Edit them in the Details tab: Enter or comma adds (lowercased, no duplicates), Backspace in an empty field removes the last one, and existing vault tags are suggested.
- Filter the note list by tag from the advanced search panel.

## Custom properties

Any frontmatter key other than `id`, `title`, `created`, `modified`, `tags` and `links` can be added, edited and removed in the Details tab. Values are stored as strings. Changes save immediately.

## Deleting a note

Permanent file deletion after a confirmation, from the trash icon in the note list.

Implementation: [note metadata](../architecture/note-metadata.md).
