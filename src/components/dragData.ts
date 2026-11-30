import type { CardId, ColumnId } from '../types'

export const CARD_DRAG_TYPE = 'application/x-kanban-card'

export type CardDragData = {
  cardId: CardId
  fromColumnId: ColumnId
}

let activeDrag: CardDragData | null = null

const isCardDragData = (value: unknown): value is CardDragData =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as Record<string, unknown>).cardId === 'string' &&
  typeof (value as Record<string, unknown>).fromColumnId === 'string'

export const startCardDrag = (dataTransfer: DataTransfer, data: CardDragData): void => {
  dataTransfer.effectAllowed = 'move'
  dataTransfer.setData(CARD_DRAG_TYPE, JSON.stringify(data))
  activeDrag = data
}

export const endCardDrag = (): void => {
  activeDrag = null
}

export const getActiveCardDrag = (): CardDragData | null => activeDrag

export const isCardDrag = (dataTransfer: DataTransfer | null): boolean =>
  dataTransfer !== null && Array.from(dataTransfer.types).includes(CARD_DRAG_TYPE)

export const readCardDragData = (dataTransfer: DataTransfer | null): CardDragData | null => {
  const raw = dataTransfer?.getData(CARD_DRAG_TYPE)
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw)
      if (isCardDragData(parsed)) return parsed
    } catch {
      return activeDrag
    }
  }
  return activeDrag
}
