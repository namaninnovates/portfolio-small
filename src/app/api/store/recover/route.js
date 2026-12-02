import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { orders } from '@/db/schema';
import { and, desc, eq } from 'drizzle-orm';
import { deliverOrderEmailAndRecord, resolveAppOrigin } from '@/lib/orderDelivery';
import { getRazorpayClient } from '@/lib/razorpay';

export const maxDuration = 60;

const RECOVERY_COOLDOWN_MS = 60 * 1000; // 60s anti-spam cooldown per order

/**
 * Verifies whether a stored localStorage token still maps to a paid order.
 */
export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get('token');
    if (!token) {
      return NextResponse.json({ valid: false });
    }

    const rows = await db
      .select({
        status: orders.status,
        customerEmail: orders.customerEmail,
        downloadToken: orders.downloadToken,
      })
      .from(orders)
      .where(eq(orders.downloadToken, token))
      .limit(1);

    const order = rows[0];
    if (!order || order.status !== 'paid') {
      return NextResponse.json({ valid: false });
    }

    return NextResponse.json({
      valid: true,
      email: order.customerEmail,
      confirmationUrl: `/store/confirmation?token=${order.downloadToken}`,
    });
  } catch {
    return NextResponse.json({ valid: false });
  }
}

/**
 * Self-service recovery if a buyer navigates away or misplaces their email/link:
 * - Email + matching Payment ID -> instant redirect to /store/confirmation?token=...
 * - Email only -> securely re-sends the receipt & .ZIP to their inbox (never leaks token in response)
 */
export async function POST(req) {
  try {
    const body = await req.json();
    const cleanEmail = String(body.email || '').trim().toLowerCase();
    const cleanPaymentId = String(body.paymentId || '').trim();

    if (!cleanEmail || cleanEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    const rows = await db
      .select()
      .from(orders)
      .where(and(eq(orders.customerEmail, cleanEmail), eq(orders.status, 'paid')))
      .orderBy(desc(orders.createdAt))
      .limit(1);

    const order = rows[0];

    // If buyer provided their Razorpay Payment ID and it matches, redirect straight to confirmation
    if (cleanPaymentId) {
      if (order && order.razorpayPaymentId === cleanPaymentId && order.downloadToken) {
        return NextResponse.json({
          success: true,
          instantRedirect: true,
          confirmationUrl: `/store/confirmation?token=${order.downloadToken}`,
        });
      }

      // Fallback: verify directly with Razorpay in case payment succeeded but verify-payment didn't complete
      try {
        const rzp = getRazorpayClient();
        const payment = await rzp.payments.fetch(cleanPaymentId);
        if (
          payment &&
          (payment.status === 'captured' || payment.status === 'authorized') &&
          payment.order_id
        ) {
          const pendingRows = await db
            .select()
            .from(orders)
            .where(
              and(
                eq(orders.razorpayOrderId, payment.order_id),
                eq(orders.customerEmail, cleanEmail)
              )
            )
            .limit(1);

          const pendingOrder = pendingRows[0];
          if (pendingOrder) {
            const downloadToken =
              pendingOrder.downloadToken || crypto.randomBytes(24).toString('hex');
            const updatedRows = await db
              .update(orders)
              .set({
                status: 'paid',
                razorpayPaymentId: cleanPaymentId,
                downloadToken,
                updatedAt: new Date(),
              })
              .where(eq(orders.id, pendingOrder.id))
              .returning();

            const claimed = updatedRows[0];
            if (claimed) {
              const origin = resolveAppOrigin(req);
              await deliverOrderEmailAndRecord(claimed, origin);
              return NextResponse.json({
                success: true,
                instantRedirect: true,
                confirmationUrl: `/store/confirmation?token=${claimed.downloadToken}`,
              });
            }
          }
        }
      } catch (rzpErr) {
        console.warn('[recover] Razorpay fallback lookup failed:', rzpErr.message);
      }

      return NextResponse.json(
        { error: 'No paid order matched that Email + Payment ID combination.' },
        { status: 404 }
      );
    }

    // Email-only recovery: never reveal whether the email exists in DB; only mail the real owner
    if (order && order.downloadToken) {
      const lastSentMs = order.emailSentAt ? new Date(order.emailSentAt).getTime() : 0;
      if (Date.now() - lastSentMs < RECOVERY_COOLDOWN_MS) {
        return NextResponse.json({
          success: true,
          emailed: true,
          message:
            'Your receipt and .ZIP were just sent to that inbox. Please check Spam/Promotions or wait 1 minute before retrying.',
        });
      }

      const origin = resolveAppOrigin(req);
      await deliverOrderEmailAndRecord(order, origin);
    }

    return NextResponse.json({
      success: true,
      emailed: true,
      message:
        'If a paid purchase exists for that email, we have re-sent the receipt, download link, and password to your inbox.',
    });
  } catch (error) {
    console.error('[API /store/recover] Error:', error);
    return NextResponse.json(
      { error: 'Unable to process recovery right now. Please try again.' },
      { status: 500 }
    );
  }
}
