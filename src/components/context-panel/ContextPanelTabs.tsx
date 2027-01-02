import { cn } from '../../lib/cn';
import { PinButton } from '../layout/PinButton';
import type { ContextPanelTab } from '../../store/ui';

const TABS: { id: ContextPanelTab; label: string }[] = [
  { id: 'details', label: 'Details' },
  { id: 'links', label: 'Links' },
  { id: 'outline', label: 'Outline' },
  { id: 'insights', label: 'Insights' },
  { id: 'agent', label: 'Agent' },
];

interface ContextPanelTabsProps {
  activeTab: ContextPanelTab;
  onTabChange: (tab: ContextPanelTab) => void;
}

export function ContextPanelTabs({ activeTab, onTabChange }: ContextPanelTabsProps) {
  return (
    <div className="flex flex-shrink-0">
      <div className="flex flex-1 min-w-0 border-b border-border overflow-x-auto">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => onTabChange(id)}
            className={cn(
              'px-3 py-2 text-xs font-medium transition-colors border-b-2 -mb-px whitespace-nowrap',
              activeTab === id
                ? 'border-brand-500 text-heading'
                : 'border-transparent text-foreground hover:text-heading',
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="flex items-center border-b border-border px-1">
        <PinButton side="right" />
      </div>
    </div>
  );
}
