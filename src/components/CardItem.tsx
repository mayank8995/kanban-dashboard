import {
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type FocusEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react'
import { deleteCard, editCard } from '../state/actions'
import { useKanbanDispatch, useKanbanState } from '../state/hooks'
import type { CardId, ColumnId } from '../types'
import { endCardDrag, startCardDrag } from './dragData'
import './CardItem.css'

type CardItemProps = {
  cardId: CardId
  columnId: ColumnId
}

export function CardItem({ cardId, columnId }: CardItemProps) {
  const state = useKanbanState()
  const dispatch = useKanbanDispatch()
  const [isEditing, setIsEditing] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const editingRef = useRef(false)
  const bodyRef = useRef<HTMLDivElement>(null)
  const restoreFocus = useRef(false)

  useEffect(() => {
    if (isEditing || !restoreFocus.current) return
    restoreFocus.current = false
    bodyRef.current?.focus()
  }, [isEditing])

  const card = state.cards[cardId]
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
          <button type="submit" className="card-item__button" disabled={!title.trim()}>
            Save
          </button>
          <button type="button" className="card-item__button" onClick={() => finishEditing(false)}>
            Cancel
          </button>
        </div>
      </form>
    )
  }

  const handleBodyKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      startEditing()
    }
  }

  const handleDragStart = (event: DragEvent<HTMLElement>) => {
    startCardDrag(event.dataTransfer, { cardId: card.id, fromColumnId: columnId })
    setIsDragging(true)
  }

  const handleDragEnd = () => {
    endCardDrag()
    setIsDragging(false)
  }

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
      >
        <span className="card-item__title">{card.title}</span>
        {card.description && <span className="card-item__description">{card.description}</span>}
      </div>
      <button
        type="button"
        className="card-item__delete"
        onClick={() => dispatch(deleteCard(columnId, card.id))}
        aria-label={`Delete card ${card.title}`}
        title="Delete card"
      >
        ×
      </button>
    </article>
  )
}
