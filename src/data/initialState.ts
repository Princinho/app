import type { Pillar } from './types'

export const INITIAL_PILLARS: Pillar[] = [
  {
    id: 'career',
    icon: '💼',
    name: 'Career',
    color: '#4a9eff',
    quests: [
      { id: 'c1', pillarId: 'career', name: 'Collect Cognitive Factory attestation', meta: 'In person — needed for Digi Job start July 1', xp: 50, priority: 'urgent', status: 'in-progress' },
      { id: 'c2', pillarId: 'career', name: 'Confirm Arias Consulting attestation', meta: 'Email sent to Kernan — follow up if no reply by Monday', xp: 50, priority: 'urgent', status: 'in-progress' },
      { id: 'c3', pillarId: 'career', name: 'Crush first 90 days at Digi Job', meta: 'Starting July 1 — be the one they brag about', xp: 200, priority: 'urgent', status: 'not-started' },
      { id: 'c4', pillarId: 'career', name: 'Identify & solve a Digi Job pain point proactively', meta: 'Before being asked. Reputation is built in week 1.', xp: 80, priority: 'high', status: 'not-started' },
    ],
  },
  {
    id: 'ventures',
    icon: '🚀',
    name: 'Ventures',
    color: '#f4b942',
    quests: [
      { id: 'v1', pillarId: 'ventures', name: 'AdjaMark: close 1M CFA investment round', meta: 'Pitch deck ready. 4 options. Lead with Option A or D.', xp: 300, priority: 'high', status: 'in-progress' },
      { id: 'v2', pillarId: 'ventures', name: 'AdjaMark: fix conversion rate tracking anomaly', meta: '0% shown in dashboard despite 164 orders — fix before investor sees it', xp: 60, priority: 'urgent', status: 'not-started' },
      { id: 'v3', pillarId: 'ventures', name: 'AdjaMark: stabilize stock with raised capital', meta: 'Goal: go from ~1.5M to 4M CFA/month', xp: 200, priority: 'high', status: 'not-started' },
      { id: 'v4', pillarId: 'ventures', name: 'Nickel Cleaning: acquire 2 new clients', meta: 'Referrals first. Cheapest acquisition channel.', xp: 80, priority: 'high', status: 'not-started' },
      { id: 'v5', pillarId: 'ventures', name: 'Tepenye: write housing cost model', meta: 'After AdjaMark is stable. Sequence matters.', xp: 100, priority: 'med', status: 'not-started' },
      { id: 'v6', pillarId: 'ventures', name: 'Record 1 phone review video (Togolese market)', meta: 'Simple. Useful. Shareable. No excuse not to start.', xp: 40, priority: 'med', status: 'not-started' },
      { id: 'v7', pillarId: 'ventures', name: 'Oranch: run first small ag experiment', meta: 'Plant seeds. Learn before scaling.', xp: 60, priority: 'low', status: 'not-started' },
    ],
  },
  {
    id: 'learning',
    icon: '🧠',
    name: 'Learning',
    color: '#7c6fcd',
    quests: [
      { id: 'l1', pillarId: 'learning', name: "Get Defitech eval result & enroll", meta: "Submitted records June 23. Follow up if no word by end of week.", xp: 150, priority: 'urgent', status: 'in-progress' },
      { id: 'l2', pillarId: 'learning', name: "If not Defitech — find another school immediately", meta: "A bachelor is a bachelor. Stop filtering by prestige.", xp: 30, priority: 'high', status: 'not-started' },
      { id: 'l3', pillarId: 'learning', name: 'Read 20 minutes daily', meta: 'Business, finance, or tech. Non-negotiable.', xp: 10, priority: 'high', status: 'not-started' },
      { id: 'l4', pillarId: 'learning', name: 'Weekly 2hr skill-up session', meta: 'React, .NET, or business skills. Calendar block it.', xp: 20, priority: 'med', status: 'not-started' },
      { id: 'l5', pillarId: 'learning', name: "Enroll in Master's after bachelor's complete", meta: 'Long game. Plan now, execute later.', xp: 50, priority: 'low', status: 'not-started' },
    ],
  },
  {
    id: 'health',
    icon: '🏋️',
    name: 'Body',
    color: '#4eca8b',
    quests: [
      { id: 'h1', pillarId: 'health', name: 'Daily workout (Mon–Fri mornings)', meta: '5am–6am. Before everything else.', xp: 15, priority: 'high', status: 'not-started' },
      { id: 'h2', pillarId: 'health', name: '10,000 steps daily', meta: 'Phone pedometer. Simple tracker.', xp: 10, priority: 'high', status: 'not-started' },
      { id: 'h3', pillarId: 'health', name: 'Daily meditation (10 min)', meta: 'Insight Timer — free. Morning or before sleep.', xp: 10, priority: 'med', status: 'not-started' },
      { id: 'h4', pillarId: 'health', name: 'Learn to swim', meta: 'Find a pool in Lomé. One lesson/week.', xp: 80, priority: 'med', status: 'not-started' },
      { id: 'h5', pillarId: 'health', name: 'Play tennis weekly', meta: 'Network AND fitness. Two birds, one court.', xp: 40, priority: 'med', status: 'not-started' },
    ],
  },
  {
    id: 'wealth',
    icon: '💰',
    name: 'Wealth',
    color: '#ff8c42',
    quests: [
      { id: 'w1', pillarId: 'wealth', name: 'Buy headphones + charging cable', meta: 'This week. Small win, big daily comfort.', xp: 15, priority: 'high', status: 'not-started' },
      { id: 'w2', pillarId: 'wealth', name: 'Buy new computer + monitor', meta: 'First Digi Job paycheck. Unlocks AdjaMark work.', xp: 50, priority: 'high', status: 'not-started' },
      { id: 'w3', pillarId: 'wealth', name: 'Start motorbike savings (goal: Dec 2026)', meta: 'Work moves end of year. Calculate monthly target now.', xp: 60, priority: 'high', status: 'not-started' },
      { id: 'w4', pillarId: 'wealth', name: 'Weekly income/expense tracking', meta: "You can't grow what you don't measure.", xp: 20, priority: 'high', status: 'not-started' },
      { id: 'w5', pillarId: 'wealth', name: 'Hit 1,000,000 XOF milestone', meta: 'First financial boss battle. Track monthly.', xp: 500, priority: 'med', status: 'not-started' },
    ],
  },
  {
    id: 'people',
    icon: '❤️',
    name: 'People',
    color: '#e86fa3',
    quests: [
      { id: 'p1', pillarId: 'people', name: 'Weekly call with mum', meta: "She's counting on you. Non-negotiable.", xp: 20, priority: 'high', status: 'not-started' },
      { id: 'p2', pillarId: 'people', name: "Help brother with job search", meta: 'CV review, connections, referrals. This week.', xp: 50, priority: 'high', status: 'not-started' },
      { id: 'p3', pillarId: 'people', name: 'Be present for small boy', meta: 'Regular quality time. Cannot be bought back.', xp: 30, priority: 'high', status: 'not-started' },
      { id: 'p4', pillarId: 'people', name: '2 new meaningful connections per week', meta: 'Tennis club, Digi Job, events. Quality over quantity.', xp: 20, priority: 'med', status: 'not-started' },
      { id: 'p5', pillarId: 'people', name: 'Monthly alignment meeting with Raouf (hospital)', meta: 'Long game. Stay aligned.', xp: 30, priority: 'low', status: 'not-started' },
    ],
  },
]
