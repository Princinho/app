export type Priority = 'urgent' | 'high' | 'med' | 'low'
export type QuestStatus = 'not-started' | 'in-progress' | 'blocked' | 'done'

export interface Quest {
  id: string
  name: string
  meta: string
  xp: number
  priority: Priority
  status: QuestStatus
  pillarId: string
  dueDate?: string
  notes?: string
}

export interface Pillar {
  id: string
  icon: string
  name: string
  color: string
  quests: Quest[]
}

export interface ChatMessage {
  role: 'user' | 'advisor'
  content: string
  timestamp: number
}

export interface LifeOSState {
  pillars: Pillar[]
  chatHistory: ChatMessage[]
  lastUpdated: string
  totalXpEarned: number
}
