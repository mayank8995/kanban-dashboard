import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { flushSync } from 'react-dom'
import { addBoard, deleteBoard, renameBoard, setActiveBoard } from '../state/actions'
import { useKanbanDispatch, useKanbanGetState, useKanbanSelector } from '../state/hooks'
import { useAnnounce } from './announce'

type Mode = 'idle' | 'create' | 'rename'
type FocusTarget = 'select' | 'create' | 'rename'

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

export function BoardSwitcher() {
  const boards = useKanbanSelector((state) => state.boards)
  const activeBoardId = useKanbanSelector((state) => state.activeBoardId)
  const getState = useKanbanGetState()
  const dispatch = useKanbanDispatch()
  const announce = useAnnounce()
  const [mode, setMode] = useState<Mode>('idle')
  const [draft, setDraft] = useState('')
  const selectId = useId()
  const inputId = useId()
  const selectRef = useRef<HTMLSelectElement>(null)
  const createRef = useRef<HTMLButtonElement>(null)
  const renameRef = useRef<HTMLButtonElement>(null)
  const pendingFocus = useRef<FocusTarget | null>(null)

  const boardList = Object.values(boards)
  const activeBoard = activeBoardId === null ? undefined : boards[activeBoardId]
  const trimmed = draft.trim()

  const focusControl = (target: FocusTarget) => {
    const element = { select: selectRef, create: createRef, rename: renameRef }[target].current
    if (element && !element.disabled) {
      element.focus()
    } else {
      createRef.current?.focus()
    }
  }

  useEffect(() => {
    if (mode !== 'idle' || pendingFocus.current === null) return
    const target = pendingFocus.current
    pendingFocus.current = null
    focusControl(target)
  })

  const close = (returnFocusTo: FocusTarget) => {
    pendingFocus.current = returnFocusTo
    setDraft('')
    setMode('idle')
  }

  const startCreate = () => {
    setDraft('')
    setMode('create')
  }

  const startRename = () => {
    if (!activeBoard) return
    setDraft(activeBoard.name)
    setMode('rename')
  }

  const cancel = () => close(mode === 'rename' ? 'rename' : 'create')

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!trimmed) return
    if (mode === 'create') {
      const action = addBoard(trimmed)
      dispatch(action)
      dispatch(setActiveBoard(action.payload.boardId))
      announce(`Created board "${trimmed}".`)
      close('select')
    } else if (mode === 'rename' && activeBoard) {
      dispatch(renameBoard(activeBoard.id, trimmed))
      announce(`Renamed board to "${trimmed}".`)
      close('rename')
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      cancel()
    }
  }

  const handleDelete = () => {
    if (!activeBoard) return
    const { columns } = getState()
    const cardCount = activeBoard.columnIds.reduce(
      (total, columnId) => total + (columns[columnId]?.cardIds.length ?? 0),
      0,
    )
    const message =
      `Delete "${activeBoard.name}" with ${plural(activeBoard.columnIds.length, 'column')} ` +
      `and ${plural(cardCount, 'card')}? This cannot be undone.`
    if (!window.confirm(message)) return
    flushSync(() => dispatch(deleteBoard(activeBoard.id)))
    focusControl('select')
    announce(`Deleted board "${activeBoard.name}".`)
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
        ref={selectRef}
        id={selectId}
        className="board-switcher__select"
        value={activeBoard?.id ?? ''}
        onChange={(event) => dispatch(setActiveBoard(event.target.value))}
        disabled={boardList.length === 0}
      >
        {boardList.length === 0 && <option value="">No boards yet</option>}
        {boardList.map((board) => (
          <option key={board.id} value={board.id}>
            {board.name}
          </option>
        ))}
      </select>
      <button
        ref={createRef}
        type="button"
        className="board-switcher__button"
        onClick={startCreate}
      >
        New board
      </button>
      <button
        ref={renameRef}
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
