import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { db } from '@/lib/db';
import { storeViews } from '@/db/schema';

const BOT_PATTERN = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|headless|lighthouse/i;

export async function POST(req) {
  try {
    const userAgent = req.headers.get('user-agent') || '';
    if (BOT_PATTERN.test(userAgent)) {
      return NextResponse.json({ tracked: false, reason: 'bot' });
    }

    const body = await req.json().catch(() => ({}));
    const visitorId = String(body.visitorId || '').slice(0, 64) || crypto.randomUUID();
    const path = String(body.path || '/store').slice(0, 120);
    const referrer = body.referrer ? String(body.referrer).slice(0, 300) : null;

    const isMobile = /mobile|android|iphone|ipad|ipod/i.test(userAgent);
    const device = isMobile ? 'Mobile' : 'Desktop';

    const country = req.headers.get('x-vercel-ip-country') || null;
    const city = req.headers.get('x-vercel-ip-city') || null;
    const location = [city, country].filter(Boolean).join(', ') || null;

    const forwarded = req.headers.get('x-forwarded-for') || '';
    const ip = forwarded.split(',')[0]?.trim();
    const ipHash = ip ? crypto.createHash('sha256').update(ip).digest('hex').slice(0, 16) : null;

    await db.insert(storeViews).values({
      visitorId,
      path,
      referrer,
      device,
      userAgent: userAgent.slice(0, 240),
      country: location,
      ipHash,
    });

    return NextResponse.json({ tracked: true });
  } catch (err) {
    console.error('[API /store/track-view] Error:', err);
    return NextResponse.json({ tracked: false }, { status: 200 });
  }
}
