import type { ImpactSource, ImpactStat } from '@/content/types'

/** What approved visit reports add up to. */
export type ReportTotals = Record<ImpactSource, number>

/**
 * Adds approved visit reports to the impact figures. Each figure's own value
 * is the starting total (everything before reports were kept); a figure with
 * no source is a fixed number and is left alone.
 */
export function applyReportTotals(stats: ImpactStat[], totals: ReportTotals): ImpactStat[] {
  return stats.map((stat) =>
    stat.source ? { ...stat, value: stat.value + (totals[stat.source] ?? 0) } : stat,
  )
}
