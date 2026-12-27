import { verifyAdmin } from '@/lib/auth';
import { getScanStats, parseScanFilters } from '@/lib/qrScans';

export const dynamic = 'force-dynamic';

const respond = (body, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function GET(request) {
  try {
    await verifyAdmin();
  } catch {
    return respond({ error: 'Please log in again.' }, 401);
  }

  const { filters, error } = parseScanFilters(request.nextUrl.searchParams);
  if (error) return respond({ error }, 400);

  try {
    return respond(await getScanStats(filters));
  } catch (err) {
    console.error('[API /admin/qr-scans] Error:', err);
    return respond({ error: 'Could not read the scan database.' }, 500);
  }
}
