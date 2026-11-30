import { createContext, useContext } from 'react'

export type Announce = (message: string) => void

export const AnnounceContext = createContext<Announce>(() => {})
AnnounceContext.displayName = 'AnnounceContext'

export const useAnnounce = (): Announce => useContext(AnnounceContext)
