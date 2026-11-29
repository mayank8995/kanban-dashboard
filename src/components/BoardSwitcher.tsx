import { useId, useState, type FormEvent, type KeyboardEvent } from 'react'
import { addBoard, deleteBoard, renameBoard, setActiveBoard } from '../state/actions'
import { useKanbanDispatch, useKanbanState } from '../state/hooks'
import './BoardSwitcher.css'

type Mode = 'idle' | 'create' | 'rename'

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

export function BoardSwitcher() {
  const state = useKanbanState()
  const dispatch = useKanbanDispatch()
  const [mode, setMode] = useState<Mode>('idle')
  const [draft, setDraft] = useState('')
  const selectId = useId()
  const inputId = useId()

  const boards = Object.values(state.boards)
  const activeBoard = state.activeBoardId ? state.boards[state.activeBoardId] : undefined
  const trimmed = draft.trim()

  const startCreate = () => {
    setDraft('')
    setMode('create')
  }

  const startRename = () => {
    if (!activeBoard) return
    setDraft(activeBoard.name)
    setMode('rename')
  }

  const cancel = () => {
    setDraft('')
    setMode('idle')
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!trimmed) return
    if (mode === 'create') {
      const action = addBoard(trimmed)
      dispatch(action)
      dispatch(setActiveBoard(action.payload.boardId))
    } else if (mode === 'rename' && activeBoard) {
      dispatch(renameBoard(activeBoard.id, trimmed))
    }
    cancel()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') cancel()
  }

  const handleDelete = () => {
    if (!activeBoard) return
    const cardCount = activeBoard.columnIds.reduce(
      (total, columnId) => total + (state.columns[columnId]?.cardIds.length ?? 0),
      0,
    )
    const message =
      `Delete "${activeBoard.name}" with ${plural(activeBoard.columnIds.length, 'column')} ` +
      `and ${plural(cardCount, 'card')}? This cannot be undone.`
    if (window.confirm(message)) {
      dispatch(deleteBoard(activeBoard.id))
    }
  }

  if (mode !== 'idle') {
    return (
      <form className="board-switcher" onSubmit={handleSubmit}>
        <label htmlFor={inputId} className="board-switcher__label">
          {mode === 'create' ? 'New board name' : 'Rename board'}
        </label>
        <input
          id={inputId}
          className="board-switcher__input"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={80}
          autoFocus
        />
        <button type="submit" className="board-switcher__button" disabled={!trimmed}>
          {mode === 'create' ? 'Create' : 'Save'}
        </button>
        <button type="button" className="board-switcher__button" onClick={cancel}>
          Cancel
        </button>
      </form>
    )
  }

  return (
    <div className="board-switcher">
      <label htmlFor={selectId} className="board-switcher__label">
        Board
      </label>
      <select
        id={selectId}
        className="board-switcher__select"
        value={activeBoard?.id ?? ''}
        onChange={(event) => dispatch(setActiveBoard(event.target.value))}
        disabled={boards.length === 0}
      >
        {boards.length === 0 && <option value="">No boards yet</option>}
        {boards.map((board) => (
          <option key={board.id} value={board.id}>
            {board.name}
          </option>
        ))}
      </select>
      <button type="button" className="board-switcher__button" onClick={startCreate}>
        New board
      </button>
      <button
        type="button"
        className="board-switcher__button"
        onClick={startRename}
        disabled={!activeBoard}
      >
        Rename
      </button>
      <button
        type="button"
        className="board-switcher__button board-switcher__button--danger"
        onClick={handleDelete}
        disabled={!activeBoard}
      >
        Delete
      </button>
    </div>
  )
}
