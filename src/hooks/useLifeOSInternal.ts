import { useState, useEffect, useCallback, useRef } from 'react'
import type { LifeOSState, Quest, ChatMessage } from '../data/types'
import { INITIAL_PILLARS } from '../data/initialState'
import { supabase } from '../lib/supabase'

const STORAGE_KEY = 'lifeos_state_v1'
const SYNC_CODE_KEY = 'lifeos_sync_code'

function generateSyncCode(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase()
}

function loadState(): LifeOSState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {}
  return {
    pillars: INITIAL_PILLARS,
    chatHistory: [],
    lastUpdated: new Date().toISOString(),
    totalXpEarned: 0,
  }
}

export type LifeOSStore = ReturnType<typeof useLifeOSInternal>

export function useLifeOSInternal() {
  const [state, setState] = useState<LifeOSState>(loadState)
  const [syncCode, setSyncCode] = useState<string>(
    () => localStorage.getItem(SYNC_CODE_KEY) ?? generateSyncCode()
  )
  const [syncing, setSyncing] = useState(false)
  const [syncError, setSyncError] = useState<string | null>(null)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Persist sync code
  useEffect(() => {
    localStorage.setItem(SYNC_CODE_KEY, syncCode)
  }, [syncCode])

  // Save to localStorage on every state change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  // Debounced save to Supabase
  useEffect(() => {
    if (!supabase) return
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(async () => {
      setSyncing(true)
      const { error } = await supabase.from('lifeos_state').upsert({
        sync_code: syncCode,
        state,
        updated_at: new Date().toISOString(),
      })
      setSyncing(false)
      if (error) setSyncError('Sync failed')
      else setSyncError(null)
    }, 1500)
  }, [state, syncCode])

  // Load from Supabase on mount
  useEffect(() => {
    if (!supabase) return
    ;(async () => {
      setSyncing(true)
      const { data, error } = await supabase
        .from('lifeos_state')
        .select('state')
        .eq('sync_code', syncCode)
        .single()
      setSyncing(false)
      if (!error && data?.state) {
        setState(data.state as LifeOSState)
      }
    })()
  }, [syncCode])

  const connectSyncCode = useCallback(async (code: string) => {
    if (!supabase) return
    const upper = code.trim().toUpperCase()
    setSyncing(true)
    const { data, error } = await supabase
      .from('lifeos_state')
      .select('state')
      .eq('sync_code', upper)
      .single()
    setSyncing(false)
    if (!error && data?.state) {
      setState(data.state as LifeOSState)
      setSyncCode(upper)
      setSyncError(null)
    } else {
      setSyncError('Code not found. Check it and try again.')
    }
  }, [])

  // ---- Derived values ----
  const totalXP = state.pillars
    .flatMap(p => p.quests)
    .filter(q => q.status === 'done')
    .reduce((sum, q) => sum + q.xp, 0)

  const level = Math.floor(totalXP / 500) + 1
  const xpPct = (totalXP % 500) / 500 * 100

  const urgentQuests = state.pillars
    .flatMap(p => p.quests)
    .filter(q => (q.priority === 'urgent' || q.priority === 'high') && q.status !== 'done')
    .sort((a, b) => ({ urgent: 0, high: 1, med: 2, low: 3 }[a.priority] - { urgent: 0, high: 1, med: 2, low: 3 }[b.priority]))

  // ---- Mutations ----
  const updateQuestStatus = useCallback((questId: string, status: Quest['status']) => {
    setState(prev => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      pillars: prev.pillars.map(p => ({
        ...p,
        quests: p.quests.map(q => q.id === questId ? { ...q, status } : q),
      })),
    }))
  }, [])

  const addQuest = useCallback((pillarId: string, quest: Omit<Quest, 'id' | 'pillarId'>) => {
    setState(prev => ({
      ...prev,
      lastUpdated: new Date().toISOString(),
      pillars: prev.pillars.map(p =>
        p.id === pillarId
          ? { ...p, quests: [...p.quests, { ...quest, id: `q_${Date.now()}`, pillarId }] }
          : p
      ),
    }))
  }, [])

  const addChatMessage = useCallback((msg: Omit<ChatMessage, 'timestamp'>) => {
    setState(prev => ({
      ...prev,
      chatHistory: [...prev.chatHistory, { ...msg, timestamp: Date.now() }],
    }))
  }, [])

  // Apply a batch of advisor-proposed changes
  const applyAdvisorChanges = useCallback((changes: AdvisorChange[]) => {
    setState(prev => {
      let next = { ...prev, lastUpdated: new Date().toISOString() }
      for (const change of changes) {
        if (change.type === 'update_quest') {
          next = {
            ...next,
            pillars: next.pillars.map(p => ({
              ...p,
              quests: p.quests.map(q =>
                q.id === change.questId ? { ...q, ...change.patch } : q
              ),
            })),
          }
        } else if (change.type === 'add_quest' && change.pillarId && change.quest) {
          next = {
            ...next,
            pillars: next.pillars.map(p =>
              p.id === change.pillarId
                ? { ...p, quests: [...p.quests, { ...change.quest!, id: `q_${Date.now()}`, pillarId: change.pillarId! }] }
                : p
            ),
          }
        }
      }
      return next
    })
  }, [])

  return {
    state,
    totalXP,
    level,
    xpPct,
    urgentQuests,
    syncCode,
    syncing,
    syncError,
    connectSyncCode,
    updateQuestStatus,
    addQuest,
    addChatMessage,
    applyAdvisorChanges,
  }
}

export interface AdvisorChange {
  type: 'update_quest' | 'add_quest'
  questId?: string
  patch?: Partial<Quest>
  pillarId?: string
  quest?: Omit<Quest, 'id' | 'pillarId'>
}
