export type DispatchStatus = 'done' | 'pending';

export interface JobWorkRecord {
  id: string;
  ownerId: string;
  date: string; // DD-MM-YY (job received / start date)
  name: string;
  partyName: string;
  material: string;
  quantity: number | null;
  machine: string;
  weight: number | null; // null until part is ready and weighed
  dispatchDate: string; // DD-MM-YY or '' when not specified
  dispatch: DispatchStatus;
  notes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface JobWorkInput {
  date: string; // DD-MM-YY
  name: string;
  partyName: string;
  material: string;
  quantity: string; // raw input string for form editing
  machine: string;
  weight: string; // raw input string for form editing (optional / edit mode)
  dispatchDate: string; // DD-MM-YY or ''
  dispatch: DispatchStatus;
  notes: string;
}

export type JobValidationErrors = Partial<Record<keyof JobWorkInput, string>>;

export interface JobFilters {
  search: string;
  machine: string; // 'all' or machine name
  material: string; // 'all' or material name
  dispatch: 'all' | DispatchStatus;
  operator: string; // 'all' or operator name
  dateFrom: string; // ISO YYYY-MM-DD or ''
  dateTo: string; // ISO YYYY-MM-DD or ''
}

export type SortField =
  | 'date'
  | 'name'
  | 'partyName'
  | 'material'
  | 'quantity'
  | 'machine'
  | 'weight'
  | 'dispatchDate'
  | 'dispatch';

export type SortDirection = 'asc' | 'desc';

export interface SortConfig {
  field: SortField;
  direction: SortDirection;
}

export interface JobSummary {
  totalJobs: number;
  totalWeight: number;
  weighedJobs: number;
  unweighedJobs: number;
  totalQuantity: number;
  jobsWithQuantity: number;
  doneCount: number;
  pendingCount: number;
  overdueCount: number;
  dueTodayCount: number;
  averageWeight: number;
}

export interface GroupBreakdown {
  key: string;
  jobs: number;
  weight: number;
  quantity: number;
  doneCount: number;
  pendingCount: number;
  sharePercent: number;
  machines?: string[];
}

export interface DailyBreakdown {
  date: string;
  sortKey: number;
  jobs: number;
  weight: number;
  quantity: number;
}

export interface MonthOption {
  key: string; // YYYY-MM (e.g. '2026-12')
  label: string; // e.g. 'December 2026'
  shortLabel: string; // e.g. 'Dec 2026'
  jobsCount: number;
  totalWeight: number;
}

export interface MonthGroup {
  key: string; // YYYY-MM
  label: string; // e.g. 'December 2026'
  jobs: JobWorkRecord[];
  summary: JobSummary;
}

// Validation constants synced verbatim with firebase-blueprint.json
export const JOB_FIELD_LIMITS = {
  ownerIdPattern: /^[a-zA-Z0-9_-]+$/,
  datePattern: /^[0-9]{2}-[0-9]{2}-[0-9]{2}$/,
  nameMin: 1,
  nameMax: 80,
  partyNameMax: 80,
  materialMin: 1,
  materialMax: 60,
  machineMin: 1,
  machineMax: 40,
  notesMax: 300,
  quantityMin: 0,
  quantityMax: 1000000,
  weightMax: 1000000,
} as const;

export interface PartyContact {
  id: string;
  ownerId: string;
  partyName: string;
  phone: string;
  address: string;
  notes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface PartyContactInput {
  partyName: string;
  phone: string;
  address: string;
  notes: string;
}

export type PartyValidationErrors = Partial<Record<keyof PartyContactInput, string>>;

export const PARTY_FIELD_LIMITS = {
  partyNameMin: 1,
  partyNameMax: 80,
  phoneMax: 30,
  addressMax: 300,
  notesMax: 200,
} as const;
