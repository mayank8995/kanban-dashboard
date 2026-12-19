import React, { useEffect, useReducer, useState } from 'react'

type Card = { id: string; title: string }
type Column = { id: string; title: string; cardIds: string[] }
type State = {
  columnOrder: string[]
  columns: Record<string, Column>
  cards: Record<string, Card>
}

type Action =
  | { type: 'ADD_CARD'; columnId: string; title: string }
  | { type: 'DELETE_CARD'; columnId: string; cardId: string }
  | { type: 'MOVE_CARD'; cardId: string; from: string; to: string; index: number }

const initialState: State = {
  columnOrder: ['todo', 'doing', 'done'],
  columns: {
    todo: {
      id: 'todo',
      title: 'To Do',
      cardIds: ['c1'],
    },
    doing: { id: 'doing', title: 'In Progress', cardIds: ['c2'] },
    done: { id: 'done', title: 'Done', cardIds: [] },
  },
  cards: { c1: { id: 'c1', title: 'First task' }, c2: { id: 'c2', title: 'doing task' } },
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'ADD_CARD': {
      const id = crypto.randomUUID()
      const col = state.columns[action.columnId]!

      return {
        ...state,
        cards: {
          ...state.cards,
          [id]: { id, title: action.title },
        },
        columns: {
          ...state.columns,
          [col.id]: { ...col, cardIds: [...col.cardIds, id] },
        },
      }
    }

    case 'DELETE_CARD': {
      const col = state.columns[action.columnId]!
      const { [action.cardId]: _removed, ...restCards } = state.cards
      return {
        ...state,
        cards: restCards,
        columns: {
          ...state.columns,
          [col.id]: { ...col, cardIds: col.cardIds.filter((id) => id !== action.cardId) },
        },
      }
    }

    case 'MOVE_CARD': {
      const { cardId, from, to, index } = action
      const fromIds = state.columns[from]!.cardIds.filter((id) => id !== cardId)
      const toIds = from === to ? fromIds : [...state.columns[to]!.cardIds]
      toIds.splice(index, 0, cardId) // insert element at index without deleting;

      return {
        ...state,
        columns: {
          ...state.columns,
          [from]: { ...state.columns[from]!, cardIds: fromIds },
          [to]: { ...state.columns[to]!, cardIds: toIds },
        },
      }
    }

    default:
      return state
  }
}
const key = 'KANABN_BASIC'
const load = (): State => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as State) : initialState
  } catch {
    return initialState
  }
}

const SimpleKanbanOnFile = () => {
  const [state, dispatch] = useReducer(reducer, undefined, load)

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(state))
  }, [state])

  return (
    <div style={{ display: 'flex', gap: 16, padding: 16 }}>
      <h1>SimpleKanbanOnFile</h1>
      {state.columnOrder.map((colId) => (
        <ColumnView
          key={colId}
          column={state.columns[colId]!}
          cards={state.cards}
          dispatch={dispatch}
        />
      ))}
    </div>
  )
}

type ColumnProps = {
  column: Column
  cards: Record<string, Card>
  dispatch: React.Dispatch<Action>
}

function ColumnView({ column, cards, dispatch }: ColumnProps) {
  const [text, setText] = useState('')

  const handleAdd = (e: React.SubmitEvent) => {
    e.preventDefault()
    if (!text.trim()) {
      return
    }
    dispatch({ type: 'ADD_CARD', columnId: column.id, title: text.trim() })
    setText('')
  }

  const handleDrop = (e: React.DragEvent) => {
    const { cardId, from } = JSON.parse(e.dataTransfer.getData('text/plain'))
    dispatch({ type: 'MOVE_CARD', cardId, from, to: column.id, index: column.cardIds.length })
  }

  return (
    <div
      onDragOver={(e) => e.preventDefault()} // otherwise drop won't fire
      onDrop={handleDrop}
      style={{ width: 250, background: '#eee', padding: 8, borderRadius: 8 }}
    >
      <h3 style={{ color: 'black' }}>
        {column.title} ({column.cardIds.length})
      </h3>
      {column.cardIds.map((cardId) => (
        <div
          key={cardId}
          draggable
          onDragStart={(e) =>
            e.dataTransfer.setData('text/plain', JSON.stringify({ cardId, from: column.id }))
          }
          style={{
            background: 'grey',
            padding: 8,
            margin: '8px 0',
            borderRadius: 4,
            cursor: 'grab',
            display: 'flex',
            flexDirection: 'row',
            justifyContent: 'space-between',
          }}
        >
          {cards[cardId]?.title}
          <button onClick={() => dispatch({ type: 'DELETE_CARD', columnId: column.id, cardId })}>
            ✕
          </button>
        </div>
      ))}
      <form onSubmit={handleAdd}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="New Card" />
      </form>
    </div>
  )
}

export default SimpleKanbanOnFile
