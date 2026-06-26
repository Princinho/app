import { useLifeOS } from '../hooks/LifeOSContext'
import styles from './FireView.module.css'

const PRIORITY_BADGE: Record<string, { label: string; cls: string }> = {
  urgent: { label: 'NOW', cls: styles.bnow },
  high: { label: 'THIS WEEK', cls: styles.bweek },
  med: { label: 'THIS MONTH', cls: styles.bmonth },
  low: { label: 'LATER', cls: styles.blater },
}

const PILLAR_ICON: Record<string, string> = {
  career: '💼', ventures: '🚀', learning: '🧠', health: '🏋️', wealth: '💰', people: '❤️',
}

export function FireView() {
  const { urgentQuests, updateQuestStatus } = useLifeOS()

  if (urgentQuests.length === 0) {
    return (
      <div className={styles.empty}>
        <div className={styles.emptyIcon}>🏆</div>
        <div className={styles.emptyText}>All clear, Commander. Nothing urgent right now.</div>
      </div>
    )
  }

  return (
    <div className={styles.list}>
      <div className={styles.intro}>Your fire list — sorted by urgency. Handle top items first.</div>
      {urgentQuests.map(q => {
        const badge = PRIORITY_BADGE[q.priority]
        return (
          <div key={q.id} className={`${styles.card} ${styles[q.priority]}`}>
            <span className={styles.icon}>{PILLAR_ICON[q.pillarId] ?? '📌'}</span>
            <div className={styles.body}>
              <div className={styles.title}>{q.name}</div>
              <div className={styles.meta}>{q.meta}</div>
            </div>
            <div className={styles.right}>
              <span className={`${styles.badge} ${badge.cls}`}>{badge.label}</span>
              <button
                className={styles.doneBtn}
                onClick={() => updateQuestStatus(q.id, 'done')}
              >✓ Done</button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
