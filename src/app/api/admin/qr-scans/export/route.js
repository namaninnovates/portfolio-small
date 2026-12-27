import { verifyAdmin } from '@/lib/auth';
import { formatIstDateTime, iterateScans, parseScanFilters } from '@/lib/qrScans';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const COLUMNS = {
  id: (scan) => scan.id,
  code: (scan) => scan.code,
  scanned_at_utc: (scan) => scan.scannedAt.toISOString(),
  scanned_at_india: (scan) => formatIstDateTime(scan.scannedAt),
  visitor_id: (scan) => scan.visitorId,
  device: (scan) => scan.device,
  browser: (scan) => scan.browser,
  country: (scan) => scan.country,
  is_bot: (scan) => scan.isBot,
  is_prefetch: (scan) => scan.isPrefetch,
  user_agent: (scan) => scan.userAgent,
};

function toCsvCell(value) {
  const text = String(value ?? '');
  // User agents come from strangers: stop spreadsheets from running them as formulas.
  const safeText = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
}

const toCsvLine = (cells) => `${cells.map(toCsvCell).join(',')}\r\n`;

export async function GET(request) {
  try {
    await verifyAdmin();
  } catch {
    return Response.json({ error: 'Please log in again.' }, { status: 401 });
  }

  const { filters, error } = parseScanFilters(request.nextUrl.searchParams);
  if (error) return Response.json({ error }, { status: 400 });

  const batches = iterateScans(filters);
  const encoder = new TextEncoder();
  let firstBatch;
  try {
    firstBatch = await batches.next();
  } catch (err) {
    console.error('[API /admin/qr-scans/export] Error:', err);
    return Response.json({ error: 'Could not read the scan database.' }, { status: 500 });
  }

  const toCsv = (scans) => scans.map((scan) => toCsvLine(Object.values(COLUMNS).map((read) => read(scan)))).join('');

  // Streamed, because Vercel caps the size of a response sent in one piece.
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(toCsvLine(Object.keys(COLUMNS)) + toCsv(firstBatch.value)));
    },
    async pull(controller) {
      const { done, value } = await batches.next();
      if (done) controller.close();
      else controller.enqueue(encoder.encode(toCsv(value)));
    },
  });

  return new Response(body, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="qr-scans.csv"',
      'Cache-Control': 'no-store',
    },
  });
}
