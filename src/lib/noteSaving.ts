import { useVaultStore, type OpenTab } from '../store/vault';
import type { Note } from '../types/note';
import { readNote, renameNote, renameWikilinks, writeNote } from './ipc';
import { parseNote, stringifyNote } from './frontmatter';
import { extractWikilinkTitles, resolveLinksToIds } from './wikilinkSync';
import { joinPath, noteFileName, parentDir } from './notePath';

/** Rounds of rewriting links before giving up on a tab that keeps being edited. */
const MAX_ROUNDS = 3;

let queue: Promise<unknown> = Promise.resolve();

/** Runs saves one at a time, so two of them never rename the same file. */
export function queueSave<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task);
  queue = run.catch(() => {});
  return run;
}

/** The open tab of a note, even after a save renamed its file. */
export function findTab({ path, frontmatter: { id } }: Note): OpenTab | undefined {
  return useVaultStore
    .getState()
    .openTabs.find((t) => (id ? t.note.frontmatter.id === id : t.note.path === path));
}

export function needsSave(tab: OpenTab): boolean {
  return tab.isDirty || tab.linkedTitle !== undefined;
}

/** Where a note is saved: named after its title, in the folder it is already in. */
function titledPath({ path, frontmatter }: Note): string {
  return frontmatter.id
    ? joinPath(parentDir(path), noteFileName(frontmatter.title, frontmatter.id))
    : path;
}

/** Writes a note to disk, renaming its file after its title. */
export async function writeTab(source: Note, body = source.body): Promise<void> {
  const { notes, openTabs } = useVaultStore.getState();
  // Links still using a title that is being replaced count as links to that note.
  const renaming = openTabs.flatMap(({ note, linkedTitle }) =>
    linkedTitle
      ? [{ ...note.frontmatter, title: linkedTitle, path: note.path, folder: '' }]
      : [],
  );
  const links = resolveLinksToIds(extractWikilinkTitles(body), [...notes, ...renaming]);
  const noteToSave = { ...source, body, frontmatter: { ...source.frontmatter, links } };
  const rawContent = stringifyNote(noteToSave);

  const targetPath = titledPath(noteToSave);
  if (targetPath !== source.path) {
    await renameNote(source.path, targetPath);
  }
  await writeNote(targetPath, rawContent);
  useVaultStore.getState().completeSave(source, parseNote(rawContent, targetPath));
}

/**
 * Points every link to a renamed note at its new title. Open notes are saved first and reread
 * after, so that none of them writes the old link back.
 */
export async function commitRename(renamed: Note): Promise<boolean> {
  const { vaultPath } = useVaultStore.getState();
  const tab = findTab(renamed);
  const from = tab?.linkedTitle;
  const to = tab?.note.frontmatter.title;
  // An empty title is not a name yet: wait for the next one.
  if (!vaultPath || !tab || from === undefined || !to) return false;

  const currentPath = () => findTab(renamed)?.note.path ?? tab.note.path;
  try {
    for (let round = 0; round < MAX_ROUNDS; round++) {
      for (const dirty of useVaultStore.getState().openTabs.filter((t) => t.isDirty)) {
        await writeTab(dirty.note);
      }
      const changed = await renameWikilinks(vaultPath, currentPath(), from, to);
      await reloadTabs(changed);
      const { openTabs } = useVaultStore.getState();
      if (!openTabs.some((t) => t.isDirty && changed.includes(t.note.path))) break;
    }
  } catch (err) {
    useVaultStore.getState().setError(String(err));
    return false;
  }
  useVaultStore.getState().settleRename(currentPath(), to);
  return true;
}

/** Rereads the open notes among `paths`, leaving any edited in the meantime. */
async function reloadTabs(paths: string[]): Promise<void> {
  const stale = useVaultStore.getState().openTabs.filter((t) => paths.includes(t.note.path));
  for (const { note } of stale) {
    const raw = await readNote(note.path);
    const tab = findTab(note);
    if (tab && !tab.isDirty) {
      useVaultStore.getState().reloadTabNote(parseNote(raw.content, note.path));
    }
  }
}
