import {
  memo,
  useEffect,
  useId,
  useRef,
  useState,
  type DragEvent,
  type FocusEvent,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
} from 'react'
import { flushSync } from 'react-dom'
import { deleteCard, editCard, moveCard } from '../state/actions'
import { useKanbanDispatch, useKanbanGetState, useKanbanSelector } from '../state/hooks'
import type { BoardId, CardId, ColumnId } from '../types'
import { useAnnounce } from './announce'
import { endCardDrag, startCardDrag } from './dragData'
import {
  CARD_INSTRUCTIONS_ID,
  CARD_KEY_SHORTCUTS,
  cardMovedMessage,
  focusByData,
  focusFirst,
  getMoveDirection,
  type MoveDirection,
} from './keyboard'

type CardItemProps = {
  boardId: BoardId
  cardId: CardId
  columnId: ColumnId
}

const keepFocus = (event: MouseEvent<HTMLButtonElement>) => event.preventDefault()

export const CardItem = memo(function CardItem({ boardId, cardId, columnId }: CardItemProps) {
  const card = useKanbanSelector((state) => state.cards[cardId])
  const getState = useKanbanGetState()
  const dispatch = useKanbanDispatch()
  const announce = useAnnounce()
  const [isEditing, setIsEditing] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const editingRef = useRef(false)
  const bodyRef = useRef<HTMLDivElement>(null)
  const restoreFocus = useRef(false)
  const descriptionId = useId()

  useEffect(() => {
    if (isEditing || !restoreFocus.current) return
    restoreFocus.current = false
    bodyRef.current?.focus()
  }, [isEditing])

  if (!card) return null

  const startEditing = () => {
    editingRef.current = true
    setTitle(card.title)
    setDescription(card.description)
    setIsEditing(true)
  }

  const finishEditing = (save: boolean) => {
    if (!editingRef.current) return
    editingRef.current = false
    const nextTitle = title.trim()
    const nextDescription = description.trim()
    if (save && nextTitle) {
      dispatch(editCard(card.id, { title: nextTitle, description: nextDescription }))
    }
    restoreFocus.current = true
    setIsEditing(false)
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    finishEditing(true)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      finishEditing(false)
    } else if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
      event.preventDefault()
      finishEditing(true)
    }
  }

  const handleBlur = (event: FocusEvent<HTMLFormElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) finishEditing(true)
  }

  if (isEditing) {
    return (
      <form
        className="card-item card-item--editing"
        onSubmit={handleSubmit}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
      >
        <input
          className="card-item__input"
          aria-label="Card title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={120}
          autoFocus
        />
        <textarea
          className="card-item__textarea"
          aria-label="Card description"
          placeholder="Add a description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={3}
          maxLength={2000}
        />
        <div className="card-item__actions">
          <button
            type="submit"
            className="card-item__button"
            disabled={!title.trim()}
            onMouseDown={keepFocus}
          >
            Save
          </button>
          <button
            type="button"
            className="card-item__button"
            onMouseDown={keepFocus}
            onClick={() => finishEditing(false)}
          >
            Cancel
          </button>
        </div>
      </form>
    )
  }

  const moveWithKeyboard = (direction: MoveDirection) => {
    const state = getState()
    const board = state.boards[boardId]
    const column = state.columns[columnId]
    if (!board || !column) return
    const index = column.cardIds.indexOf(card.id)
    if (index === -1) return

    if (direction === 'up' || direction === 'down') {
      const target = direction === 'up' ? index - 1 : index + 1
      if (target < 0 || target >= column.cardIds.length) {
        const edge = direction === 'up' ? 'top' : 'bottom'
        announce(`Card "${card.title}" is already at the ${edge} of ${column.title}.`)
        return
      }
      flushSync(() => dispatch(moveCard(card.id, column.id, column.id, target)))
      focusByData('data-card-body', card.id)
      announce(cardMovedMessage(card.title, column.title, target + 1, column.cardIds.length, false))
      return
    }

    const columnIndex = board.columnIds.indexOf(column.id)
    const targetColumnId = board.columnIds[direction === 'left' ? columnIndex - 1 : columnIndex + 1]
    const targetColumn = targetColumnId === undefined ? undefined : state.columns[targetColumnId]
    if (!targetColumn) {
      const edge = direction === 'left' ? 'first' : 'last'
      announce(`Card "${card.title}" is already in the ${edge} column.`)
      return
    }
    const toIndex = Math.min(index, targetColumn.cardIds.length)
    flushSync(() => dispatch(moveCard(card.id, column.id, targetColumn.id, toIndex)))
    focusByData('data-card-body', card.id)
    announce(
      cardMovedMessage(
        card.title,
        targetColumn.title,
        toIndex + 1,
        targetColumn.cardIds.length + 1,
        true,
      ),
    )
  }

  const handleBodyKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const direction = getMoveDirection(event)
    if (direction) {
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
    const column = getState().columns[columnId]
    const index = column ? column.cardIds.indexOf(card.id) : -1
    const nextCardId = column?.cardIds[index + 1] ?? column?.cardIds[index - 1]
    flushSync(() => dispatch(deleteCard(columnId, card.id)))
    focusFirst(['data-card-body', nextCardId], ['data-column-handle', columnId])
    announce(`Deleted card "${card.title}"${column ? ` from ${column.title}` : ''}.`)
  }

  const handleDragStart = (event: DragEvent<HTMLElement>) => {
    startCardDrag(event.dataTransfer, { cardId: card.id, fromColumnId: columnId })
    setIsDragging(true)
  }

  const handleDragEnd = () => {
    endCardDrag()
    setIsDragging(false)
  }

  const describedBy = card.description
    ? `${descriptionId} ${CARD_INSTRUCTIONS_ID}`
    : CARD_INSTRUCTIONS_ID

  return (
    <article
      className={`card-item${isDragging ? ' card-item--dragging' : ''}`}
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div
        ref={bodyRef}
        role="button"
        tabIndex={0}
        className="card-item__body"
        onClick={startEditing}
        onKeyDown={handleBodyKeyDown}
        aria-label={`Edit card ${card.title}`}
        aria-describedby={describedBy}
        aria-keyshortcuts={CARD_KEY_SHORTCUTS}
        data-card-body={card.id}
      >
        <span className="card-item__title">{card.title}</span>
        {card.description && (
          <span id={descriptionId} className="card-item__description">
            {card.description}
          </span>
        )}
      </div>
      <button
        type="button"
        className="card-item__delete"
        onClick={handleDelete}
        aria-label={`Delete card ${card.title}`}
        title="Delete card"
      >
        ×
      </button>
    </article>
  )
})
