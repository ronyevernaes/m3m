export interface Frontmatter {
  id: string;
  title: string;
  created: string;
  modified: string;
  tags: string[];
  links: string[];
  [key: string]: unknown;
}

export interface Note {
  path: string;
  frontmatter: Frontmatter;
  body: string;
}

export interface NoteListItem {
  id: string;
  title: string;
  path: string;
  /** Vault-relative, `/`-separated; empty at the root. */
  folder: string;
  modified: string;
  tags: string[];
}

export interface SearchResult {
  id: string;
  path: string;
  title: string;
  snippet: string;
  tags: string[];
}

export interface BacklinkItem {
  id: string;
  path: string;
  title: string;
  modified: string;
}

export interface FolderStats {
  noteCount: number;
  otherFileCount: number;
}

/** What is being moved to another vault: a note's full path, or a vault folder. */
export interface MoveItem {
  kind: 'note' | 'folder';
  path: string;
}

export interface MovePlan {
  notes: { path: string; id: string }[];
  otherFileCount: number;
  /** Reasons the move is blocked; empty when it can go ahead. */
  conflicts: string[];
}
