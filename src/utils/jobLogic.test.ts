import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeedJobs } from '../data/seedJobs';
import {
  DEFAULT_FILTERS,
  computeSummary,
  displayDateToIso,
  filterJobs,
  filterJobsByMonth,
  filterJobsByPeriod,
  findPartyContactForJob,
  formatMonthLabel,
  getAvailableMonths,
  getAvailableYears,
  getDefaultDateForMonth,
  getDispatchCountdown,
  getMonthKey,
  getYearKey,
  groupByDate,
  groupByMachine,
  groupByMaterial,
  groupByMonth,
  groupByOperator,
  groupByYear,
  groupJobsByMonth,
  isoToDisplayDate,
  parseDisplayDate,
  sortJobs,
  toTelHref,
  validateJobInput,
  validatePartyContactInput,
} from './jobLogic';

test('seed data matches all 26 rows and exact spreadsheet totals', () => {
  const jobs = createSeedJobs('test');
  assert.equal(jobs.length, 26);

  const summary = computeSummary(jobs);
  assert.equal(summary.totalJobs, 26);
  assert.equal(summary.doneCount, 26);
  assert.equal(summary.pendingCount, 0);
  assert.equal(summary.weighedJobs, 26);
  assert.equal(summary.unweighedJobs, 0);
  // 6 + 5 + 2 + 5 = 18
  assert.equal(summary.totalQuantity, 18);
  assert.equal(summary.jobsWithQuantity, 4);
  const manualSum = Math.round(jobs.reduce((acc, j) => acc + (j.weight ?? 0), 0) * 100) / 100;
  assert.equal(summary.totalWeight, manualSum);
  assert.equal(summary.totalWeight, 2704.45);
});

test('date parsing and conversions handle DD-MM-YY correctly', () => {
  assert.equal(isoToDisplayDate('2026-12-23'), '23-12-26');
  assert.equal(displayDateToIso('23-12-26'), '2026-12-23');
  assert.ok(parseDisplayDate('01-12-26') < parseDisplayDate('23-12-26'));
  assert.equal(parseDisplayDate('32-12-26'), 0);
  assert.equal(parseDisplayDate('2026-12-01'), 0);
});

test('getDispatchCountdown calculates days remaining accurately', () => {
  assert.equal(getDispatchCountdown('', '31-12-26'), null);
  assert.deepEqual(getDispatchCountdown('05-01-27', '31-12-26'), {
    daysRemaining: 5,
    label: '5 days left',
    tone: 'normal',
  });
  assert.deepEqual(getDispatchCountdown('01-01-27', '31-12-26'), {
    daysRemaining: 1,
    label: '1 day left',
    tone: 'soon',
  });
  assert.deepEqual(getDispatchCountdown('31-12-26', '31-12-26'), {
    daysRemaining: 0,
    label: 'Due today',
    tone: 'today',
  });
  assert.deepEqual(getDispatchCountdown('29-12-26', '31-12-26'), {
    daysRemaining: -2,
    label: '2 days overdue',
    tone: 'overdue',
  });
});

test('validateJobInput enforces blueprint rules, allows blank weight, and checks dispatchDate', () => {
  const bad = validateJobInput({
    date: '2026-12-01',
    name: '   ',
    partyName: '',
    material: '',
    quantity: '-5',
    machine: 'gtmax',
    weight: '0',
    dispatchDate: 'bad-date',
    dispatch: 'done',
    notes: '',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.date);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.material);
  assert.ok(bad.errors.quantity);
  assert.ok(bad.errors.weight);
  assert.ok(bad.errors.dispatchDate);

  const beforeJob = validateJobInput({
    date: '31-12-26',
    name: 'harshbhai',
    partyName: '',
    material: 'grey',
    quantity: '2',
    machine: 'gtmax',
    weight: '',
    dispatchDate: '29-12-26',
    dispatch: 'pending',
    notes: '',
  });
  assert.equal(beforeJob.valid, false);
  assert.ok(beforeJob.errors.dispatchDate);

  // Add job entry flow: blank weight & pending status & dispatchDate
  const newOrder = validateJobInput({
    date: '31-12-26',
    name: 'rohanbhai',
    partyName: 'order 1',
    material: 'green',
    quantity: '3',
    machine: 'x1',
    weight: '',
    dispatchDate: '04-01-27',
    dispatch: 'pending',
    notes: 'Deliver urgent',
  });
  assert.equal(newOrder.valid, true);
  assert.equal(newOrder.parsed?.weight, null);
  assert.equal(newOrder.parsed?.dispatchDate, '04-01-27');
  assert.equal(newOrder.parsed?.dispatch, 'pending');

  // Edit job entry flow: enter weight after part is ready
  const good = validateJobInput({
    date: '24-12-26',
    name: 'harshbhai',
    partyName: 'batch 2',
    material: 'grey',
    quantity: '4',
    machine: 'gtmax',
    weight: '125.567',
    dispatchDate: '28-12-26',
    dispatch: 'done',
    notes: 'Ready',
  });
  assert.equal(good.valid, true);
  assert.equal(good.parsed?.weight, 125.57);
  assert.equal(good.parsed?.quantity, 4);
  assert.equal(good.parsed?.dispatch, 'done');
});

test('filterJobs and sortJobs filter by machine, search, date range, and sort weight and dispatchDate', () => {
  const jobs = createSeedJobs('test');
  const x1Jobs = filterJobs(jobs, { ...DEFAULT_FILTERS, machine: 'x1' });
  assert.equal(x1Jobs.length, 2);

  const muratJobs = filterJobs(jobs, { ...DEFAULT_FILTERS, search: 'murat' });
  assert.equal(muratJobs.length, 2);

  const dateFiltered = filterJobs(jobs, {
    ...DEFAULT_FILTERS,
    dateFrom: '2026-12-18',
    dateTo: '2026-12-23',
  });
  assert.equal(dateFiltered.length, 9);

  const sortedByWeight = sortJobs(jobs, { field: 'weight', direction: 'desc' });
  assert.equal(sortedByWeight[0].weight, 964.19);
  assert.equal(sortedByWeight[0].name, 'harshbhai');
  assert.equal(sortedByWeight[sortedByWeight.length - 1].weight, 1);

  const withDates = [
    { ...jobs[0], id: 'no-date', dispatchDate: '', weight: null, dispatch: 'pending' as const },
    { ...jobs[1], id: 'later', dispatchDate: '10-01-27', weight: 100, dispatch: 'pending' as const },
    { ...jobs[2], id: 'soon', dispatchDate: '02-01-27', weight: null, dispatch: 'pending' as const },
  ];
  const sortedDue = sortJobs(withDates, { field: 'dispatchDate', direction: 'asc' });
  assert.deepEqual(
    sortedDue.map((j) => j.id),
    ['soon', 'later', 'no-date']
  );

  const mixedSummary = computeSummary(
    [
      { ...jobs[0], id: 'overdue', dispatchDate: '29-12-26', weight: null, dispatch: 'pending' as const },
      { ...jobs[1], id: 'today', dispatchDate: '31-12-26', weight: 100, dispatch: 'pending' as const },
      { ...jobs[2], id: 'done', dispatchDate: '25-12-26', weight: 50, dispatch: 'done' as const },
    ],
    '31-12-26'
  );
  assert.equal(mixedSummary.weighedJobs, 2);
  assert.equal(mixedSummary.unweighedJobs, 1);
  assert.equal(mixedSummary.averageWeight, 75);
  assert.equal(mixedSummary.overdueCount, 1);
  assert.equal(mixedSummary.dueTodayCount, 1);
});

test('grouping breakdowns sum cleanly to overall totals', () => {
  const jobs = createSeedJobs('test');
  const byMachine = groupByMachine(jobs);
  assert.equal(byMachine.length, 3);
  assert.equal(byMachine[0].key, 'gtmax');
  const machineTotal = Math.round(byMachine.reduce((s, g) => s + g.weight, 0) * 100) / 100;
  assert.equal(machineTotal, 2704.45);

  const byMaterial = groupByMaterial(jobs);
  assert.equal(byMaterial.length, 6);
  assert.equal(byMaterial[0].key, 'grey');

  const byOperator = groupByOperator(jobs);
  assert.equal(byOperator[0].key, 'harshbhai');

  const byDate = groupByDate(jobs);
  assert.equal(byDate[0].date, '01-12-26');
  assert.equal(byDate[byDate.length - 1].date, '23-12-26');
});

test('month-wise separation groups entries cleanly by YYYY-MM and computes monthly totals', () => {
  assert.equal(getMonthKey('05-12-26'), '2026-12');
  assert.equal(getMonthKey('12-01-27'), '2027-01');
  assert.equal(getMonthKey('bad'), 'unknown');
  assert.equal(formatMonthLabel('2026-12'), 'December 2026');
  assert.equal(formatMonthLabel('2027-01'), 'January 2027');
  assert.equal(getDefaultDateForMonth('2027-01'), '01-01-27');

  const base = createSeedJobs('test');
  const multiMonth = [
    ...base,
    {
      id: 'nov-1',
      ownerId: 'test',
      date: '15-11-26',
      name: 'harshbhai',
      partyName: 'old batch',
      material: 'grey',
      quantity: 3,
      machine: 'gtmax',
      weight: 100,
      dispatchDate: '',
      dispatch: 'done' as const,
      notes: '',
      createdAtMs: 1,
      updatedAtMs: 1,
    },
    {
      id: 'jan-1',
      ownerId: 'test',
      date: '04-01-27',
      name: 'ajaybhai',
      partyName: '',
      material: 'green',
      quantity: 2,
      machine: 'x1',
      weight: null,
      dispatchDate: '10-01-27',
      dispatch: 'pending' as const,
      notes: '',
      createdAtMs: 2,
      updatedAtMs: 2,
    },
  ];

  const months = getAvailableMonths(multiMonth);
  assert.deepEqual(
    months.map((m) => m.key),
    ['2027-01', '2026-12', '2026-11']
  );
  assert.equal(months[0].totalWeight, 0);
  assert.equal(months[1].jobsCount, 26);
  assert.equal(months[2].totalWeight, 100);

  const novOnly = filterJobsByMonth(multiMonth, '2026-11');
  assert.equal(novOnly.length, 1);
  assert.equal(novOnly[0].id, 'nov-1');

  const groups = groupJobsByMonth(multiMonth);
  assert.equal(groups.length, 3);
  assert.equal(groups[0].label, 'January 2027');
  assert.equal(groups[0].summary.pendingCount, 1);
  assert.equal(groups[0].summary.unweighedJobs, 1);
  assert.equal(groups[1].label, 'December 2026');
  assert.equal(groups[1].summary.totalWeight, 2704.45);
  assert.equal(groups[2].label, 'November 2026');
  assert.equal(groups[2].summary.totalQuantity, 3);
});

test('party contact validation, job matching, and tel link formatting work accurately', () => {
  const invalid = validatePartyContactInput({
    partyName: '   ',
    phone: '9876543210',
    address: 'Surat',
    notes: '',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.partyName);

  const valid = validatePartyContactInput({
    partyName: ' murat ',
    phone: ' +91 98765 43210 ',
    address: ' Shop 12, Ring Road, Surat ',
    notes: ' Call before dispatch ',
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.parsed?.partyName, 'murat');
  assert.equal(valid.parsed?.phone, '+91 98765 43210');

  const contacts = [
    {
      id: 'p1',
      ownerId: 'test',
      partyName: 'murat',
      phone: '+91 98765 43210',
      address: 'Shop 12, Surat',
      notes: '',
      createdAtMs: 1,
      updatedAtMs: 1,
    },
    {
      id: 'p2',
      ownerId: 'test',
      partyName: 'milanbhai',
      phone: '+91 99999 11111',
      address: 'Varachha, Surat',
      notes: '',
      createdAtMs: 2,
      updatedAtMs: 2,
    },
  ];

  // Matches partyName first over operator name
  const matchParty = findPartyContactForJob({ name: 'milanbhai', partyName: 'Murat' }, contacts);
  assert.equal(matchParty?.id, 'p1');

  // Falls back to operator name when partyName is blank or unmatched
  const matchName = findPartyContactForJob({ name: 'Milanbhai', partyName: '' }, contacts);
  assert.equal(matchName?.id, 'p2');

  const noMatch = findPartyContactForJob({ name: 'unknown', partyName: '' }, contacts);
  assert.equal(noMatch, null);

  assert.equal(toTelHref('+91 98765-43210'), 'tel:+919876543210');
  assert.equal(toTelHref('  '), '');
});

test('period filter and month/year chart aggregations work across multi-year jobs', () => {
  assert.equal(getYearKey('04-12-26'), '2026');
  assert.equal(getYearKey('10-01-27'), '2027');
  assert.equal(getYearKey('bad'), 'unknown');

  const base = createSeedJobs('test');
  const combined = [
    ...base,
    {
      ...base[0],
      id: 'jan-27',
      date: '10-01-27',
      weight: 120.5,
      quantity: 2,
      dispatchDate: '',
    },
    {
      ...base[0],
      id: 'nov-26',
      date: '15-11-26',
      weight: 79.5,
      quantity: 1,
      dispatchDate: '',
    },
  ];

  assert.deepEqual(getAvailableYears(combined), ['2027', '2026']);

  assert.equal(
    filterJobsByPeriod(combined, { year: '2026', month: 'all', dateIso: '' }).length,
    27
  );
  assert.equal(
    filterJobsByPeriod(combined, { year: 'all', month: '01', dateIso: '' }).length,
    1
  );
  assert.equal(
    filterJobsByPeriod(combined, { year: 'all', month: 'all', dateIso: '2026-12-04' }).length,
    5
  );

  const byMonth = groupByMonth(combined);
  assert.deepEqual(
    byMonth.map((m) => m.key),
    ['2026-11', '2026-12', '2027-01']
  );
  assert.equal(byMonth[0].label, 'Nov 2026');
  assert.equal(byMonth[0].weight, 79.5);
  assert.equal(byMonth[1].weight, 2704.45);
  assert.equal(byMonth[2].weight, 120.5);

  const byYear = groupByYear(combined);
  assert.deepEqual(
    byYear.map((y) => y.key),
    ['2026', '2027']
  );
  assert.equal(byYear[0].weight, 2783.95);
  assert.equal(byYear[1].weight, 120.5);
});
