import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Moon, Plus, Sun, X } from 'lucide-react';
import { auth, signInWithGoogle, signOutAccount } from './firebase';
import {
  createCloudJob,
  deleteCloudJob,
  generateJobId,
  JobPayload,
  loadLocalJobs,
  saveLocalJobs,
  subscribeToCloudJobs,
  toggleCloudDispatch,
  updateCloudJob,
} from './services/jobStorage';
import {
  createCloudParty,
  deleteCloudParty,
  generatePartyId,
  loadLocalParties,
  PartyPayload,
  saveLocalParties,
  subscribeToCloudParties,
  updateCloudParty,
} from './services/partyStorage';
import {
  JobFilters,
  JobWorkRecord,
  PartyContact,
  SortConfig,
  SortField,
} from './types/job';
import {
  DEFAULT_FILTERS,
  computeSummary,
  filterJobs,
  filterJobsByMonth,
  formatMonthLabel,
  getActiveFilterCount,
  getAvailableMonths,
  getDefaultDateForMonth,
  getUniqueValues,
  groupJobsByMonth,
  sortJobs,
} from './utils/jobLogic';
import { MonthSelector } from './components/MonthSelector';
import { SummaryStrip } from './components/SummaryStrip';
import { FilterToolbar, TableViewMode } from './components/FilterToolbar';
import { JobTable } from './components/JobTable';
import { JobFormModal } from './components/JobFormModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { SummaryView } from './components/SummaryView';
import { DispatchView } from './components/DispatchView';
import { PartyContactModal } from './components/PartyContactModal';
import { ErrorBoundary } from './components/ErrorBoundary';

type AppTab = 'summary' | 'report' | 'dispatch';
type ThemeMode = 'light' | 'dark';

const THEME_STORAGE_KEY = 'daily_job_work_theme_v1';

function getInitialTheme(): ThemeMode {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function JobWorkApp() {
  const [activeTab, setActiveTab] = useState<AppTab>('summary');
  const [viewMode, setViewMode] = useState<TableViewMode>('modern');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);

  const isDark = theme === 'dark';

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore private browsing storage errors
    }
  }, [theme, isDark]);

  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  // Jobs state (local by default; cloud-synced when signed in)
  const [localJobs, setLocalJobs] = useState<JobWorkRecord[]>(() => loadLocalJobs());
  const [cloudJobs, setCloudJobs] = useState<JobWorkRecord[]>([]);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudError, setCloudError] = useState<string>('');

  // Party contacts state (local by default; cloud-synced when signed in)
  const [localParties, setLocalParties] = useState<PartyContact[]>(() => loadLocalParties());
  const [cloudParties, setCloudParties] = useState<PartyContact[]>([]);

  // Filtering & sorting
  const [filters, setFilters] = useState<JobFilters>(DEFAULT_FILTERS);
  const [sort, setSort] = useState<SortConfig>({ field: 'date', direction: 'asc' });

  // Modals & notifications
  const [formOpen, setFormOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<JobWorkRecord | null>(null);
  const [editFocusField, setEditFocusField] = useState<'name' | 'weight'>('name');
  const [saving, setSaving] = useState(false);
  const [deletingJob, setDeletingJob] = useState<JobWorkRecord | null>(null);
  const [partyModalOpen, setPartyModalOpen] = useState(false);
  const [editingParty, setEditingParty] = useState<PartyContact | null>(null);
  const [defaultPartyName, setDefaultPartyName] = useState<string>('');
  const [partySaving, setPartySaving] = useState(false);
  const [deletingParty, setDeletingParty] = useState<PartyContact | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [toast, setToast] = useState<string>('');

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(''), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      setCloudError('');
    });
    return unsubscribe;
  }, []);

  // Subscribe to Firestore jobs and party contacts when authenticated
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) {
      setCloudJobs([]);
      setCloudParties([]);
      setCloudLoading(false);
      return;
    }
    setCloudLoading(true);
    setCloudError('');
    const parseErr = (err: Error) => {
      let msg = err.message;
      try {
        const parsed = JSON.parse(msg);
        if (parsed?.error) msg = parsed.error;
      } catch {
        // leave message as-is
      }
      return msg;
    };
    const unsubscribeJobs = subscribeToCloudJobs(
      uid,
      (rows) => {
        setCloudJobs(rows);
        setCloudLoading(false);
      },
      (err) => {
        setCloudLoading(false);
        setCloudError(parseErr(err));
      }
    );
    const unsubscribeParties = subscribeToCloudParties(
      uid,
      (rows) => {
        setCloudParties(rows);
      },
      (err) => {
        setCloudError(parseErr(err));
      }
    );
    return () => {
      unsubscribeJobs();
      unsubscribeParties();
    };
  }, [authReady, uid]);

  // Persist local data automatically when modified
  useEffect(() => {
    saveLocalJobs(localJobs);
  }, [localJobs]);

  useEffect(() => {
    saveLocalParties(localParties);
  }, [localParties]);

  const activeJobs = user ? cloudJobs : localJobs;
  const activeParties = user ? cloudParties : localParties;

  const availableMonths = useMemo(
    () => getAvailableMonths(activeJobs),
    [activeJobs]
  );

  // If the selected month no longer has any entries (e.g. deleted last row), fall back to 'all'
  useEffect(() => {
    if (
      selectedMonth !== 'all' &&
      availableMonths.length > 0 &&
      !availableMonths.some((m) => m.key === selectedMonth)
    ) {
      setSelectedMonth('all');
    }
  }, [availableMonths, selectedMonth]);

  const monthScopedJobs = useMemo(
    () => filterJobsByMonth(activeJobs, selectedMonth),
    [activeJobs, selectedMonth]
  );

  const filteredJobs = useMemo(
    () => filterJobs(monthScopedJobs, filters),
    [monthScopedJobs, filters]
  );

  const sortedJobs = useMemo(
    () => sortJobs(filteredJobs, sort),
    [filteredJobs, sort]
  );

  const monthGroups = useMemo(
    () => groupJobsByMonth(sortedJobs),
    [sortedJobs]
  );

  const summary = useMemo(() => computeSummary(filteredJobs), [filteredJobs]);
  const isFiltered = getActiveFilterCount(filters) > 0;

  const suggestions = useMemo(
    () => ({
      names: getUniqueValues(activeJobs, 'name'),
      parties: getUniqueValues(activeJobs, 'partyName'),
      materials: getUniqueValues(activeJobs, 'material'),
      machines: (() => {
        const list = getUniqueValues(activeJobs, 'machine');
        const lower = new Set(list.map((m) => m.toLowerCase()));
        for (const def of ['gtmax', 'xle', 'x1']) {
          if (!lower.has(def)) list.push(def);
        }
        return list;
      })(),
    }),
    [activeJobs]
  );

  const partySuggestions = useMemo(() => {
    const merged = new Map<string, string>();
    for (const val of [
      ...getUniqueValues(activeJobs, 'partyName'),
      ...getUniqueValues(activeJobs, 'name'),
      ...activeParties.map((p) => p.partyName),
    ]) {
      const trimmed = val.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      if (!merged.has(key)) merged.set(key, trimmed);
    }
    return Array.from(merged.values()).sort((a, b) =>
      a.localeCompare(b, undefined, { sensitivity: 'base' })
    );
  }, [activeJobs, activeParties]);

  const handleSort = (field: SortField) => {
    setSort((prev) =>
      prev.field === field
        ? { field, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { field, direction: field === 'weight' || field === 'quantity' ? 'desc' : 'asc' }
    );
  };

  const handleSignIn = async () => {
    setAuthBusy(true);
    setCloudError('');
    try {
      await signInWithGoogle();
      showToast('Signed in to Google cloud sync.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in was cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        setCloudError(msg);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      await signOutAccount();
      showToast('Signed out. Showing local workspace.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveJob = async (payload: JobPayload, existingId?: string) => {
    setSaving(true);
    try {
      if (user) {
        if (existingId) {
          await updateCloudJob(user.uid, existingId, payload);
          showToast('Job entry updated in cloud.');
        } else {
          await createCloudJob(user.uid, payload);
          showToast('Job entry added to cloud.');
        }
      } else {
        const now = Date.now();
        if (existingId) {
          setLocalJobs((prev) =>
            prev.map((j) =>
              j.id === existingId ? { ...j, ...payload, updatedAtMs: now } : j
            )
          );
          showToast('Job entry updated.');
        } else {
          const next: JobWorkRecord = {
            id: generateJobId(),
            ownerId: 'local',
            ...payload,
            createdAtMs: now,
            updatedAtMs: now,
          };
          setLocalJobs((prev) => [...prev, next]);
          showToast('Job entry added.');
        }
      }
      setFormOpen(false);
      setEditingJob(null);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleDispatch = async (job: JobWorkRecord) => {
    const nextStatus = job.dispatch === 'done' ? 'pending' : 'done';
    if (user) {
      try {
        await toggleCloudDispatch(user.uid, job.id, nextStatus);
        showToast(`Marked ${job.name} (${job.date}) as ${nextStatus}.`);
      } catch (err) {
        setCloudError(err instanceof Error ? err.message : 'Unable to update dispatch status.');
      }
    } else {
      const now = Date.now();
      setLocalJobs((prev) =>
        prev.map((j) =>
          j.id === job.id ? { ...j, dispatch: nextStatus, updatedAtMs: now } : j
        )
      );
      showToast(`Marked ${job.name} (${job.date}) as ${nextStatus}.`);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingJob) return;
    setConfirmBusy(true);
    try {
      if (user) {
        await deleteCloudJob(user.uid, deletingJob.id);
      } else {
        setLocalJobs((prev) => prev.filter((j) => j.id !== deletingJob.id));
      }
      showToast(`Deleted ${deletingJob.name} (${deletingJob.date}).`);
      setDeletingJob(null);
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'Unable to delete entry.');
    } finally {
      setConfirmBusy(false);
    }
  };

  const handleSaveParty = async (payload: PartyPayload, existingId?: string) => {
    setPartySaving(true);
    try {
      if (user) {
        if (existingId) {
          await updateCloudParty(user.uid, existingId, payload);
          showToast('Party contact updated in cloud.');
        } else {
          await createCloudParty(user.uid, payload);
          showToast('Party contact saved to cloud.');
        }
      } else {
        const now = Date.now();
        if (existingId) {
          setLocalParties((prev) =>
            prev.map((p) =>
              p.id === existingId ? { ...p, ...payload, updatedAtMs: now } : p
            )
          );
          showToast('Party contact updated.');
        } else {
          const next: PartyContact = {
            id: generatePartyId(),
            ownerId: 'local',
            ...payload,
            createdAtMs: now,
            updatedAtMs: now,
          };
          setLocalParties((prev) => [...prev, next]);
          showToast('Party contact saved.');
        }
      }
      setPartyModalOpen(false);
      setEditingParty(null);
      setDefaultPartyName('');
    } finally {
      setPartySaving(false);
    }
  };

  const handleConfirmDeleteParty = async () => {
    if (!deletingParty) return;
    setConfirmBusy(true);
    try {
      if (user) {
        await deleteCloudParty(user.uid, deletingParty.id);
      } else {
        setLocalParties((prev) => prev.filter((p) => p.id !== deletingParty.id));
      }
      showToast(`Deleted party contact "${deletingParty.partyName}".`);
      setDeletingParty(null);
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'Unable to delete party contact.');
    } finally {
      setConfirmBusy(false);
    }
  };

  const jumpToReportWithFilter = (partial: Partial<JobFilters>) => {
    setFilters({ ...DEFAULT_FILTERS, ...partial });
    setActiveTab('report');
  };

  const navTabs: Array<{ id: AppTab; label: string }> = [
    { id: 'summary', label: 'Summary' },
    { id: 'report', label: 'Report' },
    { id: 'dispatch', label: 'Dispatch' },
  ];

  const openAddParty = (prefillName = '') => {
    setEditingParty(null);
    setDefaultPartyName(prefillName);
    setPartyModalOpen(true);
  };

  const openEditParty = (party: PartyContact) => {
    setEditingParty(party);
    setDefaultPartyName('');
    setPartyModalOpen(true);
  };

  const openAddJob = () => {
    setEditingJob(null);
    setEditFocusField('name');
    setFormOpen(true);
  };

  const openEditJob = (job: JobWorkRecord, focusField: 'name' | 'weight' = 'name') => {
    setEditingJob(job);
    setEditFocusField(focusField);
    setFormOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#F6F7F8] text-zinc-900 dark:bg-[#0F1115] dark:text-zinc-100 flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="no-print sticky top-0 z-30 bg-white border-b border-zinc-200 dark:bg-[#171A21] dark:border-[#2A303D]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3 sm:gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-50 whitespace-nowrap shrink-0">
            Daily Job Work Report
          </h1>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium h-full"
          >
            {navTabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative h-full px-1 inline-flex items-center whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'text-zinc-900 dark:text-zinc-50'
                      : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                  }`}
                >
                  <span>{tab.label}</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#D97706] dark:bg-[#FBBF24]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Theme toggle + primary action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              title={isDark ? 'Light theme' : 'Dark theme'}
              aria-pressed={isDark}
              className="inline-flex items-center justify-center w-9 h-9 border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-[#343B4A] dark:bg-[#1F242E] dark:text-amber-300 dark:hover:bg-[#282E3B] transition-colors shrink-0 cursor-pointer"
            >
              {isDark ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={openAddJob}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white bg-zinc-900 hover:bg-zinc-800 dark:bg-[#FFD966] dark:text-zinc-950 dark:hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add Job</span>
            </button>
          </div>
        </div>

        {/* Mobile navigation row */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden flex items-center gap-5 px-4 border-t border-zinc-100 dark:border-[#2A303D] overflow-x-auto"
        >
          {navTabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative py-2.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-zinc-900 dark:text-zinc-50'
                    : 'text-zinc-500 dark:text-zinc-400'
                }`}
              >
                <span>{tab.label}</span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#D97706] dark:bg-[#FBBF24]"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 py-5 space-y-5">
        {cloudError && (
          <div
            role="alert"
            className="no-print flex items-start justify-between gap-4 px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 dark:text-red-200 dark:bg-red-950/50 dark:border-red-900"
          >
            <span>{cloudError}</span>
            <button
              type="button"
              onClick={() => setCloudError('')}
              aria-label="Dismiss error"
              className="p-0.5 text-red-600 hover:text-red-900 dark:text-red-300 dark:hover:text-red-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Month-wise selector bar shown across both Report and Summary */}
        {activeJobs.length > 0 && (
          <MonthSelector
            months={availableMonths}
            selectedMonth={selectedMonth}
            totalCount={activeJobs.length}
            onSelectMonth={setSelectedMonth}
          />
        )}

        {activeTab === 'report' && (
          <>
            <SummaryStrip
              summary={summary}
              totalUnfilteredCount={monthScopedJobs.length}
              isFiltered={isFiltered}
            />
            <FilterToolbar
              filters={filters}
              machines={suggestions.machines}
              materials={suggestions.materials}
              viewMode={viewMode}
              onChangeFilters={setFilters}
              onResetFilters={() => setFilters(DEFAULT_FILTERS)}
              onChangeViewMode={setViewMode}
              user={user}
              authBusy={authBusy}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
            />

            {/* Separate month-wise tables when viewing All months; single month table when filtered to a month */}
            {user && cloudLoading ? (
              <JobTable
                jobs={[]}
                summary={summary}
                sort={sort}
                viewMode={viewMode}
                loading
                isFiltered={false}
                onSort={handleSort}
                onToggleDispatch={handleToggleDispatch}
                onEdit={openEditJob}
                onDelete={(job) => setDeletingJob(job)}
                onAddFirst={openAddJob}
                onClearFilters={() => setFilters(DEFAULT_FILTERS)}
              />
            ) : selectedMonth === 'all' && monthGroups.length > 0 ? (
              <div className="space-y-6" data-testid="month-groups-list">
                {monthGroups.map((group) => (
                  <section
                    key={group.key}
                    data-testid={`month-section-${group.key}`}
                    aria-label={`${group.label} job work entries`}
                  >
                    <JobTable
                      jobs={group.jobs}
                      summary={group.summary}
                      sort={sort}
                      viewMode={viewMode}
                      loading={false}
                      isFiltered={isFiltered}
                      monthLabel={group.label}
                      onSort={handleSort}
                      onToggleDispatch={handleToggleDispatch}
                      onEdit={openEditJob}
                      onDelete={(job) => setDeletingJob(job)}
                      onAddFirst={openAddJob}
                      onClearFilters={() => setFilters(DEFAULT_FILTERS)}
                    />
                  </section>
                ))}
              </div>
            ) : (
              <JobTable
                jobs={sortedJobs}
                summary={summary}
                sort={sort}
                viewMode={viewMode}
                loading={false}
                isFiltered={isFiltered}
                monthLabel={
                  selectedMonth !== 'all' ? formatMonthLabel(selectedMonth) : undefined
                }
                onSort={handleSort}
                onToggleDispatch={handleToggleDispatch}
                onEdit={openEditJob}
                onDelete={(job) => setDeletingJob(job)}
                onAddFirst={openAddJob}
                onClearFilters={() => setFilters(DEFAULT_FILTERS)}
              />
            )}
          </>
        )}

        {activeTab === 'summary' && (
          <SummaryView
            jobs={monthScopedJobs}
            allJobs={activeJobs}
            selectedMonth={selectedMonth}
            isDark={isDark}
            onFilterByMachine={(machine) => jumpToReportWithFilter({ machine })}
            onFilterByMaterial={(material) => jumpToReportWithFilter({ material })}
            onFilterByOperator={(operator) => jumpToReportWithFilter({ operator })}
            onAddFirst={openAddJob}
          />
        )}

        {activeTab === 'dispatch' && (
          <DispatchView
            jobs={monthScopedJobs}
            allJobs={activeJobs}
            parties={activeParties}
            loading={Boolean(user && cloudLoading)}
            monthLabel={
              selectedMonth !== 'all' ? formatMonthLabel(selectedMonth) : undefined
            }
            onToggleDispatch={handleToggleDispatch}
            onAddParty={openAddParty}
            onEditParty={openEditParty}
            onDeleteParty={(party) => setDeletingParty(party)}
          />
        )}
      </main>

      {/* Quiet minimal footer */}
      <footer className="no-print border-t border-zinc-200 bg-white dark:border-[#2A303D] dark:bg-[#171A21] mt-auto">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <span>Daily Job Work Report · Production &amp; Dispatch Ledger</span>
          <span>
            {user ? 'Synced to your private cloud workspace' : 'Saved locally in this browser'}
          </span>
        </div>
      </footer>

      {/* Modals */}
      <JobFormModal
        open={formOpen}
        editingJob={editingJob}
        focusField={editFocusField}
        defaultDate={getDefaultDateForMonth(selectedMonth)}
        suggestions={suggestions}
        saving={saving}
        onSave={handleSaveJob}
        onClose={() => {
          setFormOpen(false);
          setEditingJob(null);
        }}
      />

      <PartyContactModal
        open={partyModalOpen}
        editingParty={editingParty}
        defaultPartyName={defaultPartyName}
        partySuggestions={partySuggestions}
        saving={partySaving}
        onSave={handleSaveParty}
        onClose={() => {
          setPartyModalOpen(false);
          setEditingParty(null);
          setDefaultPartyName('');
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingJob)}
        title="Delete job entry"
        description={
          deletingJob
            ? `Remove the job for "${deletingJob.name}" on ${deletingJob.date} (${
                deletingJob.weight !== null ? `${deletingJob.weight} g, ` : ''
              }${deletingJob.material})? This cannot be undone.`
            : ''
        }
        confirmLabel="Delete"
        destructive
        busy={confirmBusy}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingJob(null)}
      />

      <ConfirmDialog
        open={Boolean(deletingParty)}
        title="Delete party contact"
        description={
          deletingParty
            ? `Remove the saved phone number and address for "${deletingParty.partyName}"? Job entries will remain unchanged.`
            : ''
        }
        confirmLabel="Delete"
        destructive
        busy={confirmBusy}
        onConfirm={handleConfirmDeleteParty}
        onCancel={() => setDeletingParty(null)}
      />

      {/* Quiet toast notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-5 right-5 z-40 px-4 py-2.5 text-sm font-medium text-white bg-zinc-900 dark:bg-zinc-100 dark:text-zinc-950 shadow-lg flex items-center gap-3"
        >
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast('')}
            aria-label="Dismiss notification"
            className="text-zinc-400 hover:text-white dark:text-zinc-600 dark:hover:text-zinc-950 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <JobWorkApp />
    </ErrorBoundary>
  );
}
