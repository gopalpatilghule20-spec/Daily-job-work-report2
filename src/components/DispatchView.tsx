import { useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import { JobWorkRecord, PartyContact } from '../types/job';
import {
  computeSummary,
  findPartyContactForJob,
  formatWeight,
  getDispatchCountdown,
  getDispatchPartyKey,
  sortJobs,
  toTelHref,
} from '../utils/jobLogic';
import {
  AddressLabelItem,
  buildJobAddressLabel,
  buildPartyAddressLabel,
} from '../utils/dispatchPrint';
import { AddressPrintModal } from './AddressPrintModal';

type DispatchFilter = 'pending' | 'all' | 'done';

interface DispatchViewProps {
  jobs: JobWorkRecord[];
  allJobs: JobWorkRecord[];
  parties: PartyContact[];
  loading: boolean;
  monthLabel?: string;
  onToggleDispatch: (job: JobWorkRecord) => void;
  onAddParty: (prefillName?: string) => void;
  onEditParty: (party: PartyContact) => void;
  onDeleteParty: (party: PartyContact) => void;
}

export function DispatchView({
  jobs,
  allJobs,
  parties,
  loading,
  monthLabel,
  onToggleDispatch,
  onAddParty,
  onEditParty,
  onDeleteParty,
}: DispatchViewProps) {
  const [statusFilter, setStatusFilter] = useState<DispatchFilter>('pending');
  const [search, setSearch] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [printState, setPrintState] = useState<{
    open: boolean;
    heading: string;
    labels: AddressLabelItem[];
  }>({ open: false, heading: '', labels: [] });

  const openPrintPreview = (heading: string, labels: AddressLabelItem[]) => {
    if (labels.length === 0) return;
    setPrintState({ open: true, heading, labels });
  };

  const summary = useMemo(() => computeSummary(jobs), [jobs]);

  const sortedDispatchJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = jobs.filter((job) => {
      if (statusFilter === 'pending' && job.dispatch !== 'pending') return false;
      if (statusFilter === 'done' && job.dispatch !== 'done') return false;
      if (!q) return true;
      const contact = findPartyContactForJob(job, parties);
      const haystack = [
        job.date,
        job.dispatchDate,
        job.name,
        job.partyName,
        job.material,
        job.machine,
        job.notes,
        contact?.partyName ?? '',
        contact?.phone ?? '',
        contact?.address ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
    return sortJobs(filtered, { field: 'dispatchDate', direction: 'asc' });
  }, [jobs, parties, statusFilter, search]);

  const filteredParties = useMemo(() => {
    const q = search.trim().toLowerCase();
    const countsByKey = new Map<string, { total: number; pending: number }>();

    for (const job of allJobs) {
      const matched = findPartyContactForJob(job, parties);
      if (!matched) continue;
      const prev = countsByKey.get(matched.id) ?? { total: 0, pending: 0 };
      prev.total += 1;
      if (job.dispatch === 'pending') prev.pending += 1;
      countsByKey.set(matched.id, prev);
    }

    return [...parties]
      .filter((p) => {
        if (!q) return true;
        return [p.partyName, p.phone, p.address, p.notes]
          .join(' ')
          .toLowerCase()
          .includes(q);
      })
      .sort((a, b) => a.partyName.localeCompare(b.partyName, undefined, { sensitivity: 'base' }))
      .map((party) => ({
        party,
        counts: countsByKey.get(party.id) ?? { total: 0, pending: 0 },
      }));
  }, [parties, allJobs, search]);

  const handleCopyAddress = async (key: string, party: PartyContact) => {
    const text = [party.partyName, party.phone, party.address].filter(Boolean).join('\n');
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? '' : prev));
      }, 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <div className="space-y-5">
      {/* Compact Dispatch KPI band */}
      <section
        aria-label="Dispatch totals"
        className="bg-white border border-zinc-200 dark:bg-[#171A21] dark:border-[#2A303D] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-zinc-200 dark:divide-[#2A303D]"
      >
        <div className="px-4 sm:px-5 py-4 lg:border-r border-zinc-200 dark:border-[#2A303D]">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Pending dispatches</p>
          <p
            data-testid="dispatch-kpi-pending"
            className={`mt-1 text-2xl font-semibold font-mono tabular-nums ${
              summary.pendingCount > 0
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-zinc-900 dark:text-zinc-50'
            }`}
          >
            {summary.pendingCount}
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            {monthLabel ? `In ${monthLabel}` : 'Across all months'}
          </p>
        </div>

        <div className="px-4 sm:px-5 py-4 border-l border-zinc-200 dark:border-[#2A303D] lg:border-l-0 lg:border-r">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Due today / overdue</p>
          <p
            className={`mt-1 text-2xl font-semibold font-mono tabular-nums ${
              summary.overdueCount > 0
                ? 'text-red-600 dark:text-red-400'
                : summary.dueTodayCount > 0
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-zinc-900 dark:text-zinc-50'
            }`}
          >
            {summary.overdueCount + summary.dueTodayCount}
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            {summary.overdueCount} overdue · {summary.dueTodayCount} today
          </p>
        </div>

        <div className="px-4 sm:px-5 py-4 lg:border-r border-zinc-200 dark:border-[#2A303D]">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Dispatched</p>
          <p className="mt-1 text-2xl font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
            {summary.doneCount}
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            of {summary.totalJobs} {summary.totalJobs === 1 ? 'job' : 'jobs'}
          </p>
        </div>

        <div className="px-4 sm:px-5 py-4 border-l border-zinc-200 dark:border-[#2A303D] lg:border-l-0">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Saved party contacts</p>
          <p
            data-testid="dispatch-kpi-parties"
            className="mt-1 text-2xl font-semibold font-mono tabular-nums text-zinc-900 dark:text-zinc-50"
          >
            {parties.length}
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">Addresses &amp; phone numbers</p>
        </div>
      </section>

      {/* Search & Dispatch status filter bar */}
      <div className="no-print bg-white border border-zinc-200 dark:bg-[#171A21] dark:border-[#2A303D] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-zinc-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search party, name, phone, address..."
            aria-label="Search dispatches and party contacts"
            className="w-full pl-9 pr-3 py-1.5 text-sm bg-white border border-zinc-300 text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-1 focus:ring-zinc-900 dark:bg-[#1F242E] dark:border-[#343B4A] dark:text-zinc-100 dark:placeholder:text-zinc-500 dark:focus:border-amber-400 dark:focus:ring-amber-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Filter dispatch queue"
            className="inline-flex border border-zinc-300 bg-zinc-50 dark:border-[#343B4A] dark:bg-[#0F1115] p-0.5"
          >
            {(
              [
                { id: 'pending', label: 'Pending' },
                { id: 'all', label: 'All' },
                { id: 'done', label: 'Dispatched' },
              ] as Array<{ id: DispatchFilter; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={statusFilter === opt.id}
                onClick={() => setStatusFilter(opt.id)}
                className={`px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === opt.id
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {(sortedDispatchJobs.length > 0 || filteredParties.length > 0) && (
            <button
              type="button"
              onClick={() => {
                if (sortedDispatchJobs.length > 0) {
                  const labels = sortedDispatchJobs.map((job) =>
                    buildJobAddressLabel(job, findPartyContactForJob(job, parties))
                  );
                  openPrintPreview('Print Dispatch Address Labels', labels);
                } else {
                  openPrintPreview(
                    'Print Party Address Labels',
                    filteredParties.map(({ party }) => buildPartyAddressLabel(party))
                  );
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-800 bg-white border border-zinc-300 hover:bg-zinc-50 dark:text-zinc-100 dark:bg-[#1F242E] dark:border-[#343B4A] dark:hover:bg-[#282E3B] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Print Addresses</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onAddParty()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-950 bg-[#FFD966] border border-amber-500/40 hover:bg-amber-300 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Party</span>
          </button>
        </div>
      </div>

      {/* Section 1: Dispatch Schedule with live party phone & address */}
      <section className="bg-white border border-zinc-200 dark:bg-[#171A21] dark:border-[#2A303D] overflow-hidden">
        <div className="px-4 py-2.5 bg-[#FFD966] border-b border-zinc-900/15 flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5">
          <h2 className="text-sm font-semibold text-zinc-900 tracking-tight">
            {monthLabel ? `${monthLabel} · Dispatch Schedule` : 'Dispatch Schedule'}
          </h2>
          <span className="text-xs text-zinc-800 font-mono tabular-nums whitespace-nowrap shrink-0">
            {sortedDispatchJobs.length} {sortedDispatchJobs.length === 1 ? 'job' : 'jobs'}
          </span>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-zinc-500 dark:text-zinc-400">Loading dispatch schedule...</div>
        ) : sortedDispatchJobs.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {statusFilter === 'pending' && !search.trim()
                ? 'All jobs are dispatched'
                : 'No dispatch entries match this filter'}
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {statusFilter === 'pending' && !search.trim()
                ? 'Switch to All or Dispatched to view completed deliveries and party addresses.'
                : 'Try switching the status filter or clearing the search box.'}
            </p>
            {statusFilter === 'pending' && !search.trim() && (
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className="mt-4 px-3.5 py-1.5 text-xs font-medium bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-[#FFD966] dark:text-zinc-950 dark:hover:bg-amber-300 cursor-pointer"
              >
                Show all jobs
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse min-w-[900px]">
              <thead>
                <tr className="bg-zinc-50 border-b border-zinc-200 text-xs font-semibold text-zinc-700 dark:bg-[#1F242E] dark:border-[#2A303D] dark:text-zinc-200">
                  <th scope="col" className="px-3.5 py-2.5 text-left whitespace-nowrap w-[124px]">
                    Dispatch date
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 text-left whitespace-nowrap">
                    Name / Party
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 text-left whitespace-nowrap">
                    Job details
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 text-left whitespace-nowrap">
                    Phone number
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 text-left">
                    Delivery address
                  </th>
                  <th scope="col" className="px-3.5 py-2.5 text-right whitespace-nowrap w-[116px]">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-[#2A303D]">
                {sortedDispatchJobs.map((job) => {
                  const isDone = job.dispatch === 'done';
                  const contact = findPartyContactForJob(job, parties);
                  const lookupName = getDispatchPartyKey(job);
                  const countdown =
                    !isDone && job.dispatchDate ? getDispatchCountdown(job.dispatchDate) : null;
                  const countdownTone =
                    countdown?.tone === 'overdue'
                      ? 'text-red-600 dark:text-red-400 font-medium'
                      : countdown?.tone === 'today' || countdown?.tone === 'soon'
                        ? 'text-amber-700 dark:text-amber-400 font-medium'
                        : 'text-zinc-500 dark:text-zinc-400';
                  const copyId = `job-${job.id}`;

                  return (
                    <tr
                      key={job.id}
                      data-testid="dispatch-job-row"
                      className="hover:bg-amber-50/50 dark:hover:bg-amber-500/10 transition-colors align-top"
                    >
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        {job.dispatchDate ? (
                          <div>
                            <span className="block font-mono text-xs tabular-nums text-zinc-900 dark:text-zinc-100">
                              {job.dispatchDate}
                            </span>
                            {countdown && (
                              <span className={`block text-[11px] mt-0.5 tabular-nums ${countdownTone}`}>
                                {countdown.label}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-zinc-300 dark:text-zinc-600">Not set</span>
                        )}
                      </td>

                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <span className="block font-medium text-zinc-900 dark:text-zinc-50">{job.name}</span>
                        {job.partyName && (
                          <span className="block text-xs text-zinc-600 dark:text-zinc-400">{job.partyName}</span>
                        )}
                      </td>

                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <span className="block text-xs text-zinc-800 dark:text-zinc-200">
                          {job.material} · <span className="font-mono">{job.machine}</span>
                        </span>
                        <span className="block text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400 mt-0.5">
                          {job.date}
                          {job.quantity !== null ? ` · ${job.quantity} pcs` : ''}
                          {job.weight !== null ? ` · ${formatWeight(job.weight)} g` : ' · No weight'}
                        </span>
                      </td>

                      <td className="px-3.5 py-3 whitespace-nowrap">
                        {contact?.phone ? (
                          <a
                            href={toTelHref(contact.phone)}
                            className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums text-zinc-900 dark:text-zinc-100 hover:underline underline-offset-4"
                          >
                            <Phone className="w-3.5 h-3.5 text-zinc-400 shrink-0" aria-hidden="true" />
                            <span>{contact.phone}</span>
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              contact ? onEditParty(contact) : onAddParty(lookupName)
                            }
                            className="text-xs text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-amber-300 underline decoration-dotted underline-offset-4 cursor-pointer"
                          >
                            {contact ? 'Add phone' : 'Add contact'}
                          </button>
                        )}
                      </td>

                      <td className="px-3.5 py-3 max-w-[300px]">
                        {contact?.address ? (
                          <div className="flex items-start gap-1.5">
                            <span className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line flex-1">
                              {contact.address}
                            </span>
                            <div className="no-print flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleCopyAddress(copyId, contact)}
                                aria-label={`Copy address for ${contact.partyName}`}
                                title="Copy party name, phone, and address"
                                className="p-1 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                              >
                                {copiedKey === copyId ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  openPrintPreview(
                                    `Print Address · ${contact.partyName}`,
                                    [buildJobAddressLabel(job, contact)]
                                  )
                                }
                                aria-label={`Print address for ${contact.partyName}`}
                                title="Print address label"
                                className="p-1 text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="no-print flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() =>
                                contact ? onEditParty(contact) : onAddParty(lookupName)
                              }
                              className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-amber-300 underline decoration-dotted underline-offset-4 cursor-pointer"
                            >
                              <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>Add address</span>
                            </button>
                          </div>
                        )}
                      </td>

                      <td className="px-3.5 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onToggleDispatch(job)}
                          className={`inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer hover:underline underline-offset-4 ${
                            isDone
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {isDone ? (
                            <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span>{isDone ? 'done' : 'pending'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Section 2: Party Address & Phone Directory */}
      <section className="bg-white border border-zinc-200 dark:bg-[#171A21] dark:border-[#2A303D] overflow-hidden">
        <div className="px-4 py-3 border-b border-zinc-200 dark:border-[#2A303D] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Party Address &amp; Phone Directory</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Matched automatically by party name or operator name in the dispatch table above
            </p>
          </div>
          <div className="flex items-center gap-3">
            {filteredParties.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  openPrintPreview(
                    'Print Party Directory Addresses',
                    filteredParties.map(({ party }) => buildPartyAddressLabel(party))
                  )
                }
                className="no-print inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-zinc-700 border border-zinc-300 bg-white hover:bg-zinc-50 dark:text-zinc-200 dark:border-[#343B4A] dark:bg-[#1F242E] dark:hover:bg-[#282E3B] transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Print all</span>
              </button>
            )}
            <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
              {filteredParties.length} {filteredParties.length === 1 ? 'party' : 'parties'}
            </span>
          </div>
        </div>

        {filteredParties.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {parties.length === 0 ? 'No party contacts saved yet' : 'No party matches your search'}
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {parties.length === 0
                ? 'Save each party’s phone number and delivery address once to reuse across all jobs.'
                : 'Clear the search box to see all saved contacts.'}
            </p>
            {parties.length === 0 && (
              <button
                type="button"
                onClick={() => onAddParty()}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-[#FFD966] dark:text-zinc-950 dark:hover:bg-amber-300 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add first party</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse min-w-[720px]">
              <thead>
                <tr className="bg-zinc-50 border-b border-zinc-200 text-xs font-semibold text-zinc-700 dark:bg-[#1F242E] dark:border-[#2A303D] dark:text-zinc-200">
                  <th scope="col" className="px-4 py-2.5 text-left whitespace-nowrap">
                    Party / Name
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-left whitespace-nowrap">
                    Phone number
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-left">
                    Address
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-right whitespace-nowrap w-[110px]">
                    Pending / Total
                  </th>
                  <th scope="col" className="no-print px-4 py-2.5 text-right whitespace-nowrap w-[140px]">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-[#2A303D]">
                {filteredParties.map(({ party, counts }) => {
                  const copyId = `party-${party.id}`;
                  return (
                    <tr
                      key={party.id}
                      data-testid="party-row"
                      className="hover:bg-amber-50/50 dark:hover:bg-amber-500/10 transition-colors align-top"
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="block font-medium text-zinc-900 dark:text-zinc-50">{party.partyName}</span>
                        {party.notes && (
                          <span className="block text-xs text-zinc-500 dark:text-zinc-400 max-w-[200px] truncate" title={party.notes}>
                            {party.notes}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        {party.phone ? (
                          <a
                            href={toTelHref(party.phone)}
                            className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums text-zinc-900 dark:text-zinc-100 hover:underline underline-offset-4"
                          >
                            <Phone className="w-3.5 h-3.5 text-zinc-400 shrink-0" aria-hidden="true" />
                            <span>{party.phone}</span>
                          </a>
                        ) : (
                          <span className="text-xs text-zinc-300 dark:text-zinc-600">—</span>
                        )}
                      </td>

                      <td className="px-4 py-3 max-w-[340px]">
                        {party.address ? (
                          <span className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
                            {party.address}
                          </span>
                        ) : (
                          <span className="text-xs text-zinc-300 dark:text-zinc-600">—</span>
                        )}
                      </td>

                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        <span className={counts.pending > 0 ? 'text-amber-700 dark:text-amber-400 font-semibold' : 'text-zinc-400 dark:text-zinc-600'}>
                          {counts.pending}
                        </span>
                        <span className="text-zinc-300 dark:text-zinc-600"> / </span>
                        <span className="text-zinc-700 dark:text-zinc-300">{counts.total}</span>
                      </td>

                      <td className="no-print px-4 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-0.5">
                          {(party.address || party.phone) && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleCopyAddress(copyId, party)}
                                aria-label={`Copy contact for ${party.partyName}`}
                                title="Copy party name, phone, and address"
                                className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-[#282E3B] transition-colors cursor-pointer"
                              >
                                {copiedKey === copyId ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  openPrintPreview(
                                    `Print Address · ${party.partyName}`,
                                    [buildPartyAddressLabel(party)]
                                  )
                                }
                                aria-label={`Print address for ${party.partyName}`}
                                title="Print address label"
                                className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-[#282E3B] transition-colors cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => onEditParty(party)}
                            aria-label={`Edit party ${party.partyName}`}
                            className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-[#282E3B] transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteParty(party)}
                            aria-label={`Delete party ${party.partyName}`}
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
            </table>
          </div>
        )}
      </section>

      <AddressPrintModal
        open={printState.open}
        heading={printState.heading}
        labels={printState.labels}
        onClose={() => setPrintState((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
