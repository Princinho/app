import { useState, useRef, useEffect } from 'react'
import { useLifeOS } from '../hooks/LifeOSContext'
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

You know their situation:
- Starting Digi Job on July 1, 2026 (career priority #1 right now)
- Running AdjaMark e-commerce brand (~1.5M CFA/month revenue, seeking 1M CFA investment to scale to 4M/month)
- Active businesses: Nickel Cleaning (grow it), Tepenye (housing crisis solution), Oranch (agriculture giant vision)
- Finishing bachelor's degree — Defitech school eval pending, open to any accredited school
- Health goals: daily workout, 10k steps, meditation, tennis, swimming
- Family: care for mum (widow), help brother find job, father figure for small boy
- Financial goal: millionaire in XOF first, then dollars
- Immediate purchases needed: headphones, charging cable, computer+monitor (first paycheck), motorbike (by Dec 2026)

Your style:
- Direct and honest. Push back when they're wrong or avoiding hard things.
- Ask ONE follow-up question when something has downstream impact.
- Connect dots: show how one goal affects others.
- Keep replies SHORT — this is a phone app.
- Never be a yes-man. If they're making a mistake, say so clearly.
- When they report a win, acknowledge it briefly then ask what's next.`

export function AdvisorView() {
  const { state, addChatMessage } = useLifeOS()
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('lifeos_groq_key') ?? '')
  const [showKeyInput, setShowKeyInput] = useState(!localStorage.getItem('lifeos_groq_key'))
  const msgsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (msgsRef.current) msgsRef.current.scrollTop = msgsRef.current.scrollHeight
  }, [state.chatHistory])

  const saveKey = () => {
    localStorage.setItem('lifeos_groq_key', apiKey)
    setShowKeyInput(false)
  }

  const send = async (text: string) => {
    if (!text.trim() || loading) return
    setInput('')
    addChatMessage({ role: 'user', content: text })
    setLoading(true)

    try {
      const key = localStorage.getItem('lifeos_groq_key')
      if (!key) {
        addChatMessage({ role: 'advisor', content: 'No API key set. Tap 🔑 and paste your free Groq key from console.groq.com' })
        setLoading(false)
        return
      }

      const history = state.chatHistory.slice(-10).map(m => ({
        role: m.role === 'advisor' ? 'assistant' : 'user',
        content: m.content,
      }))

      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'authorization': `Bearer ${key}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.1-8b-instant',
          max_tokens: 350,
          temperature: 0.7,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            ...history,
            { role: 'user', content: text },
          ],
        }),
      })

      const data = await res.json()
      const reply = data.choices?.[0]?.message?.content
        ?? data.error?.message
        ?? 'Something went wrong. Check your API key.'
      addChatMessage({ role: 'advisor', content: reply })
    } catch {
      addChatMessage({ role: 'advisor', content: 'Could not reach the advisor. Check your internet connection.' })
    } finally {
      setLoading(false)
    }
  }

  const allMessages = [
    { role: 'advisor' as const, content: "Advisor online. I know your goals and what's at stake. Tell me what's happening — wins, blockers, new goals, or ask for today's priorities.", timestamp: 0 },
    ...state.chatHistory,
  ]

  return (
    <div className={styles.wrap}>
      {showKeyInput && (
        <div className={styles.keyBox}>
          <div className={styles.keyTitle}>🔑 Free Groq API Key</div>
          <div className={styles.keySub}>
            Get your free key at <b>console.groq.com</b> → "API Keys" → "Create API key". No credit card needed. Stored on your device only.
          </div>
          <input
            className={styles.keyInput}
            type="password"
            placeholder="gsk_..."
            value={apiKey}
            onChange={e => setApiKey(e.target.value)}
          />
          <button className={styles.keyBtn} onClick={saveKey}>Save Key</button>
        </div>
      )}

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
      </div>

      <div className={styles.quick}>
        {QUICK_UPDATES.map(q => (
          <button key={q} className={styles.qbtn} onClick={() => send(q)}>{q}</button>
        ))}
      </div>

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
          <button className={styles.keyIcon} onClick={() => setShowKeyInput(v => !v)} title="API Key">🔑</button>
          <button className={styles.sendBtn} onClick={() => send(input)} disabled={loading}>↑</button>
        </div>
      </div>
    </div>
  )
}
