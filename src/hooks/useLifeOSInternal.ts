import { useState, useEffect, useCallback } from 'react'
import type { LifeOSState, Quest, ChatMessage } from '../data/types'
import { INITIAL_PILLARS } from '../data/initialState'

const STORAGE_KEY = 'lifeos_state_v1'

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

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  const totalXP = state.pillars
    .flatMap(p => p.quests)
    .filter(q => q.status === 'done')
    .reduce((sum, q) => sum + q.xp, 0)

  const level = Math.floor(totalXP / 500) + 1
  const xpInLevel = totalXP % 500
  const xpPct = (xpInLevel / 500) * 100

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
        p.id === pillarId ? { ...p, quests: [...p.quests, { ...quest, id: `q_${Date.now()}`, pillarId }] } : p
      ),
    }))
  }, [])

  const addChatMessage = useCallback((msg: Omit<ChatMessage, 'timestamp'>) => {
    setState(prev => ({
      ...prev,
      chatHistory: [...prev.chatHistory, { ...msg, timestamp: Date.now() }],
    }))
  }, [])

  const urgentQuests = state.pillars
    .flatMap(p => p.quests)
    .filter(q => (q.priority === 'urgent' || q.priority === 'high') && q.status !== 'done')
    .sort((a, b) => ({ urgent: 0, high: 1, med: 2, low: 3 }[a.priority] - { urgent: 0, high: 1, med: 2, low: 3 }[b.priority]))

  return { state, totalXP, level, xpPct, urgentQuests, updateQuestStatus, addQuest, addChatMessage }
}
