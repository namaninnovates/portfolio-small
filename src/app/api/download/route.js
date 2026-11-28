import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { orders } from '@/db/schema';
import { eq, sql } from 'drizzle-orm';
import { createProtectedZipBuffer, getZipFilenameForEmail } from '@/lib/zipVault';

export const maxDuration = 60;

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get('token');

    if (!token || !/^[a-f0-9]{32,64}$/i.test(token)) {
      return new NextResponse('Invalid or missing download token.', { status: 400 });
    }

    let order = null;
    if (process.env.NODE_ENV === 'development' && token === 'demo_preview') {
      order = {
        id: 'demo_preview',
        customerEmail: 'demo@iamnamang.in',
        razorpayOrderId: 'order_DemoPreview199',
        razorpayPaymentId: 'pay_DemoPreview199',
        status: 'paid',
        downloadToken: 'demo_preview',
      };
    } else {
      const matchingOrders = await db
        .select()
        .from(orders)
        .where(eq(orders.downloadToken, token))
        .limit(1);

      order = matchingOrders[0];
      if (!order || order.status !== 'paid') {
        return new NextResponse('Unauthorized: No paid order found matching this download token.', { status: 403 });
      }

      await db
        .update(orders)
        .set({
          downloadCount: sql`${orders.downloadCount} + 1`,
        })
        .where(eq(orders.id, order.id));
    }

    // Build personalized password-protected ZIP where password === customer's email ID
    const zipBuffer = await createProtectedZipBuffer(order.customerEmail, order);
    const zipFilename = getZipFilenameForEmail(order.customerEmail);

    return new NextResponse(zipBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${zipFilename}"`,
        'Content-Length': String(zipBuffer.length),
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('[API /download] Error:', error);
    return new NextResponse('Unable to generate download at this time. Please contact support.', { status: 500 });
  }
}
