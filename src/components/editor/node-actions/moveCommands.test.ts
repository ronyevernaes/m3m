import { describe, it, expect, afterEach } from 'vitest';
import { Editor, type JSONContent } from '@tiptap/core';
import { closeHistory } from '@tiptap/pm/history';
import { StarterKit } from '@tiptap/starter-kit';
import { TaskList } from '@tiptap/extension-task-list';
import { TaskItem } from '@tiptap/extension-task-item';
import { CollapsibleHeadingExtension, headingStorage } from '../extensions/CollapsibleHeadingExtension';
import { JoinListsExtension } from '../extensions/JoinListsExtension';
import { markdownToTipTap, tipTapToMarkdown } from '../../../lib/markdown';
import { findActionTarget } from './blockCommands';
import { dropCandidates, moveBlock, moveByStep, pickCandidate } from './moveCommands';

let editor: Editor;

function makeEditor(markdown: string, folded: string[] = []) {
  editor = new Editor({
    element: document.createElement('div'),
    extensions: [
      StarterKit.configure({ heading: false }),
      CollapsibleHeadingExtension,
      TaskList,
      TaskItem.configure({ nested: true }),
      JoinListsExtension,
    ],
  });
  headingStorage(editor)!.collapsedSections = new Set(folded);
  editor.commands.setContent(markdownToTipTap(markdown), { emitUpdate: false });
  // Loading and moving are separate undo steps.
  editor.view.dispatch(closeHistory(editor.state.tr));
}

/** The list item or top-level block whose own line reads `text`. */
function at(text: string) {
  let found = -1;
  editor.state.doc.descendants((node, pos) => {
    if (found < 0 && node.isText && node.text === text) found = pos;
  });
  return findActionTarget(editor.state.doc, found, -1)!;
}

/** Drops `source` in the gap before or after `hovered`, at the given list depth. */
function drop(source: string, hovered: string, side: 'before' | 'after', depth = 0): boolean {
  const from = at(source).pos;
  const target = pickCandidate(dropCandidates(editor, from, at(hovered), side === 'after'), depth);
  return !!target && moveBlock(editor, from, target.pos);
}

function markdown(): string {
  const result = tipTapToMarkdown(editor.getJSON()).trim();
  // The file must reopen as the same document, bar the editor's trailing empty line.
  const types = (json: JSONContent) => json.content?.filter((n) => n.content || n.type !== 'paragraph').map((n) => n.type);
  expect(tipTapToMarkdown(markdownToTipTap(result)).trim()).toBe(result);
  expect(types(markdownToTipTap(result))).toEqual(types(editor.getJSON()));
  return result;
}

const folds = () => [...headingStorage(editor)!.collapsedSections];

afterEach(() => editor.destroy());

describe('blocks', () => {
  it('reorders paragraphs and undoes in one step', () => {
    makeEditor('one\n\ntwo\n\nthree');
    expect(drop('three', 'one', 'before')).toBe(true);
    expect(markdown()).toBe('three\n\none\n\ntwo');
    editor.commands.undo();
    expect(markdown()).toBe('one\n\ntwo\n\nthree');
  });

  it('does nothing when dropped where it already is', () => {
    makeEditor('one\n\ntwo');
    expect(drop('two', 'one', 'after')).toBe(false);
    expect(drop('two', 'two', 'after')).toBe(false);
  });

  it('splits a list when dropped between its top-level items', () => {
    makeEditor('text\n\n- a\n- b');
    drop('text', 'a', 'after', 1);
    expect(editor.getJSON().content?.map((n) => n.type).slice(0, 3)).toEqual(['bulletList', 'paragraph', 'bulletList']);
  });

  it('stays out of nested items', () => {
    makeEditor('- a\n  - b\n\ntext');
    drop('text', 'a', 'after', 2);
    expect(markdown()).toMatch(/b\n\ntext$/);
  });

  it('moves a heading line on its own', () => {
    makeEditor('# H\n\nbody\n\nend');
    drop('H', 'end', 'after');
    expect(markdown()).toBe('body\n\nend\n\n# H');
  });
});

describe('list items', () => {
  it('reorders siblings', () => {
    makeEditor('- a\n- b\n- c');
    drop('c', 'a', 'before', 1);
    expect(markdown()).toBe('* c\n* a\n* b');
  });

  it('nests under the item above and outdents again', () => {
    makeEditor('- a\n- b');
    expect(drop('b', 'b', 'before', 2)).toBe(true);
    expect(markdown()).toBe('* a\n  * b');
    expect(drop('b', 'b', 'after', 1)).toBe(true);
    expect(markdown()).toBe('* a\n* b');
  });

  it('carries sub-items and refuses to drop into them', () => {
    makeEditor('- a\n  - b\n- c');
    expect(drop('a', 'b', 'after', 3)).toBe(false);
    drop('a', 'c', 'after', 1);
    expect(markdown()).toBe('* c\n* a\n  * b');
  });

  it('becomes the first child of an item that has sub-items', () => {
    makeEditor('- a\n  - b\n- c');
    drop('c', 'a', 'after', 1);
    expect(markdown()).toBe('* a\n  * c\n  * b');
  });

  it('offers every level at the end of a nested list', () => {
    makeEditor('- a\n  - b\n    - c\n\ntext\n\n- d');
    const depths = dropCandidates(editor, at('d').pos, at('c'), true).map((c) => c.depth);
    expect(depths).toEqual([4, 3, 2, 1]);
  });

  it('takes on a numbered list', () => {
    makeEditor('1. a\n2. b\n\ntext\n\n- c');
    drop('c', 'a', 'after', 1);
    expect(markdown()).toBe('1. a\n2. c\n3. b\n\ntext');
  });

  it('keeps a task a task among bullets', () => {
    makeEditor('- a\n- b\n\ntext\n\n- [x] done');
    drop('done', 'a', 'after', 1);
    expect(editor.getJSON().content?.map((n) => n.type).slice(0, 3)).toEqual(['bulletList', 'taskList', 'bulletList']);
    expect(markdown()).toContain('[x] done');
  });

  it('keeps its list type outside a list', () => {
    makeEditor('- [x] a\n- [ ] b\n\ntext\n\nend');
    drop('a', 'text', 'after');
    expect(markdown()).toMatch(/b\n\ntext\n\n[-*] \[x\] a\n\nend/);
  });

  it('rejoins the lists an item leaves behind', () => {
    makeEditor('- a\n\ntext\n\n- b');
    drop('text', 'b', 'after', 1);
    expect(markdown()).toBe('* a\n* b\n\ntext');
  });
});

describe('folded sections', () => {
  const doc = '# A\n\na\n\n# B\n\nb\n\n# C\n\nc';

  it('moves the hidden content and stays folded', () => {
    makeEditor(doc, ['0']);
    drop('A', 'B', 'after');
    // Before "b", the section would swallow visible content.
    expect(folds()).toEqual([]);

    makeEditor(doc, ['0']);
    drop('A', 'b', 'after');
    expect(markdown()).toBe('# B\n\nb\n\n# A\n\na\n\n# C\n\nc');
    expect(folds()).toEqual(['1']);
  });

  it('unfolds a section that gains a dropped block', () => {
    makeEditor(doc, ['0']);
    drop('c', 'A', 'after');
    expect(markdown()).toBe('# A\n\na\n\nc\n\n# B\n\nb\n\n# C');
    expect(folds()).toEqual([]);
  });
});

describe('moveByStep', () => {
  const cursorIn = (text: string) => editor.commands.setTextSelection(at(text).pos + 2);

  it('moves the block and keeps the cursor in it', () => {
    makeEditor('one\n\ntwo');
    cursorIn('two');
    expect(moveByStep(editor, -1)).toBe(true);
    expect(markdown()).toBe('two\n\none');
    expect(editor.state.selection.$from.parent.textContent).toBe('two');
    expect(moveByStep(editor, -1)).toBe(false);
  });

  it('swaps list items, then leaves the list at its end', () => {
    makeEditor('- a\n- b\n\ntext');
    cursorIn('a');
    moveByStep(editor, 1);
    expect(markdown()).toBe('* b\n* a\n\ntext');
    moveByStep(editor, 1);
    expect(markdown()).toBe('* b\n\ntext\n\n* a');
  });

  it('stops at the edge of a nested list', () => {
    makeEditor('- a\n  - b');
    cursorIn('b');
    expect(moveByStep(editor, -1)).toBe(false);
  });

  it('jumps over a folded section', () => {
    makeEditor('# A\n\na\n\n# B', ['0']);
    cursorIn('B');
    moveByStep(editor, -1);
    expect(markdown()).toBe('# B\n\n# A\n\na');
    expect(folds()).toEqual(['1']);
  });
});
