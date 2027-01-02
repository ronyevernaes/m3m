import { describe, it, expect, afterEach } from 'vitest'
import { Editor } from '@tiptap/core'
import { StarterKit } from '@tiptap/starter-kit'
import { TaskList } from '@tiptap/extension-task-list'
import { TaskItem } from '@tiptap/extension-task-item'
import { JoinListsExtension } from './JoinListsExtension'
import { markdownToTipTap, tipTapToMarkdown } from '../../../lib/markdown'

let editor: Editor

function makeEditor(markdown: string) {
  editor = new Editor({
    element: document.createElement('div'),
    extensions: [StarterKit, TaskList, TaskItem.configure({ nested: true }), JoinListsExtension],
  })
  editor.commands.setContent(markdownToTipTap(markdown), { emitUpdate: false })
  return editor
}

function textPos(text: string): number {
  let found = -1
  editor.state.doc.descendants((node, pos) => {
    if (found < 0 && node.isText && node.text === text) found = pos
  })
  return found
}

function press(key: string): void {
  const event = new KeyboardEvent('keydown', { key })
  editor.view.someProp('handleKeyDown', (handle) => handle(editor.view, event))
}

/** Empties an item and presses Enter, which leaves a blank line in its place. */
function splitAt(text: string): void {
  const from = textPos(text)
  editor.commands.deleteRange({ from, to: from + text.length })
  editor.commands.setTextSelection(from)
  press('Enter')
}

const blankLinePos = () => editor.state.doc.child(0).nodeSize
const deleteBlankLine = () => editor.commands.deleteRange({ from: blankLinePos(), to: blankLinePos() + 2 })
const blocks = () => editor.state.doc.content.content.map((node) => node.type.name)
const markdown = () => tipTapToMarkdown(editor.getJSON()).trim()

afterEach(() => editor.destroy())

describe.each([
  ['bulletList', '* aa\n* bb\n* cc', '* aa\n* cc'],
  ['orderedList', '1. aa\n2. bb\n3. cc', '1. aa\n2. cc'],
  ['taskList', '- [ ] aa\n- [ ] bb\n- [ ] cc', '* [ ] aa\n* [ ] cc'],
])('JoinListsExtension in a %s', (type, source, expected) => {
  it('rejoins the list when Backspace removes the blank line', () => {
    makeEditor(source)
    splitAt('bb')
    press('Backspace')
    expect(blocks().filter((name) => name === type)).toHaveLength(1)
    expect(markdown()).toBe(expected)
  })

  it('rejoins the list when the blank line is deleted', () => {
    makeEditor(source)
    splitAt('bb')
    deleteBlankLine()
    expect(markdown()).toBe(expected)
  })

  it('restores the blank line with one undo', () => {
    makeEditor(source)
    splitAt('bb')
    const split = editor.getJSON()
    // Keeps the deletion out of the same history group as the split.
    editor.view.dispatch(editor.state.tr.setMeta('addToHistory', false))
    editor.view.dispatch(editor.state.tr.delete(blankLinePos(), blankLinePos() + 2).setTime(Date.now() + 1000))
    editor.commands.undo()
    expect(editor.getJSON()).toEqual(split)
  })
})

describe('JoinListsExtension', () => {
  it('rejoins a nested list', () => {
    makeEditor('* top\n  * aa\n\n  text\n\n  * cc')
    const from = textPos('text') - 1
    editor.commands.deleteRange({ from, to: from + 'text'.length + 2 })
    expect(markdown()).toBe('* top\n  * aa\n  * cc')
  })

  it('keeps lists of different types apart', () => {
    makeEditor('* aa\n\ntext\n\n1. cc')
    const from = textPos('text') - 1
    editor.commands.deleteRange({ from, to: from + 'text'.length + 2 })
    expect(blocks().slice(0, 2)).toEqual(['bulletList', 'orderedList'])
  })

  it('leaves adjacent lists alone when a note is loaded', () => {
    makeEditor('* aa\n\n- cc')
    expect(blocks().slice(0, 2)).toEqual(['bulletList', 'bulletList'])
  })

  it('leaves adjacent lists alone when editing inside one of them', () => {
    makeEditor('* aa\n\n- cc')
    editor.commands.insertContentAt(textPos('aa') + 1, 'x')
    expect(blocks().slice(0, 2)).toEqual(['bulletList', 'bulletList'])
  })
})
