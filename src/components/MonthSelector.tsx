import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import { MonthOption } from '../types/job';
import { formatWeight } from '../utils/jobLogic';

interface MonthSelectorProps {
  months: MonthOption[];
  selectedMonth: string; // 'all' or 'YYYY-MM'
  totalCount: number;
  onSelectMonth: (monthKey: string) => void;
}

export function MonthSelector({
  months,
  selectedMonth,
  totalCount,
  onSelectMonth,
}: MonthSelectorProps) {
  const currentIdx = months.findIndex((m) => m.key === selectedMonth);

  const handleOlder = () => {
    if (selectedMonth === 'all') {
      if (months.length > 0) onSelectMonth(months[0].key);
      return;
    }
    if (currentIdx >= 0 && currentIdx < months.length - 1) {
      onSelectMonth(months[currentIdx + 1].key);
    }
  };

  const handleNewer = () => {
    if (currentIdx > 0) {
      onSelectMonth(months[currentIdx - 1].key);
    }
  };

  const canGoOlder =
    months.length > 0 && (selectedMonth === 'all' || currentIdx < months.length - 1);
  const canGoNewer = currentIdx > 0;

  return (
    <section
      aria-label="Filter entries by month"
      className="no-print bg-white border border-zinc-200 dark:bg-[#171A21] dark:border-[#2A303D] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2 shrink-0">
        <Calendar className="w-4 h-4 text-zinc-500 dark:text-zinc-400 shrink-0" aria-hidden="true" />
        <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200 whitespace-nowrap">Month</span>
        <div className="flex items-center gap-1 ml-1">
          <button
            type="button"
            onClick={handleOlder}
            disabled={!canGoOlder}
            aria-label="Previous month"
            className="p-1 border border-zinc-300 text-zinc-700 hover:bg-zinc-100 dark:border-[#343B4A] dark:text-zinc-200 dark:hover:bg-[#232834] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleNewer}
            disabled={!canGoNewer}
            aria-label="Next month"
            className="p-1 border border-zinc-300 text-zinc-700 hover:bg-zinc-100 dark:border-[#343B4A] dark:text-zinc-200 dark:hover:bg-[#232834] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0"
        role="group"
        aria-label="Month tabs"
      >
        <button
          type="button"
          onClick={() => onSelectMonth('all')}
          aria-pressed={selectedMonth === 'all'}
          className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
            selectedMonth === 'all'
              ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-950 dark:border-zinc-100'
              : 'bg-zinc-50 text-zinc-700 border-zinc-300 hover:bg-zinc-100 dark:bg-[#1F242E] dark:text-zinc-200 dark:border-[#343B4A] dark:hover:bg-[#282E3B]'
          }`}
        >
          All months
          <span
            className={`ml-1.5 font-mono tabular-nums ${
              selectedMonth === 'all'
                ? 'text-zinc-300 dark:text-zinc-600'
                : 'text-zinc-500 dark:text-zinc-400'
            }`}
          >
            {totalCount}
          </span>
        </button>

        {months.map((month) => {
          const active = selectedMonth === month.key;
          return (
            <button
              key={month.key}
              type="button"
              onClick={() => onSelectMonth(month.key)}
              aria-pressed={active}
              title={`${month.label}: ${month.jobsCount} jobs · ${formatWeight(month.totalWeight)} g`}
              className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#FFD966] text-zinc-950 border-amber-500/70 font-semibold'
                  : 'bg-white text-zinc-700 border-zinc-300 hover:bg-amber-50/70 dark:bg-[#1F242E] dark:text-zinc-200 dark:border-[#343B4A] dark:hover:bg-amber-500/15'
              }`}
            >
              <span>{month.label}</span>
              <span
                className={`ml-1.5 font-mono tabular-nums ${
                  active ? 'text-zinc-800' : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                {month.jobsCount}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
