import { Search, X, LayoutList, Table as TableIcon, Cloud, LogOut } from 'lucide-react';
import { User } from 'firebase/auth';
import { DispatchStatus, JobFilters } from '../types/job';
import { getActiveFilterCount } from '../utils/jobLogic';

export type TableViewMode = 'modern' | 'sheet';

interface FilterToolbarProps {
  filters: JobFilters;
  machines: string[];
  materials: string[];
  viewMode: TableViewMode;
  onChangeFilters: (next: JobFilters) => void;
  onResetFilters: () => void;
  onChangeViewMode: (mode: TableViewMode) => void;
  user: User | null;
  authBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function FilterToolbar({
  filters,
  machines,
  materials,
  viewMode,
  onChangeFilters,
  onResetFilters,
  onChangeViewMode,
  user,
  authBusy,
  onSignIn,
  onSignOut,
}: FilterToolbarProps) {
  const activeCount = getActiveFilterCount(filters);

  const update = <K extends keyof JobFilters>(key: K, value: JobFilters[K]) => {
    onChangeFilters({ ...filters, [key]: value });
  };

  return (
    <div className="no-print bg-white border border-zinc-200 dark:bg-[#171A21] dark:border-[#2A303D] p-4 space-y-3">
      {/* Row 1: Search, View Mode Toggle, Cloud Account */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1 min-w-0">
          <Search
            className="w-4 h-4 text-zinc-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search jobs by name, party, material, machine, or date"
            value={filters.search}
            onChange={(e) => update('search', e.target.value)}
            placeholder="Search name, party, material, machine, or date..."
            className="w-full pl-9 pr-8 py-2 text-sm bg-zinc-50 border border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:bg-white focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:bg-[#1F242E] dark:border-[#343B4A] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:bg-[#232936] dark:focus:border-amber-400 dark:focus:ring-amber-400"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => update('search', '')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* View mode toggle */}
          <div
            className="inline-flex border border-zinc-300 bg-zinc-100 dark:border-[#343B4A] dark:bg-[#0F1115] p-0.5"
            role="group"
            aria-label="Table display mode"
          >
            <button
              type="button"
              onClick={() => onChangeViewMode('modern')}
              aria-pressed={viewMode === 'modern'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                viewMode === 'modern'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-[#282E3B] dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ledger</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('sheet')}
              aria-pressed={viewMode === 'sheet'}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                viewMode === 'sheet'
                  ? 'bg-[#FFD966] text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sheet</span>
            </button>
          </div>

          {/* Auth / Cloud sync control */}
          {user ? (
            <div className="flex items-center gap-2 pl-2 border-l border-zinc-200 dark:border-[#2A303D]">
              <span
                className="inline-flex items-center gap-1.5 text-xs text-zinc-700 dark:text-zinc-200 max-w-[160px]"
                title={user.email ?? 'Signed in'}
              >
                <Cloud className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                <span className="truncate">{user.displayName || user.email}</span>
              </span>
              <button
                type="button"
                onClick={onSignOut}
                disabled={authBusy}
                aria-label="Sign out of cloud sync"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-zinc-600 border border-zinc-300 bg-white hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-300 dark:border-[#343B4A] dark:bg-[#1F242E] dark:hover:bg-[#282E3B] dark:hover:text-zinc-100 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-800 border border-zinc-300 bg-white hover:bg-zinc-50 dark:text-zinc-100 dark:border-[#343B4A] dark:bg-[#1F242E] dark:hover:bg-[#282E3B] whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Cloud className="w-3.5 h-3.5 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />
              <span>{authBusy ? 'Signing in...' : 'Sign in to sync'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Row 2: Machine filter, Material dropdown, Dispatch filter, Date range */}
      <div className="flex flex-wrap items-center gap-3 pt-2.5 border-t border-zinc-100 dark:border-[#2A303D]">
        {/* Machine segmented buttons */}
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap">Machine</span>
          <div
            className="inline-flex flex-wrap border border-zinc-300 bg-zinc-50 dark:border-[#343B4A] dark:bg-[#0F1115] p-0.5"
            role="group"
            aria-label="Filter by machine"
          >
            {['all', ...machines].map((machine) => {
              const isActive = filters.machine.toLowerCase() === machine.toLowerCase();
              return (
                <button
                  key={machine}
                  type="button"
                  onClick={() => update('machine', machine)}
                  aria-pressed={isActive}
                  className={`px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  {machine === 'all' ? 'All' : machine}
                </button>
              );
            })}
          </div>
        </div>

        {/* Material select */}
        <div className="flex items-center gap-1.5">
          <label htmlFor="filter-material" className="text-xs font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
            Material
          </label>
          <select
            id="filter-material"
            value={filters.material}
            onChange={(e) => update('material', e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-white border border-zinc-300 text-zinc-900 focus:outline-none focus:border-zinc-900 dark:bg-[#1F242E] dark:border-[#343B4A] dark:text-zinc-100 dark:focus:border-amber-400 cursor-pointer"
          >
            <option value="all">All materials</option>
            {materials.map((mat) => (
              <option key={mat} value={mat}>
                {mat}
              </option>
            ))}
          </select>
        </div>

        {/* Dispatch filter */}
        <div className="flex items-center gap-1.5">
          <label htmlFor="filter-dispatch" className="text-xs font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
            Dispatch
          </label>
          <select
            id="filter-dispatch"
            value={filters.dispatch}
            onChange={(e) => update('dispatch', e.target.value as 'all' | DispatchStatus)}
            className="px-2.5 py-1.5 text-xs bg-white border border-zinc-300 text-zinc-900 focus:outline-none focus:border-zinc-900 dark:bg-[#1F242E] dark:border-[#343B4A] dark:text-zinc-100 dark:focus:border-amber-400 cursor-pointer"
          >
            <option value="all">All statuses</option>
            <option value="done">Done</option>
            <option value="pending">Pending</option>
          </select>
        </div>

        {/* Date range */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <label htmlFor="filter-date-from" className="text-xs font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
            From
          </label>
          <input
            id="filter-date-from"
            type="date"
            value={filters.dateFrom}
            onChange={(e) => update('dateFrom', e.target.value)}
            className="px-2 py-1 text-xs font-mono bg-white border border-zinc-300 text-zinc-900 focus:outline-none focus:border-zinc-900 dark:bg-[#1F242E] dark:border-[#343B4A] dark:text-zinc-100 dark:focus:border-amber-400"
          />
          <label htmlFor="filter-date-to" className="text-xs font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
            To
          </label>
          <input
            id="filter-date-to"
            type="date"
            value={filters.dateTo}
            onChange={(e) => update('dateTo', e.target.value)}
            className="px-2 py-1 text-xs font-mono bg-white border border-zinc-300 text-zinc-900 focus:outline-none focus:border-zinc-900 dark:bg-[#1F242E] dark:border-[#343B4A] dark:text-zinc-100 dark:focus:border-amber-400"
          />
        </div>

        {/* Active operator indicator if filtered from Summary view */}
        {filters.operator !== 'all' && (
          <button
            type="button"
            onClick={() => update('operator', 'all')}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-500/40 dark:hover:bg-amber-500/30 cursor-pointer whitespace-nowrap"
          >
            <span>Name: {filters.operator}</span>
            <X className="w-3 h-3" aria-hidden="true" />
          </button>
        )}

        {activeCount > 0 && (
          <button
            type="button"
            onClick={onResetFilters}
            className="ml-auto text-xs font-medium text-zinc-600 underline underline-offset-4 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-50 whitespace-nowrap cursor-pointer"
          >
            Clear filters ({activeCount})
          </button>
        )}
      </div>
    </div>
  );
}
