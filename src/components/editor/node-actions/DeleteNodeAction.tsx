import { TrashIcon } from '../../icons/TrashIcon';
import { isFoldedHeading } from '../extensions/CollapsibleHeadingExtension';
import { deleteNode } from './blockCommands';
import { NodeActionButton } from './NodeActionButton';
import type { ActionProps } from './NodeActionsPanel';

export function DeleteNodeAction({ editor, pos, className }: ActionProps) {
  // A folded heading hides its section, so it cannot be deleted from here.
  if (isFoldedHeading(editor, pos)) return null;

  return (
    <NodeActionButton label="Delete" onClick={() => deleteNode(editor, pos)} className={className}>
      <TrashIcon />
    </NodeActionButton>
  );
}
