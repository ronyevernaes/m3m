import { PlusIcon } from '../../icons/PlusIcon';
import { insertBelow } from './blockCommands';
import { NodeActionButton } from './NodeActionButton';
import type { ActionProps } from './NodeActionsPanel';

export function InsertBelowAction({ editor, pos, className }: ActionProps) {
  return (
    <NodeActionButton label="Insert line below" onClick={() => insertBelow(editor, pos)} className={className}>
      <PlusIcon />
    </NodeActionButton>
  );
}
