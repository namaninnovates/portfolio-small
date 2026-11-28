import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { db } from '@/lib/db';
import { orders } from '@/db/schema';
import { and, eq, ne } from 'drizzle-orm';
import { deliverOrderEmailAndRecord, resolveAppOrigin } from '@/lib/orderDelivery';

export const maxDuration = 60;

export async function POST(req) {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

    const rawBody = await req.text();
    const signature = req.headers.get('x-razorpay-signature');

    if (!webhookSecret) {
      console.error('[WEBHOOK] RAZORPAY_WEBHOOK_SECRET is missing; rejecting unverified webhook.');
      return NextResponse.json({ error: 'Webhook verification is not configured.' }, { status: 500 });
    }

    if (!signature) {
      return NextResponse.json({ error: 'Missing webhook signature' }, { status: 400 });
    }

    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(rawBody)
      .digest('hex');

    const sigBuf = Buffer.from(signature, 'utf8');
    const expBuf = Buffer.from(expectedSignature, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      console.error('[WEBHOOK] Invalid webhook signature');
      return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 400 });
    }

    const payload = JSON.parse(rawBody);
    const event = payload.event;

    if (event === 'payment.captured' || event === 'order.paid') {
      const payment = payload.payload?.payment?.entity;
      const razorpayOrderId = payment?.order_id || payload.payload?.order?.entity?.id;
      const razorpayPaymentId = payment?.id;

      if (!razorpayOrderId) {
        return NextResponse.json({ received: true });
      }

      const existingOrders = await db
        .select()
        .from(orders)
        .where(eq(orders.razorpayOrderId, razorpayOrderId))
        .limit(1);

      const order = existingOrders[0];
      if (order && order.status !== 'paid') {
        const downloadToken = order.downloadToken || crypto.randomBytes(24).toString('hex');

        const updatedRows = await db
          .update(orders)
          .set({
            status: 'paid',
            razorpayPaymentId: razorpayPaymentId || order.razorpayPaymentId,
            downloadToken,
          })
          .where(and(eq(orders.id, order.id), ne(orders.status, 'paid')))
          .returning();

        const claimedOrder = updatedRows[0];
        if (claimedOrder) {
          const origin = resolveAppOrigin(req);
          await deliverOrderEmailAndRecord(claimedOrder, origin);
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('[WEBHOOK] Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
