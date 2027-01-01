import { JobSummary } from '../types/job';
import { formatWeight } from '../utils/jobLogic';

interface SummaryStripProps {
  summary: JobSummary;
  totalUnfilteredCount: number;
  isFiltered: boolean;
}

export function SummaryStrip({
  summary,
  totalUnfilteredCount,
  isFiltered,
}: SummaryStripProps) {
  return (
    <section
      aria-label="Job report totals"
      className="bg-white border border-zinc-200 dark:bg-[#171A21] dark:border-[#2A303D] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-zinc-200 dark:divide-[#2A303D]"
    >
      <div className="px-4 sm:px-5 py-4 lg:border-r border-zinc-200 dark:border-[#2A303D]">
        <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Total jobs</p>
        <p
          data-testid="kpi-total-jobs"
          className="mt-1 text-2xl font-semibold font-mono tabular-nums text-zinc-900 dark:text-zinc-50"
        >
          {summary.totalJobs}
        </p>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
          {isFiltered
            ? `of ${totalUnfilteredCount} total records`
            : 'Active ledger entries'}
        </p>
      </div>

      <div className="px-4 sm:px-5 py-4 border-l border-zinc-200 dark:border-[#2A303D] lg:border-l-0 lg:border-r">
        <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Total weight</p>
        <p
          data-testid="kpi-total-weight"
          className="mt-1 text-2xl font-semibold font-mono tabular-nums text-zinc-900 dark:text-zinc-50"
        >
          {formatWeight(summary.totalWeight)}
          <span className="ml-1 text-sm font-normal text-zinc-500 dark:text-zinc-400">g</span>
        </p>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
          {summary.unweighedJobs > 0
            ? `${summary.unweighedJobs} awaiting weight`
            : `Avg ${formatWeight(summary.averageWeight)} g per job`}
        </p>
      </div>

      <div className="px-4 sm:px-5 py-4 lg:border-r border-zinc-200 dark:border-[#2A303D]">
        <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Recorded quantity</p>
        <p
          data-testid="kpi-total-qty"
          className="mt-1 text-2xl font-semibold font-mono tabular-nums text-zinc-900 dark:text-zinc-50"
        >
          {summary.totalQuantity}
          <span className="ml-1 text-sm font-normal text-zinc-500 dark:text-zinc-400">pcs</span>
        </p>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
          Across {summary.jobsWithQuantity} {summary.jobsWithQuantity === 1 ? 'entry' : 'entries'} with qty
        </p>
      </div>

      <div className="px-4 sm:px-5 py-4 border-l border-zinc-200 dark:border-[#2A303D] lg:border-l-0 min-w-0">
        <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Dispatch status</p>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 font-mono tabular-nums">
          <span className="inline-flex items-baseline gap-1.5">
            <span
              data-testid="kpi-done-count"
              className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50"
            >
              {summary.doneCount}
            </span>
            <span className="text-xs font-sans font-medium text-emerald-700 dark:text-emerald-400">done</span>
          </span>
          <span aria-hidden="true" className="text-zinc-300 dark:text-zinc-600 hidden sm:inline">/</span>
          <span className="inline-flex items-baseline gap-1.5">
            <span
              data-testid="kpi-pending-count"
              className={`text-lg font-semibold ${
                summary.pendingCount > 0
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-zinc-400 dark:text-zinc-500'
              }`}
            >
              {summary.pendingCount}
            </span>
            <span className="text-xs font-sans text-zinc-500 dark:text-zinc-400">pending</span>
          </span>
        </div>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
          {summary.totalJobs === 0
            ? 'No entries in view'
            : summary.overdueCount > 0
              ? `${Math.round((summary.doneCount / summary.totalJobs) * 100)}% dispatched · ${summary.overdueCount} overdue`
              : summary.dueTodayCount > 0
                ? `${Math.round((summary.doneCount / summary.totalJobs) * 100)}% dispatched · ${summary.dueTodayCount} due today`
                : `${Math.round((summary.doneCount / summary.totalJobs) * 100)}% dispatched`}
        </p>
      </div>
    </section>
  );
}
