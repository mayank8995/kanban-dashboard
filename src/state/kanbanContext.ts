import { createContext } from 'react'
import type { KanbanStateSource, KanbanStore } from './store'

export const KanbanStateContext = createContext<KanbanStateSource | null>(null)
KanbanStateContext.displayName = 'KanbanStateContext'

export const KanbanDispatchContext = createContext<KanbanStore['dispatch'] | null>(null)
KanbanDispatchContext.displayName = 'KanbanDispatchContext'
