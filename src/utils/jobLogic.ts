import {
  DailyBreakdown,
  DispatchStatus,
  GroupBreakdown,
  JOB_FIELD_LIMITS,
  JobFilters,
  JobSummary,
  JobValidationErrors,
  JobWorkInput,
  JobWorkRecord,
  MonthGroup,
  MonthOption,
  PARTY_FIELD_LIMITS,
  PartyContact,
  PartyContactInput,
  PartyValidationErrors,
  SortConfig,
} from '../types/job';

export const DEFAULT_FILTERS: JobFilters = {
  search: '',
  machine: 'all',
  material: 'all',
  dispatch: 'all',
  operator: 'all',
  dateFrom: '',
  dateTo: '',
};

/** Converts DD-MM-YY to a sortable UTC epoch ms (returns 0 if invalid). */
export function parseDisplayDate(dateStr: string): number {
  const match = /^(\d{2})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return 0;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = 2000 + Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return 0;
  const d = new Date(Date.UTC(year, month - 1, day));
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() !== month - 1 ||
    d.getUTCDate() !== day
  ) {
    return 0;
  }
  return d.getTime();
}

/** Converts YYYY-MM-DD (input type=date) to DD-MM-YY. */
export function isoToDisplayDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return '';
  const yy = match[1].slice(2);
  return `${match[3]}-${match[2]}-${yy}`;
}

/** Converts DD-MM-YY to YYYY-MM-DD for HTML date input. */
export function displayDateToIso(display: string): string {
  const match = /^(\d{2})-(\d{2})-(\d{2})$/.exec(display.trim());
  if (!match) return '';
  return `20${match[3]}-${match[2]}-${match[1]}`;
}

/** Today formatted as DD-MM-YY. */
export function getTodayDisplayDate(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yy = String(now.getFullYear()).slice(2);
  return `${dd}-${mm}-${yy}`;
}

export interface DispatchCountdown {
  daysRemaining: number;
  label: string;
  tone: 'overdue' | 'today' | 'soon' | 'normal';
}

const MS_PER_DAY = 86_400_000;

/** Calculates whole calendar days between referenceDate (default today) and a DD-MM-YY dispatch date. */
export function getDispatchCountdown(
  dispatchDate: string,
  referenceDisplayDate?: string
): DispatchCountdown | null {
  const targetMs = parseDisplayDate(dispatchDate);
  if (targetMs === 0) return null;
  const refMs = parseDisplayDate(referenceDisplayDate || getTodayDisplayDate());
  if (refMs === 0) return null;

  const daysRemaining = Math.round((targetMs - refMs) / MS_PER_DAY);
  if (daysRemaining < 0) {
    const overdue = Math.abs(daysRemaining);
    return {
      daysRemaining,
      label: `${overdue} ${overdue === 1 ? 'day' : 'days'} overdue`,
      tone: 'overdue',
    };
  }
  if (daysRemaining === 0) {
    return {
      daysRemaining: 0,
      label: 'Due today',
      tone: 'today',
    };
  }
  return {
    daysRemaining,
    label: `${daysRemaining} ${daysRemaining === 1 ? 'day' : 'days'} left`,
    tone: daysRemaining <= 2 ? 'soon' : 'normal',
  };
}

/** Validates form input against firebase-blueprint.json constraints. */
export function validateJobInput(
  input: JobWorkInput,
  options?: { allowBlankWeight?: boolean }
): {
  valid: boolean;
  errors: JobValidationErrors;
  parsed?: {
    date: string;
    name: string;
    partyName: string;
    material: string;
    quantity: number | null;
    machine: string;
    weight: number | null;
    dispatchDate: string;
    dispatch: DispatchStatus;
    notes: string;
  };
} {
  const allowBlankWeight = options?.allowBlankWeight ?? true;
  const errors: JobValidationErrors = {};

  const date = input.date.trim();
  const jobDateMs = parseDisplayDate(date);
  if (!JOB_FIELD_LIMITS.datePattern.test(date) || jobDateMs === 0) {
    errors.date = 'Enter a valid date in DD-MM-YY format.';
  }

  const dispatchDate = input.dispatchDate.trim();
  if (dispatchDate !== '') {
    const dispatchMs = parseDisplayDate(dispatchDate);
    if (!JOB_FIELD_LIMITS.datePattern.test(dispatchDate) || dispatchMs === 0) {
      errors.dispatchDate = 'Enter a valid dispatch date in DD-MM-YY format.';
    } else if (jobDateMs > 0 && dispatchMs < jobDateMs) {
      errors.dispatchDate = 'Dispatch date cannot be before the job date.';
    }
  }

  const name = input.name.trim();
  if (name.length < JOB_FIELD_LIMITS.nameMin) {
    errors.name = 'Name is required.';
  } else if (name.length > JOB_FIELD_LIMITS.nameMax) {
    errors.name = `Name must be ${JOB_FIELD_LIMITS.nameMax} characters or fewer.`;
  }

  const partyName = input.partyName.trim();
  if (partyName.length > JOB_FIELD_LIMITS.partyNameMax) {
    errors.partyName = `Party name must be ${JOB_FIELD_LIMITS.partyNameMax} characters or fewer.`;
  }

  const material = input.material.trim();
  if (material.length < JOB_FIELD_LIMITS.materialMin) {
    errors.material = 'Material is required.';
  } else if (material.length > JOB_FIELD_LIMITS.materialMax) {
    errors.material = `Material must be ${JOB_FIELD_LIMITS.materialMax} characters or fewer.`;
  }

  const machine = input.machine.trim();
  if (machine.length < JOB_FIELD_LIMITS.machineMin) {
    errors.machine = 'Machine is required.';
  } else if (machine.length > JOB_FIELD_LIMITS.machineMax) {
    errors.machine = `Machine must be ${JOB_FIELD_LIMITS.machineMax} characters or fewer.`;
  }

  let quantity: number | null = null;
  const qtyRaw = input.quantity.trim();
  if (qtyRaw !== '') {
    const numQty = Number(qtyRaw);
    if (!Number.isFinite(numQty) || numQty < JOB_FIELD_LIMITS.quantityMin || numQty > JOB_FIELD_LIMITS.quantityMax) {
      errors.quantity = `Quantity must be between 0 and ${JOB_FIELD_LIMITS.quantityMax.toLocaleString()}.`;
    } else {
      quantity = numQty;
    }
  }

  let weight: number | null = null;
  const weightRaw = input.weight.trim();
  if (weightRaw === '') {
    if (!allowBlankWeight) {
      errors.weight = 'Enter a weight greater than 0.';
    }
  } else {
    const numWeight = Number(weightRaw);
    if (!Number.isFinite(numWeight) || numWeight <= 0) {
      errors.weight = 'Enter a weight greater than 0.';
    } else if (numWeight > JOB_FIELD_LIMITS.weightMax) {
      errors.weight = `Weight must be ${JOB_FIELD_LIMITS.weightMax.toLocaleString()} g or less.`;
    } else {
      weight = Math.round(numWeight * 100) / 100;
    }
  }

  const dispatch: DispatchStatus = input.dispatch === 'done' ? 'done' : 'pending';
  const notes = input.notes.trim();
  if (notes.length > JOB_FIELD_LIMITS.notesMax) {
    errors.notes = `Notes must be ${JOB_FIELD_LIMITS.notesMax} characters or fewer.`;
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    parsed: {
      date,
      name,
      partyName,
      material,
      quantity,
      machine,
      weight,
      dispatchDate,
      dispatch,
      notes,
    },
  };
}

export function filterJobs(jobs: JobWorkRecord[], filters: JobFilters): JobWorkRecord[] {
  const q = filters.search.trim().toLowerCase();
  const fromMs = filters.dateFrom ? parseDisplayDate(isoToDisplayDate(filters.dateFrom)) : 0;
  const toMs = filters.dateTo ? parseDisplayDate(isoToDisplayDate(filters.dateTo)) : 0;

  return jobs.filter((job) => {
    if (filters.machine !== 'all' && job.machine.toLowerCase() !== filters.machine.toLowerCase()) {
      return false;
    }
    if (filters.material !== 'all' && job.material.toLowerCase() !== filters.material.toLowerCase()) {
      return false;
    }
    if (filters.operator !== 'all' && job.name.toLowerCase() !== filters.operator.toLowerCase()) {
      return false;
    }
    if (filters.dispatch !== 'all' && job.dispatch !== filters.dispatch) {
      return false;
    }
    if (fromMs > 0 || toMs > 0) {
      const jobMs = parseDisplayDate(job.date);
      if (fromMs > 0 && jobMs < fromMs) return false;
      if (toMs > 0 && jobMs > toMs) return false;
    }
    if (q !== '') {
      const haystack = [
        job.date,
        job.dispatchDate,
        job.name,
        job.partyName,
        job.material,
        job.machine,
        job.dispatch,
        job.notes,
        job.quantity !== null ? String(job.quantity) : '',
        job.weight !== null ? String(job.weight) : '',
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function sortJobs(jobs: JobWorkRecord[], sort: SortConfig): JobWorkRecord[] {
  const mult = sort.direction === 'asc' ? 1 : -1;
  return [...jobs].sort((a, b) => {
    let cmp = 0;
    switch (sort.field) {
      case 'date': {
        cmp = parseDisplayDate(a.date) - parseDisplayDate(b.date);
        if (cmp === 0) cmp = a.createdAtMs - b.createdAtMs;
        break;
      }
      case 'weight':
        cmp = (a.weight ?? -1) - (b.weight ?? -1);
        break;
      case 'quantity':
        cmp = (a.quantity ?? -1) - (b.quantity ?? -1);
        break;
      case 'name':
        cmp = a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
        break;
      case 'partyName':
        cmp = a.partyName.localeCompare(b.partyName, undefined, { sensitivity: 'base' });
        break;
      case 'material':
        cmp = a.material.localeCompare(b.material, undefined, { sensitivity: 'base' });
        break;
      case 'machine':
        cmp = a.machine.localeCompare(b.machine, undefined, { sensitivity: 'base' });
        break;
      case 'dispatchDate': {
        const aMs = parseDisplayDate(a.dispatchDate);
        const bMs = parseDisplayDate(b.dispatchDate);
        if (aMs === 0 && bMs === 0) cmp = 0;
        else if (aMs === 0) return 1; // keep entries without dispatch date at bottom
        else if (bMs === 0) return -1;
        else cmp = aMs - bMs;
        break;
      }
      case 'dispatch':
        cmp = a.dispatch.localeCompare(b.dispatch);
        break;
    }
    if (cmp === 0) {
      return a.id.localeCompare(b.id);
    }
    return cmp * mult;
  });
}

export function roundWeight(val: number): number {
  return Math.round(val * 100) / 100;
}

export function formatWeight(val: number): string {
  return val.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function computeSummary(jobs: JobWorkRecord[], referenceDisplayDate?: string): JobSummary {
  let totalWeight = 0;
  let weighedJobs = 0;
  let unweighedJobs = 0;
  let totalQuantity = 0;
  let jobsWithQuantity = 0;
  let doneCount = 0;
  let pendingCount = 0;
  let overdueCount = 0;
  let dueTodayCount = 0;

  for (const job of jobs) {
    if (job.weight !== null && Number.isFinite(job.weight) && job.weight > 0) {
      totalWeight += job.weight;
      weighedJobs += 1;
    } else {
      unweighedJobs += 1;
    }
    if (job.quantity !== null && Number.isFinite(job.quantity)) {
      totalQuantity += job.quantity;
      jobsWithQuantity += 1;
    }
    if (job.dispatch === 'done') {
      doneCount += 1;
    } else {
      pendingCount += 1;
      if (job.dispatchDate) {
        const countdown = getDispatchCountdown(job.dispatchDate, referenceDisplayDate);
        if (countdown) {
          if (countdown.tone === 'overdue') overdueCount += 1;
          else if (countdown.tone === 'today') dueTodayCount += 1;
        }
      }
    }
  }

  const roundedTotal = roundWeight(totalWeight);
  return {
    totalJobs: jobs.length,
    totalWeight: roundedTotal,
    weighedJobs,
    unweighedJobs,
    totalQuantity: roundWeight(totalQuantity),
    jobsWithQuantity,
    doneCount,
    pendingCount,
    overdueCount,
    dueTodayCount,
    averageWeight: weighedJobs > 0 ? roundWeight(roundedTotal / weighedJobs) : 0,
  };
}

function groupByField(
  jobs: JobWorkRecord[],
  keyFn: (job: JobWorkRecord) => string,
  trackMachines = false
): GroupBreakdown[] {
  const totalWeight = jobs.reduce((sum, j) => sum + (j.weight ?? 0), 0);
  const map = new Map<
    string,
    {
      jobs: number;
      weight: number;
      quantity: number;
      doneCount: number;
      pendingCount: number;
      machines: Set<string>;
    }
  >();

  for (const job of jobs) {
    const key = keyFn(job).trim() || 'Unspecified';
    const existing = map.get(key) ?? {
      jobs: 0,
      weight: 0,
      quantity: 0,
      doneCount: 0,
      pendingCount: 0,
      machines: new Set<string>(),
    };
    existing.jobs += 1;
    existing.weight += job.weight ?? 0;
    if (job.quantity !== null) existing.quantity += job.quantity;
    if (job.dispatch === 'done') existing.doneCount += 1;
    else existing.pendingCount += 1;
    if (trackMachines) existing.machines.add(job.machine);
    map.set(key, existing);
  }

  return Array.from(map.entries())
    .map(([key, stats]) => ({
      key,
      jobs: stats.jobs,
      weight: roundWeight(stats.weight),
      quantity: roundWeight(stats.quantity),
      doneCount: stats.doneCount,
      pendingCount: stats.pendingCount,
      sharePercent: totalWeight > 0 ? Math.round((stats.weight / totalWeight) * 1000) / 10 : 0,
      machines: trackMachines ? Array.from(stats.machines).sort() : undefined,
    }))
    .sort((a, b) => b.weight - a.weight);
}

export function groupByMachine(jobs: JobWorkRecord[]): GroupBreakdown[] {
  return groupByField(jobs, (j) => j.machine.toLowerCase());
}

export function groupByMaterial(jobs: JobWorkRecord[]): GroupBreakdown[] {
  return groupByField(jobs, (j) => j.material.toLowerCase());
}

export function groupByOperator(jobs: JobWorkRecord[]): GroupBreakdown[] {
  return groupByField(jobs, (j) => j.name.toLowerCase(), true);
}

export function groupByDate(jobs: JobWorkRecord[]): DailyBreakdown[] {
  const map = new Map<string, { sortKey: number; jobs: number; weight: number; quantity: number }>();
  for (const job of jobs) {
    const existing = map.get(job.date) ?? {
      sortKey: parseDisplayDate(job.date),
      jobs: 0,
      weight: 0,
      quantity: 0,
    };
    existing.jobs += 1;
    existing.weight += job.weight ?? 0;
    if (job.quantity !== null) existing.quantity += job.quantity;
    map.set(job.date, existing);
  }

  return Array.from(map.entries())
    .map(([date, stats]) => ({
      date,
      sortKey: stats.sortKey,
      jobs: stats.jobs,
      weight: roundWeight(stats.weight),
      quantity: roundWeight(stats.quantity),
    }))
    .sort((a, b) => a.sortKey - b.sortKey);
}

export interface PeriodFilter {
  year: string; // 'all' or YYYY (e.g. '2026')
  month: string; // 'all' or MM (e.g. '12')
  dateIso: string; // '' or YYYY-MM-DD
}

export interface PeriodBreakdown {
  key: string;
  label: string;
  jobs: number;
  weight: number;
  quantity: number;
}

/** Extracts YYYY year key from DD-MM-YY (returns 'unknown' if invalid). */
export function getYearKey(dateStr: string): string {
  const match = /^\d{2}-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return 'unknown';
  const month = Number(match[1]);
  if (month < 1 || month > 12) return 'unknown';
  return `20${match[2]}`;
}

/** Lists all years present in jobs, ordered newest first. */
export function getAvailableYears(jobs: JobWorkRecord[]): string[] {
  const years = new Set<string>();
  for (const job of jobs) {
    const y = getYearKey(job.date);
    if (y !== 'unknown') years.add(y);
  }
  return Array.from(years).sort((a, b) => b.localeCompare(a));
}

/** Filters jobs by optional Year, Month (01..12), and/or exact Date (YYYY-MM-DD). */
export function filterJobsByPeriod(
  jobs: JobWorkRecord[],
  filter: PeriodFilter
): JobWorkRecord[] {
  const targetDisplayDate = filter.dateIso ? isoToDisplayDate(filter.dateIso) : '';
  return jobs.filter((job) => {
    if (targetDisplayDate && job.date !== targetDisplayDate) return false;
    if (filter.year !== 'all' && getYearKey(job.date) !== filter.year) return false;
    if (filter.month !== 'all') {
      const m = getMonthKey(job.date).split('-')[1] ?? '';
      if (m !== filter.month) return false;
    }
    return true;
  });
}

/** Groups jobs into chronological monthly totals for charting. */
export function groupByMonth(jobs: JobWorkRecord[]): PeriodBreakdown[] {
  const map = new Map<string, { jobs: number; weight: number; quantity: number }>();
  for (const job of jobs) {
    const key = getMonthKey(job.date);
    if (key === 'unknown') continue;
    const prev = map.get(key) ?? { jobs: 0, weight: 0, quantity: 0 };
    prev.jobs += 1;
    prev.weight += job.weight ?? 0;
    if (job.quantity !== null) prev.quantity += job.quantity;
    map.set(key, prev);
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([key, stats]) => ({
      key,
      label: formatMonthShortLabel(key),
      jobs: stats.jobs,
      weight: roundWeight(stats.weight),
      quantity: roundWeight(stats.quantity),
    }));
}

/** Groups jobs into chronological yearly totals for charting. */
export function groupByYear(jobs: JobWorkRecord[]): PeriodBreakdown[] {
  const map = new Map<string, { jobs: number; weight: number; quantity: number }>();
  for (const job of jobs) {
    const key = getYearKey(job.date);
    if (key === 'unknown') continue;
    const prev = map.get(key) ?? { jobs: 0, weight: 0, quantity: 0 };
    prev.jobs += 1;
    prev.weight += job.weight ?? 0;
    if (job.quantity !== null) prev.quantity += job.quantity;
    map.set(key, prev);
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([key, stats]) => ({
      key,
      label: key,
      jobs: stats.jobs,
      weight: roundWeight(stats.weight),
      quantity: roundWeight(stats.quantity),
    }));
}

export function getUniqueValues(jobs: JobWorkRecord[], field: 'name' | 'partyName' | 'material' | 'machine'): string[] {
  const seen = new Map<string, string>();
  for (const job of jobs) {
    const raw = job[field].trim();
    if (!raw) continue;
    const key = raw.toLowerCase();
    if (!seen.has(key)) seen.set(key, raw);
  }
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SHORT_MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/** Extracts YYYY-MM month key from a DD-MM-YY date string (returns 'unknown' if invalid). */
export function getMonthKey(dateStr: string): string {
  const match = /^\d{2}-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return 'unknown';
  const month = Number(match[1]);
  if (month < 1 || month > 12) return 'unknown';
  return `20${match[2]}-${match[1]}`;
}

/** Formats YYYY-MM as "December 2026". */
export function formatMonthLabel(monthKey: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey.trim());
  if (!match) return 'Other dates';
  const monthIdx = Number(match[2]) - 1;
  if (monthIdx < 0 || monthIdx > 11) return 'Other dates';
  return `${MONTH_NAMES[monthIdx]} ${match[1]}`;
}

/** Formats YYYY-MM as "Dec 2026". */
export function formatMonthShortLabel(monthKey: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey.trim());
  if (!match) return 'Other';
  const monthIdx = Number(match[2]) - 1;
  if (monthIdx < 0 || monthIdx > 11) return 'Other';
  return `${SHORT_MONTH_NAMES[monthIdx]} ${match[1]}`;
}

/** Returns a default DD-MM-YY date inside the selected YYYY-MM month (today if same month, else 01st). */
export function getDefaultDateForMonth(monthKey: string): string {
  const today = getTodayDisplayDate();
  if (monthKey === 'all' || !/^\d{4}-\d{2}$/.test(monthKey)) {
    return today;
  }
  if (getMonthKey(today) === monthKey) {
    return today;
  }
  const [year, mm] = monthKey.split('-');
  return `01-${mm}-${year.slice(2)}`;
}

/** Lists all months present in the jobs dataset, ordered newest month first. */
export function getAvailableMonths(jobs: JobWorkRecord[]): MonthOption[] {
  const map = new Map<string, { jobsCount: number; totalWeight: number }>();
  for (const job of jobs) {
    const key = getMonthKey(job.date);
    const prev = map.get(key) ?? { jobsCount: 0, totalWeight: 0 };
    prev.jobsCount += 1;
    prev.totalWeight += job.weight ?? 0;
    map.set(key, prev);
  }

  return Array.from(map.entries())
    .map(([key, stats]) => ({
      key,
      label: formatMonthLabel(key),
      shortLabel: formatMonthShortLabel(key),
      jobsCount: stats.jobsCount,
      totalWeight: roundWeight(stats.totalWeight),
    }))
    .sort((a, b) => b.key.localeCompare(a.key));
}

/** Filters jobs strictly to a single YYYY-MM month key (or all when 'all'). */
export function filterJobsByMonth(
  jobs: JobWorkRecord[],
  monthKey: string
): JobWorkRecord[] {
  if (monthKey === 'all') return jobs;
  return jobs.filter((job) => getMonthKey(job.date) === monthKey);
}

/** Groups jobs into separate month-wise ledger buckets ordered newest month first. */
export function groupJobsByMonth(jobs: JobWorkRecord[]): MonthGroup[] {
  const map = new Map<string, JobWorkRecord[]>();
  for (const job of jobs) {
    const key = getMonthKey(job.date);
    const list = map.get(key) ?? [];
    list.push(job);
    map.set(key, list);
  }

  return Array.from(map.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([key, list]) => ({
      key,
      label: formatMonthLabel(key),
      jobs: list,
      summary: computeSummary(list),
    }));
}

export function getMaterialSwatch(material: string): string {
  const m = material.trim().toLowerCase();
  if (m.includes('grey') || m.includes('gray')) return '#71717A';
  if (m.includes('black tough')) return '#18181B';
  if (m.includes('rubber black')) return '#27272A';
  if (m.includes('white')) return '#E4E4E7';
  if (m.includes('green')) return '#16A34A';
  if (m.includes('transpar')) return '#94A3B8';
  if (m.includes('red')) return '#DC2626';
  if (m.includes('blue')) return '#2563EB';
  if (m.includes('yellow') || m.includes('amber')) return '#D97706';
  return '#A1A1AA';
}

export function getActiveFilterCount(filters: JobFilters): number {
  let count = 0;
  if (filters.search.trim() !== '') count += 1;
  if (filters.machine !== 'all') count += 1;
  if (filters.material !== 'all') count += 1;
  if (filters.dispatch !== 'all') count += 1;
  if (filters.operator !== 'all') count += 1;
  if (filters.dateFrom !== '') count += 1;
  if (filters.dateTo !== '') count += 1;
  return count;
}

/** Validates party contact fields against firebase-blueprint.json limits. */
export function validatePartyContactInput(input: PartyContactInput): {
  valid: boolean;
  errors: PartyValidationErrors;
  parsed?: {
    partyName: string;
    phone: string;
    address: string;
    notes: string;
  };
} {
  const errors: PartyValidationErrors = {};
  const partyName = input.partyName.trim();
  const phone = input.phone.trim();
  const address = input.address.trim();
  const notes = input.notes.trim();

  if (partyName.length < PARTY_FIELD_LIMITS.partyNameMin) {
    errors.partyName = 'Party name is required.';
  } else if (partyName.length > PARTY_FIELD_LIMITS.partyNameMax) {
    errors.partyName = `Party name must be ${PARTY_FIELD_LIMITS.partyNameMax} characters or fewer.`;
  }

  if (phone.length > PARTY_FIELD_LIMITS.phoneMax) {
    errors.phone = `Phone number must be ${PARTY_FIELD_LIMITS.phoneMax} characters or fewer.`;
  }

  if (address.length > PARTY_FIELD_LIMITS.addressMax) {
    errors.address = `Address must be ${PARTY_FIELD_LIMITS.addressMax} characters or fewer.`;
  }

  if (notes.length > PARTY_FIELD_LIMITS.notesMax) {
    errors.notes = `Notes must be ${PARTY_FIELD_LIMITS.notesMax} characters or fewer.`;
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    parsed: { partyName, phone, address, notes },
  };
}

/** Returns the preferred lookup label for a job's dispatch contact (partyName if present, else operator name). */
export function getDispatchPartyKey(job: Pick<JobWorkRecord, 'name' | 'partyName'>): string {
  return job.partyName.trim() || job.name.trim();
}

/** Matches a job to a saved PartyContact (exact partyName match first, then operator name match). */
export function findPartyContactForJob(
  job: Pick<JobWorkRecord, 'name' | 'partyName'>,
  contacts: PartyContact[]
): PartyContact | null {
  const partyKey = job.partyName.trim().toLowerCase();
  const nameKey = job.name.trim().toLowerCase();

  if (partyKey) {
    const byParty = contacts.find((c) => c.partyName.trim().toLowerCase() === partyKey);
    if (byParty) return byParty;
  }
  if (nameKey) {
    const byName = contacts.find((c) => c.partyName.trim().toLowerCase() === nameKey);
    if (byName) return byName;
  }
  return null;
}

/** Builds a clean single-line tel: href stripping spaces and formatting characters except leading +. */
export function toTelHref(phone: string): string {
  const cleaned = phone.trim().replace(/(?!^\+)[^\d]/g, '');
  return cleaned ? `tel:${cleaned}` : '';
}
