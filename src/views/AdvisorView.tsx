import { useState, useRef, useEffect } from 'react'
import { useLifeOS } from '../hooks/LifeOSContext'
import type { AdvisorChange } from '../hooks/useLifeOSInternal'
import type { Priority, QuestStatus } from '../data/types'
import styles from './AdvisorView.module.css'

const QUICK_UPDATES = [
  'Got the Cognitive Factory attestation ✅',
  'Arias Consulting replied to my email',
  'Defitech gave me feedback on my records',
  'I have a new goal to add',
  'Something is blocking me',
  "Give me today's top 3 priorities",
  'I want to reprioritize something',
  'I crushed a goal today',
]

const SYSTEM_PROMPT = `You are the Life OS Advisor — a sharp, honest, and direct personal advisor for a Togolese entrepreneur.

Context:
- Starting Digi Job on July 1, 2026 (career priority #1)
- AdjaMark e-commerce brand: ~1.5M CFA/month, seeking 1M CFA investment
- Projects: Nickel Cleaning (active), Tepenye (housing), Oranch (agriculture)
- Finishing bachelor's degree — Defitech eval pending
- Health: workout, 10k steps, meditation, tennis, swimming
- Family: mum (widow), brother (needs job), small boy (father figure)
- Financial goal: millionaire in XOF then dollars
- Needs: headphones, computer+monitor, motorbike (Dec 2026)

Quest IDs for reference:
Career: c1=CF attestation, c2=Arias attestation, c3=Digi Job 90 days, c4=solve pain point
Ventures: v1=AdjaMark investment, v2=AdjaMark tracking fix, v3=AdjaMark stock, v4=Nickel clients, v5=Tepenye model, v6=phone review, v7=Oranch experiment
Learning: l1=Defitech enroll, l2=find school, l3=daily read, l4=skill-up, l5=master's
Health: h1=workout, h2=steps, h3=meditation, h4=swim, h5=tennis
Wealth: w1=headphones, w2=computer, w3=motorbike savings, w4=expense tracking, w5=1M XOF
People: p1=mum call, p2=brother job, p3=small boy, p4=networking, p5=Raouf

Your style:
- Direct and honest. Push back when they're wrong.
- Keep replies SHORT — phone app.
- Ask ONE follow-up question when relevant.
- Never be a yes-man.

IMPORTANT: When the user reports completing something or requests a goal change, end your reply with a JSON block like this:
<changes>
[{"type":"update_quest","questId":"c1","patch":{"status":"done"}},{"type":"update_quest","questId":"c2","patch":{"status":"in-progress"}}]
</changes>
Only include <changes> when there are actual goal updates to make. For new goals use: {"type":"add_quest","pillarId":"career","quest":{"name":"...","meta":"...","xp":50,"priority":"high","status":"not-started"}}
Valid statuses: not-started, in-progress, blocked, done. Valid priorities: urgent, high, med, low.`

interface PendingChanges {
  changes: AdvisorChange[]
  summary: string
}

function parseChanges(text: string): { clean: string; changes: AdvisorChange[] } {
  const match = text.match(/<changes>([\s\S]*?)<\/changes>/)
  if (!match) return { clean: text, changes: [] }
  const clean = text.replace(/<changes>[\s\S]*?<\/changes>/, '').trim()
  try {
    const changes = JSON.parse(match[1].trim()) as AdvisorChange[]
    return { clean, changes }
  } catch {
    return { clean, changes: [] }
  }
}

function describeChanges(changes: AdvisorChange[], state: ReturnType<typeof useLifeOS>['state']): string {
  return changes.map(c => {
    if (c.type === 'update_quest' && c.questId) {
      const quest = state.pillars.flatMap(p => p.quests).find(q => q.id === c.questId)
      const name = quest?.name ?? c.questId
      if (c.patch?.status === 'done') return `✅ Mark "${name}" as done`
      if (c.patch?.status) return `🔄 Set "${name}" to ${c.patch.status}`
      if (c.patch?.priority) return `⚡ Change "${name}" priority to ${c.patch.priority}`
    }
    if (c.type === 'add_quest' && c.quest) return `➕ Add quest: "${c.quest.name}" to ${c.pillarId}`
    return '📝 Update goal'
  }).join('\n')
}

export function AdvisorView() {
  const { state, addChatMessage, applyAdvisorChanges, syncCode, syncing, syncError, connectSyncCode } = useLifeOS()
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('lifeos_groq_key') ?? '')
  const [showKeyInput, setShowKeyInput] = useState(!localStorage.getItem('lifeos_groq_key'))
  const [showSync, setShowSync] = useState(false)
  const [syncInput, setSyncInput] = useState('')
  const [pending, setPending] = useState<PendingChanges | null>(null)
  const msgsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (msgsRef.current) msgsRef.current.scrollTop = msgsRef.current.scrollHeight
  }, [state.chatHistory, pending])

  const saveKey = () => { localStorage.setItem('lifeos_groq_key', apiKey); setShowKeyInput(false) }

  const send = async (text: string) => {
    if (!text.trim() || loading) return
    setInput('')
    addChatMessage({ role: 'user', content: text })
    setLoading(true)

    try {
      const key = localStorage.getItem('lifeos_groq_key')
      if (!key) {
        addChatMessage({ role: 'advisor', content: 'No API key. Tap 🔑 to add your free Groq key from console.groq.com' })
        setLoading(false)
        return
      }

      const history = state.chatHistory.slice(-12).map(m => ({
        role: m.role === 'advisor' ? 'assistant' : 'user',
        content: m.content,
      }))

      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'authorization': `Bearer ${key}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          model: 'llama-3.1-8b-instant',
          max_tokens: 500,
          temperature: 0.7,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            ...history,
            { role: 'user', content: text },
          ],
        }),
      })

      const data = await res.json()
      const raw = data.choices?.[0]?.message?.content ?? data.error?.message ?? 'Something went wrong.'
      const { clean, changes } = parseChanges(raw)

      addChatMessage({ role: 'advisor', content: clean })

      if (changes.length > 0) {
        setPending({ changes, summary: describeChanges(changes, state) })
      }
    } catch {
      addChatMessage({ role: 'advisor', content: 'Could not reach the advisor. Check your connection.' })
    } finally {
      setLoading(false)
    }
  }

  const applyChanges = () => {
    if (!pending) return
    applyAdvisorChanges(pending.changes)
    setPending(null)
    addChatMessage({ role: 'advisor', content: '✅ Goals updated.' })
  }

  const allMessages = [
    { role: 'advisor' as const, content: "Advisor online. Tell me what's happening — wins, blockers, new goals, or ask for today's priorities. I can update your goals directly.", timestamp: 0 },
    ...state.chatHistory,
  ]

  return (
    <div className={styles.wrap}>

      {/* API Key input */}
      {showKeyInput && (
        <div className={styles.keyBox}>
          <div className={styles.keyTitle}>🔑 Free Groq API Key</div>
          <div className={styles.keySub}>Get free key at <b>console.groq.com</b> → API Keys → Create. No card needed.</div>
          <input className={styles.keyInput} type="password" placeholder="gsk_..." value={apiKey} onChange={e => setApiKey(e.target.value)} />
          <button className={styles.keyBtn} onClick={saveKey}>Save Key</button>
        </div>
      )}

      {/* Sync panel */}
      {showSync && (
        <div className={styles.keyBox}>
          <div className={styles.keyTitle}>🔄 Sync Across Devices</div>
          <div className={styles.keySub}>Your sync code — enter this on any other device to share your goals and progress.</div>
          <div className={styles.syncCode}>{syncCode}</div>
          <div className={styles.keySub} style={{ marginTop: 10 }}>Or enter a code from another device:</div>
          <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
            <input className={styles.keyInput} placeholder="ABC123" value={syncInput} onChange={e => setSyncInput(e.target.value.toUpperCase())} style={{ flex: 1, letterSpacing: 2 }} />
            <button className={styles.keyBtn} style={{ flexShrink: 0 }} onClick={() => connectSyncCode(syncInput)}>Connect</button>
          </div>
          {syncError && <div style={{ color: 'var(--red)', fontSize: 11, marginTop: 6 }}>{syncError}</div>}
          <div style={{ fontSize: 10, color: 'var(--t3)', marginTop: 8 }}>
            {syncing ? '⏳ Syncing...' : '✅ Synced'}
          </div>
        </div>
      )}

      {/* Messages */}
      <div className={styles.msgs} ref={msgsRef}>
        {allMessages.map((m, i) => (
          <div key={i} className={`${styles.msg} ${m.role === 'user' ? styles.user : styles.ai}`}>
            <div className={styles.avatar}>{m.role === 'user' ? '👤' : '🤖'}</div>
            <div className={styles.bubble}>{m.content}</div>
          </div>
        ))}
        {loading && (
          <div className={`${styles.msg} ${styles.ai}`}>
            <div className={styles.avatar}>🤖</div>
            <div className={styles.bubble} style={{ color: 'var(--t2)' }}>Thinking...</div>
          </div>
        )}
        {/* Pending changes card */}
        {pending && (
          <div className={styles.pendingCard}>
            <div className={styles.pendingTitle}>📋 Proposed goal changes</div>
            <div className={styles.pendingList}>{pending.summary}</div>
            <div className={styles.pendingBtns}>
              <button className={styles.applyBtn} onClick={applyChanges}>Apply ✓</button>
              <button className={styles.dismissBtn} onClick={() => setPending(null)}>Dismiss</button>
            </div>
          </div>
        )}
      </div>

      {/* Quick actions */}
      <div className={styles.quick}>
        {QUICK_UPDATES.map(q => (
          <button key={q} className={styles.qbtn} onClick={() => send(q)}>{q}</button>
        ))}
      </div>

      {/* Input row */}
      <div className={styles.inputRow}>
        <textarea
          className={styles.input}
          rows={2}
          placeholder="Tell me what's happening..."
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input) } }}
        />
        <div className={styles.btns}>
          <button className={styles.keyIcon} onClick={() => { setShowKeyInput(v => !v); setShowSync(false) }} title="API Key">🔑</button>
          <button className={styles.keyIcon} onClick={() => { setShowSync(v => !v); setShowKeyInput(false) }} title="Sync">🔄</button>
          <button className={styles.sendBtn} onClick={() => send(input)} disabled={loading}>↑</button>
        </div>
      </div>
    </div>
  )
}
