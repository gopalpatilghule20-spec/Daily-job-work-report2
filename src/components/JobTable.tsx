import { ArrowDown, ArrowUp, ArrowUpDown, Pencil, Trash2, Check, Clock, Plus } from 'lucide-react';
import { JobSummary, JobWorkRecord, SortConfig, SortField } from '../types/job';
import { formatWeight, getDispatchCountdown, getMaterialSwatch } from '../utils/jobLogic';
import { TableViewMode } from './FilterToolbar';

interface JobTableProps {
  jobs: JobWorkRecord[];
  summary: JobSummary;
  sort: SortConfig;
  viewMode: TableViewMode;
  loading: boolean;
  isFiltered: boolean;
  monthLabel?: string;
  onSort: (field: SortField) => void;
  onToggleDispatch: (job: JobWorkRecord) => void;
  onEdit: (job: JobWorkRecord, focusField?: 'name' | 'weight') => void;
  onDelete: (job: JobWorkRecord) => void;
  onAddFirst: () => void;
  onClearFilters: () => void;
}

const COLUMNS: Array<{ field: SortField; label: string; align?: 'left' | 'right' | 'center'; width?: string }> = [
  { field: 'date', label: 'Date', align: 'left', width: 'w-[100px]' },
  { field: 'name', label: 'Name', align: 'left' },
  { field: 'partyName', label: 'Party name', align: 'left' },
  { field: 'material', label: 'Material', align: 'left' },
  { field: 'quantity', label: 'Quantity', align: 'right', width: 'w-[86px]' },
  { field: 'machine', label: 'Machine', align: 'left', width: 'w-[94px]' },
  { field: 'weight', label: 'Weight (g)', align: 'right', width: 'w-[112px]' },
  { field: 'dispatchDate', label: 'Dispatch date', align: 'left', width: 'w-[126px]' },
  { field: 'dispatch', label: 'Dispatch', align: 'left', width: 'w-[96px]' },
];

export function JobTable({
  jobs,
  summary,
  sort,
  viewMode,
  loading,
  isFiltered,
  monthLabel,
  onSort,
  onToggleDispatch,
  onEdit,
  onDelete,
  onAddFirst,
  onClearFilters,
}: JobTableProps) {
  const isSheet = viewMode === 'sheet';

  const renderSortIcon = (field: SortField) => {
    if (sort.field !== field) {
      return <ArrowUpDown className="w-3.5 h-3.5 text-zinc-400 dark:text-zinc-500 shrink-0" aria-hidden="true" />;
    }
    return sort.direction === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-zinc-900 dark:text-zinc-100 shrink-0" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-zinc-900 dark:text-zinc-100 shrink-0" aria-hidden="true" />
    );
  };

  if (loading) {
    return (
      <div className="bg-white border border-zinc-200 dark:bg-[#171A21] dark:border-[#2A303D] overflow-hidden" aria-busy="true" aria-label="Loading job entries">
        <div className="h-10 bg-[#FFD966] border-b border-zinc-900/15" />
        <div className="divide-y divide-zinc-200 dark:divide-[#2A303D]">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-11 px-4 flex items-center gap-4 animate-pulse">
              <div className="h-3.5 w-20 bg-zinc-200 dark:bg-zinc-700" />
              <div className="h-3.5 w-28 bg-zinc-200 dark:bg-zinc-700" />
              <div className="h-3.5 w-24 bg-zinc-100 dark:bg-zinc-800" />
              <div className="h-3.5 w-24 bg-zinc-200 dark:bg-zinc-700" />
              <div className="h-3.5 w-12 bg-zinc-100 dark:bg-zinc-800 ml-auto" />
              <div className="h-3.5 w-16 bg-zinc-200 dark:bg-zinc-700" />
              <div className="h-3.5 w-16 bg-zinc-200 dark:bg-zinc-700" />
              <div className="h-3.5 w-20 bg-zinc-100 dark:bg-zinc-800" />
              <div className="h-3.5 w-14 bg-zinc-100 dark:bg-zinc-800" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`print-sheet-wrapper bg-white dark:bg-[#171A21] overflow-hidden ${
        isSheet ? 'border border-zinc-900 dark:border-zinc-500' : 'border border-zinc-200 dark:border-[#2A303D]'
      }`}
    >
      {/* Amber-gold spreadsheet banner matching the uploaded sheet */}
      <div
        className={`sheet-banner px-4 py-2.5 bg-[#FFD966] flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 ${
          isSheet ? 'border-b border-zinc-900 justify-center' : 'border-b border-zinc-900/15'
        }`}
      >
        <h2
          className={`text-sm font-semibold text-zinc-900 tracking-tight ${
            isSheet ? 'text-center text-base' : ''
          }`}
        >
          {monthLabel ? `${monthLabel} · Daily Job Work Report` : 'Daily Job Work Report'}
        </h2>
        {!isSheet && (
          <span className="text-xs text-zinc-800 font-mono tabular-nums whitespace-nowrap shrink-0 no-print">
            {summary.totalJobs} {summary.totalJobs === 1 ? 'row' : 'rows'} · {formatWeight(summary.totalWeight)} g
          </span>
        )}
      </div>

      {jobs.length === 0 ? (
        <div className="py-16 px-6 text-center">
          <p className="text-base font-medium text-zinc-900 dark:text-zinc-100">
            {isFiltered ? 'No jobs match your current filters' : 'No job entries yet'}
          </p>
          <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
            {isFiltered
              ? 'Try widening the date range, clearing the search box, or resetting filters.'
              : 'Add your first Daily Job Work entry to start tracking dispatch dates, machines, and weights.'}
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            {isFiltered ? (
              <button
                type="button"
                onClick={onClearFilters}
                className="px-4 py-2 text-sm font-medium bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-[#FFD966] dark:text-zinc-950 dark:hover:bg-amber-300 transition-colors cursor-pointer"
              >
                Clear filters
              </button>
            ) : (
              <button
                type="button"
                onClick={onAddFirst}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-[#FFD966] dark:text-zinc-950 dark:hover:bg-amber-300 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add first job</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className={`w-full text-sm border-collapse ${isSheet ? 'min-w-[860px]' : 'min-w-[960px]'}`}>
            <thead>
              <tr
                className={
                  isSheet
                    ? 'bg-white border-b border-zinc-900 dark:bg-[#171A21] dark:border-zinc-500'
                    : 'bg-zinc-50 border-b border-zinc-200 dark:bg-[#1F242E] dark:border-[#2A303D]'
                }
              >
                {COLUMNS.map((col) => {
                  const alignClass = isSheet
                    ? 'text-center'
                    : col.align === 'right'
                      ? 'text-right'
                      : 'text-left';
                  return (
                    <th
                      key={col.field}
                      scope="col"
                      className={`px-3 py-2.5 text-xs font-semibold text-zinc-700 dark:text-zinc-200 whitespace-nowrap ${col.width ?? ''} ${alignClass} ${
                        isSheet ? 'border-r border-zinc-400 dark:border-zinc-600 text-zinc-900 dark:text-zinc-100 font-medium' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSort(col.field)}
                        aria-label={`Sort by ${col.label}`}
                        className={`inline-flex items-center gap-1 hover:text-zinc-950 dark:hover:text-white transition-colors cursor-pointer ${
                          !isSheet && col.align === 'right' ? 'flex-row-reverse' : ''
                        }`}
                      >
                        <span>{isSheet && col.field === 'weight' ? 'weight' : col.label}</span>
                        <span className="no-print">{renderSortIcon(col.field)}</span>
                      </button>
                    </th>
                  );
                })}
                <th
                  scope="col"
                  className={`no-print px-3 py-2.5 text-xs font-semibold text-zinc-700 dark:text-zinc-200 whitespace-nowrap w-[80px] ${
                    isSheet ? 'text-center text-zinc-900 dark:text-zinc-100 font-medium' : 'text-right'
                  }`}
                >
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className={isSheet ? 'divide-y divide-zinc-400 dark:divide-zinc-600' : 'divide-y divide-zinc-200 dark:divide-[#2A303D]'}>
              {jobs.map((job, idx) => {
                const isDone = job.dispatch === 'done';
                const hasWeight = job.weight !== null && job.weight > 0;
                const swatch = getMaterialSwatch(job.material);
                const cellBorder = isSheet ? 'border-r border-zinc-400 dark:border-zinc-600' : '';
                const zebraBg =
                  isSheet && idx % 2 === 1
                    ? 'bg-zinc-100/80 dark:bg-[#1E232D]'
                    : 'bg-white dark:bg-[#171A21]';
                const countdown =
                  !isDone && job.dispatchDate ? getDispatchCountdown(job.dispatchDate) : null;
                const countdownToneClass =
                  countdown?.tone === 'overdue'
                    ? 'text-red-600 dark:text-red-400 font-medium'
                    : countdown?.tone === 'today' || countdown?.tone === 'soon'
                      ? 'text-amber-700 dark:text-amber-400 font-medium'
                      : 'text-zinc-500 dark:text-zinc-400';

                return (
                  <tr
                    key={job.id}
                    data-testid="job-row"
                    className={`${zebraBg} hover:bg-amber-50/60 dark:hover:bg-amber-500/10 transition-colors group`}
                  >
                    {/* Date */}
                    <td
                      className={`px-3 py-2.5 font-mono text-xs tabular-nums text-zinc-800 dark:text-zinc-200 whitespace-nowrap ${cellBorder} ${
                        isSheet ? 'text-center' : ''
                      }`}
                    >
                      {job.date}
                    </td>

                    {/* Name */}
                    <td
                      className={`px-3 py-2.5 font-medium text-zinc-900 dark:text-zinc-50 whitespace-nowrap ${cellBorder} ${
                        isSheet ? 'text-center font-normal' : ''
                      }`}
                    >
                      <span>{job.name}</span>
                      {!isSheet && job.notes && (
                        <span
                          className="block text-xs font-normal text-zinc-500 dark:text-zinc-400 max-w-[190px] truncate"
                          title={job.notes}
                        >
                          {job.notes}
                        </span>
                      )}
                    </td>

                    {/* Party name */}
                    <td
                      className={`px-3 py-2.5 text-zinc-600 dark:text-zinc-300 whitespace-nowrap ${cellBorder} ${
                        isSheet ? 'text-center text-zinc-900 dark:text-zinc-100' : ''
                      }`}
                    >
                      {job.partyName || (isSheet ? '' : <span className="text-zinc-300 dark:text-zinc-600">—</span>)}
                    </td>

                    {/* Material */}
                    <td
                      className={`px-3 py-2.5 text-zinc-800 dark:text-zinc-200 whitespace-nowrap ${cellBorder} ${
                        isSheet ? 'text-center' : ''
                      }`}
                    >
                      {isSheet ? (
                        job.material
                      ) : (
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0 border border-zinc-400/50"
                            style={{ backgroundColor: swatch }}
                            aria-hidden="true"
                          />
                          <span>{job.material}</span>
                        </span>
                      )}
                    </td>

                    {/* Quantity */}
                    <td
                      className={`px-3 py-2.5 font-mono text-xs tabular-nums text-zinc-800 dark:text-zinc-200 whitespace-nowrap ${cellBorder} ${
                        isSheet ? 'text-center' : 'text-right'
                      }`}
                    >
                      {job.quantity !== null ? job.quantity : isSheet ? '' : <span className="text-zinc-300 dark:text-zinc-600">—</span>}
                    </td>

                    {/* Machine */}
                    <td
                      className={`px-3 py-2.5 font-mono text-xs text-zinc-700 dark:text-zinc-300 whitespace-nowrap ${cellBorder} ${
                        isSheet ? 'text-center text-zinc-900 dark:text-zinc-100' : ''
                      }`}
                    >
                      {job.machine}
                    </td>

                    {/* Weight (editable once part is ready) */}
                    <td
                      className={`px-3 py-2.5 font-mono text-xs tabular-nums text-zinc-900 dark:text-zinc-50 whitespace-nowrap ${cellBorder} ${
                        isSheet ? 'text-center font-normal' : 'text-right font-medium'
                      }`}
                    >
                      {hasWeight ? (
                        isSheet ? job.weight : formatWeight(job.weight as number)
                      ) : isSheet ? (
                        ''
                      ) : (
                        <button
                          type="button"
                          onClick={() => onEdit(job, 'weight')}
                          className="font-sans text-xs font-normal text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-amber-300 underline decoration-dotted underline-offset-4 cursor-pointer"
                        >
                          Add weight
                        </button>
                      )}
                    </td>

                    {/* Dispatch date + days remaining countdown */}
                    <td
                      className={`px-3 py-2.5 whitespace-nowrap ${cellBorder} ${
                        isSheet ? 'text-center font-mono text-xs text-zinc-900 dark:text-zinc-100' : ''
                      }`}
                    >
                      {job.dispatchDate ? (
                        isSheet ? (
                          job.dispatchDate
                        ) : (
                          <div>
                            <span className="block font-mono text-xs tabular-nums text-zinc-800 dark:text-zinc-200">
                              {job.dispatchDate}
                            </span>
                            {countdown && (
                              <span
                                data-testid="row-dispatch-countdown"
                                className={`block text-[11px] leading-tight mt-0.5 tabular-nums ${countdownToneClass}`}
                              >
                                {countdown.label}
                              </span>
                            )}
                          </div>
                        )
                      ) : isSheet ? (
                        ''
                      ) : (
                        <span className="text-zinc-300 dark:text-zinc-600">—</span>
                      )}
                    </td>

                    {/* Dispatch toggle */}
                    <td
                      className={`px-3 py-2.5 whitespace-nowrap ${cellBorder} ${
                        isSheet ? 'text-center' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleDispatch(job)}
                        aria-label={`Mark ${job.name} job on ${job.date} as ${isDone ? 'pending' : 'done'}`}
                        title="Click to toggle dispatch status"
                        className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer hover:underline underline-offset-4 ${
                          isDone
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {!isSheet &&
                          (isDone ? (
                            <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          ))}
                        <span>{job.dispatch}</span>
                      </button>
                    </td>

                    {/* Row actions */}
                    <td className="no-print px-3 py-2 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => onEdit(job, 'name')}
                          aria-label={`Edit ${job.name} job on ${job.date}`}
                          className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-[#282E3B] transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(job)}
                          aria-label={`Delete ${job.name} job on ${job.date}`}
                          className="p-1.5 text-zinc-500 hover:text-red-700 hover:bg-red-50 dark:text-zinc-400 dark:hover:text-red-400 dark:hover:bg-red-950/50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>

            {/* Totals footer row */}
            <tfoot>
              <tr
                className={
                  isSheet
                    ? 'bg-amber-50 border-t-2 border-zinc-900 dark:bg-amber-500/15 dark:border-zinc-500 font-semibold'
                    : 'bg-zinc-50 border-t border-zinc-200 dark:bg-[#1F242E] dark:border-[#2A303D] font-semibold'
                }
              >
                <td
                  colSpan={4}
                  className={`px-3 py-2.5 text-xs text-zinc-700 dark:text-zinc-200 ${
                    isSheet ? 'border-r border-zinc-400 dark:border-zinc-600 text-right' : ''
                  }`}
                >
                  {monthLabel ? `${monthLabel} total` : 'Total'} ({summary.totalJobs}{' '}
                  {summary.totalJobs === 1 ? 'job' : 'jobs'})
                </td>
                <td
                  className={`px-3 py-2.5 font-mono text-xs tabular-nums text-zinc-900 dark:text-zinc-50 ${
                    isSheet ? 'border-r border-zinc-400 dark:border-zinc-600 text-center' : 'text-right'
                  }`}
                >
                  {summary.totalQuantity}
                </td>
                <td
                  className={`px-3 py-2.5 text-xs text-zinc-500 dark:text-zinc-400 ${
                    isSheet ? 'border-r border-zinc-400 dark:border-zinc-600 text-center' : ''
                  }`}
                >
                  —
                </td>
                <td
                  className={`px-3 py-2.5 font-mono text-xs tabular-nums text-zinc-900 dark:text-zinc-50 whitespace-nowrap ${
                    isSheet ? 'border-r border-zinc-400 dark:border-zinc-600 text-center' : 'text-right'
                  }`}
                >
                  {formatWeight(summary.totalWeight)}
                  {!isSheet && <span className="ml-0.5 text-zinc-500 dark:text-zinc-400 font-normal">g</span>}
                </td>
                <td
                  className={`px-3 py-2.5 text-xs text-zinc-500 dark:text-zinc-400 ${
                    isSheet ? 'border-r border-zinc-400 dark:border-zinc-600 text-center' : ''
                  }`}
                >
                  —
                </td>
                <td
                  className={`px-3 py-2.5 text-xs font-mono tabular-nums text-zinc-700 dark:text-zinc-200 whitespace-nowrap ${
                    isSheet ? 'border-r border-zinc-400 dark:border-zinc-600 text-center' : ''
                  }`}
                >
                  {summary.doneCount}/{summary.totalJobs}
                </td>
                <td className="no-print px-3 py-2.5" />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}
