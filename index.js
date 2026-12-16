'use strict';

const IST_OFFSET_MS = 330 * 60 * 1000; // UTC+5:30, no daylight saving
const DAY_MS = 24 * 60 * 60 * 1000;
// The Income-tax Act, 2025 replaced "assessment year" with "tax year" from 1 April 2026.
const FIRST_TAX_YEAR = 2026;

const pad = (n) => String(n).padStart(2, '0');
const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const lastDay = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const makeLabel = (startYear) => `${startYear}-${pad((startYear + 1) % 100)}`;

/** Resolve any supported input to a calendar date in India. */
function toIndianDate(input) {
  if (typeof input === 'string') {
    const text = input.trim();
    const plain = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    if (plain) {
      const [year, month, day] = plain.slice(1).map(Number);
      if (year < 1000 || month < 1 || month > 12 || day < 1 || day > lastDay(year, month)) {
        throw new RangeError(`Invalid date: "${input}"`);
      }
      return { year, month, day };
    }
    if (!/^\d{4}-\d{2}-\d{2}T.+(Z|[+-]\d{2}:?\d{2})$/i.test(text)) {
      throw new TypeError(
        `Unsupported date string: "${input}". Use "YYYY-MM-DD", or an ISO timestamp with a timezone.`
      );
    }
    toIndianDate(text.slice(0, 10)); // reject dates such as 30 February, which Date rolls over
    input = new Date(text);
  } else if (typeof input === 'number') {
    input = new Date(input);
  }
  if (!(input instanceof Date)) {
    throw new TypeError('Expected a Date, a timestamp in milliseconds, or a date string');
  }
  const shifted = new Date(input.getTime() + IST_OFFSET_MS);
  if (Number.isNaN(shifted.getTime())) throw new RangeError('Invalid date');
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}

function build(startYear) {
  if (!Number.isInteger(startYear) || startYear < 1000 || startYear > 9998) {
    throw new RangeError(`Invalid financial year start: ${startYear}`);
  }
  const isTaxYear = startYear >= FIRST_TAX_YEAR;
  return {
    startYear,
    endYear: startYear + 1,
    label: makeLabel(startYear),
    start: iso(startYear, 4, 1),
    end: iso(startYear + 1, 3, 31),
    assessmentYear: isTaxYear ? null : makeLabel(startYear + 1),
    taxYear: isTaxYear ? makeLabel(startYear) : null,
  };
}

const startYearOf = ({ year, month }) => (month >= 4 ? year : year - 1);

/** Accepts a start year, a label, or a FinancialYear object. */
function resolve(fy) {
  if (typeof fy === 'number') return build(fy);
  if (typeof fy === 'string') return parseFinancialYear(fy);
  if (fy && typeof fy === 'object' && 'startYear' in fy) return build(fy.startYear);
  throw new TypeError('Expected a start year, a label such as "2026-27", or a FinancialYear');
}

function getFinancialYear(date = new Date()) {
  return build(startYearOf(toIndianDate(date)));
}

function parseFinancialYear(text) {
  if (typeof text !== 'string') throw new TypeError('Expected a string such as "2026-27"');
  const fail = () => new RangeError(`Invalid financial year: "${text}"`);
  const body = text.trim();

  const short = /^F\.?Y\.?\s*'?(\d{2}|\d{4})$/i.exec(body);
  if (short) {
    const end = Number(short[1]);
    return build((short[1].length === 2 ? 2000 + end : end) - 1);
  }

  const full = /^(?:F\.?Y\.?\s*)?(\d{4}|\d{2})\s*[-\/–]\s*(\d{4}|\d{2})$/i.exec(body);
  if (!full) throw fail();
  const start = full[1].length === 2 ? 2000 + Number(full[1]) : Number(full[1]);
  const end = Number(full[2]);
  const expected = full[2].length === 2 ? (start + 1) % 100 : start + 1;
  if (end !== expected) throw fail();
  return build(start);
}

function isValidFinancialYear(text) {
  try {
    parseFinancialYear(text);
    return true;
  } catch {
    return false;
  }
}

function getQuarters(fy) {
  const { startYear, label } = resolve(fy);
  return [1, 2, 3, 4].map((quarter) => {
    const year = quarter === 4 ? startYear + 1 : startYear;
    const first = quarter === 4 ? 1 : quarter * 3 + 1;
    return {
      quarter,
      label: `Q${quarter} FY ${label}`,
      financialYear: label,
      start: iso(year, first, 1),
      end: iso(year, first + 2, lastDay(year, first + 2)),
    };
  });
}

function getQuarter(date = new Date()) {
  const d = toIndianDate(date);
  return getQuarters(startYearOf(d))[Math.floor(((d.month + 8) % 12) / 3)];
}

function getMonths(fy) {
  const { startYear } = resolve(fy);
  return Array.from({ length: 12 }, (_, i) => {
    const month = ((i + 3) % 12) + 1;
    const year = month >= 4 ? startYear : startYear + 1;
    return { month, year, start: iso(year, month, 1), end: iso(year, month, lastDay(year, month)) };
  });
}

function listFinancialYears(from, to = getFinancialYear()) {
  const first = resolve(from).startYear;
  const last = resolve(to).startYear;
  if (first > last) throw new RangeError('"from" must not be after "to"');
  return Array.from({ length: last - first + 1 }, (_, i) => build(first + i));
}

function isInFinancialYear(date, fy) {
  return startYearOf(toIndianDate(date)) === resolve(fy).startYear;
}

/** Half-open range of instants, for timestamp columns: gte <= t < lt. */
function toDateRange(period) {
  const { start, end } =
    period && typeof period === 'object' && 'start' in period && 'end' in period
      ? period
      : resolve(period);
  const midnight = (text) => {
    const { year, month, day } = toIndianDate(text);
    return Date.UTC(year, month - 1, day) - IST_OFFSET_MS;
  };
  return { gte: new Date(midnight(start)), lt: new Date(midnight(end) + DAY_MS) };
}

function daysLeftInFinancialYear(date = new Date()) {
  const { year, month, day } = toIndianDate(date);
  const end = Date.UTC(startYearOf({ year, month }) + 1, 2, 31);
  return (end - Date.UTC(year, month - 1, day)) / DAY_MS;
}

module.exports = {
  getFinancialYear,
  parseFinancialYear,
  isValidFinancialYear,
  getQuarter,
  getQuarters,
  getMonths,
  listFinancialYears,
  isInFinancialYear,
  toDateRange,
  daysLeftInFinancialYear,
};
