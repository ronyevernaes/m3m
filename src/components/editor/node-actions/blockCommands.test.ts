import { describe, it, expect, afterEach } from 'vitest'
import { Editor } from '@tiptap/core'
import { StarterKit } from '@tiptap/starter-kit'
import { TaskList } from '@tiptap/extension-task-list'
import { TaskItem } from '@tiptap/extension-task-item'
import { CollapsibleHeadingExtension } from '../extensions/CollapsibleHeadingExtension'
import type { CollapsibleStorage } from '../extensions/CollapsibleHeadingExtension'
import { deleteNode, findActionTarget, insertBelow } from './blockCommands'

let editor: Editor

function makeEditor(content: string) {
  editor = new Editor({
    element: document.createElement('div'),
    extensions: [
      StarterKit.configure({ codeBlock: false, heading: false, trailingNode: false }),
      CollapsibleHeadingExtension,
      TaskList,
      TaskItem.configure({ nested: true }),
    ],
    content,
  })
  return editor
}

afterEach(() => editor.destroy())

const storage = () => (editor.storage as unknown as { heading: CollapsibleStorage }).heading
const fold = (...keys: string[]) => {
  storage().collapsedSections = new Set(keys)
}
const folds = () => [...storage().collapsedSections]

/** Position of the first node of a type whose text starts with `text`. */
function posOf(type: string, text = '') {
  let found = -1
  editor.state.doc.descendants((node, pos) => {
    if (found < 0 && node.type.name === type && node.textContent.startsWith(text)) found = pos
  })
  return found
}

const list = '<ul><li><p>a</p><ul><li><p>a1</p></li></ul></li><li><p>b</p></li></ul>'

describe('findActionTarget', () => {
  it('picks the innermost list item', () => {
    makeEditor(list)
    const target = findActionTarget(editor.state.doc, posOf('listItem', 'a1') + 2, -1)
    expect(target?.pos).toBe(posOf('listItem', 'a1'))
  })

  it.each([
    ['bullet', '<ul><li><p>a</p></li><li><p>b</p></li></ul>', 'listItem'],
    ['ordered', '<ol><li><p>a</p></li><li><p>b</p></li></ol>', 'listItem'],
    [
      'task',
      '<ul data-type="taskList"><li data-type="taskItem"><p>a</p></li><li data-type="taskItem"><p>b</p></li></ul>',
      'taskItem',
    ],
  ])('ignores the gap between %s list items', (_, content, type) => {
    makeEditor(content)
    const gap = posOf(type, 'b')
    expect(findActionTarget(editor.state.doc, gap, 0)).toBeNull()
  })

  it('ignores a list reported only through `inside`', () => {
    makeEditor(list)
    expect(findActionTarget(editor.state.doc, 0, 0)).toBeNull()
  })

  it('picks the top-level block elsewhere', () => {
    makeEditor('<blockquote><p>q</p></blockquote>')
    const target = findActionTarget(editor.state.doc, 2, -1)
    expect(target?.node.type.name).toBe('blockquote')
  })

  it('picks a rule, which holds no text', () => {
    makeEditor('<p>a</p><hr><p>b</p>')
    const pos = posOf('horizontalRule')
    expect(findActionTarget(editor.state.doc, pos, pos)?.node.type.name).toBe('horizontalRule')
  })

  it('picks a rule from the margin on either side', () => {
    makeEditor('<p>a</p><hr><p>b</p>')
    const pos = posOf('horizontalRule')
    expect(findActionTarget(editor.state.doc, pos, -1)?.pos).toBe(pos)
    expect(findActionTarget(editor.state.doc, pos + 1, -1)?.pos).toBe(pos)
  })
})

describe('insertBelow', () => {
  it('adds a paragraph after a block and moves the caret there', () => {
    makeEditor('<p>a</p><p>b</p>')
    insertBelow(editor, 0)
    editor.commands.insertContent('new')
    expect(editor.getHTML()).toBe('<p>a</p><p>new</p><p>b</p>')
  })

  it('adds a sibling item after the sub-items', () => {
    makeEditor(list)
    insertBelow(editor, posOf('listItem', 'a'))
    editor.commands.insertContent('new')
    expect(editor.getHTML()).toBe(
      '<ul><li><p>a</p><ul><li><p>a1</p></li></ul></li><li><p>new</p></li><li><p>b</p></li></ul>',
    )
  })

  it('adds an unchecked task', () => {
    makeEditor('<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>a</p></li></ul>')
    insertBelow(editor, posOf('taskItem'))
    const items = editor.state.doc.firstChild!
    expect(items.childCount).toBe(2)
    expect(items.child(1).attrs.checked).toBe(false)
  })

  it('adds a paragraph right under an unfolded heading', () => {
    makeEditor('<h1>A</h1><p>a</p>')
    insertBelow(editor, 0)
    editor.commands.insertContent('new')
    expect(editor.getHTML()).toBe('<h1>A</h1><p>new</p><p>a</p>')
  })

  it('adds a heading after the section of a folded heading', () => {
    makeEditor('<h1>A</h1><p>a</p><h1>B</h1><p>b</p>')
    fold('0', '1')
    insertBelow(editor, 0)
    editor.commands.insertContent('new')
    expect(editor.getHTML()).toBe('<h1>A</h1><p>a</p><h1>new</h1><h1>B</h1><p>b</p>')
    expect(folds()).toEqual(['0', '2'])
  })
})

describe('deleteNode', () => {
  it('removes a block', () => {
    makeEditor('<p>a</p><p>b</p>')
    deleteNode(editor, 0)
    expect(editor.getHTML()).toBe('<p>b</p>')
  })

  it('leaves an empty paragraph after the only block', () => {
    makeEditor('<blockquote><p>q</p></blockquote>')
    deleteNode(editor, 0)
    expect(editor.getHTML()).toBe('<p></p>')
  })

  it('removes an item with its sub-items', () => {
    makeEditor(list)
    deleteNode(editor, posOf('listItem', 'a'))
    expect(editor.getHTML()).toBe('<ul><li><p>b</p></li></ul>')
  })

  it('removes a list left empty', () => {
    makeEditor(list)
    deleteNode(editor, posOf('listItem', 'a1'))
    expect(editor.getHTML()).toBe('<ul><li><p>a</p></li><li><p>b</p></li></ul>')
  })

  it('can be undone', () => {
    makeEditor('<p>a</p><p>b</p>')
    deleteNode(editor, 0)
    editor.commands.undo()
    expect(editor.getHTML()).toBe('<p>a</p><p>b</p>')
  })

  it('keeps a folded heading', () => {
    makeEditor('<h1>A</h1><p>a</p>')
    fold('0')
    deleteNode(editor, 0)
    expect(editor.getHTML()).toBe('<h1>A</h1><p>a</p>')
  })

  it('keeps later folds on their headings', () => {
    makeEditor('<h1>A</h1><p>a</p><h1>B</h1><p>b</p>')
    fold('1')
    deleteNode(editor, 0)
    expect(folds()).toEqual(['0'])
  })

  it('keeps a fold when the block before its heading is removed', () => {
    makeEditor('<p>a</p><h1>B</h1><p>b</p>')
    fold('0')
    deleteNode(editor, 0)
    expect(folds()).toEqual(['0'])
  })

  it('unfolds a section that would take in visible content', () => {
    makeEditor('<h1>A</h1><p>a</p><h1>B</h1><p>b</p>')
    fold('0')
    deleteNode(editor, posOf('heading', 'B'))
    expect(folds()).toEqual([])
  })

  it('keeps the fold when the removed heading had nothing under it', () => {
    makeEditor('<h1>A</h1><p>a</p><h1>B</h1>')
    fold('0')
    deleteNode(editor, posOf('heading', 'B'))
    expect(folds()).toEqual(['0'])
  })
})
