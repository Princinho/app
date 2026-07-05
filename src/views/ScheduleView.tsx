import { useState } from 'react'
import styles from './ScheduleView.module.css'

const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
const DAYS_FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

type BlockType = 'health' | 'work' | 'learn' | 'biz' | 'family' | 'rest'

interface Slot { label: string; blocks: BlockType[]; texts: string[] }

const SLOTS: Slot[] = [
  { label: '6–7am',  blocks: ['health','health','health','health','health','health','learn'],    texts: ['Steps/Med','Steps/Med','Steps/Med','Steps/Med','Steps/Med','Run','Read'] },
  { label: '7–9am',  blocks: ['work','work','work','work','work','biz','learn'],                 texts: ['Digi Job','Digi Job','Digi Job','Digi Job','Digi Job','AdjaMark','Study'] },
  { label: '9–12pm', blocks: ['work','work','work','work','work','biz','learn'],                 texts: ['Digi Job','Digi Job','Digi Job','Digi Job','Digi Job','Ventures','Bachelor'] },
  { label: '12–2pm', blocks: ['rest','rest','rest','rest','rest','rest','rest'],                 texts: ['Lunch','Lunch','Lunch','Lunch','Lunch','Lunch','Lunch'] },
  { label: '2–5pm',  blocks: ['work','work','work','work','work','biz','family'],                texts: ['Digi Job','Digi Job','Digi Job','Digi Job','Digi Job','Content','Family'] },
  { label: '5–7pm',  blocks: ['learn','biz','learn','biz','learn','health','health'],            texts: ['Study','AdjaMark','Study','Nickel','Study','Tennis','Swim'] },
  { label: '7–8pm',  blocks: ['health','health','learn','health','health','family','rest'],      texts: ['Lower body','Upper body','Read','Upper body','Lower body','Social','Rest'] },
  { label: '8–9pm',  blocks: ['family','learn','family','biz','rest','family','rest'],           texts: ['Mum/Boy','Read','Brother','Ventures','Rest','Social','Plan Wk'] },
]

const LEGEND: { type: BlockType; label: string }[] = [
  { type: 'health', label: 'Health' },
  { type: 'work', label: 'Digi Job' },
  { type: 'learn', label: 'Learning' },
  { type: 'biz', label: 'Ventures' },
  { type: 'family', label: 'People' },
  { type: 'rest', label: 'Rest' },
]

const PAGES = [
  { label: 'Mon – Wed', indices: [0, 1, 2] },
  { label: 'Thu – Sat', indices: [3, 4, 5] },
  { label: 'Sunday',    indices: [6] },
]

export function ScheduleView() {
  const [page, setPage] = useState(0)
  const { indices, label } = PAGES[page]

  return (
    <div className={styles.wrap}>
      <div className={styles.legend}>
        {LEGEND.map(l => (
          <div key={l.type} className={styles.legendItem}>
            <div className={`${styles.dot} ${styles[l.type]}`} />
            {l.label}
          </div>
        ))}
      </div>

      {/* Mobile day pagination — hidden on desktop */}
      <div className={styles.paginator}>
        <button className={styles.pageBtn} onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}>‹</button>
        <span className={styles.pageLabel}>{label}</span>
        <button className={styles.pageBtn} onClick={() => setPage(p => Math.min(PAGES.length - 1, p + 1))} disabled={page === PAGES.length - 1}>›</button>
      </div>

      {/* Mobile: 3-day paginated grid */}
      <div className={`${styles.tableWrap} ${styles.mobileTable}`}>
        <div className={styles.grid} style={{ gridTemplateColumns: `56px repeat(${indices.length}, 1fr)` }}>
          <div />
          {indices.map(i => (
            <div key={i} className={styles.dayHdr}>
              <span className={styles.dayShort}>{DAYS[i]}</span>
              <span className={styles.dayFull}>{DAYS_FULL[i]}</span>
            </div>
          ))}
          {SLOTS.map(slot => (
            <>
              <div key={slot.label} className={styles.timeLabel}>{slot.label}</div>
              {indices.map(i => (
                <div key={i} className={`${styles.cell} ${styles[slot.blocks[i]]}`}>
                  {slot.texts[i]}
                </div>
              ))}
            </>
          ))}
        </div>
      </div>

      {/* Desktop: all-7-days grid */}
      <div className={`${styles.tableWrap} ${styles.desktopTable}`}>
        <div className={styles.grid} style={{ gridTemplateColumns: `72px repeat(7, 1fr)` }}>
          <div />
          {DAYS.map(d => (
            <div key={d} className={styles.dayHdr}>
              <span className={styles.dayShort}>{d}</span>
            </div>
          ))}
          {SLOTS.map(slot => (
            <>
              <div key={slot.label} className={styles.timeLabel}>{slot.label}</div>
              {slot.blocks.map((b, i) => (
                <div key={i} className={`${styles.cell} ${styles[b]}`}>
                  {slot.texts[i]}
                </div>
              ))}
            </>
          ))}
        </div>
      </div>

      <div className={styles.rule}>
        <b>Iron Rule:</b> Digi Job owns weekdays. Ventures get evenings + Saturdays. Health owns mornings. Rest is maintenance, not laziness.
      </div>
    </div>
  )
}
