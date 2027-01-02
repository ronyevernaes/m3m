import type { Editor } from '@tiptap/core';
import type { Node as PmNode } from '@tiptap/pm/model';
import { TextSelection, type Transaction } from '@tiptap/pm/state';
import { dispatchMovingFolds, findSections, headingStorage } from '../extensions/CollapsibleHeadingExtension';
import { isList, isListItem, type BlockTarget } from './blockCommands';

export interface DropCandidate {
  /** Where the block is inserted. */
  pos: number;
  /** List nesting level: 0 outside a list, 1 for a top-level item. */
  depth: number;
  /** The node next to which the drop line is drawn. */
  anchor: number;
  placement: 'before' | 'after' | 'child';
}

interface Range {
  from: number;
  to: number;
}

/** What moves with the block at `pos`: a folded heading takes its hidden section along. */
function unitRange(editor: Editor, pos: number): Range | null {
  const { doc } = editor.state;
  const node = doc.nodeAt(pos);
  if (!node) return null;
  const section = findSections(doc).find((s) => s.headingPos === pos);
  const folded = section && headingStorage(editor)?.collapsedSections.has(section.key);
  return { from: pos, to: folded ? section.contentTo : pos + node.nodeSize };
}

export function listDepth(doc: PmNode, pos: number): number {
  const $pos = doc.resolve(pos);
  let depth = 0;
  for (let d = $pos.depth; d > 0; d--) {
    if (isList($pos.node(d))) depth++;
  }
  return depth;
}

/** Position of the last item of the deepest list that ends the node at `pos`. */
function lastLine(doc: PmNode, pos: number, source: Range): number {
  const node = doc.nodeAt(pos)!;
  const child = node.lastChild;
  if (!child || (!isList(node) && !isList(child))) return pos;
  let childPos = pos + node.nodeSize - 1 - child.nodeSize;
  // The dragged item is on its way out, so look at the one before it.
  if (childPos === source.from) {
    const previous = doc.resolve(childPos).nodeBefore;
    if (!previous) return pos;
    childPos -= previous.nodeSize;
  }
  return lastLine(doc, childPos, source);
}

function sublist(item: PmNode, pos: number, source: Range): number | null {
  let found: number | null = null;
  item.forEach((child, offset) => {
    const from = pos + 1 + offset;
    const onlySource = child.childCount === 1 && from + 1 === source.from;
    if (found === null && isList(child) && !onlySource) found = from;
  });
  return found;
}

function candidatesAfterItem(doc: PmNode, pos: number, source: Range): DropCandidate[] {
  const item = doc.nodeAt(pos)!;
  const depth = listDepth(doc, pos);
  const list = sublist(item, pos, source);
  if (list !== null) return [{ pos: list + 1, depth: depth + 1, anchor: list + 1, placement: 'before' }];

  const candidates: DropCandidate[] = [
    { pos: pos + item.nodeSize - 1, depth: depth + 1, anchor: pos, placement: 'child' },
  ];
  // Outdenting is possible while nothing else follows at the current level.
  for (let current = pos, level = depth; ; level--) {
    const end = current + doc.nodeAt(current)!.nodeSize;
    candidates.push({ pos: end, depth: level, anchor: current, placement: 'after' });

    const $end = doc.resolve(end);
    const rest = $end.parent.content.size - $end.parentOffset;
    const restIsSource = end === source.from && rest === source.to - source.from;
    if (level === 1 || (rest > 0 && !restIsSource)) break;
    // The item's list must also be the last thing in its parent item.
    const $current = doc.resolve(current);
    const parentDepth = $current.depth - 1;
    if ($current.after() !== $current.end(parentDepth)) break;
    current = $current.before(parentDepth);
  }
  return candidates;
}

/** Positions a dragged block may take in the gap before or after the hovered one. */
export function dropCandidates(
  editor: Editor,
  sourcePos: number,
  hovered: BlockTarget,
  after: boolean,
): DropCandidate[] {
  const { doc } = editor.state;
  const source = unitRange(editor, sourcePos);
  const moved = doc.nodeAt(sourcePos);
  if (!source || !moved) return [];

  let line = hovered.pos;
  if (!after) {
    const previous = doc.resolve(line).nodeBefore;
    // "Before a line" is the gap after the line above it, which may be nested deeper.
    if (previous && (isList(previous) || isListItem(previous))) {
      line = lastLine(doc, line - previous.nodeSize, source);
    } else {
      return allowed([{ pos: line, depth: listDepth(doc, line), anchor: line, placement: 'before' }]);
    }
  }

  const node = doc.nodeAt(line)!;
  if (!isListItem(node)) {
    const { to } = unitRange(editor, line)!;
    return allowed([{ pos: to, depth: 0, anchor: line, placement: 'after' }]);
  }

  const candidates = candidatesAfterItem(doc, line, source);
  if (isListItem(moved)) return allowed(candidates);

  // Other blocks only go between top-level items.
  const $line = doc.resolve(line);
  let outer = line;
  for (let d = $line.depth; d > 0; d--) {
    if (isListItem($line.node(d))) outer = $line.before(d);
  }
  const end = outer + doc.nodeAt(outer)!.nodeSize;
  return allowed([{ pos: end, depth: 1, anchor: outer, placement: 'after' }]);

  function allowed(found: DropCandidate[]): DropCandidate[] {
    return found.filter((c) => c.pos <= source!.from || c.pos >= source!.to);
  }
}

export function pickCandidate(candidates: DropCandidate[], depth: number): DropCandidate | null {
  const distance = (c: DropCandidate) => Math.abs(c.depth - depth);
  return candidates.reduce<DropCandidate | null>(
    (best, c) => (!best || distance(c) < distance(best) ? c : best),
    null,
  );
}

/** Makes room at a boundary between two list items and returns the position between the lists. */
function splitList(tr: Transaction, pos: number): number {
  const $pos = tr.doc.resolve(pos);
  if ($pos.parentOffset === 0) return $pos.before();
  if ($pos.parentOffset === $pos.parent.content.size) return $pos.after();
  tr.split(pos);
  return pos + 1;
}

/** Inserts the moved blocks and returns where the first of them landed. */
function insertMoved(tr: Transaction, pos: number, nodes: PmNode[], sourceList: PmNode): number {
  const [node] = nodes;
  const $pos = tr.doc.resolve(pos);
  const { parent } = $pos;

  if (isListItem(node)) {
    // Bullet and numbered items take on the destination list; tasks are never converted.
    if (isList(parent) && parent.type.contentMatch.matchType(node.type)) {
      tr.insert(pos, node);
      return pos;
    }
    const at = isList(parent) ? splitList(tr, pos) : pos;
    tr.insert(at, sourceList.type.create(null, node));
    return at + 1;
  }

  const at = isList(parent) ? splitList(tr, pos) : pos;
  tr.insert(at, nodes);
  return at;
}

/** Moves the block at `sourcePos` to `targetPos`, both in the current document. */
export function moveBlock(editor: Editor, sourcePos: number, targetPos: number): boolean {
  const { state } = editor;
  const source = unitRange(editor, sourcePos);
  if (!source || (targetPos >= source.from && targetPos <= source.to)) return false;

  const nodes: PmNode[] = [];
  state.doc.slice(source.from, source.to).content.forEach((n) => nodes.push(n));
  const sourceList = state.doc.resolve(source.from).parent;

  // `deleteRange` also removes a list this leaves empty.
  const tr = state.tr.deleteRange(source.from, source.to);
  const start = insertMoved(tr, tr.mapping.map(targetPos), nodes, sourceList);
  if (tr.doc.eq(state.doc)) return false;

  const { from } = state.selection;
  const offset = from > source.from && from < source.to ? from - source.from : 1;
  tr.setSelection(TextSelection.near(tr.doc.resolve(start + offset)));
  dispatchMovingFolds(editor, tr.scrollIntoView());
  return true;
}

/** The list item or top-level block that holds the cursor. */
function selectedBlock(editor: Editor): number {
  const { $from, from } = editor.state.selection;
  for (let depth = $from.depth; depth > 0; depth--) {
    if (isListItem($from.node(depth))) return $from.before(depth);
  }
  return $from.depth > 0 ? $from.before(1) : from;
}

/** Siblings of the block at `pos`, with each folded section counted as one. */
function siblingUnits(editor: Editor, pos: number): Range[] {
  const $pos = editor.state.doc.resolve(pos);
  const units: Range[] = [];
  for (let at = $pos.start(); at < $pos.end(); at = units[units.length - 1].to) {
    units.push(unitRange(editor, at)!);
  }
  return units;
}

export function moveByStep(editor: Editor, step: -1 | 1): boolean {
  const pos = selectedBlock(editor);
  const units = siblingUnits(editor, pos);
  const index = units.findIndex((u) => u.from === pos);
  if (index < 0) return false;

  const beside = (list: Range[], i: number) => (step < 0 ? list[i]?.from : list[i]?.to);
  let target = beside(units, index + step);

  // The first and last items leave a list that is not itself inside an item.
  const $pos = editor.state.doc.resolve(pos);
  if (target === undefined && isList($pos.parent) && listDepth(editor.state.doc, pos) === 1) {
    const list = $pos.before();
    const outer = siblingUnits(editor, list);
    target = beside(outer, outer.findIndex((u) => u.from === list) + step);
  }
  return target !== undefined && moveBlock(editor, pos, target);
}
