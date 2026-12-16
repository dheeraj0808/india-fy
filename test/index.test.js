'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fy = require('..');

test('financial year boundaries', () => {
  assert.equal(fy.getFinancialYear('2026-03-31').label, '2025-26');
  assert.equal(fy.getFinancialYear('2026-04-01').label, '2026-27');
  assert.equal(fy.getFinancialYear('1999-12-31').label, '1999-00');
});

test('instants use the Indian date, whatever the server timezone', () => {
  assert.equal(fy.getFinancialYear(new Date('2026-03-31T18:29:59.999Z')).label, '2025-26');
  assert.equal(fy.getFinancialYear(new Date('2026-03-31T18:30:00Z')).label, '2026-27');
  assert.equal(fy.getFinancialYear('2026-04-01T00:00:00+05:30').label, '2026-27');
  assert.equal(fy.getFinancialYear(Date.parse('2026-03-31T18:30:00Z')).label, '2026-27');
});

test('assessment year gives way to tax year', () => {
  const before = fy.getFinancialYear('2026-03-31');
  assert.deepEqual([before.assessmentYear, before.taxYear], ['2026-27', null]);
  const after = fy.getFinancialYear('2026-04-01');
  assert.deepEqual([after.assessmentYear, after.taxYear], [null, '2026-27']);
});

test('parses common labels', () => {
  for (const s of ['2026-27', '2026-2027', 'FY 2026-27', 'fy26-27', '2026/27', '2026–27', 'FY27', 'FY2027', "FY'27", 'F.Y. 2026-27']) {
    assert.equal(fy.parseFinancialYear(s).startYear, 2026, s);
  }
  for (const s of ['2026-28', '2026-26', '2026', '', 'abc', '2026-027', null, 2026]) {
    assert.equal(fy.isValidFinancialYear(s), false, String(s));
  }
});

test('quarters', () => {
  const expected = [4, 4, 4, 1, 1, 1, 2, 2, 2, 3, 3, 3];
  expected.forEach((q, i) => {
    assert.equal(fy.getQuarter(`2026-${String(i + 1).padStart(2, '0')}-15`).quarter, q);
  });
  assert.deepEqual(fy.getQuarters('2026-27').map((q) => [q.start, q.end]), [
    ['2026-04-01', '2026-06-30'],
    ['2026-07-01', '2026-09-30'],
    ['2026-10-01', '2026-12-31'],
    ['2027-01-01', '2027-03-31'],
  ]);
  assert.equal(fy.getQuarter('2027-01-01').label, 'Q4 FY 2026-27');
});

test('months, including a leap February', () => {
  const months = fy.getMonths(2027);
  assert.equal(months.length, 12);
  assert.equal(months[0].start, '2027-04-01');
  assert.equal(months[10].end, '2028-02-29');
  assert.equal(months[11].end, '2028-03-31');
});

test('lists and membership', () => {
  assert.deepEqual(fy.listFinancialYears('2024-25', 2026).map((y) => y.label), ['2024-25', '2025-26', '2026-27']);
  assert.throws(() => fy.listFinancialYears(2026, 2024), RangeError);
  assert.equal(fy.isInFinancialYear('2027-03-31', '2026-27'), true);
  assert.equal(fy.isInFinancialYear('2027-04-01', '2026-27'), false);
});

test('date ranges start and end at IST midnight', () => {
  const year = fy.toDateRange('2026-27');
  assert.equal(year.gte.toISOString(), '2026-03-31T18:30:00.000Z');
  assert.equal(year.lt.toISOString(), '2027-03-31T18:30:00.000Z');
  const q1 = fy.toDateRange(fy.getQuarters(2026)[0]);
  assert.equal(q1.lt.toISOString(), '2026-06-30T18:30:00.000Z');
});

test('days left', () => {
  assert.equal(fy.daysLeftInFinancialYear('2027-03-31'), 0);
  assert.equal(fy.daysLeftInFinancialYear('2026-04-01'), 364);
  assert.equal(fy.daysLeftInFinancialYear('2027-04-01'), 365);
});

test('rejects bad dates', () => {
  for (const d of ['2026-02-30', '2026-13-01', '2026-02-30T00:00:00Z', '01/04/2026', '2026-04-01T00:00:00', new Date(NaN), null, {}]) {
    assert.throws(() => fy.getFinancialYear(d));
  }
});

test('ESM and CommonJS export the same functions', async () => {
  const esm = await import('../index.mjs');
  assert.deepEqual(Object.keys(esm).sort(), Object.keys(fy).sort());
});
