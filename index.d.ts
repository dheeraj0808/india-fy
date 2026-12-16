/** A Date, epoch milliseconds, "YYYY-MM-DD", or an ISO timestamp with a timezone. */
export type DateInput = Date | number | string;

export interface Period {
  /** First day, "YYYY-MM-DD". */
  start: string;
  /** Last day (inclusive), "YYYY-MM-DD". */
  end: string;
}

export interface FinancialYear extends Period {
  startYear: number;
  endYear: number;
  /** For example "2026-27". */
  label: string;
  /** Set up to FY 2025-26, then null. */
  assessmentYear: string | null;
  /** Set from FY 2026-27 (Income-tax Act, 2025), null before that. */
  taxYear: string | null;
}

export interface Quarter extends Period {
  quarter: 1 | 2 | 3 | 4;
  /** For example "Q1 FY 2026-27". */
  label: string;
  financialYear: string;
}

export interface Month extends Period {
  /** 1 (January) to 12 (December). */
  month: number;
  year: number;
}

/** A start year (2026), a label ("2026-27"), or a FinancialYear. */
export type FinancialYearInput = number | string | FinancialYear;

export function getFinancialYear(date?: DateInput): FinancialYear;
export function parseFinancialYear(text: string): FinancialYear;
export function isValidFinancialYear(text: unknown): boolean;
export function getQuarter(date?: DateInput): Quarter;
export function getQuarters(fy: FinancialYearInput): Quarter[];
export function getMonths(fy: FinancialYearInput): Month[];
export function listFinancialYears(from: FinancialYearInput, to?: FinancialYearInput): FinancialYear[];
export function isInFinancialYear(date: DateInput, fy: FinancialYearInput): boolean;
/** Instants for database queries: gte <= timestamp < lt, at IST midnight. */
export function toDateRange(period: FinancialYearInput | Period): { gte: Date; lt: Date };
export function daysLeftInFinancialYear(date?: DateInput): number;
