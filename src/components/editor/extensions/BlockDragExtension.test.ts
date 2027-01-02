import { describe, it, expect, afterEach, vi } from 'vitest'
import { Editor } from '@tiptap/core'
import { StarterKit } from '@tiptap/starter-kit'
import { BlockDragExtension, isDraggingBlock, startBlockDrag } from './BlockDragExtension'
import { markdownToTipTap, tipTapToMarkdown } from '../../../lib/markdown'

let editor: Editor

function makeEditor() {
  const element = document.body.appendChild(document.createElement('div'))
  editor = new Editor({ element, extensions: [StarterKit, BlockDragExtension] })
  editor.commands.setContent(markdownToTipTap('one\n\ntwo'), { emitUpdate: false })
}

function press(key: string) {
  const event = new KeyboardEvent('keydown', { key, altKey: true })
  editor.view.someProp('handleKeyDown', (handle) => handle(editor.view, event))
}

const markdown = () => tipTapToMarkdown(editor.getJSON()).trim()

function fire(type: string) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  editor.view.dom.dispatchEvent(event)
  return event
}

afterEach(() => {
  editor.destroy()
  document.body.innerHTML = ''
})

describe('BlockDragExtension', () => {
  it('moves the block with Alt+Arrow', () => {
    makeEditor()
    editor.commands.setTextSelection(2)
    press('ArrowDown')
    expect(markdown()).toBe('two\n\none')
    press('ArrowUp')
    expect(markdown()).toBe('one\n\ntwo')
  })

  it('takes over drag events only while a block is dragged', () => {
    makeEditor()
    const handler = vi.fn()
    editor.view.dom.addEventListener('dragend', handler)
    fire('dragend')
    expect(handler).toHaveBeenCalledTimes(1)

    startBlockDrag(editor, 0, 0)
    expect(fire('drop').defaultPrevented).toBe(true)
    expect(isDraggingBlock(editor)).toBe(false)
    expect(markdown()).toBe('one\n\ntwo')
  })

  it('cancels a drag when the document changes', () => {
    makeEditor()
    startBlockDrag(editor, 0, 0)
    editor.commands.insertContentAt(1, 'x')
    expect(isDraggingBlock(editor)).toBe(false)
  })
})
