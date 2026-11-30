import { useEffect, useState, type ReactNode } from 'react'
import { KanbanDispatchContext, KanbanStateContext } from './kanbanContext'
import { loadState, saveState } from './storage'
import { createKanbanStore } from './store'

type KanbanProviderProps = {
  children: ReactNode
}

export function KanbanProvider({ children }: KanbanProviderProps) {
  const [store] = useState(() => createKanbanStore(loadState()))

  useEffect(() => {
    saveState(store.getState())
    return store.subscribe(() => saveState(store.getState()))
  }, [store])

  return (
    <KanbanStateContext value={store}>
      <KanbanDispatchContext value={store.dispatch}>{children}</KanbanDispatchContext>
    </KanbanStateContext>
  )
}
