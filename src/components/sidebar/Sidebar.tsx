import { useEffect, useState, type ReactNode } from 'react';
import { cn } from '../../lib/cn';
import { useSearch } from '../../hooks/useSearch';
import { useVault } from '../../hooks/useVault';
import { Button } from '../ui/Button';
import { PinButton } from '../layout/PinButton';
import { SearchSection } from '../search/SearchSection';
import { SearchResults } from '../search/SearchResults';
import { NoteBrowser } from './NoteBrowser';
import { version } from '../../../package.json';

interface SidebarProps {
  width: number;
  vaultSwitcher: ReactNode;
  onNewNote: () => void;
  onShowChangelog: () => void;
  className?: string;
}

export function Sidebar({ width, vaultSwitcher, onNewNote, onShowChangelog, className }: SidebarProps) {
  const { notes, vaultPath, openNote, error } = useVault();
  const { results, isSearching, search, clearSearch } = useSearch();
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!searchQuery.trim()) {
      clearSearch();
      return;
    }
    const timer = setTimeout(() => search(searchQuery), 200);
    return () => clearTimeout(timer);
  }, [searchQuery, search, clearSearch]);

  return (
    <aside style={{ width }} className={cn('flex-shrink-0 flex flex-col', className)}>
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        {vaultSwitcher}
        <div className="flex items-center gap-1">
          <Button
            data-tour="new-note-button"
            intent="ghost"
            size="sm"
            onClick={onNewNote}
            disabled={!vaultPath}
            className="whitespace-nowrap"
          >
            + New
          </Button>
          <PinButton side="left" />
        </div>
      </div>

      {error && (
        <div
          className="mx-2 mt-2 px-3 py-2 rounded text-xs text-error-700 bg-error-50 border border-error-200 break-words"
          title={error}
        >
          {error}
        </div>
      )}

      <SearchSection query={searchQuery} onChange={setSearchQuery} notes={notes} />

      {searchQuery.trim() ? (
        <SearchResults
          results={results}
          isSearching={isSearching}
          onSelect={openNote}
          className="flex-1"
        />
      ) : (
        <NoteBrowser className="flex-1" />
      )}

      <div className="px-4 py-2 border-t border-border flex-shrink-0">
        <button
          type="button"
          onClick={onShowChangelog}
          className="text-xs text-foreground/50 hover:text-foreground transition-colors"
        >
          m3m v{version}
        </button>
      </div>
    </aside>
  );
}
