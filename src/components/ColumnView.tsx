import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { addCard, deleteColumn, renameColumn } from '../state/actions'
import { useKanbanDispatch, useKanbanState } from '../state/hooks'
import type { BoardId, ColumnId } from '../types'
import { AddItemForm } from './AddItemForm'
import './ColumnView.css'

type ColumnViewProps = {
  boardId: BoardId
  columnId: ColumnId
}

export function ColumnView({ boardId, columnId }: ColumnViewProps) {
  const state = useKanbanState()
  const dispatch = useKanbanDispatch()
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const editingRef = useRef(false)
  const titleButtonRef = useRef<HTMLButtonElement>(null)
  const restoreFocus = useRef(false)

  useEffect(() => {
    if (isEditing || !restoreFocus.current) return
    restoreFocus.current = false
    titleButtonRef.current?.focus()
  }, [isEditing])

  const column = state.columns[columnId]
  if (!column) return null

  const cards = column.cardIds.map((cardId) => state.cards[cardId]).filter(Boolean)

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
    <section className="column-view" aria-label={column.title}>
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
        <span className="column-view__count" aria-label={`${cards.length} cards`}>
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
        <p className="column-view__empty">No cards</p>
      ) : (
        <ul className="column-view__cards">
          {cards.map((card) => (
            <li key={card.id} className="column-view__card">
              <p className="column-view__card-title">{card.title}</p>
              {card.description && (
                <p className="column-view__card-description">{card.description}</p>
              )}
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
