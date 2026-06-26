import { useState } from 'react'
import { useLifeOS } from '../hooks/LifeOSContext'
import type { Pillar, Quest } from '../data/types'
import styles from './PillarsView.module.css'

const PRIORITY_COLOR: Record<string, string> = {
  urgent: 'var(--red)',
  high: 'var(--orange)',
  med: 'var(--blue)',
  low: 'var(--t3)',
}

const STATUS_LABEL: Record<string, string> = {
  'in-progress': 'IN PROGRESS',
  'blocked': 'BLOCKED',
  'not-started': '',
  'done': '',
}

const STATUS_CLASS: Record<string, string> = {
  'in-progress': styles.sip,
  'blocked': styles.sblocked,
}

function QuestItem({ quest, pillarColor }: { quest: Quest; pillarColor: string }) {
  const { updateQuestStatus } = useLifeOS()
  const isDone = quest.status === 'done'

  const cycle = () => {
    const next = isDone ? 'not-started' : quest.status === 'not-started' ? 'in-progress' : 'done'
    updateQuestStatus(quest.id, next)
  }

  return (
    <div className={`${styles.quest} ${isDone ? styles.done : ''}`} onClick={cycle}>
      <div className={styles.dot} style={{ background: PRIORITY_COLOR[quest.priority] }} />
      <div className={styles.chk} style={{ borderColor: isDone ? pillarColor : undefined, background: isDone ? pillarColor : undefined }}>
        {isDone && '✓'}
      </div>
      <div className={styles.qbody}>
        <div className={styles.qname}>{quest.name}</div>
        <div className={styles.qmeta}>{quest.meta}</div>
      </div>
      {!isDone && STATUS_LABEL[quest.status] && (
        <span className={`${styles.spill} ${STATUS_CLASS[quest.status] ?? ''}`}>
          {STATUS_LABEL[quest.status]}
        </span>
      )}
      <div className={styles.qxp}>+{quest.xp}</div>
    </div>
  )
}

function PillarCard({ pillar, onSelect, selected }: { pillar: Pillar; onSelect: () => void; selected: boolean }) {
  const done = pillar.quests.filter(q => q.status === 'done').length
  const pct = Math.round((done / pillar.quests.length) * 100)

  return (
    <div className={`${styles.card} ${selected ? styles.sel : ''}`} onClick={onSelect}>
      <div className={styles.cardHdr}>
        <span className={styles.icon}>{pillar.icon}</span>
        <span className={styles.name} style={{ color: pillar.color }}>{pillar.name}</span>
      </div>
      <div className={styles.track}>
        <div className={styles.fill} style={{ background: pillar.color, width: `${pct}%` }} />
      </div>
      <div className={styles.stat}>
        <span>{done}/{pillar.quests.length}</span>
        <span style={{ color: 'var(--gold)' }}>+{pillar.quests.reduce((a, q) => a + q.xp, 0)} XP</span>
      </div>
    </div>
  )
}

export function PillarsView() {
  const { state } = useLifeOS()
  const [selected, setSelected] = useState<string | null>(null)

  const pillar = state.pillars.find(p => p.id === selected)

  return (
    <div className={styles.wrap}>
      <div className={styles.grid}>
        {state.pillars.map(p => (
          <PillarCard
            key={p.id}
            pillar={p}
            selected={selected === p.id}
            onSelect={() => setSelected(selected === p.id ? null : p.id)}
          />
        ))}
      </div>
      {pillar && (
        <div className={styles.detail}>
          <div className={styles.detailTitle}>{pillar.icon} {pillar.name} — Quests</div>
          <div className={styles.questList}>
            {pillar.quests.map(q => <QuestItem key={q.id} quest={q} pillarColor={pillar.color} />)}
          </div>
          <div className={styles.hint}>Tap a quest to cycle: not started → in progress → done</div>
        </div>
      )}
    </div>
  )
}
