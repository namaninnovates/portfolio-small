import { after } from 'next/server';
import { createId } from '@paralleldrive/cuid2';
import { isbot } from 'isbot';
import {
  buildRedirectPath,
  detectBrowser,
  detectDevice,
  NO_CODE,
  normalizeCode,
  OFFLINE_DESTINATIONS,
} from '@/lib/qr';

export const dynamic = 'force-dynamic';

const DATABASE_LIMIT_MS = 1500;
const VISITOR_COOKIE = 'qr_vid';
const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;
const UUID_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// Loaded on demand: the database module throws on import when it isn't configured,
// and a printed QR code must redirect even then.
async function loadDatabase() {
  const [{ db }, schema] = await Promise.all([import('@/lib/db'), import('@/db/schema')]);
  return { db, ...schema };
}

async function saveScan(scan) {
  const { db, qrScans } = await loadDatabase();
  await db.insert(qrScans).values(scan);
}

async function readDestination(code) {
  const { db, qrCodes } = await loadDatabase();
  const { and, eq } = await import('drizzle-orm');
  const [row] = await db
    .select({ destination: qrCodes.destination })
    .from(qrCodes)
    .where(and(eq(qrCodes.code, code), eq(qrCodes.active, true)))
    .limit(1);
  return row?.destination ?? null;
}

function withTimeLimit(promise) {
  let timer;
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Timed out after ${DATABASE_LIMIT_MS}ms`)), DATABASE_LIMIT_MS);
  });
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
}

// Null means the fallback page. An unknown or paused code always gets it.
const findDestination = (code) =>
  withTimeLimit(readDestination(code)).catch(() => OFFLINE_DESTINATIONS[code] ?? null);

async function readCode(params) {
  const { code: segments = [] } = await params;
  return segments.length === 1 ? normalizeCode(segments[0]) : NO_CODE;
}

function isPrefetchRequest(headers) {
  return (
    /prefetch/i.test(headers.get('sec-purpose') ?? '') ||
    /prefetch/i.test(headers.get('purpose') ?? '') ||
    headers.has('next-router-prefetch')
  );
}

function redirectTo(destination, code) {
  return new Response(null, {
    status: 302,
    headers: {
      Location: buildRedirectPath(destination, code),
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
}

export async function GET(request, { params }) {
  const code = await readCode(params);
  const userAgent = request.headers.get('user-agent') ?? '';
  const cookieValue = request.cookies.get(VISITOR_COOKIE)?.value;
  const knownVisitorId = UUID_PATTERN.test(cookieValue ?? '') ? cookieValue : null;

  const scan = {
    id: createId(),
    code,
    scannedAt: new Date(),
    visitorId: knownVisitorId ?? crypto.randomUUID(),
    device: detectDevice(userAgent),
    browser: detectBrowser(userAgent),
    country: request.headers.get('x-vercel-ip-country'),
    isBot: isbot(userAgent),
    isPrefetch: isPrefetchRequest(request.headers),
    userAgent: userAgent.slice(0, 300),
  };

  const saving = saveScan(scan);
  const [saveError, destination] = await Promise.all([
    withTimeLimit(saving).then(() => null, (error) => error),
    findDestination(code),
  ]);

  if (saveError) {
    const error = saveError.cause?.message ?? saveError.message;
    // A slow save can still finish later. The id makes re-inserting this line safe.
    console.error(`QR_SCAN_FAILED ${JSON.stringify({ ...scan, error })}`);
    after(() => saving.catch(() => {}));
  }

  const response = redirectTo(destination, code);
  if (!knownVisitorId) {
    response.headers.append(
      'Set-Cookie',
      `${VISITOR_COOKIE}=${scan.visitorId}; Path=/; Max-Age=${ONE_YEAR_IN_SECONDS}; HttpOnly; Secure; SameSite=Lax`
    );
  }
  return response;
}

// Without this, Next.js answers HEAD by running GET, which would count a scan.
export async function HEAD(request, { params }) {
  const code = await readCode(params);
  return redirectTo(await findDestination(code), code);
}
