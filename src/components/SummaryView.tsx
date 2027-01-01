import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, Plus, X } from 'lucide-react';
import { JobWorkRecord } from '../types/job';
import {
  computeSummary,
  filterJobsByPeriod,
  formatWeight,
  getAvailableYears,
  getMaterialSwatch,
  groupByDate,
  groupByMachine,
  groupByMaterial,
  groupByMonth,
  groupByOperator,
  groupByYear,
} from '../utils/jobLogic';

type ChartGranularity = 'date' | 'month' | 'year';

const MONTH_OPTIONS = [
  { value: '01', label: 'January' },
  { value: '02', label: 'February' },
  { value: '03', label: 'March' },
  { value: '04', label: 'April' },
  { value: '05', label: 'May' },
  { value: '06', label: 'June' },
  { value: '07', label: 'July' },
  { value: '08', label: 'August' },
  { value: '09', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];

interface SummaryViewProps {
  jobs: JobWorkRecord[];
  allJobs?: JobWorkRecord[];
  selectedMonth?: string;
  isDark?: boolean;
  onFilterByMachine: (machine: string) => void;
  onFilterByMaterial: (material: string) => void;
  onFilterByOperator: (operator: string) => void;
  onAddFirst?: () => void;
}

export function SummaryView({
  jobs,
  allJobs,
  selectedMonth = 'all',
  isDark = false,
  onFilterByMachine,
  onFilterByMaterial,
  onFilterByOperator,
  onAddFirst,
}: SummaryViewProps) {
  const machineColors: Record<string, string> = {
    gtmax: isDark ? '#E4E4E7' : '#18181B',
    xle: isDark ? '#FBBF24' : '#D97706',
    x1: isDark ? '#34D399' : '#16A34A',
  };
  const chartGridColor = isDark ? '#2A303D' : '#E4E4E7';
  const chartAxisColor = isDark ? '#3F4758' : '#D4D4D8';
  const chartTickColor = isDark ? '#A1A8B8' : '#52525B';
  const chartMachineTickColor = isDark ? '#E4E4E7' : '#18181B';
  const tooltipStyle = {
    backgroundColor: isDark ? '#171A21' : '#FFFFFF',
    border: `1px solid ${isDark ? '#343B4A' : '#D4D4D8'}`,
    borderRadius: '0px',
    color: isDark ? '#F4F4F5' : '#18181B',
    fontSize: '12px',
    fontFamily: 'JetBrains Mono',
  };
  const tooltipCursorMain = { fill: isDark ? '#FBBF24' : '#FEF3C7', opacity: isDark ? 0.12 : 0.45 };
  const tooltipCursorNeutral = { fill: isDark ? '#282E3B' : '#F4F4F5', opacity: isDark ? 0.6 : 1 };
  const chartSourceJobs = allJobs ?? jobs;
  const [granularity, setGranularity] = useState<ChartGranularity>('date');
  const [yearFilter, setYearFilter] = useState<string>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [dateFilterIso, setDateFilterIso] = useState<string>('');

  // Keep chart filter aligned when user picks a specific month in the top bar
  useEffect(() => {
    if (selectedMonth && /^\d{4}-\d{2}$/.test(selectedMonth)) {
      const [y, m] = selectedMonth.split('-');
      setYearFilter(y);
      setMonthFilter(m);
      setDateFilterIso('');
    } else if (selectedMonth === 'all') {
      setYearFilter('all');
      setMonthFilter('all');
      setDateFilterIso('');
    }
  }, [selectedMonth]);

  const summary = useMemo(() => computeSummary(jobs), [jobs]);
  const byMachine = useMemo(() => groupByMachine(jobs), [jobs]);
  const byMaterial = useMemo(() => groupByMaterial(jobs), [jobs]);
  const byOperator = useMemo(() => groupByOperator(jobs), [jobs]);

  const availableYears = useMemo(() => getAvailableYears(chartSourceJobs), [chartSourceJobs]);

  const filteredChartJobs = useMemo(
    () =>
      filterJobsByPeriod(chartSourceJobs, {
        year: yearFilter,
        month: monthFilter,
        dateIso: dateFilterIso,
      }),
    [chartSourceJobs, yearFilter, monthFilter, dateFilterIso]
  );

  const chartSeries = useMemo(() => {
    if (granularity === 'month') {
      return groupByMonth(filteredChartJobs).map((item) => ({
        label: item.label,
        weight: item.weight,
        jobs: item.jobs,
      }));
    }
    if (granularity === 'year') {
      return groupByYear(filteredChartJobs).map((item) => ({
        label: item.label,
        weight: item.weight,
        jobs: item.jobs,
      }));
    }
    return groupByDate(filteredChartJobs).map((item) => ({
      label: item.date,
      weight: item.weight,
      jobs: item.jobs,
    }));
  }, [filteredChartJobs, granularity]);

  const chartTotalWeight = useMemo(
    () => computeSummary(filteredChartJobs).totalWeight,
    [filteredChartJobs]
  );

  const hasChartFilter =
    yearFilter !== 'all' || monthFilter !== 'all' || dateFilterIso !== '';

  const resetChartFilters = () => {
    setYearFilter('all');
    setMonthFilter('all');
    setDateFilterIso('');
  };

  const chartTitle =
    granularity === 'year'
      ? 'Yearly output weight'
      : granularity === 'month'
        ? 'Monthly output weight'
        : 'Daily output weight';

  const chartSubtitle =
    granularity === 'year'
      ? 'Total grams recorded per year'
      : granularity === 'month'
        ? 'Total grams recorded per month'
        : 'Total grams recorded per job date';

  const activePeriodLabel =
    granularity === 'year'
      ? `${chartSeries.length} active ${chartSeries.length === 1 ? 'year' : 'years'}`
      : granularity === 'month'
        ? `${chartSeries.length} active ${chartSeries.length === 1 ? 'month' : 'months'}`
        : `${chartSeries.length} active ${chartSeries.length === 1 ? 'day' : 'days'}`;

  if (jobs.length === 0) {
    return (
      <div className="bg-white border border-zinc-200 dark:bg-[#171A21] dark:border-[#2A303D] p-12 text-center">
        <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">No job entries yet</h2>
        <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
          Start adding your real job work entries to see live output totals, charts, and machine, material, and operator breakdowns.
        </p>
        {onAddFirst && (
          <button
            type="button"
            onClick={onAddFirst}
            className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-[#FFD966] dark:text-zinc-950 dark:hover:bg-amber-300 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add first job</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Compact top summary band */}
      <section className="bg-white border border-zinc-200 dark:bg-[#171A21] dark:border-[#2A303D] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-zinc-200 dark:divide-[#2A303D]">
        <div className="px-5 py-4 lg:border-r border-zinc-200 dark:border-[#2A303D]">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Active operators</p>
          <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-zinc-900 dark:text-zinc-50">
            {byOperator.length}
          </p>
        </div>
        <div className="px-5 py-4 border-l border-zinc-200 dark:border-[#2A303D] lg:border-l-0 lg:border-r">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Total output weight</p>
          <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-zinc-900 dark:text-zinc-50">
            {formatWeight(summary.totalWeight)}
            <span className="ml-1 text-sm font-normal text-zinc-500 dark:text-zinc-400">g</span>
          </p>
        </div>
        <div className="px-5 py-4 lg:border-r border-zinc-200 dark:border-[#2A303D]">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Materials used</p>
          <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-zinc-900 dark:text-zinc-50">
            {byMaterial.length}
          </p>
        </div>
        <div className="px-5 py-4 border-l border-zinc-200 dark:border-[#2A303D] lg:border-l-0">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Machines utilized</p>
          <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-zinc-900 dark:text-zinc-50">
            {byMachine.length}
          </p>
        </div>
      </section>

      {/* Output weight chart with Date / Month / Year toggle and filters */}
      <section className="bg-white border border-zinc-200 dark:bg-[#171A21] dark:border-[#2A303D] p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">{chartTitle}</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {chartSubtitle} ·{' '}
              <span className="font-mono tabular-nums text-zinc-700 dark:text-zinc-200">
                {formatWeight(chartTotalWeight)} g
              </span>{' '}
              · {activePeriodLabel}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Granularity switcher: Date / Month / Year */}
            <div
              role="group"
              aria-label="Chart period grouping"
              className="inline-flex border border-zinc-300 bg-zinc-50 dark:border-[#343B4A] dark:bg-[#0F1115] p-0.5"
            >
              {(
                [
                  { id: 'date', label: 'Date' },
                  { id: 'month', label: 'Month' },
                  { id: 'year', label: 'Year' },
                ] as Array<{ id: ChartGranularity; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={granularity === opt.id}
                  onClick={() => setGranularity(opt.id)}
                  className={`px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    granularity === opt.id
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Year dropdown */}
            <select
              aria-label="Filter chart by year"
              value={yearFilter}
              onChange={(e) => {
                setYearFilter(e.target.value);
                setDateFilterIso('');
              }}
              className="px-2.5 py-1.5 text-xs font-mono bg-white border border-zinc-300 text-zinc-800 focus:outline-none focus:border-zinc-900 dark:bg-[#1F242E] dark:border-[#343B4A] dark:text-zinc-100 dark:focus:border-amber-400 cursor-pointer"
            >
              <option value="all">All years</option>
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>

            {/* Month dropdown */}
            <select
              aria-label="Filter chart by month"
              value={monthFilter}
              onChange={(e) => {
                setMonthFilter(e.target.value);
                setDateFilterIso('');
              }}
              className="px-2.5 py-1.5 text-xs bg-white border border-zinc-300 text-zinc-800 focus:outline-none focus:border-zinc-900 dark:bg-[#1F242E] dark:border-[#343B4A] dark:text-zinc-100 dark:focus:border-amber-400 cursor-pointer"
            >
              <option value="all">All months</option>
              {MONTH_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>

            {/* Exact Date picker */}
            <input
              type="date"
              aria-label="Filter chart by exact date"
              value={dateFilterIso}
              onChange={(e) => {
                const next = e.target.value;
                setDateFilterIso(next);
                if (next && /^\d{4}-\d{2}-\d{2}$/.test(next)) {
                  const [y, m] = next.split('-');
                  setYearFilter(y);
                  setMonthFilter(m);
                  setGranularity('date');
                }
              }}
              className="px-2.5 py-1 text-xs font-mono bg-white border border-zinc-300 text-zinc-800 focus:outline-none focus:border-zinc-900 dark:bg-[#1F242E] dark:border-[#343B4A] dark:text-zinc-100 dark:focus:border-amber-400 cursor-pointer"
            />

            {hasChartFilter && (
              <button
                type="button"
                onClick={resetChartFilters}
                aria-label="Clear chart date filters"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 dark:text-zinc-200 dark:bg-[#282E3B] dark:hover:bg-[#333A49] transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {chartSeries.length === 0 ? (
          <div className="h-[260px] flex flex-col items-center justify-center border border-dashed border-zinc-200 bg-zinc-50/60 dark:border-[#343B4A] dark:bg-[#0F1115]/60 px-4 text-center">
            <p className="text-sm font-medium text-zinc-800 dark:text-zinc-100">
              No job entries match the selected period
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Pick another date, month, or year—or reset the chart filter to view all entries.
            </p>
            <button
              type="button"
              onClick={resetChartFilters}
              className="mt-3 px-3.5 py-1.5 text-xs font-medium bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-[#FFD966] dark:text-zinc-950 dark:hover:bg-amber-300 cursor-pointer"
            >
              Reset filter
            </button>
          </div>
        ) : (
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartSeries} margin={{ top: 8, right: 24, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: chartTickColor, fontSize: 12, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: chartAxisColor }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: chartTickColor, fontSize: 12, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={54}
                />
                <Tooltip
                  cursor={tooltipCursorMain}
                  contentStyle={tooltipStyle}
                  itemStyle={{ color: isDark ? '#FBBF24' : '#18181B' }}
                  labelStyle={{ color: isDark ? '#E4E4E7' : '#18181B', marginBottom: '2px' }}
                  formatter={(value: unknown) => [`${formatWeight(Number(value))} g`, 'Weight']}
                />
                <Bar dataKey="weight" fill="#F5B82E" radius={[0, 0, 0, 0]} maxBarSize={56} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Machine & Material split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Machine breakdown */}
        <section className="bg-white border border-zinc-200 dark:bg-[#171A21] dark:border-[#2A303D] flex flex-col">
          <div className="px-5 py-4 border-b border-zinc-200 dark:border-[#2A303D]">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">Weight by machine</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Select a machine to view its ledger rows</p>
          </div>
          <div className="p-5 h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byMachine} margin={{ top: 4, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} vertical={false} />
                <XAxis
                  dataKey="key"
                  tick={{ fill: chartMachineTickColor, fontSize: 12, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: chartAxisColor }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: chartTickColor, fontSize: 12, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  width={54}
                />
                <Tooltip
                  cursor={tooltipCursorNeutral}
                  contentStyle={tooltipStyle}
                  itemStyle={{ color: isDark ? '#F4F4F5' : '#18181B' }}
                  labelStyle={{ color: isDark ? '#E4E4E7' : '#18181B', marginBottom: '2px' }}
                  formatter={(value: unknown) => [`${formatWeight(Number(value))} g`, 'Weight']}
                />
                <Bar dataKey="weight" maxBarSize={64}>
                  {byMachine.map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={machineColors[entry.key] ?? (isDark ? '#A1A8B8' : '#52525B')}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-auto border-t border-zinc-200 dark:border-[#2A303D] overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-zinc-50 border-b border-zinc-200 text-xs text-zinc-600 dark:bg-[#1F242E] dark:border-[#2A303D] dark:text-zinc-300">
                <tr>
                  <th className="px-5 py-2.5 text-left font-semibold">Machine</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Jobs</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Weight (g)</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-[#2A303D]">
                {byMachine.map((row) => (
                  <tr key={row.key} className="hover:bg-amber-50/50 dark:hover:bg-amber-500/10 transition-colors">
                    <td className="px-5 py-2.5 font-mono text-xs">
                      <button
                        type="button"
                        onClick={() => onFilterByMachine(row.key)}
                        className="inline-flex items-center gap-1 font-medium text-zinc-900 dark:text-zinc-100 hover:underline underline-offset-4 cursor-pointer"
                      >
                        <span>{row.key}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                      </button>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-zinc-700 dark:text-zinc-300">
                      {row.jobs}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums font-medium text-zinc-900 dark:text-zinc-50">
                      {formatWeight(row.weight)}
                    </td>
                    <td className="px-5 py-2.5 text-right font-mono text-xs tabular-nums text-zinc-600 dark:text-zinc-400">
                      {row.sharePercent.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Material breakdown */}
        <section className="bg-white border border-zinc-200 dark:bg-[#171A21] dark:border-[#2A303D] flex flex-col">
          <div className="px-5 py-4 border-b border-zinc-200 dark:border-[#2A303D]">
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">Weight by material</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Select a material to filter matching jobs</p>
          </div>
          <div className="p-5 space-y-3 flex-1">
            {byMaterial.map((row) => {
              const swatch = getMaterialSwatch(row.key);
              return (
                <button
                  key={row.key}
                  type="button"
                  onClick={() => onFilterByMaterial(row.key)}
                  className="w-full text-left group cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="inline-flex items-center gap-2 font-medium text-zinc-900 dark:text-zinc-100 group-hover:underline underline-offset-4">
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-zinc-400/60 shrink-0"
                        style={{ backgroundColor: swatch }}
                        aria-hidden="true"
                      />
                      <span>{row.key}</span>
                    </span>
                    <span className="font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                      {formatWeight(row.weight)} g · {row.sharePercent.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-zinc-100 dark:bg-[#232834] overflow-hidden">
                    <div
                      className="h-full transition-all duration-200"
                      style={{
                        width: `${Math.max(row.sharePercent, 1.5)}%`,
                        backgroundColor: row.key === 'white tough' ? '#A1A1AA' : swatch,
                      }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums">
                    {row.jobs} {row.jobs === 1 ? 'job' : 'jobs'}
                    {row.quantity > 0 ? ` · ${row.quantity} pcs recorded` : ''}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Operator / Name ledger */}
      <section className="bg-white border border-zinc-200 dark:bg-[#171A21] dark:border-[#2A303D] overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-[#2A303D] flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">Totals by name</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Click any operator or client name to open their jobs</p>
          </div>
          <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
            Sorted by total weight
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-xs text-zinc-600 dark:bg-[#1F242E] dark:border-[#2A303D] dark:text-zinc-300">
              <tr>
                <th className="px-5 py-2.5 text-left font-semibold">Name</th>
                <th className="px-4 py-2.5 text-left font-semibold">Machines</th>
                <th className="px-4 py-2.5 text-right font-semibold">Jobs</th>
                <th className="px-4 py-2.5 text-right font-semibold">Qty</th>
                <th className="px-4 py-2.5 text-right font-semibold">Weight (g)</th>
                <th className="px-4 py-2.5 text-right font-semibold">Share</th>
                <th className="px-5 py-2.5 text-right font-semibold">Pending</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-[#2A303D]">
              {byOperator.map((row) => (
                <tr key={row.key} className="hover:bg-amber-50/50 dark:hover:bg-amber-500/10 transition-colors">
                  <td className="px-5 py-2.5">
                    <button
                      type="button"
                      onClick={() => onFilterByOperator(row.key)}
                      className="inline-flex items-center gap-1 font-medium text-zinc-900 dark:text-zinc-100 hover:underline underline-offset-4 cursor-pointer"
                    >
                      <span>{row.key}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                    </button>
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                    {row.machines?.join(', ') || '—'}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-zinc-700 dark:text-zinc-300">
                    {row.jobs}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-zinc-700 dark:text-zinc-300">
                    {row.quantity > 0 ? row.quantity : <span className="text-zinc-300 dark:text-zinc-600">—</span>}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums font-medium text-zinc-900 dark:text-zinc-50">
                    {formatWeight(row.weight)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-zinc-600 dark:text-zinc-400">
                    {row.sharePercent.toFixed(1)}%
                  </td>
                  <td
                    className={`px-5 py-2.5 text-right font-mono text-xs tabular-nums ${
                      row.pendingCount > 0
                        ? 'text-amber-700 dark:text-amber-400 font-medium'
                        : 'text-zinc-400 dark:text-zinc-600'
                    }`}
                  >
                    {row.pendingCount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
