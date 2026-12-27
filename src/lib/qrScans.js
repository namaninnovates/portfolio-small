import { and, asc, count, desc, eq, gte, lt, max, or, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { qrCodes, qrScans } from '@/db/schema';
import { NO_CODE, normalizeCode } from '@/lib/qr';

const DAY_MS = 24 * 60 * 60 * 1000;
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DEFAULT_CHART_DAYS = 30;
const MAX_CHART_DAYS = 366;
const MAX_UNKNOWN_CODES = 50;
const EXPORT_BATCH_SIZE = 5000;
const NO_FILTERS = { code: null, from: null, to: null };

// Repeat scans stay in: every person-made scan counts.
const isCounted = and(eq(qrScans.isBot, false), eq(qrScans.isPrefetch, false));

const countWhere = (condition) => sql`count(*) filter (where ${condition})`.mapWith(Number);

// India has no daylight saving, so an IST day always starts at a fixed UTC offset.
const toIstDay = (date) => new Date(date.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
const startOfIstDay = (day) => new Date(`${day}T00:00:00+05:30`);
const addDays = (day, days) => toIstDay(new Date(startOfIstDay(day).getTime() + days * DAY_MS));

const istDateTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});
const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });

function formatCountry(country) {
  if (!country) return 'Unknown';
  try {
    return regionNames.of(country);
  } catch {
    return country;
  }
}

function isRealDay(day) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = startOfIstDay(day);
  return !Number.isNaN(date.getTime()) && toIstDay(date) === day;
}

/** Reads ?code, ?from and ?to. Returns { filters } or { error }. */
export function parseScanFilters(searchParams) {
  const code = searchParams.get('code') || null;
  const from = searchParams.get('from') || null;
  const to = searchParams.get('to') || null;

  if (code && normalizeCode(code) !== code) return { error: 'Invalid code.' };
  if ((from && !isRealDay(from)) || (to && !isRealDay(to))) return { error: 'Invalid date.' };
  if (from && to && from > to) return { error: 'The start date is after the end date.' };
  return { filters: { code, from, to } };
}

const inDateRange = ({ from, to }) =>
  and(
    from ? gte(qrScans.scannedAt, startOfIstDay(from)) : undefined,
    to ? lt(qrScans.scannedAt, startOfIstDay(addDays(to, 1))) : undefined
  );

const hasCode = ({ code }) => (code ? eq(qrScans.code, code) : undefined);

function getChartDays({ from, to }, today) {
  const end = to ?? today;
  const start = from ?? addDays(end, -(DEFAULT_CHART_DAYS - 1));
  const days = [];
  for (let day = end; day >= start && days.length < MAX_CHART_DAYS; day = addDays(day, -1)) {
    days.unshift(day);
  }
  return days;
}

/** Everything the admin page shows, counted live. Days start at midnight in India. */
export async function getScanStats(filters = NO_FILTERS) {
  const now = new Date();
  const today = toIstDay(now);
  const todayStart = startOfIstDay(today);
  const since = (days) => gte(qrScans.scannedAt, startOfIstDay(addDays(today, 1 - days)));
  const chartDays = getChartDays(filters, today);

  const matchesFilters = and(hasCode(filters), inDateRange(filters));
  const isCountedMatch = and(isCounted, matchesFilters);
  const scanDay = sql`to_char(${qrScans.scannedAt} at time zone 'Asia/Kolkata', 'YYYY-MM-DD')`;

  const [[totals], [periods], codes, codeCounts, dailyCounts, devices, countries, latest] = await db.batch([
    db
      .select({
        total: countWhere(isCounted),
        bots: countWhere(eq(qrScans.isBot, true)),
        prefetches: countWhere(and(eq(qrScans.isPrefetch, true), eq(qrScans.isBot, false))),
        uniqueDevices: sql`count(distinct ${qrScans.visitorId}) filter (where ${isCounted})`.mapWith(Number),
      })
      .from(qrScans)
      .where(matchesFilters),
    db
      .select({
        today: countWhere(since(1)),
        yesterday: countWhere(and(since(2), lt(qrScans.scannedAt, todayStart))),
        last7Days: countWhere(since(7)),
        last30Days: countWhere(since(30)),
      })
      .from(qrScans)
      .where(and(isCounted, hasCode(filters), since(30))),
    db.select().from(qrCodes).orderBy(asc(qrCodes.createdAt), asc(qrCodes.code)),
    db
      .select({
        code: qrScans.code,
        total: countWhere(inDateRange(filters) ?? sql`true`),
        today: countWhere(since(1)),
        lastScanAt: max(qrScans.scannedAt),
      })
      .from(qrScans)
      .where(isCounted)
      .groupBy(qrScans.code)
      // Known codes first, so junk codes can never push a real one past the limit.
      .orderBy(sql`${qrScans.code} in (select ${qrCodes.code} from ${qrCodes}) desc`, desc(count()))
      .limit(1000),
    db
      .select({ day: scanDay.as('day'), total: count() })
      .from(qrScans)
      .where(and(isCountedMatch, gte(qrScans.scannedAt, startOfIstDay(chartDays[0] ?? today))))
      .groupBy(sql`day`),
    db
      .select({ name: qrScans.device, total: count() })
      .from(qrScans)
      .where(isCountedMatch)
      .groupBy(qrScans.device)
      .orderBy(desc(count())),
    db
      .select({ name: qrScans.country, total: count() })
      .from(qrScans)
      .where(isCountedMatch)
      .groupBy(qrScans.country)
      .orderBy(desc(count())),
    db
      .select({
        id: qrScans.id,
        code: qrScans.code,
        scannedAt: qrScans.scannedAt,
        device: qrScans.device,
        browser: qrScans.browser,
        country: qrScans.country,
      })
      .from(qrScans)
      .where(isCountedMatch)
      .orderBy(desc(qrScans.scannedAt), desc(qrScans.id))
      .limit(50),
  ]);

  const countsByCode = new Map(codeCounts.map((row) => [row.code, row]));
  const totalByDay = new Map(dailyCounts.map((row) => [row.day, row.total]));
  const knownCodes = new Set(codes.map((row) => row.code));

  const withCounts = ({ code, label, destination, active }, isKnown) => {
    const counts = countsByCode.get(code);
    return {
      code,
      label,
      destination,
      active,
      isKnown,
      total: counts?.total ?? 0,
      today: counts?.today ?? 0,
      lastScan: counts?.lastScanAt ? istDateTime.format(counts.lastScanAt) : null,
    };
  };

  return {
    updatedAt: istDateTime.format(now),
    totals,
    periods,
    codes: [
      ...codes.map((row) => withCounts(row, true)),
      ...codeCounts
        .filter((row) => !knownCodes.has(row.code))
        .slice(0, MAX_UNKNOWN_CODES)
        .map(({ code }) => {
          const label = code === NO_CODE ? 'No valid code' : 'Unknown code';
          return withCounts({ code, label, destination: null, active: false }, false);
        }),
    ],
    daily: chartDays.map((day) => ({ day, total: totalByDay.get(day) ?? 0 })),
    devices,
    countries: countries.map(({ name, total }) => ({ name: formatCountry(name), total })),
    latest: latest.map(({ scannedAt, country, ...scan }) => ({
      ...scan,
      scannedAt: istDateTime.format(scannedAt),
      country: formatCountry(country),
    })),
  };
}

/** Yields every matching row, newest first, in batches small enough for one database response. */
export async function* iterateScans(filters) {
  let last = null;
  while (true) {
    const isAfterLast = last
      ? or(
          lt(qrScans.scannedAt, last.scannedAt),
          and(eq(qrScans.scannedAt, last.scannedAt), lt(qrScans.id, last.id))
        )
      : undefined;
    const rows = await db
      .select()
      .from(qrScans)
      .where(and(hasCode(filters), inDateRange(filters), isAfterLast))
      .orderBy(desc(qrScans.scannedAt), desc(qrScans.id))
      .limit(EXPORT_BATCH_SIZE);
    yield rows;
    if (rows.length < EXPORT_BATCH_SIZE) return;
    last = rows.at(-1);
  }
}

export const formatIstDateTime = (date) => istDateTime.format(date);
