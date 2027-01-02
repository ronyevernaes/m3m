import { Extension, combineTransactionSteps, getChangedRanges } from '@tiptap/core'
import { isHistoryTransaction } from '@tiptap/pm/history'
import type { Node as PmNode } from '@tiptap/pm/model'
import { Plugin } from '@tiptap/pm/state'
import { canJoin } from '@tiptap/pm/transform'

const LIST_TYPES = ['bulletList', 'orderedList', 'taskList']

/** Positions where two lists of the same type touch inside the range. */
function listBoundaries(doc: PmNode, from: number, to: number): number[] {
  const boundaries: number[] = []
  doc.nodesBetween(Math.max(from - 1, 0), Math.min(to + 1, doc.content.size), (node, pos) => {
    if (pos < from || pos > to || !LIST_TYPES.includes(node.type.name)) return
    if (doc.resolve(pos).nodeBefore?.type === node.type) boundaries.push(pos)
  })
  return boundaries
}

/**
 * Rejoins a list that an edit would otherwise leave split in two, such as after
 * removing the blank line where an item used to be.
 */
export const JoinListsExtension = Extension.create({
  name: 'joinLists',
  addProseMirrorPlugins() {
    return [
      new Plugin({
        appendTransaction(transactions, oldState, newState) {
          // Loading a note and undo/redo must keep the document as it was.
          const skip = transactions.some((tr) => tr.getMeta('preventUpdate') || isHistoryTransaction(tr))
          if (skip || !transactions.some((tr) => tr.docChanged)) return null

          const changes = getChangedRanges(combineTransactionSteps(oldState.doc, [...transactions]))
          const boundaries = new Set(
            changes.flatMap(({ newRange }) => listBoundaries(newState.doc, newRange.from, newRange.to)),
          )

          const tr = newState.tr
          // From the end backwards, so the earlier positions stay valid.
          for (const pos of [...boundaries].sort((a, b) => b - a)) {
            if (canJoin(tr.doc, pos)) tr.join(pos)
          }
          return tr.docChanged ? tr : null
        },
      }),
    ]
  },
})
