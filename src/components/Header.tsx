import { useLifeOS } from '../hooks/LifeOSContext'
import styles from './Header.module.css'

export function Header() {
  const { totalXP, level, xpPct } = useLifeOS()

  return (
    <header className={styles.header}>
      <div>
        <div className={styles.title}>⚔️ LIFE OS</div>
        <div className={styles.sub}>Commander HQ · Togo</div>
      </div>
      <div className={styles.xpWrap}>
        <div>
          <div className={styles.xpNum}>{totalXP.toLocaleString()} XP</div>
          <div className={styles.xpTrack}>
            <div className={styles.xpFill} style={{ width: `${xpPct}%` }} />
          </div>
          <div className={styles.xpSub}>to Level {level + 1}</div>
        </div>
        <div className={styles.lvl}>Lv {level}</div>
      </div>
    </header>
  )
}
