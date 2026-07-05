export interface MonthPlan {
  month: string
  label: string
  income: number
  needs: number
  debt: number
  moto: number
  motoCum: number
  tuition: number
  emergency: number
  emergencyCum: number
  notes?: string
}

export const FINANCE_PLAN: MonthPlan[] = [
  { month: '2026-07', label: 'Jul 2026', income: 400000, needs: 120000, debt: 75000, moto: 150000, motoCum: 150000, tuition: 0,      emergency: 55000,  emergencyCum: 55000  },
  { month: '2026-08', label: 'Aug 2026', income: 400000, needs: 120000, debt: 75000, moto: 150000, motoCum: 300000, tuition: 0,      emergency: 55000,  emergencyCum: 110000 },
  { month: '2026-09', label: 'Sep 2026', income: 400000, needs: 120000, debt: 0,     moto: 113000, motoCum: 413000, tuition: 167000, emergency: 0,       emergencyCum: 110000 },
  { month: '2026-10', label: 'Oct 2026', income: 400000, needs: 120000, debt: 0,     moto: 150000, motoCum: 563000, tuition: 0,      emergency: 130000,  emergencyCum: 240000 },
  { month: '2026-11', label: 'Nov 2026', income: 400000, needs: 120000, debt: 0,     moto: 150000, motoCum: 713000, tuition: 0,      emergency: 130000,  emergencyCum: 370000 },
  { month: '2026-12', label: 'Dec 2026', income: 400000, needs: 120000, debt: 0,     moto: 187000, motoCum: 900000, tuition: 0,      emergency: 0,       emergencyCum: 370000 },
  { month: '2027-01', label: 'Jan 2027', income: 400000, needs: 120000, debt: 0,     moto: 0,      motoCum: 900000, tuition: 167000, emergency: 113000,  emergencyCum: 483000 },
]

export const DEBT_TOTAL = 150000
export const MOTO_TOTAL = 900000
export const EMERGENCY_TARGET = 480000
export const TUITION_TARGET = 334000
