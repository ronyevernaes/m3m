import { Node, mergeAttributes, textblockTypeInputRule } from '@tiptap/core';
import type { CommandProps, Editor, NodeViewRendererProps } from '@tiptap/core';
import type { Level } from '@tiptap/extension-heading';
import { Plugin, PluginKey, TextSelection } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import type { Node as PmNode } from '@tiptap/pm/model';
import type { Transaction } from '@tiptap/pm/state';
import { useUiStore } from '../../../store/ui';

export const pluginKey = new PluginKey('collapsibleHeading');

export type CollapsibleStorage = { collapsedSections: Set<string>; noteId: string };

export type Section = { key: string; headingPos: number; contentFrom: number; contentTo: number };

export function findSections(doc: PmNode): Section[] {
  const headings: Array<{ level: number; from: number; to: number }> = [];

  doc.forEach((node, offset) => {
    if (node.type.name === 'heading') {
      headings.push({
        level: node.attrs.level as number,
        from: offset,
        to: offset + node.nodeSize,
      });
    }
  });

  const sections: Section[] = [];

  for (let i = 0; i < headings.length; i++) {
    const h = headings[i];

    let contentTo = doc.content.size;
    for (let j = i + 1; j < headings.length; j++) {
      if (headings[j].level <= h.level) {
        contentTo = headings[j].from;
        break;
      }
    }

    sections.push({
      key: String(i),
      headingPos: h.from,
      contentFrom: h.to,
      contentTo,
    });
  }

  return sections;
}

function buildDecorations(doc: PmNode, collapsed: Set<string>): DecorationSet {
  if (collapsed.size === 0) return DecorationSet.empty;

  const sections = findSections(doc);
  const decos: Decoration[] = [];

  for (const section of sections) {
    if (!collapsed.has(section.key)) continue;
    const headingSize = section.contentFrom - section.headingPos;
    decos.push(Decoration.node(section.headingPos, section.headingPos + headingSize, { class: 'heading-is-collapsed' }));
    doc.forEach((node, offset) => {
      if (offset >= section.contentFrom && offset + node.nodeSize <= section.contentTo) {
        decos.push(Decoration.node(offset, offset + node.nodeSize, { class: 'pm-section-hidden' }));
      }
    });
  }

  return DecorationSet.create(doc, decos);
}

// `extension.storage` hands out a copy; the live object is on the editor.
export function headingStorage(editor: Editor): CollapsibleStorage | undefined {
  return (editor.storage as unknown as { heading?: CollapsibleStorage }).heading;
}

export function isFoldedHeading(editor: Editor, pos: number): boolean {
  const section = findSections(editor.state.doc).find((s) => s.headingPos === pos);
  return !!section && !!headingStorage(editor)?.collapsedSections.has(section.key);
}

function foldedSections(editor: Editor): Section[] {
  const collapsed = headingStorage(editor)?.collapsedSections;
  if (!collapsed?.size) return [];
  return findSections(editor.state.doc).filter((s) => collapsed.has(s.key));
}

function saveFolds(editor: Editor, keys: string[]): void {
  const storage = headingStorage(editor);
  if (!storage) return;
  storage.collapsedSections = new Set(keys);
  useUiStore.getState().setCollapsedSections(storage.noteId, keys);
}

// Fold keys are heading ordinals, so adding or removing a heading moves them.
export function dispatchKeepingFolds(editor: Editor, tr: Transaction): void {
  const folded = foldedSections(editor);
  if (folded.length > 0) {
    const sections = findSections(tr.doc);
    saveFolds(editor, folded.flatMap((old) => {
      const { pos, deleted } = tr.mapping.mapResult(old.headingPos);
      const section = sections.find((s) => s.headingPos === pos);
      if (deleted || !section) return [];
      // Unfold rather than let the fold take in content that is visible now.
      return section.contentTo > tr.mapping.map(old.contentTo) ? [] : [section.key];
    }));
  }
  editor.view.dispatch(tr);
}

function blocksBetween(doc: PmNode, from: number, to: number): PmNode[] {
  const blocks: PmNode[] = [];
  doc.forEach((node, offset) => {
    if (offset >= from && offset < to) blocks.push(node);
  });
  return blocks;
}

// A move deletes and reinserts nodes, so positions cannot be mapped: follow the nodes themselves.
export function dispatchMovingFolds(editor: Editor, tr: Transaction): void {
  const { doc } = editor.state;
  const folded = foldedSections(editor).map((s) => ({
    heading: doc.nodeAt(s.headingPos),
    hidden: new Set(blocksBetween(doc, s.contentFrom, s.contentTo)),
  }));
  if (folded.length > 0) {
    const sections = findSections(tr.doc);
    saveFolds(editor, folded.flatMap(({ heading, hidden }) => {
      const section = sections.find((s) => tr.doc.nodeAt(s.headingPos) === heading);
      if (!section) return [];
      // The editor's own trailing empty line is not content.
      const visible = blocksBetween(tr.doc, section.contentFrom, section.contentTo).some(
        (n) => !hidden.has(n) && !(n === tr.doc.lastChild && n.type.name === 'paragraph' && !n.content.size),
      );
      return visible ? [] : [section.key];
    }));
  }
  editor.view.dispatch(tr);
}

// A new line after a folded heading would land inside the hidden section.
// A section only ends at another heading, so add a sibling heading after it instead.
export function insertSiblingHeading(editor: Editor, pos: number): boolean {
  const { doc, tr } = editor.state;
  const section = findSections(doc).find((s) => s.headingPos === pos);
  const heading = doc.nodeAt(pos);
  if (!section || !heading) return false;

  tr.insert(section.contentTo, heading.type.create({ level: heading.attrs.level }));
  tr.setSelection(TextSelection.create(tr.doc, section.contentTo + 1));
  dispatchKeepingFolds(editor, tr.scrollIntoView());
  return true;
}

function insertHeadingOnEnter(editor: Editor): boolean {
  const { selection } = editor.state;
  const { $from } = selection;
  if (!selection.empty || $from.parent.type.name !== 'heading') return false;
  if ($from.parentOffset !== $from.parent.content.size) return false;

  const pos = $from.before();
  return isFoldedHeading(editor, pos) && insertSiblingHeading(editor, pos);
}

function createNodeView(
  props: NodeViewRendererProps,
  storage: CollapsibleStorage,
  getEditor: () => Editor,
) {
  const { node: initialNode } = props;
  const level = initialNode.attrs.level as number;

  const dom = document.createElement(`h${level}`);
  dom.className = 'relative';

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Toggle section');
  btn.className =
    'heading-chevron absolute -left-6 top-1/2 -translate-y-1/2 w-4 h-4 flex items-center justify-center rounded text-foreground/40 hover:text-foreground hover:bg-muted';

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '12');
  svg.setAttribute('height', '12');
  svg.setAttribute('viewBox', '0 0 10 10');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.5');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M1 3l4 4 4-4');
  svg.appendChild(path);
  btn.appendChild(svg);

  btn.addEventListener('mousedown', (e) => e.preventDefault());
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const editor = getEditor();
    const pos = props.getPos();
    if (pos === undefined) return;
    const section = findSections(editor.state.doc).find((s) => s.headingPos === pos);
    if (!section) return;
    if (storage.collapsedSections.has(section.key)) {
      storage.collapsedSections.delete(section.key);
    } else {
      storage.collapsedSections.add(section.key);
    }
    useUiStore.getState().toggleSectionCollapsed(storage.noteId, section.key);
    editor.view.dispatch(editor.view.state.tr.setMeta(pluginKey, 'rebuildDecorations'));
  });

  const contentDOM = document.createElement('span');
  dom.appendChild(btn);
  dom.appendChild(contentDOM);

  return {
    dom,
    contentDOM,
    update(updatedNode: PmNode) {
      return updatedNode.type.name === 'heading' && (updatedNode.attrs.level as number) === level;
    },
  };
}

export const CollapsibleHeadingExtension = Node.create({
  name: 'heading',
  group: 'block',
  content: 'inline*',
  defining: true,

  addOptions() {
    return { levels: [1, 2, 3, 4, 5, 6] };
  },

  addAttributes() {
    return {
      level: {
        default: 1,
        rendered: false,
      },
    };
  },

  parseHTML() {
    return (this.options.levels as number[]).map((level) => ({
      tag: `h${level}`,
      attrs: { level },
    }));
  },

  renderHTML({ node, HTMLAttributes }) {
    const level = node.attrs.level as number;
    return [`h${level}`, mergeAttributes(HTMLAttributes), 0];
  },

  addNodeView() {
    const storage = this.storage as CollapsibleStorage;
    const getEditor = () => this.editor;
    return (props: NodeViewRendererProps) => createNodeView(props, storage, getEditor);
  },

  addStorage() {
    return {
      collapsedSections: new Set<string>(),
      noteId: '',
    };
  },

  addCommands() {
    return {
      setHeading:
        (attributes: { level: number }) =>
        ({ commands }: CommandProps) => {
          if (!(this.options.levels as number[]).includes(attributes.level)) return false;
          return commands.setNode(this.name, attributes);
        },
      toggleHeading:
        (attributes: { level: number }) =>
        ({ commands }: CommandProps) => {
          if (!(this.options.levels as number[]).includes(attributes.level)) return false;
          return commands.toggleNode(this.name, 'paragraph', attributes);
        },
    };
  },

  addKeyboardShortcuts() {
    const levelShortcuts = (this.options.levels as number[]).reduce(
      (acc: Record<string, () => boolean>, level: number) => {
        acc[`Mod-Alt-${level}`] = () => this.editor.commands.toggleHeading({ level: level as Level });
        return acc;
      },
      {},
    );
    return { ...levelShortcuts, Enter: () => insertHeadingOnEnter(this.editor) };
  },

  addInputRules() {
    return (this.options.levels as number[]).map((level: number) =>
      textblockTypeInputRule({
        find: new RegExp(`^(#{1,${level}})\\s$`),
        type: this.type,
        getAttributes: { level },
      }),
    );
  },

  addProseMirrorPlugins() {
    const storage = this.storage as CollapsibleStorage;
    return [
      new Plugin({
        key: pluginKey,
        state: {
          init(_, state) {
            return buildDecorations(state.doc, storage.collapsedSections);
          },
          apply(tr, old, _oldState, newState) {
            if (tr.docChanged || tr.getMeta(pluginKey)) {
              return buildDecorations(newState.doc, storage.collapsedSections);
            }
            return old.map(tr.mapping, newState.doc);
          },
        },
        props: {
          decorations(state) {
            return pluginKey.getState(state) as DecorationSet;
          },
        },
      }),
    ];
  },
});
