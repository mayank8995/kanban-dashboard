import { useEffect, useRef, useState, type DragEvent } from 'react'
import { addColumn, reorderColumns } from '../state/actions'
import { useKanbanDispatch, useKanbanGetState, useKanbanSelector } from '../state/hooks'
import { AddItemForm } from './AddItemForm'
import { useAnnounce } from './announce'
import { ColumnView } from './ColumnView'
import {
  endColumnDrag,
  getActiveColumnDrag,
  getDropGap,
  isColumnDrag,
  isLeavingTarget,
  isNoOpGap,
  readColumnDragData,
  sameDropTarget,
  toMoveIndex,
  type ColumnDragData,
  type DropTarget,
} from './dragData'
import { CARD_INSTRUCTIONS_ID, COLUMN_INSTRUCTIONS_ID, columnMovedMessage } from './keyboard'

const prefersReducedMotion = (): boolean =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function BoardView() {
  const board = useKanbanSelector((state) =>
    state.activeBoardId === null ? undefined : state.boards[state.activeBoardId],
  )
  const getState = useKanbanGetState()
  const dispatch = useKanbanDispatch()
  const announce = useAnnounce()
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const addColumnRef = useRef<HTMLDivElement>(null)
  const pendingScroll = useRef(false)
  const isDropTarget = dropTarget !== null
  const columnCount = board?.columnIds.length ?? 0

  useEffect(() => {
    if (!pendingScroll.current) return
    pendingScroll.current = false
    addColumnRef.current?.scrollIntoView?.({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'nearest',
      inline: 'end',
    })
  }, [columnCount])

  useEffect(() => {
    if (!isDropTarget) return
    const clear = () => setDropTarget(null)
    window.addEventListener('dragend', clear)
    window.addEventListener('drop', clear)
    return () => {
      window.removeEventListener('dragend', clear)
      window.removeEventListener('drop', clear)
    }
  }, [isDropTarget])

  const instructions = (
    <>
      <p id={CARD_INSTRUCTIONS_ID} hidden>
        Press Enter to edit the card. Press Alt with the up or down arrow to move it within the
        column, or Alt with the left or right arrow to move it to the neighbouring column.
      </p>
      <p id={COLUMN_INSTRUCTIONS_ID} hidden>
        Press Enter to rename the column. Press Alt with the left or right arrow to move it.
      </p>
    </>
  )

  if (!board) {
    return (
      <div className="board-view board-view--empty">
        <p>No board selected. Create a board to get started.</p>
      </div>
    )
  }

  const indicatorGap = dropTarget && !isNoOpGap(dropTarget) ? dropTarget.gap : null

  const columnTarget = (drag: ColumnDragData | null, clientX: number): DropTarget => {
    const slots = containerRef.current
      ? Array.from(containerRef.current.querySelectorAll(':scope > [data-column-slot]'))
      : []
    return {
      gap: getDropGap(slots, clientX, 'x'),
      fromIndex: drag && drag.boardId === board.id ? board.columnIds.indexOf(drag.columnId) : -1,
    }
  }

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!isColumnDrag(event.dataTransfer)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    const next = columnTarget(getActiveColumnDrag(), event.clientX)
    setDropTarget((previous) => (sameDropTarget(previous, next) ? previous : next))
  }

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (isLeavingTarget(event)) setDropTarget(null)
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    if (!isColumnDrag(event.dataTransfer)) return
    event.preventDefault()
    const data = readColumnDragData(event.dataTransfer)
    setDropTarget(null)
    endColumnDrag()
    if (!data || data.boardId !== board.id) return
    const target = columnTarget(data, event.clientX)
    if (target.fromIndex === -1 || isNoOpGap(target)) return
    const column = getState().columns[data.columnId]
    const toIndex = Math.min(toMoveIndex(target), columnCount - 1)
    dispatch(reorderColumns(board.id, target.fromIndex, toIndex))
    if (column) announce(columnMovedMessage(column.title, toIndex + 1, columnCount))
  }

  const handleAddColumn = (title: string) => {
    pendingScroll.current = true
    dispatch(addColumn(board.id, title))
    announce(`Added column "${title}".`)
  }

  const slotClassName = (index: number) => {
    if (indicatorGap === index) {
      return 'board-view__column-slot board-view__column-slot--drop-before'
    }
    if (indicatorGap === columnCount && index === columnCount - 1) {
      return 'board-view__column-slot board-view__column-slot--drop-after'
    }
    return 'board-view__column-slot'
  }

  return (
    <>
      <div
        ref={containerRef}
        className="board-view"
        role="region"
        aria-label={`${board.name} columns`}
        tabIndex={0}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        data-board-columns={board.id}
      >
        {board.columnIds.map((columnId, index) => (
          <div key={columnId} className={slotClassName(index)} data-column-slot>
            <ColumnView boardId={board.id} columnId={columnId} />
          </div>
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
      {instructions}
    </>
  )
}
