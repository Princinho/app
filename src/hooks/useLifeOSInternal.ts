import { useState, useEffect, useCallback, useRef } from 'react'
import type { LifeOSState, Quest, ChatMessage, Expense } from '../data/types'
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
    if (raw) {
      const parsed = JSON.parse(raw)
      return { ...parsed, expenses: parsed.expenses ?? [] }
    }
  } catch {}
  return {
    pillars: INITIAL_PILLARS,
    chatHistory: [],
    lastUpdated: new Date().toISOString(),
    totalXpEarned: 0,
    expenses: [],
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
  const [syncOk, setSyncOk] = useState(false)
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
      if (!supabase) return
      setSyncing(true)
      const { error } = await supabase.from('lifeos_state').upsert({
        sync_code: syncCode,
        state,
        updated_at: new Date().toISOString(),
      })
      setSyncing(false)
      if (error) { setSyncError('Sync failed — check Supabase table exists + RLS policy'); setSyncOk(false) }
      else { setSyncError(null); setSyncOk(true) }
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
        const remote = data.state as LifeOSState
        setState({ ...remote, expenses: remote.expenses ?? [] })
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
      const remote = data.state as LifeOSState
      setState({ ...remote, expenses: remote.expenses ?? [] })
      setSyncCode(upper)
      setSyncError(null)
      setSyncOk(true)
    } else {
      const msg = error?.message?.includes('relation')
        ? 'Table not found — run the SQL setup in Supabase first.'
        : 'Code not found. Make sure the other device has opened the app at least once.'
      setSyncError(msg)
      setSyncOk(false)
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

  const deleteExpense = useCallback((id: string) => {
    setState(prev => ({ ...prev, expenses: (prev.expenses ?? []).filter(e => e.id !== id) }))
  }, [])

  const updateExpenseCategory = useCallback((id: string, category: Expense['category']) => {
    setState(prev => ({ ...prev, expenses: (prev.expenses ?? []).map(e => e.id === id ? { ...e, category } : e) }))
  }, [])

  const addChatMessage = useCallback((msg: Omit<ChatMessage, 'timestamp'>) => {
    setState(prev => ({
      ...prev,
      chatHistory: [...prev.chatHistory, { ...msg, timestamp: Date.now() }],
    }))
  }, [])

  const setGroqKey = useCallback((key: string) => {
    setState(prev => ({ ...prev, groqKey: key }))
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
        } else if (change.type === 'add_expense' && change.expense) {
          const newExpense: Expense = {
            ...change.expense,
            id: `e_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            addedAt: Date.now(),
          }
          next = { ...next, expenses: [...(next.expenses ?? []), newExpense] }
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
    syncOk,
    syncError,
    connectSyncCode,
    updateQuestStatus,
    addQuest,
    deleteExpense,
    updateExpenseCategory,
    addChatMessage,
    setGroqKey,
    applyAdvisorChanges,
  }
}

export interface AdvisorChange {
  type: 'update_quest' | 'add_quest' | 'add_expense'
  questId?: string
  patch?: Partial<Quest>
  pillarId?: string
  quest?: Omit<Quest, 'id' | 'pillarId'>
  expense?: Omit<Expense, 'id' | 'addedAt'> & { uncertain?: boolean }
}
