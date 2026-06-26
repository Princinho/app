import { createContext, useContext } from 'react'
import type { LifeOSStore } from './useLifeOSInternal'

export const LifeOSContext = createContext<LifeOSStore | null>(null)

export function useLifeOS(): LifeOSStore {
  const ctx = useContext(LifeOSContext)
  if (!ctx) throw new Error('useLifeOS must be used inside LifeOSContext.Provider')
  return ctx
}
