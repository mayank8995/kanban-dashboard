import type { BoardId, CardId, ColumnId } from '../types'

export const CARD_DRAG_TYPE = 'application/x-kanban-card'
export const COLUMN_DRAG_TYPE = 'application/x-kanban-column'

export type CardDragData = {
  cardId: CardId
  fromColumnId: ColumnId
}

export type ColumnDragData = {
  columnId: ColumnId
  boardId: BoardId
}

let activeCardDrag: CardDragData | null = null
let activeColumnDrag: ColumnDragData | null = null

const hasStringFields = <T>(value: unknown, keys: readonly (keyof T & string)[]): value is T =>
  typeof value === 'object' &&
  value !== null &&
  keys.every((key) => typeof (value as Record<string, unknown>)[key] === 'string')

const hasType = (dataTransfer: DataTransfer | null, type: string): boolean =>
  dataTransfer !== null && Array.from(dataTransfer.types).includes(type)

const readPayload = <T>(
  dataTransfer: DataTransfer | null,
  type: string,
  keys: readonly (keyof T & string)[],
): T | null => {
  const raw = dataTransfer?.getData(type)
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    return hasStringFields<T>(parsed, keys) ? parsed : null
  } catch {
    return null
  }
}

export const startCardDrag = (dataTransfer: DataTransfer, data: CardDragData): void => {
  dataTransfer.effectAllowed = 'move'
  dataTransfer.setData(CARD_DRAG_TYPE, JSON.stringify(data))
  activeCardDrag = data
  activeColumnDrag = null
}

export const endCardDrag = (): void => {
  activeCardDrag = null
}

export const getActiveCardDrag = (): CardDragData | null => activeCardDrag

export const isCardDrag = (dataTransfer: DataTransfer | null): boolean =>
  hasType(dataTransfer, CARD_DRAG_TYPE)

export const readCardDragData = (dataTransfer: DataTransfer | null): CardDragData | null =>
  readPayload<CardDragData>(dataTransfer, CARD_DRAG_TYPE, ['cardId', 'fromColumnId']) ??
  activeCardDrag

export const startColumnDrag = (dataTransfer: DataTransfer, data: ColumnDragData): void => {
  dataTransfer.effectAllowed = 'move'
  dataTransfer.setData(COLUMN_DRAG_TYPE, JSON.stringify(data))
  activeColumnDrag = data
  activeCardDrag = null
}

export const endColumnDrag = (): void => {
  activeColumnDrag = null
}

export const getActiveColumnDrag = (): ColumnDragData | null => activeColumnDrag

export const isColumnDrag = (dataTransfer: DataTransfer | null): boolean =>
  hasType(dataTransfer, COLUMN_DRAG_TYPE)

export const readColumnDragData = (dataTransfer: DataTransfer | null): ColumnDragData | null =>
  readPayload<ColumnDragData>(dataTransfer, COLUMN_DRAG_TYPE, ['columnId', 'boardId']) ??
  activeColumnDrag

export type DropTarget = {
  gap: number
  fromIndex: number
}

export const getDropGap = (
  items: readonly Element[],
  position: number,
  axis: 'x' | 'y',
): number => {
  const index = items.findIndex((item) => {
    const rect = item.getBoundingClientRect()
    return axis === 'y'
      ? position < rect.top + rect.height / 2
      : position < rect.left + rect.width / 2
  })
  return index === -1 ? items.length : index
}

export const isNoOpGap = ({ gap, fromIndex }: DropTarget): boolean =>
  fromIndex !== -1 && (gap === fromIndex || gap === fromIndex + 1)

export const toMoveIndex = ({ gap, fromIndex }: DropTarget): number =>
  fromIndex !== -1 && gap > fromIndex ? gap - 1 : gap

export const sameDropTarget = (a: DropTarget | null, b: DropTarget): boolean =>
  a !== null && a.gap === b.gap && a.fromIndex === b.fromIndex

export const isLeavingTarget = (event: {
  currentTarget: Element
  relatedTarget: EventTarget | null
}): boolean =>
  !(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))
