import { useState } from 'react'
import { Header } from './components/Header'
import { BottomNav } from './components/BottomNav'
import { PillarsView } from './views/PillarsView'
import { FireView } from './views/FireView'
import { ScheduleView } from './views/ScheduleView'
import { AdvisorView } from './views/AdvisorView'
import { FinanceView } from './views/FinanceView'
import { LifeOSContext } from './hooks/LifeOSContext'
import { useLifeOSInternal } from './hooks/useLifeOSInternal'
import './App.css'

function AppInner() {
  const [tab, setTab] = useState('pillars')

  return (
    <div className="app-shell">
      <Header />
      <main className="app-main">
        {tab === 'pillars'  && <PillarsView />}
        {tab === 'fire'     && <FireView />}
        {tab === 'finance'  && <FinanceView />}
        {tab === 'schedule' && <ScheduleView />}
        {tab === 'advisor'  && <AdvisorView />}
      </main>
      <BottomNav active={tab} onChange={setTab} />
    </div>
  )
}

export default function App() {
  const store = useLifeOSInternal()
  return (
    <LifeOSContext.Provider value={store}>
      <AppInner />
    </LifeOSContext.Provider>
  )
}
