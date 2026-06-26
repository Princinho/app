import styles from './ScheduleView.module.css'

const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']

type BlockType = 'health' | 'work' | 'learn' | 'biz' | 'family' | 'rest'

interface Slot { label: string; blocks: BlockType[]; texts: string[] }

const SLOTS: Slot[] = [
  { label: '5–6am',  blocks: ['health','health','health','health','health','rest','rest'],       texts: ['Workout','Workout','Workout','Workout','Workout','Sleep in','Sleep in'] },
  { label: '6–7am',  blocks: ['health','health','health','health','health','health','learn'],    texts: ['Steps/Med','Steps/Med','Steps/Med','Steps/Med','Steps/Med','Run','Read'] },
  { label: '7–9am',  blocks: ['work','work','work','work','work','biz','learn'],                 texts: ['Digi Job','Digi Job','Digi Job','Digi Job','Digi Job','AdjaMark','Study'] },
  { label: '9–12pm', blocks: ['work','work','work','work','work','biz','learn'],                 texts: ['Digi Job','Digi Job','Digi Job','Digi Job','Digi Job','Ventures','Bachelor'] },
  { label: '12–1pm', blocks: ['rest','rest','rest','rest','rest','rest','rest'],                 texts: ['Lunch','Lunch','Lunch','Lunch','Lunch','Lunch','Lunch'] },
  { label: '1–5pm',  blocks: ['work','work','work','work','work','biz','family'],                texts: ['Digi Job','Digi Job','Digi Job','Digi Job','Digi Job','Content','Family'] },
  { label: '5–7pm',  blocks: ['learn','biz','learn','biz','learn','health','health'],            texts: ['Study','AdjaMark','Study','Nickel','Study','Tennis','Swim'] },
  { label: '7–9pm',  blocks: ['family','learn','family','biz','rest','family','rest'],           texts: ['Mum/Boy','Read','Brother','Ventures','Rest','Social','Plan Wk'] },
]

const LEGEND: { type: BlockType; label: string }[] = [
  { type: 'health', label: 'Health' },
  { type: 'work', label: 'Digi Job' },
  { type: 'learn', label: 'Learning' },
  { type: 'biz', label: 'Ventures' },
  { type: 'family', label: 'People' },
  { type: 'rest', label: 'Rest' },
]

export function ScheduleView() {
  return (
    <div className={styles.wrap}>
      <div className={styles.legend}>
        {LEGEND.map(l => <div key={l.type} className={styles.legendItem}><div className={`${styles.dot} ${styles[l.type]}`}/>{l.label}</div>)}
      </div>
      <div className={styles.tableWrap}>
        <div className={styles.grid}>
          <div />
          {DAYS.map(d => <div key={d} className={styles.dayHdr}>{d}</div>)}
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
