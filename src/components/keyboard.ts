export type MoveDirection = 'up' | 'down' | 'left' | 'right'

export const CARD_INSTRUCTIONS_ID = 'kanban-card-instructions'
export const COLUMN_INSTRUCTIONS_ID = 'kanban-column-instructions'

export const CARD_KEY_SHORTCUTS = 'Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight'
export const COLUMN_KEY_SHORTCUTS = 'Alt+ArrowLeft Alt+ArrowRight'

const DIRECTIONS: Partial<Record<string, MoveDirection>> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
}

type ModifierKeyEvent = {
  key: string
  altKey: boolean
  ctrlKey: boolean
  metaKey: boolean
  shiftKey: boolean
}

export const getMoveDirection = (event: ModifierKeyEvent): MoveDirection | null => {
  if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return null
  return DIRECTIONS[event.key] ?? null
}

export const focusByData = (attribute: string, id: string): void => {
  focusFirst([attribute, id])
}

export const cardMovedMessage = (
  cardTitle: string,
  columnTitle: string,
  position: number,
  total: number,
  changedColumn: boolean,
): string =>
  changedColumn
    ? `Moved card "${cardTitle}" to ${columnTitle}, position ${position} of ${total}.`
    : `Moved card "${cardTitle}" to position ${position} of ${total} in ${columnTitle}.`

export const columnMovedMessage = (columnTitle: string, position: number, total: number): string =>
  `Moved column "${columnTitle}" to position ${position} of ${total}.`

export const BOARD_COLUMNS_ATTRIBUTE = 'data-board-columns'

export const focusFirst = (...targets: readonly [attribute: string, id: string | undefined][]) => {
  for (const [attribute, id] of targets) {
    if (id === undefined) continue
    const element = Array.from(document.querySelectorAll<HTMLElement>(`[${attribute}]`)).find(
      (candidate) => candidate.getAttribute(attribute) === id,
    )
    if (element) {
      element.focus()
      return
    }
  }
}
