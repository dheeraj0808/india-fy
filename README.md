# india-fy

Indian financial year utilities for JavaScript and TypeScript: financial year, quarters, assessment year, tax year, and date ranges for database queries. Zero dependencies.

```bash
npm install india-fy
```

```js
import { getFinancialYear, getQuarter, toDateRange } from 'india-fy';
// or: const { getFinancialYear } = require('india-fy');

getFinancialYear('2026-12-16');
// {
//   startYear: 2026, endYear: 2027, label: '2026-27',
//   start: '2026-04-01', end: '2027-03-31',
//   assessmentYear: null, taxYear: '2026-27'
// }

getQuarter('2026-12-16').label; // 'Q3 FY 2026-27'
```

## Why not `month >= 4`?

**Timezones.** Most servers run in UTC. An invoice created at 2 AM on 1 April in India is still 31 March in UTC, so a simple month check puts it in the wrong year. `india-fy` always uses the date in India.

```js
getFinancialYear(new Date('2026-03-31T20:30:00Z')).label; // '2026-27'
```

**Assessment year and tax year.** The Income-tax Act, 2025 replaced "assessment year" with "tax year" from 1 April 2026. `assessmentYear` is set up to FY 2025-26, and `taxYear` from FY 2026-27. The other one is `null`.

## Database queries

`toDateRange` returns the exact instants at which a period starts and ends in India. It accepts a financial year, a quarter or a month.

```js
const { gte, lt } = toDateRange('2026-27');
// gte: 2026-03-31T18:30:00.000Z, lt: 2027-03-31T18:30:00.000Z

await prisma.invoice.findMany({ where: { createdAt: { gte, lt } } });
```

## API

| Function | Returns |
|---|---|
| `getFinancialYear(date?)` | The financial year of a date |
| `parseFinancialYear(text)` | The financial year for a label; throws if it is invalid |
| `isValidFinancialYear(text)` | `true` or `false` |
| `getQuarter(date?)` | The quarter of a date (Q1 is April to June) |
| `getQuarters(fy)` | All 4 quarters |
| `getMonths(fy)` | All 12 months, April to March |
| `listFinancialYears(from, to?)` | Every year in the range, useful for dropdowns |
| `isInFinancialYear(date, fy)` | `true` or `false` |
| `toDateRange(period)` | `{ gte, lt }` as `Date` objects |
| `daysLeftInFinancialYear(date?)` | Days until 31 March; `0` on the day itself |

`date` defaults to now. It can be a `Date`, a timestamp in milliseconds, `"YYYY-MM-DD"`, or an ISO timestamp with a timezone. Timestamps without a timezone are rejected because they are ambiguous.

`fy` can be a start year (`2026`), a label, or a financial year object. Accepted labels include `2026-27`, `2026-2027`, `FY 2026-27`, `FY26-27` and `2026/27`. A single year means the year in which it ends, so `FY27` is 2026-27.

## Author

Developed and maintained by [Dheeraj Singh](https://github.com/dheeraj0808).

## License

MIT
# india-fy
