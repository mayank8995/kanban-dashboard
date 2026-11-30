import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent } from 'react'
import { addCard, deleteColumn, moveCard, renameColumn } from '../state/actions'
import { useKanbanDispatch, useKanbanState } from '../state/hooks'
import type { BoardId, ColumnId } from '../types'
import { AddItemForm } from './AddItemForm'
import { CardItem } from './CardItem'
import { endCardDrag, getActiveCardDrag, isCardDrag, readCardDragData } from './dragData'
import './ColumnView.css'

type ColumnViewProps = {
  boardId: BoardId
  columnId: ColumnId
}

type DropTarget = {
  gap: number
  fromIndex: number
}

const getDropGap = (list: HTMLElement | null, clientY: number): number => {
  if (!list) return 0
  const items = Array.from(list.children)
  const index = items.findIndex((item) => {
    const rect = item.getBoundingClientRect()
    return clientY < rect.top + rect.height / 2
  })
  return index === -1 ? items.length : index
}

const isNoOpGap = ({ gap, fromIndex }: DropTarget): boolean =>
  fromIndex !== -1 && (gap === fromIndex || gap === fromIndex + 1)

export function ColumnView({ boardId, columnId }: ColumnViewProps) {
  const state = useKanbanState()
  const dispatch = useKanbanDispatch()
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null)
  const editingRef = useRef(false)
  const titleButtonRef = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef(false)
  const listRef = useRef<HTMLUListElement>(null)
  const isDropTarget = dropTarget !== null

  useEffect(() => {
    if (isEditing || !restoreFocus.current) return
    restoreFocus.current = false
    titleButtonRef.current?.focus()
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

  const column = state.columns[columnId]
  if (!column) return null

  const cards = column.cardIds.map((cardId) => state.cards[cardId]).filter(Boolean)
  const indicatorGap = dropTarget && !isNoOpGap(dropTarget) ? dropTarget.gap : null

  const indexInColumn = (cardId: string, fromColumnId: ColumnId) =>
    fromColumnId === column.id ? column.cardIds.indexOf(cardId) : -1

  const handleDragOver = (event: DragEvent<HTMLElement>) => {
    if (!isCardDrag(event.dataTransfer)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    const drag = getActiveCardDrag()
    const fromIndex = drag ? indexInColumn(drag.cardId, drag.fromColumnId) : -1
    const gap = getDropGap(listRef.current, event.clientY)
    setDropTarget((previous) =>
      previous && previous.gap === gap && previous.fromIndex === fromIndex
        ? previous
        : { gap, fromIndex },
    )
  }

  const handleDragLeave = (event: DragEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setDropTarget(null)
    }
  }

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    if (!isCardDrag(event.dataTransfer)) return
    event.preventDefault()
    const data = readCardDragData(event.dataTransfer)
    setDropTarget(null)
    endCardDrag()
    if (!data) return
    const gap = getDropGap(listRef.current, event.clientY)
    const fromIndex = indexInColumn(data.cardId, data.fromColumnId)
    const toIndex = fromIndex !== -1 && gap > fromIndex ? gap - 1 : gap
    dispatch(moveCard(data.cardId, data.fromColumnId, column.id, toIndex))
  }

  const slotClassName = (index: number) => {
    if (indicatorGap === index) return 'column-view__card-slot column-view__card-slot--drop-before'
    if (indicatorGap === cards.length && index === cards.length - 1) {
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

  const handleTitleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      finishEditing(true)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      finishEditing(false)
    }
  }

  const handleDelete = () => {
    const confirmed =
      cards.length === 0 ||
      window.confirm(
        `Delete "${column.title}" and its ${cards.length === 1 ? '1 card' : `${cards.length} cards`}? This cannot be undone.`,
      )
    if (confirmed) dispatch(deleteColumn(boardId, column.id))
  }

  return (
    <section
      className={`column-view${isDropTarget ? ' column-view--drop-target' : ''}`}
      aria-label={column.title}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <header className="column-view__header">
        {isEditing ? (
          <input
            className="column-view__title-input"
            aria-label="Column title"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleTitleKeyDown}
            onBlur={() => finishEditing(true)}
            maxLength={60}
            autoFocus
          />
        ) : (
          <h2 className="column-view__title">
            <button
              ref={titleButtonRef}
              type="button"
              className="column-view__title-button"
              onClick={startEditing}
              title="Rename column"
            >
              {column.title}
            </button>
          </h2>
        )}
        <span
          className="column-view__count"
          aria-label={cards.length === 1 ? '1 card' : `${cards.length} cards`}
        >
          {cards.length}
        </span>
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
      {cards.length === 0 ? (
        <p className={`column-view__empty${indicatorGap === 0 ? ' column-view__empty--drop' : ''}`}>
          {indicatorGap === 0 ? 'Drop card here' : 'No cards'}
        </p>
      ) : (
        <ul ref={listRef} className="column-view__cards">
          {cards.map((card, index) => (
            <li key={card.id} className={slotClassName(index)}>
              <CardItem cardId={card.id} columnId={column.id} />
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
        onSubmit={(title) => dispatch(addCard(column.id, title))}
      />
    </section>
  )
}
