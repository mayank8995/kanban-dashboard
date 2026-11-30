import { memo, useEffect, useRef, useState, type DragEvent, type KeyboardEvent } from 'react'
import { flushSync } from 'react-dom'
import { addCard, deleteColumn, moveCard, renameColumn, reorderColumns } from '../state/actions'
import { useKanbanDispatch, useKanbanGetState, useKanbanSelector } from '../state/hooks'
import type { BoardId, ColumnId } from '../types'
import { AddItemForm } from './AddItemForm'
import { useAnnounce } from './announce'
import { CardItem } from './CardItem'
import {
  endCardDrag,
  endColumnDrag,
  getActiveCardDrag,
  getDropGap,
  isCardDrag,
  isLeavingTarget,
  isNoOpGap,
  readCardDragData,
  sameDropTarget,
  startColumnDrag,
  toMoveIndex,
  type CardDragData,
  type DropTarget,
} from './dragData'
import {
  BOARD_COLUMNS_ATTRIBUTE,
  COLUMN_INSTRUCTIONS_ID,
  COLUMN_KEY_SHORTCUTS,
  cardMovedMessage,
  columnMovedMessage,
  focusByData,
  focusFirst,
  getMoveDirection,
} from './keyboard'

type ColumnViewProps = {
  boardId: BoardId
  columnId: ColumnId
}

const cardCountLabel = (count: number) => (count === 1 ? '1 card' : `${count} cards`)

export const ColumnView = memo(function ColumnView({ boardId, columnId }: ColumnViewProps) {
  const column = useKanbanSelector((state) => state.columns[columnId])
  const getState = useKanbanGetState()
  const dispatch = useKanbanDispatch()
  const announce = useAnnounce()
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const editingRef = useRef(false)
  const titleRef = useRef<HTMLSpanElement>(null)
  const restoreFocus = useRef(false)
  const sectionRef = useRef<HTMLElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const isDropTarget = dropTarget !== null

  useEffect(() => {
    if (isEditing || !restoreFocus.current) return
    restoreFocus.current = false
    titleRef.current?.focus()
  }, [isEditing])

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

  if (!column) return null

  const cardIds = column.cardIds
  const indicatorGap = dropTarget && !isNoOpGap(dropTarget) ? dropTarget.gap : null

  const cardTarget = (drag: CardDragData | null, clientY: number): DropTarget => ({
    gap: getDropGap(listRef.current ? Array.from(listRef.current.children) : [], clientY, 'y'),
    fromIndex: drag && drag.fromColumnId === column.id ? cardIds.indexOf(drag.cardId) : -1,
  })

  const handleDragOver = (event: DragEvent<HTMLElement>) => {
    if (!isCardDrag(event.dataTransfer)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    const next = cardTarget(getActiveCardDrag(), event.clientY)
    setDropTarget((previous) => (sameDropTarget(previous, next) ? previous : next))
  }

  const handleDragLeave = (event: DragEvent<HTMLElement>) => {
    if (isLeavingTarget(event)) setDropTarget(null)
  }

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    if (!isCardDrag(event.dataTransfer)) return
    event.preventDefault()
    const data = readCardDragData(event.dataTransfer)
    setDropTarget(null)
    endCardDrag()
    if (!data) return
    const state = getState()
    const card = state.cards[data.cardId]
    if (!card || !state.columns[data.fromColumnId]?.cardIds.includes(data.cardId)) return
    const target = cardTarget(data, event.clientY)
    if (isNoOpGap(target)) return
    const changedColumn = target.fromIndex === -1
    const total = changedColumn ? cardIds.length + 1 : cardIds.length
    const toIndex = Math.min(toMoveIndex(target), total - 1)
    dispatch(moveCard(data.cardId, data.fromColumnId, column.id, toIndex))
    announce(cardMovedMessage(card.title, column.title, toIndex + 1, total, changedColumn))
  }

  const handleHeaderDragStart = (event: DragEvent<HTMLElement>) => {
    startColumnDrag(event.dataTransfer, { columnId: column.id, boardId })
    const section = sectionRef.current
    if (section && typeof event.dataTransfer.setDragImage === 'function') {
      const rect = section.getBoundingClientRect()
      event.dataTransfer.setDragImage(section, event.clientX - rect.left, event.clientY - rect.top)
    }
    setIsDragging(true)
  }

  const handleHeaderDragEnd = () => {
    endColumnDrag()
    setIsDragging(false)
  }

  const slotClassName = (index: number) => {
    if (indicatorGap === index) return 'column-view__card-slot column-view__card-slot--drop-before'
    if (indicatorGap === cardIds.length && index === cardIds.length - 1) {
      return 'column-view__card-slot column-view__card-slot--drop-after'
    }
    return 'column-view__card-slot'
  }

  const startEditing = () => {
    editingRef.current = true
    setDraft(column.title)
    setIsEditing(true)
  }

  const finishEditing = (save: boolean) => {
    if (!editingRef.current) return
    editingRef.current = false
    const title = draft.trim()
    if (save && title && title !== column.title) {
      dispatch(renameColumn(column.id, title))
    }
    restoreFocus.current = true
    setIsEditing(false)
  }

  const handleTitleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      finishEditing(true)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      finishEditing(false)
    }
  }

  const moveWithKeyboard = (direction: 'left' | 'right') => {
    const board = getState().boards[boardId]
    if (!board) return
    const index = board.columnIds.indexOf(column.id)
    if (index === -1) return
    const target = direction === 'left' ? index - 1 : index + 1
    if (target < 0 || target >= board.columnIds.length) {
      const edge = direction === 'left' ? 'first' : 'last'
      announce(`Column "${column.title}" is already the ${edge} column.`)
      return
    }
    flushSync(() => dispatch(reorderColumns(board.id, index, target)))
    focusByData('data-column-handle', column.id)
    announce(columnMovedMessage(column.title, target + 1, board.columnIds.length))
  }

  const handleTitleKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
    const direction = getMoveDirection(event)
    if (direction === 'left' || direction === 'right') {
      event.preventDefault()
      event.stopPropagation()
      moveWithKeyboard(direction)
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      startEditing()
    }
  }

  const handleDelete = () => {
    const count = cardIds.length
    const confirmed =
      count === 0 ||
      window.confirm(
        `Delete "${column.title}" and its ${cardCountLabel(count)}? This cannot be undone.`,
      )
    if (!confirmed) return
    const columnIds = getState().boards[boardId]?.columnIds ?? []
    const index = columnIds.indexOf(column.id)
    const nextColumnId = columnIds[index + 1] ?? columnIds[index - 1]
    flushSync(() => dispatch(deleteColumn(boardId, column.id)))
    focusFirst(['data-column-handle', nextColumnId], [BOARD_COLUMNS_ATTRIBUTE, boardId])
    announce(
      count === 0
        ? `Deleted column "${column.title}".`
        : `Deleted column "${column.title}" and its ${cardCountLabel(count)}.`,
    )
  }

  const handleAddCard = (title: string) => {
    dispatch(addCard(column.id, title))
    announce(`Added card "${title}" to ${column.title}.`)
  }

  const sectionClassName = [
    'column-view',
    isDropTarget && 'column-view--drop-target',
    isDragging && 'column-view--dragging',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <section
      ref={sectionRef}
      className={sectionClassName}
      aria-label={column.title}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <header
        className="column-view__header"
        draggable={!isEditing}
        onDragStart={handleHeaderDragStart}
        onDragEnd={handleHeaderDragEnd}
      >
        {isEditing ? (
          <input
            className="column-view__title-input"
            aria-label="Column title"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleTitleInputKeyDown}
            onBlur={() => finishEditing(true)}
            maxLength={60}
            autoFocus
          />
        ) : (
          <h2 className="column-view__title">
            <span
              ref={titleRef}
              role="button"
              tabIndex={0}
              className="column-view__title-button"
              onClick={startEditing}
              onKeyDown={handleTitleKeyDown}
              title="Rename column"
              aria-describedby={COLUMN_INSTRUCTIONS_ID}
              aria-keyshortcuts={COLUMN_KEY_SHORTCUTS}
              data-column-handle={column.id}
            >
              {column.title}
            </span>
          </h2>
        )}
        <span className="column-view__count" aria-hidden="true">
          {cardIds.length}
        </span>
        <span className="visually-hidden">{cardCountLabel(cardIds.length)}</span>
        <button
          type="button"
          className="column-view__delete"
          onClick={handleDelete}
          aria-label={`Delete column ${column.title}`}
          title="Delete column"
        >
          ×
        </button>
      </header>
      {cardIds.length === 0 ? (
        <p className={`column-view__empty${indicatorGap === 0 ? ' column-view__empty--drop' : ''}`}>
          {indicatorGap === 0 ? 'Drop card here' : 'No cards'}
        </p>
      ) : (
        <ul ref={listRef} className="column-view__cards">
          {cardIds.map((cardId, index) => (
            <li key={cardId} className={slotClassName(index)}>
              <CardItem boardId={boardId} cardId={cardId} columnId={column.id} />
            </li>
          ))}
        </ul>
      )}
      <AddItemForm
        buttonLabel="Add card"
        inputLabel={`New card title in ${column.title}`}
        placeholder="Card title"
        submitLabel="Add card"
        maxLength={120}
        onSubmit={handleAddCard}
      />
    </section>
  )
})
