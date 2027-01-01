import { describe, it, expect } from 'vitest'
import { Editor } from '@tiptap/core'
import { StarterKit } from '@tiptap/starter-kit'
import { CollapsibleHeadingExtension, findSections } from './CollapsibleHeadingExtension'
import type { CollapsibleStorage } from './CollapsibleHeadingExtension'
import { useUiStore } from '../../../store/ui'

function makeEditor(content: string | object = '') {
  return new Editor({
    element: document.createElement('div'),
    extensions: [
      StarterKit.configure({ codeBlock: false, heading: false }),
      CollapsibleHeadingExtension,
    ],
    content,
  })
}

describe('CollapsibleHeadingExtension integration', () => {
  it('creates editor without errors', () => {
    const editor = makeEditor()
    expect(editor).toBeDefined()
    expect(editor.isDestroyed).toBe(false)
    editor.destroy()
  })

  it('extension is registered as heading', () => {
    const editor = makeEditor()
    const ext = editor.extensionManager.extensions.find(e => e.name === 'heading')
    expect(ext).toBeDefined()
    editor.destroy()
  })

  it('storage initializes with empty set and blank noteId', () => {
    const editor = makeEditor()
    const ext = editor.extensionManager.extensions.find(e => e.name === 'heading')!
    const storage = ext.storage as { collapsedSections: Set<string>; noteId: string }
    expect(storage.collapsedSections).toBeInstanceOf(Set)
    expect(storage.collapsedSections.size).toBe(0)
    expect(storage.noteId).toBe('')
    editor.destroy()
  })

  it('parses heading content correctly', () => {
    const editor = makeEditor({
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Section A' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'Content under A' }] },
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Section B' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'Content under B' }] },
      ],
    })
    const doc = editor.state.doc
    const sections = findSections(doc)
    expect(sections).toHaveLength(2)
    expect(sections[0].key).toBe('0')
    expect(sections[1].key).toBe('1')
    editor.destroy()
  })

  it('collapse/expand cycle via storage mutation + meta dispatch', () => {
    const editor = makeEditor({
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Intro' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'Content' }] },
      ],
    })
    const ext = editor.extensionManager.extensions.find(e => e.name === 'heading')!
    const storage = ext.storage as { collapsedSections: Set<string>; noteId: string }
    const key = '0'

    // Collapse
    storage.collapsedSections.add(key)
    editor.view.dispatch(editor.view.state.tr.setMeta('rebuildDecorations', true))
    expect(storage.collapsedSections.has(key)).toBe(true)

    // Expand
    storage.collapsedSections.delete(key)
    editor.view.dispatch(editor.view.state.tr.setMeta('rebuildDecorations', true))
    expect(storage.collapsedSections.has(key)).toBe(false)

    editor.destroy()
  })

  it('sets storage noteId for persistence keying', () => {
    const editor = makeEditor()
    const ext = editor.extensionManager.extensions.find(e => e.name === 'heading')!
    const storage = ext.storage as { collapsedSections: Set<string>; noteId: string }
    storage.noteId = 'note-abc-123'
    expect(storage.noteId).toBe('note-abc-123')
    editor.destroy()
  })
})

describe('Enter on a heading', () => {
  const heading = (level: number, text: string) => ({ type: 'heading', attrs: { level }, content: [{ type: 'text', text }] })
  const paragraph = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] })

  function setup(collapsed: string[], ...content: object[]) {
    const editor = makeEditor({ type: 'doc', content })
    const storage = (editor.storage as unknown as { heading: CollapsibleStorage }).heading
    storage.noteId = 'enter-note'
    storage.collapsedSections = new Set(collapsed)
    return { editor, storage }
  }

  function pressEnter(editor: Editor, pos: number) {
    editor.commands.setTextSelection(pos)
    editor.view.someProp('handleKeyDown', f => f(editor.view, new KeyboardEvent('keydown', { key: 'Enter' })))
  }

  const blocks = (editor: Editor) =>
    editor.state.doc.content.content.map(n => `${n.type.name}${n.attrs.level ?? ''}:${n.textContent}`)

  it('adds a sibling heading after a folded section', () => {
    const { editor, storage } = setup(['0'], heading(2, 'A'), paragraph('a'), heading(3, 'Sub'), heading(2, 'B'))
    pressEnter(editor, 2)
    expect(blocks(editor).slice(0, 5)).toEqual(['heading2:A', 'paragraph:a', 'heading3:Sub', 'heading2:', 'heading2:B'])
    expect(editor.state.selection.$from.parent).toBe(editor.state.doc.child(3))
    expect([...storage.collapsedSections]).toEqual(['0'])
    editor.destroy()
  })

  it('appends the heading when the folded section is last', () => {
    const { editor } = setup(['0'], heading(1, 'A'), paragraph('a'))
    pressEnter(editor, 2)
    expect(blocks(editor).slice(0, 3)).toEqual(['heading1:A', 'paragraph:a', 'heading1:'])
    expect(editor.state.selection.$from.parent).toBe(editor.state.doc.child(2))
    editor.destroy()
  })

  it('keeps later sections folded on the same headings', () => {
    const { editor, storage } = setup(['0', '1'], heading(2, 'A'), heading(2, 'B'), paragraph('b'))
    pressEnter(editor, 2)
    expect([...storage.collapsedSections]).toEqual(['0', '2'])
    expect(useUiStore.getState().collapsedSections['enter-note']).toEqual(['0', '2'])
    editor.destroy()
  })

  it('splits as usual when the section is open', () => {
    const { editor } = setup([], heading(2, 'A'), paragraph('a'))
    pressEnter(editor, 2)
    expect(blocks(editor).slice(0, 3)).toEqual(['heading2:A', 'paragraph:', 'paragraph:a'])
    editor.destroy()
  })

  it('splits as usual in the middle of a folded heading', () => {
    const { editor } = setup(['0'], heading(2, 'AB'), paragraph('a'))
    pressEnter(editor, 2)
    expect(blocks(editor)[0]).toBe('heading2:A')
    expect(blocks(editor)[1]).toContain(':B')
    editor.destroy()
  })
})
