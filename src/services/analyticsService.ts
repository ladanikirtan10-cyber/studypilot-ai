import type { AnalyticsReport } from '@/types'
import { request } from './apiClient'
import { pick } from './config'
import { db } from './mock/db'
import { buildReport } from './mock/engine/analytics'
import { wait } from './mock/latency'

export interface AnalyticsService {
  report(): Promise<AnalyticsReport>
}
const live: AnalyticsService = { report: () => request('/analytics/report') }
const mock: AnalyticsService = {
  async report() {
    await wait(220)
    return buildReport(db(), db().settings.appearance.weekStart)
  },
}
export const analyticsService = pick(live, mock)
