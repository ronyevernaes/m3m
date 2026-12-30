// Note paths are native and absolute; folders are vault-relative and `/`-separated.

const separatorOf = (path: string) => (path.includes('\\') && !path.includes('/') ? '\\' : '/');

export function slugify(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'untitled';
}

export function noteFileName(title: string, id: string): string {
  return `${slugify(title)}-${id.slice(-8).toLowerCase()}.md`;
}

export function parentDir(path: string): string {
  return path.slice(0, Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\'), 0));
}

export function baseName(path: string): string {
  return path.slice(Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\')) + 1);
}

export function joinPath(dir: string, relative: string): string {
  const base = dir.replace(/[\\/]+$/, '');
  if (!relative) return base;
  const separator = separatorOf(dir);
  return `${base}${separator}${relative.split('/').join(separator)}`;
}

export function relativeFolder(vaultPath: string, path: string): string {
  const root = vaultPath.replace(/[\\/]+$/, '');
  return parentDir(path).slice(root.length + 1).replace(/\\/g, '/');
}

/** `path` with its leading `from` replaced by `to`; unchanged if it is not at or under `from`. */
export function remapPath(path: string, from: string, to: string): string {
  if (path === from) return to;
  const isInside = path.startsWith(from) && '/\\'.includes(path[from.length]);
  return isInside ? `${to}${path.slice(from.length)}` : path;
}
