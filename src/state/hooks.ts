import { useContext, useSyncExternalStore } from 'react'
import { KanbanDispatchContext, KanbanStateContext } from './kanbanContext'
import type { KanbanStateSource, KanbanStore } from './store'
import type { KanbanState } from '../types'

const useStateSource = (hookName: string): KanbanStateSource => {
  const source = useContext(KanbanStateContext)
  if (source === null) {
    throw new Error(`${hookName} must be used within a KanbanProvider`)
  }
  return source
}

const selectAll = (state: KanbanState): KanbanState => state

const useSelectorFrom = <T>(source: KanbanStateSource, selector: (state: KanbanState) => T): T => {
  const getSnapshot = () => selector(source.getState())
  return useSyncExternalStore(source.subscribe, getSnapshot, getSnapshot)
}

export function useKanbanSelector<T>(selector: (state: KanbanState) => T): T {
  return useSelectorFrom(useStateSource('useKanbanSelector'), selector)
}

export function useKanbanState(): KanbanState {
  return useSelectorFrom(useStateSource('useKanbanState'), selectAll)
}

export function useKanbanGetState(): () => KanbanState {
  return useStateSource('useKanbanGetState').getState
}

export function useKanbanDispatch(): KanbanStore['dispatch'] {
  const dispatch = useContext(KanbanDispatchContext)
  if (dispatch === null) {
    throw new Error('useKanbanDispatch must be used within a KanbanProvider')
  }
  return dispatch
}
