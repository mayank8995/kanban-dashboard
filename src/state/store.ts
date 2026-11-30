import type { KanbanAction } from './actions'
import { kanbanReducer } from './kanbanReducer'
import type { KanbanState } from '../types'

export type KanbanStateSource = {
  getState: () => KanbanState
  subscribe: (listener: () => void) => () => void
}

export type KanbanStore = KanbanStateSource & {
  dispatch: (action: KanbanAction) => void
}

export const createKanbanStore = (initialState: KanbanState): KanbanStore => {
  let state = initialState
  const listeners = new Set<() => void>()

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    dispatch: (action) => {
      const next = kanbanReducer(state, action)
      if (next === state) return
      state = next
      listeners.forEach((listener) => listener())
    },
  }
}
