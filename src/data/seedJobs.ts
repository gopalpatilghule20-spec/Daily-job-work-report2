import { JobWorkRecord } from '../types/job';

interface RawSeedRow {
  date: string;
  name: string;
  partyName: string;
  material: string;
  quantity: number | null;
  machine: string;
  weight: number;
  dispatch: 'done' | 'pending';
}

// Exact 26 entries transcribed from the uploaded Daily Job Work Report sheet
const RAW_SEED_ROWS: RawSeedRow[] = [
  { date: '01-12-26', name: 'harshbhai', partyName: '', material: 'grey', quantity: null, machine: 'gtmax', weight: 198.87, dispatch: 'done' },
  { date: '02-12-26', name: 'harshbhai', partyName: '', material: 'grey', quantity: null, machine: 'gtmax', weight: 17.68, dispatch: 'done' },
  { date: '02-12-26', name: 'ajay raval', partyName: '', material: 'black tough', quantity: null, machine: 'xle', weight: 38.98, dispatch: 'done' },
  { date: '03-12-26', name: 'ajaybhai', partyName: '', material: 'white tough', quantity: null, machine: 'gtmax', weight: 17.9, dispatch: 'done' },
  { date: '03-12-26', name: 'milanbhai', partyName: 'murat', material: 'grey', quantity: null, machine: 'gtmax', weight: 114.66, dispatch: 'done' },
  { date: '04-12-26', name: 'milanbhai', partyName: '', material: 'white tough', quantity: 6, machine: 'gtmax', weight: 22.96, dispatch: 'done' },
  { date: '04-12-26', name: 'harshbhai', partyName: '', material: 'grey', quantity: null, machine: 'gtmax', weight: 964.19, dispatch: 'done' },
  { date: '04-12-26', name: 'akshbhai', partyName: '', material: 'white tough', quantity: null, machine: 'gtmax', weight: 11.1, dispatch: 'done' },
  { date: '04-12-26', name: 'parthbhai', partyName: 'para', material: 'green', quantity: null, machine: 'x1', weight: 37.92, dispatch: 'done' },
  { date: '04-12-26', name: 'meetbhai', partyName: '', material: 'white tough', quantity: null, machine: 'gtmax', weight: 1, dispatch: 'done' },
  { date: '05-12-26', name: 'milanbhai', partyName: '2 murati', material: 'grey', quantity: null, machine: 'gtmax', weight: 491.74, dispatch: 'done' },
  { date: '10-12-26', name: 'milanbhai', partyName: '', material: 'white tough', quantity: null, machine: 'xle', weight: 1.81, dispatch: 'done' },
  { date: '10-12-26', name: 'akshbhai', partyName: '4 pcs', material: 'rubber black', quantity: null, machine: 'gtmax', weight: 56.84, dispatch: 'done' },
  { date: '10-12-26', name: 'tejasbhai', partyName: '', material: 'rubber black', quantity: null, machine: 'gtmax', weight: 5.13, dispatch: 'done' },
  { date: '10-12-26', name: 'meetbhai', partyName: '4-1 pcs', material: 'white tough', quantity: null, machine: 'xle', weight: 3.38, dispatch: 'done' },
  { date: '14-12-26', name: 'akashbhai', partyName: '', material: 'transparent', quantity: null, machine: 'xle', weight: 1.14, dispatch: 'done' },
  { date: '14-12-26', name: 'sachinbhai', partyName: '', material: 'black tough', quantity: null, machine: 'xle', weight: 2.9, dispatch: 'done' },
  { date: '18-12-26', name: 'nihil', partyName: '', material: 'grey', quantity: null, machine: 'gtmax', weight: 63.74, dispatch: 'done' },
  { date: '18-12-26', name: 'ajay raval', partyName: '', material: 'black tough', quantity: null, machine: 'xle', weight: 11, dispatch: 'done' },
  { date: '18-12-26', name: 'akashbhai', partyName: '', material: 'grey', quantity: null, machine: 'gtmax', weight: 55.62, dispatch: 'done' },
  { date: '22-12-26', name: 'ajaybhai', partyName: '', material: 'white tough', quantity: 5, machine: 'xle', weight: 5.28, dispatch: 'done' },
  { date: '23-12-26', name: 'altaf', partyName: '', material: 'white tough', quantity: 2, machine: 'xle', weight: 43.1, dispatch: 'done' },
  { date: '23-12-26', name: 'noman', partyName: '', material: 'white tough', quantity: null, machine: 'xle', weight: 20, dispatch: 'done' },
  { date: '23-12-26', name: 'ajaybhai', partyName: 'cuban', material: 'green', quantity: null, machine: 'x1', weight: 159.07, dispatch: 'done' },
  { date: '23-12-26', name: 'ajaybhai', partyName: '', material: 'grey', quantity: null, machine: 'gtmax', weight: 330, dispatch: 'done' },
  { date: '23-12-26', name: 'akashbhai', partyName: '', material: 'black tough', quantity: 5, machine: 'xle', weight: 28.44, dispatch: 'done' },
];

export function createSeedJobs(ownerId = 'local'): JobWorkRecord[] {
  const baseMs = Date.UTC(2026, 11, 1, 9, 0, 0);
  return RAW_SEED_ROWS.map((row, idx) => ({
    id: `seed-${String(idx + 1).padStart(2, '0')}`,
    ownerId,
    date: row.date,
    name: row.name,
    partyName: row.partyName,
    material: row.material,
    quantity: row.quantity,
    machine: row.machine,
    weight: row.weight,
    dispatchDate: '',
    dispatch: row.dispatch,
    notes: '',
    createdAtMs: baseMs + idx * 60_000,
    updatedAtMs: baseMs + idx * 60_000,
  }));
}
