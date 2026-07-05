import { useState } from 'react'
import { useLifeOS } from '../hooks/LifeOSContext'
import type { Expense, ExpenseCategory } from '../data/types'
import { FINANCE_PLAN, DEBT_TOTAL, MOTO_TOTAL, EMERGENCY_TARGET } from '../data/financePlan'
import styles from './FinanceView.module.css'

function fmt(n: number) {
  return n.toLocaleString('fr-FR') + ' F'
}

function Bar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = Math.min(100, Math.round((value / max) * 100))
  return (
    <div className={styles.barTrack}>
      <div className={styles.barFill} style={{ width: `${pct}%`, background: color }} />
    </div>
  )
}

function categorySum(expenses: Expense[], month: string, cat: ExpenseCategory) {
  return expenses.filter(e => e.month === month && e.category === cat).reduce((s, e) => s + e.amount, 0)
}

function categoryItems(expenses: Expense[], month: string, cat: ExpenseCategory) {
  return expenses.filter(e => e.month === month && e.category === cat)
    .sort((a, b) => b.addedAt - a.addedAt)
}

const CAT_ICONS: Record<ExpenseCategory, string> = {
  income: '💵', needs: '🏠', wants: '🛍', debt: '💳', moto: '🏍', tuition: '📚', emergency: '🛡',
}

const ALL_CATEGORIES: { value: ExpenseCategory; label: string }[] = [
  { value: 'needs',     label: '🏠 Needs' },
  { value: 'wants',     label: '🛍 Wants' },
  { value: 'income',    label: '💵 Income' },
  { value: 'debt',      label: '💳 Debt' },
  { value: 'moto',      label: '🏍 Moto' },
  { value: 'tuition',   label: '📚 Tuition' },
  { value: 'emergency', label: '🛡 Emergency' },
]

interface CategoryRowProps {
  label: string
  cat: ExpenseCategory
  actual: number
  plan: number
  expenses: Expense[]
  month: string
  expanded: boolean
  onToggle: () => void
  onDelete: (id: string) => void
  onRecat: (id: string, cat: ExpenseCategory) => void
}

function CategoryRow({ label, cat, actual, plan, expenses, month, expanded, onToggle, onDelete, onRecat }: CategoryRowProps) {
  const items = categoryItems(expenses, month, cat)
  const hasPlan = plan > 0
  const ok = hasPlan && actual >= plan
  const over = hasPlan && actual > plan * 1.1
  const color = actual === 0 ? 'var(--t3)' : over ? 'var(--red)' : ok ? 'var(--green)' : 'var(--gold)'

  return (
    <>
      <div className={`${styles.row} ${items.length > 0 ? styles.clickable : ''}`} onClick={items.length > 0 ? onToggle : undefined}>
        <span className={styles.rowLabel}>{CAT_ICONS[cat]} {label}</span>
        <span className={styles.rowPlan}>{hasPlan ? fmt(plan) : '—'}</span>
        <span className={styles.rowActual} style={{ color }}>{actual > 0 ? fmt(actual) : '—'}</span>
        <span className={styles.rowStatus}>
          {ok ? '✅' : over ? '⚠️' : ''}
          {items.length > 0 && <span className={styles.expandIcon}>{expanded ? '▲' : '▼'}</span>}
        </span>
      </div>
      {expanded && (
        <div className={styles.expenseList}>
          {items.map(e => (
            <div key={e.id} className={styles.expenseItem}>
              <span className={styles.expenseDesc}>{e.description}</span>
              <span className={styles.expenseAmt}>{fmt(e.amount)}</span>
              <select
                className={styles.catSelect}
                value={e.category}
                onClick={ev => ev.stopPropagation()}
                onChange={ev => onRecat(e.id, ev.target.value as ExpenseCategory)}
                title="Change category"
              >
                {ALL_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
              <button className={styles.deleteBtn} onClick={() => onDelete(e.id)} title="Delete">🗑</button>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

export function FinanceView() {
  const { state, deleteExpense, updateExpenseCategory } = useLifeOS()
  const expenses = state.expenses ?? []
  const [selectedMonth, setSelectedMonth] = useState('2026-07')
  const [expanded, setExpanded] = useState<ExpenseCategory | null>(null)

  const plan = FINANCE_PLAN.find(p => p.month === selectedMonth)!
  const toggle = (cat: ExpenseCategory) => setExpanded(e => e === cat ? null : cat)

  // Per-month actuals from expenses
  const actual = {
    income:    categorySum(expenses, selectedMonth, 'income'),
    needs:     categorySum(expenses, selectedMonth, 'needs'),
    wants:     categorySum(expenses, selectedMonth, 'wants'),
    debt:      categorySum(expenses, selectedMonth, 'debt'),
    moto:      categorySum(expenses, selectedMonth, 'moto'),
    tuition:   categorySum(expenses, selectedMonth, 'tuition'),
    emergency: categorySum(expenses, selectedMonth, 'emergency'),
  }
  const totalOut = actual.needs + actual.wants + actual.debt + actual.moto + actual.tuition + actual.emergency
  const hasAny = Object.values(actual).some(v => v > 0)

  // Cumulative progress across all logged months
  const allMonths = FINANCE_PLAN.map(p => p.month)
  const totalDebtPaid    = allMonths.reduce((s, m) => s + categorySum(expenses, m, 'debt'), 0)
  const totalMotoSaved   = allMonths.reduce((s, m) => s + categorySum(expenses, m, 'moto'), 0)
  const totalEmergency   = allMonths.reduce((s, m) => s + categorySum(expenses, m, 'emergency'), 0)
  const totalTuition     = allMonths.reduce((s, m) => s + categorySum(expenses, m, 'tuition'), 0)

  // Planned cumulative moto for last logged month (fallback to logged actual)
  const motoDisplay = totalMotoSaved > 0 ? totalMotoSaved : 0

  return (
    <div className={styles.wrap}>
      <div className={styles.pageTitle}>💰 Financial Command</div>
      <div className={styles.sub}>Jul 2026 – Jan 2027 · 400K FCFA/month</div>

      {/* Progress cards */}
      <div className={styles.cards}>
        <div className={styles.card}>
          <div className={styles.cardLabel}>Debt</div>
          <div className={styles.cardValue} style={{ color: totalDebtPaid >= DEBT_TOTAL ? 'var(--green)' : 'var(--red)' }}>
            {totalDebtPaid >= DEBT_TOTAL ? '✅ Cleared' : fmt(totalDebtPaid)}
          </div>
          {totalDebtPaid < DEBT_TOTAL && <Bar value={totalDebtPaid} max={DEBT_TOTAL} color="var(--red)" />}
          <div className={styles.cardSub}>{totalDebtPaid < DEBT_TOTAL ? `${fmt(DEBT_TOTAL - totalDebtPaid)} left` : 'Debt free!'}</div>
        </div>
        <div className={styles.card}>
          <div className={styles.cardLabel}>Moto KA150</div>
          <div className={styles.cardValue} style={{ color: motoDisplay >= MOTO_TOTAL ? 'var(--green)' : 'var(--gold)' }}>
            {motoDisplay >= MOTO_TOTAL ? '✅ Paid' : fmt(motoDisplay)}
          </div>
          <Bar value={motoDisplay} max={MOTO_TOTAL} color="var(--gold)" />
          <div className={styles.cardSub}>{Math.round(motoDisplay / MOTO_TOTAL * 100)}% of {fmt(MOTO_TOTAL)}</div>
        </div>
        <div className={styles.card}>
          <div className={styles.cardLabel}>Emergency</div>
          <div className={styles.cardValue} style={{ color: 'var(--blue)' }}>{fmt(totalEmergency)}</div>
          <Bar value={totalEmergency} max={EMERGENCY_TARGET} color="var(--blue)" />
          <div className={styles.cardSub}>{Math.round(totalEmergency / EMERGENCY_TARGET * 100)}% of {fmt(EMERGENCY_TARGET)}</div>
        </div>
      </div>

      {/* Tuition */}
      <div className={styles.tuitionBar}>
        <span>📚 Tuition paid: <b>{fmt(totalTuition)}</b> / 334,000 F</span>
        <span style={{ color: totalTuition >= 334000 ? 'var(--green)' : 'var(--t3)' }}>
          {totalTuition >= 334000 ? '✅ Both quarters' : totalTuition >= 167000 ? '✅ Q1 done' : '⏳ Q1 due Sep'}
        </span>
      </div>

      {/* Month tabs */}
      <div className={styles.monthRow}>
        {FINANCE_PLAN.map(p => {
          const hasData = expenses.some(e => e.month === p.month)
          return (
            <button
              key={p.month}
              className={`${styles.monthBtn} ${selectedMonth === p.month ? styles.monthActive : ''}`}
              onClick={() => { setSelectedMonth(p.month); setExpanded(null) }}
            >
              <span>{p.label.split(' ')[0]}</span>
              <span className={styles.monthDot} style={{ background: hasData ? 'var(--green)' : 'var(--bg4)' }} />
            </button>
          )
        })}
      </div>

      {/* Month detail */}
      {plan && (
        <div className={styles.detail}>
          <div className={styles.detailTitle}>{plan.label}</div>
          {!hasAny && (
            <div className={styles.noActual}>No expenses logged yet. Tell the advisor what you spent — it will categorize automatically.</div>
          )}

          <div className={styles.sectionHdr}><span>Category</span><span>Plan</span><span>Actual</span><span /></div>

          {/* Income */}
          <CategoryRow label="Income" cat="income" actual={actual.income} plan={plan.income} expenses={expenses} month={selectedMonth} expanded={expanded === 'income'} onToggle={() => toggle('income')} onDelete={deleteExpense} onRecat={updateExpenseCategory} />

          <div className={styles.divider}>Needs</div>
          <CategoryRow label="Base needs" cat="needs" actual={actual.needs} plan={plan.needs} expenses={expenses} month={selectedMonth} expanded={expanded === 'needs'} onToggle={() => toggle('needs')} onDelete={deleteExpense} onRecat={updateExpenseCategory} />
          <CategoryRow label="Wants" cat="wants" actual={actual.wants} plan={0} expenses={expenses} month={selectedMonth} expanded={expanded === 'wants'} onToggle={() => toggle('wants')} onDelete={deleteExpense} onRecat={updateExpenseCategory} />

          <div className={styles.divider}>Engagements</div>
          {plan.debt > 0 && <CategoryRow label="Debt repayment" cat="debt" actual={actual.debt} plan={plan.debt} expenses={expenses} month={selectedMonth} expanded={expanded === 'debt'} onToggle={() => toggle('debt')} onDelete={deleteExpense} onRecat={updateExpenseCategory} />}
          {plan.moto > 0 && <CategoryRow label={`Moto savings (→ ${fmt(plan.motoCum)} cum)`} cat="moto" actual={actual.moto} plan={plan.moto} expenses={expenses} month={selectedMonth} expanded={expanded === 'moto'} onToggle={() => toggle('moto')} onDelete={deleteExpense} onRecat={updateExpenseCategory} />}
          {plan.tuition > 0 && <CategoryRow label="Tuition" cat="tuition" actual={actual.tuition} plan={plan.tuition} expenses={expenses} month={selectedMonth} expanded={expanded === 'tuition'} onToggle={() => toggle('tuition')} onDelete={deleteExpense} onRecat={updateExpenseCategory} />}

          <div className={styles.divider}>Savings</div>
          {plan.emergency > 0 && <CategoryRow label="Emergency fund" cat="emergency" actual={actual.emergency} plan={plan.emergency} expenses={expenses} month={selectedMonth} expanded={expanded === 'emergency'} onToggle={() => toggle('emergency')} onDelete={deleteExpense} onRecat={updateExpenseCategory} />}

          {hasAny && (
            <div className={styles.balance}>
              <span>Total spent</span>
              <span>{fmt(totalOut)}</span>
              <span style={{ color: totalOut > plan.income ? 'var(--red)' : 'var(--green)' }}>
                {totalOut > plan.income ? `⚠️ Over by ${fmt(totalOut - plan.income)}` : `${fmt(plan.income - totalOut)} left`}
              </span>
            </div>
          )}
        </div>
      )}

      <div className={styles.hint}>
        💬 Tell the advisor: "I spent 5,000 F on medication" or "Set aside 150K for the moto" — it categorizes automatically.
      </div>
    </div>
  )
}
