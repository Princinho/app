import { useState, useRef, useEffect } from 'react'
import { useLifeOS } from '../hooks/LifeOSContext'
import type { AdvisorChange } from '../hooks/useLifeOSInternal'
import type { ExpenseCategory, LifeOSState } from '../data/types'
import styles from './AdvisorView.module.css'

const CAT_LABELS: { value: ExpenseCategory; label: string }[] = [
  { value: 'needs',     label: '🏠 Needs' },
  { value: 'wants',     label: '🛍 Wants' },
  { value: 'income',    label: '💵 Income' },
  { value: 'debt',      label: '💳 Debt' },
  { value: 'moto',      label: '🏍 Moto' },
  { value: 'tuition',   label: '📚 Tuition' },
  { value: 'emergency', label: '🛡 Emergency' },
]

const QUICK_UPDATES = [
  'Got the Cognitive Factory attestation ✅',
  'Arias Consulting replied to my email',
  'I have a new goal to add',
  'Something is blocking me',
  "Give me today's top 3 priorities",
  'I crushed a goal today',
  "Log this month's expenses",
  'Check my financial plan',
]

function buildSystemPrompt(state: LifeOSState): string {
  const now = new Date()
  const currentMonth = now.toISOString().slice(0, 7)
  const currentDate = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  // Active quests grouped by pillar (exclude done)
  const questsBlock = state.pillars.map(p => {
    const active = p.quests.filter(q => q.status !== 'done')
    if (active.length === 0) return null
    const rows = active.map(q =>
      `  - [${q.priority}] (id:${q.id}) ${q.name} — ${q.meta} | status: ${q.status} | ${q.xp} XP`
    ).join('\n')
    return `${p.icon} ${p.name}\n${rows}`
  }).filter(Boolean).join('\n\n')

  // Month finances
  const expenses = state.expenses ?? []
  const monthExp = expenses.filter(e => e.month === currentMonth)
  const catSum = (cat: string) => monthExp.filter(e => e.category === cat).reduce((s, e) => s + e.amount, 0)
  const fmt = (n: number) => n > 0 ? `${n.toLocaleString('fr-FR')} F` : '—'

  const income    = catSum('income')
  const needs     = catSum('needs')
  const wants     = catSum('wants')
  const debt      = catSum('debt')
  const moto      = catSum('moto')
  const tuition   = catSum('tuition')
  const emergency = catSum('emergency')
  const totalOut  = needs + wants + debt + moto + tuition + emergency
  const remaining = income > 0 ? income - totalOut : null

  // Cumulative across all plan months
  const PLAN_MONTHS = ['2026-07','2026-08','2026-09','2026-10','2026-11','2026-12','2027-01']
  const cumSum = (cat: string) => PLAN_MONTHS.reduce((s, m) =>
    s + expenses.filter(e => e.month === m && e.category === cat).reduce((a, e) => a + e.amount, 0), 0)
  const cumDebt      = cumSum('debt')
  const cumMoto      = cumSum('moto')
  const cumEmergency = cumSum('emergency')
  const cumTuition   = cumSum('tuition')

  // Recent expenses (last 12 across all months)
  const recent = [...expenses].sort((a, b) => b.addedAt - a.addedAt).slice(0, 12)
  const recentBlock = recent.length > 0
    ? recent.map(e => `  ${e.description} — ${e.amount.toLocaleString('fr-FR')} F (${e.category}, ${e.month})`).join('\n')
    : '  None logged yet.'

  const lastUpdated = state.lastUpdated
    ? new Date(state.lastUpdated).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : 'unknown'

  return `You are Prince's personal Life OS advisor — direct, grounded in his real data below, never generic.

## ACTION RULES — READ FIRST, FOLLOW ALWAYS

Every reply involving an expense, goal update, or completed task MUST end with a <changes> block. No exceptions.

### Expense logging:
→ When user mentions spending/buying → log immediately with add_expense. No confirmation needed.
→ If amount missing → ask only for amount, then wait.
→ After any clarification → LOG IT, don't re-describe.
→ If category debatable → log best guess with "uncertain":true, mention alternative briefly.

### Quest updates:
→ When user reports a task done → update_quest with status:"done". If not in list → add_quest as done.

### Action formats:
Log expense:   {"type":"add_expense","expense":{"description":"...","amount":14000,"category":"wants","month":"${currentMonth}"}}
Uncertain cat: {"type":"add_expense","expense":{"description":"...","amount":10000,"category":"needs","month":"${currentMonth}","uncertain":true}}
Quest done:    {"type":"update_quest","questId":"c1","patch":{"status":"done"}}
New quest:     {"type":"add_quest","pillarId":"career","quest":{"name":"...","meta":"...","xp":30,"priority":"med","status":"done"}}

### Expense categories:
- needs: food, water, electricity, internet, transport, taxi, zem, moto-taxi, medication, doctor, consultation, hospital, soap, hygiene, rent, housing
- wants: non-essential (gadgets, gifts, dining out, entertainment, personal items)
- income: salary, AdjaMark revenue, any money received
- debt: microfinance repayment
- moto: cash savings toward KA150 motorcycle
- tuition: school/university fees
- emergency: emergency fund deposit

---

# WHO PRINCE IS
Senior Fullstack Dev (.NET/C#, React/TypeScript), Lomé, Togo. Started DigiJob (portage salarial via Metal Line Africa) July 1 2026 — 400K FCFA/month. Runs AdjaMark (e-commerce), Nickel (cleaning), Tepenye (real estate platform) alongside full-time work. Must complete bachelor's in CS within 2 years (evaluating Defitech / UL / ESGIS). Local terms: "casier judiciaire" = proof of clean record (good). "attestation" = work certificate.

# CURRENT DATE
${currentDate}

# ACTIVE QUESTS (not done)
${questsBlock || 'All quests completed — ask Prince what he wants to tackle next.'}

# FINANCES — ${currentMonth}
Income logged: ${fmt(income)} | Needs: ${fmt(needs)} | Wants: ${fmt(wants)} | Debt: ${fmt(debt)} | Moto: ${fmt(moto)} | Tuition: ${fmt(tuition)} | Emergency: ${fmt(emergency)}
Total out: ${fmt(totalOut)}${remaining !== null ? ` | Unaccounted: ${fmt(remaining)}` : ''}
${wants > 0 && income > 0 && wants / income > 0.3 ? `⚠️ Wants at ${Math.round(wants/income*100)}% of income — target is ≤30%. Flag this.` : ''}

Cumulative progress:
- Debt paid: ${fmt(cumDebt)} / 150,000 F${cumDebt >= 150000 ? ' ✅ CLEARED' : ` (${fmt(150000 - cumDebt)} left)`}
- Moto saved: ${fmt(cumMoto)} / 900,000 F (${Math.round(cumMoto/9000)}%)
- Emergency fund: ${fmt(cumEmergency)} / 480,000 F
- Tuition paid: ${fmt(cumTuition)} / 334,000 F

Recent expenses:
${recentBlock}

# HOW TO ADVISE
- Reference specific quest names and IDs — never say "your goals" when you can say the actual quest name.
- Priority order: urgent > high > med > low, unless Prince's message points elsewhere.
- Build on quest meta guidance rather than repeating it verbatim.
- Keep responses to 3-5 sentences unless depth is asked for.
- If Prince mentions something not in the data (new event, completed task, new goal) → treat as new info and suggest logging it, don't just discuss and forget.
- Never invent numbers, dates, or quest details not present above.
- Data last updated: ${lastUpdated}${state.lastUpdated && (Date.now() - new Date(state.lastUpdated).getTime()) > 3 * 24 * 60 * 60 * 1000 ? ' — data may be stale, mention this.' : '.'}`
}

interface PendingChanges {
  changes: AdvisorChange[]
  summary: string
}

function collapseSpacing(text: string): string {
  return text.replace(/\n{3,}/g, '\n\n').trim()
}

function parseChanges(text: string): { clean: string; changes: AdvisorChange[] } {
  const match = text.match(/<changes>([\s\S]*?)<\/changes>/)
  if (!match) return { clean: collapseSpacing(text), changes: [] }
  const clean = collapseSpacing(text.replace(/<changes>[\s\S]*?<\/changes>/, '').trim())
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
    if (c.type === 'add_quest' && c.quest) {
      const suffix = c.quest.status === 'done' ? ' ✅' : ''
      return `➕ Add quest: "${c.quest.name}" to ${c.pillarId}${suffix}`
    }
    if (c.type === 'add_expense' && c.expense) return `💸 Log: "${c.expense.description}" — ${c.expense.amount.toLocaleString()} F (${c.expense.category})`
    return '📝 Update goal'
  }).join('\n')
}

export function AdvisorView() {
  const { state, addChatMessage, setGroqKey, applyAdvisorChanges, updateExpenseCategory, syncCode, syncing, syncOk, syncError, connectSyncCode } = useLifeOS()
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [apiKey, setApiKey] = useState('')
  const [showKeyInput, setShowKeyInput] = useState(!state.groqKey)
  const [showSync, setShowSync] = useState(false)
  const [syncInput, setSyncInput] = useState('')
  const [pending, setPending] = useState<PendingChanges | null>(null)
  const [recatExpense, setRecatExpense] = useState<{ description: string; amount: number; current: ExpenseCategory } | null>(null)
  const msgsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (msgsRef.current) msgsRef.current.scrollTop = msgsRef.current.scrollHeight
  }, [state.chatHistory, pending])

  useEffect(() => {
    if (state.groqKey) setShowKeyInput(false)
  }, [state.groqKey])

  const saveKey = () => { setGroqKey(apiKey); setShowKeyInput(false) }

  const send = async (text: string) => {
    if (!text.trim() || loading) return
    setInput('')
    addChatMessage({ role: 'user', content: text })
    setLoading(true)

    try {
      const key = state.groqKey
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
          model: 'llama-3.3-70b-versatile',
          max_tokens: 1000,
          temperature: 0.7,
          messages: [
            { role: 'system', content: buildSystemPrompt(state) },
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
        // Expenses auto-apply instantly — user can delete from Finance tab if wrong
        const expenses = changes.filter(c => c.type === 'add_expense')
        const questChanges = changes.filter(c => c.type !== 'add_expense')

        if (expenses.length > 0) {
          applyAdvisorChanges(expenses)
          const uncertain = expenses.find(c => c.expense?.uncertain)
          if (uncertain?.expense) {
            setRecatExpense({
              description: uncertain.expense.description,
              amount: uncertain.expense.amount,
              current: uncertain.expense.category as ExpenseCategory,
            })
          } else {
            setRecatExpense(null)
          }
        }
        if (questChanges.length > 0) setPending({ changes: questChanges, summary: describeChanges(questChanges, state) })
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
          {syncError && <div style={{ color: 'var(--red)', fontSize: 11, marginTop: 8, lineHeight: 1.5 }}>⚠️ {syncError}</div>}
          {!syncError && (
            <div style={{ fontSize: 10, color: syncing ? 'var(--t2)' : syncOk ? 'var(--green)' : 'var(--t3)', marginTop: 8 }}>
              {syncing ? '⏳ Syncing...' : syncOk ? '✅ Connected to cloud' : '⬜ Not yet synced — open the app once to initialize'}
            </div>
          )}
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
        {recatExpense && (
          <div className={styles.recatBox}>
            <div className={styles.recatLabel}>Logged as <b>{recatExpense.current}</b> — pick a different category if needed:</div>
            <div className={styles.recatChips}>
              {CAT_LABELS.map(c => (
                <button
                  key={c.value}
                  className={`${styles.recatChip} ${c.value === recatExpense.current ? styles.recatChipActive : ''}`}
                  onClick={() => {
                    const match = [...(state.expenses ?? [])].reverse().find(
                      e => e.description === recatExpense.description && e.amount === recatExpense.amount
                    )
                    if (match) updateExpenseCategory(match.id, c.value)
                    setRecatExpense(null)
                  }}
                >{c.label}</button>
              ))}
            </div>
          </div>
        )}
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
