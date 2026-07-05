import styles from './BottomNav.module.css'

interface Tab { id: string; icon: string; label: string }

const TABS: Tab[] = [
  { id: 'pillars',  icon: '🏛',  label: 'Pillars'  },
  { id: 'fire',    icon: '🔥',  label: 'Fire'     },
  { id: 'finance', icon: '💰',  label: 'Finance'  },
  { id: 'schedule',icon: '📅',  label: 'Week'     },
  { id: 'advisor', icon: '🤖',  label: 'Advisor'  },
]

interface Props { active: string; onChange: (id: string) => void }

export function BottomNav({ active, onChange }: Props) {
  return (
    <nav className={styles.nav}>
      {TABS.map(t => (
        <button key={t.id} className={`${styles.btn} ${active === t.id ? styles.on : ''}`} onClick={() => onChange(t.id)}>
          <span className={styles.icon}>{t.icon}</span>
          <span className={styles.label}>{t.label}</span>
        </button>
      ))}
    </nav>
  )
}
