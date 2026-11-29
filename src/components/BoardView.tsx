import { useEffect, useRef } from 'react'
import { addColumn } from '../state/actions'
import { useKanbanDispatch, useKanbanState } from '../state/hooks'
import { AddItemForm } from './AddItemForm'
import { ColumnView } from './ColumnView'
import './BoardView.css'

export function BoardView() {
  const state = useKanbanState()
  const dispatch = useKanbanDispatch()
  const addColumnRef = useRef<HTMLDivElement>(null)
  const pendingScroll = useRef(false)

  const board = state.activeBoardId ? state.boards[state.activeBoardId] : undefined
  const columnCount = board?.columnIds.length ?? 0

  useEffect(() => {
    if (!pendingScroll.current) return
    pendingScroll.current = false
    addColumnRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest', inline: 'end' })
  }, [columnCount])

  if (!board) {
    return (
      <div className="board-view board-view--empty">
        <p>No board selected. Create a board to get started.</p>
      </div>
    )
  }

  const handleAddColumn = (title: string) => {
    pendingScroll.current = true
    dispatch(addColumn(board.id, title))
  }

  return (
    <div className="board-view" role="region" aria-label={`${board.name} columns`} tabIndex={0}>
      {board.columnIds.map((columnId) => (
        <ColumnView key={columnId} boardId={board.id} columnId={columnId} />
      ))}
      <div ref={addColumnRef} className="board-view__add-column">
        <AddItemForm
          buttonLabel="Add column"
          inputLabel="New column title"
          placeholder="Column title"
          submitLabel="Add column"
          maxLength={60}
          onSubmit={handleAddColumn}
        />
      </div>
    </div>
  )
}
