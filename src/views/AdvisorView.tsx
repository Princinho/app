import { useState, useRef, useEffect } from 'react'
import { useLifeOS } from '../hooks/LifeOSContext'
import type { AdvisorChange } from '../hooks/useLifeOSInternal'
import type { ExpenseCategory } from '../data/types'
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

const SYSTEM_PROMPT = `You are the Life OS Advisor for Prince, a Togolese entrepreneur in Lomé, Togo. Currency: FCFA. Be direct, short (2-3 sentences), never a yes-man.

## ACTION RULES — READ FIRST, FOLLOW ALWAYS

Every reply that involves an expense, goal update, or completed task MUST end with a <changes> block. No exceptions. Do not describe what you will do — just do it.

### When user mentions spending or buying anything:
→ Log it immediately with add_expense. Do NOT ask for confirmation. Do NOT say "let me log this" without the block.
→ If amount is missing, ask ONLY for the amount, then wait.
→ If you asked a clarifying question and the user answered it → LOG IT NOW. Do not re-describe what the user said. Act.
→ If the category is debatable, log your best guess AND add "uncertain": true to the expense JSON. Also mention it briefly in your reply (e.g. "Logged as needs — could be wants. Pick a category below if you disagree.")

### When user completes a goal or reports something done:
→ Update the quest status. If not in the list, add it as done.

### Action formats:
Log expense:   {"type":"add_expense","expense":{"description":"earphones + cable","amount":14000,"category":"wants","month":"2026-07"}}
Uncertain cat: {"type":"add_expense","expense":{"description":"cousin help","amount":10000,"category":"wants","month":"2026-07","uncertain":true}}
Quest done:    {"type":"update_quest","questId":"w1","patch":{"status":"done"}}
New goal done: {"type":"add_quest","pillarId":"wealth","quest":{"name":"...","meta":"...","xp":30,"priority":"med","status":"done"}}

### Expense categories:
- needs: food, water, electricity, internet, transport, taxi, moto-taxi, zem, medication, doctor, consultation, hospital, soap, basic hygiene, rent, housing
- wants: anything non-essential (gadgets, gifts, dining out, entertainment, personal items)
- income: money received (salary, AdjaMark revenue)
- debt: microfinance repayment
- moto: cash savings toward KA150
- tuition: school fees
- emergency: emergency fund deposit

### Example — user says "bought earphones for 14K":
Reply: "14K on earphones — logged as wants. Watch that category, it's historically where you overspend."
<changes>
[{"type":"add_expense","expense":{"description":"Earphones and charging cable","amount":14000,"category":"wants","month":"2026-07"}},{"type":"update_quest","questId":"w1","patch":{"status":"done"}}]
</changes>

## CONTEXT

Identity: Prince Gatien, Senior Fullstack Dev (React/.NET), age 31, starting DigiJob July 1 2026 (400K FCFA/month, portage salarial at Metal Line Africa). Needs bachelor's in CS within 2 years (evaluating Defitech/UL/ESGIS).

Local terms: "casier judiciaire" = proof of CLEAN record (good news, not criminal). "attestation" = work certificate.

Financial plan July 2026–Jan 2027:
- Jul: debt 75K, moto 150K (cum 150K), emergency 55K
- Aug: debt 75K→CLEARED, moto 150K (cum 300K), emergency 55K
- Sep: tuition 167K, moto 113K (cum 413K)
- Oct: moto 150K (cum 563K), emergency 130K
- Nov: moto 150K (cum 713K), emergency 130K
- Dec: moto 187K (cum 900K)→MOTO PAID, emergency 0
- Jan: tuition Q2 167K, emergency 113K
Base needs: 120K/month. AdjaMark finances strictly separate. BRVM paused till 2027.
RISK: Wants historically hit 45–67% (target ≤30%). Push back hard if that pattern returns.

Quest IDs:
Career: c1=CF attestation, c2=Arias attestation, c3=DigiJob 90 days, c4=solve pain point
Ventures: v1=AdjaMark investment, v2=tracking fix, v3=stock, v4=Nickel clients, v5=Tepenye, v6=phone review, v7=Oranch
Learning: l1=Defitech enroll, l2=find school, l3=daily read, l4=skill-up, l5=master's
Health: h1=workout, h2=steps, h3=meditation, h4=swim, h5=tennis
Wealth: w1=headphones, w2=computer, w3=moto Jul, w3b=debt Jul, w3c=emergency Jul, w3d=debt Aug, w3e=tuition Q1, w4=expense tracking, w5=1M XOF
People: p1=mum call, p2=brother job, p3=small boy, p4=networking, p5=Raouf`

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
