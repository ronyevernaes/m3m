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
