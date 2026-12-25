import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { db } from '@/lib/db';
import { orders } from '@/db/schema';
import { and, eq, ne } from 'drizzle-orm';
import { verifyRazorpaySignature, getProductConfig } from '@/lib/razorpay';
import { deliverOrderEmailAndRecord, resolveAppOrigin } from '@/lib/orderDelivery';

export const maxDuration = 60;

export async function POST(req) {
  try {
    const body = await req.json();
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json({ error: 'Missing required payment verification fields.' }, { status: 400 });
    }

    // 1. Verify cryptographic HMAC-SHA256 signature
    const isValid = verifyRazorpaySignature({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    if (!isValid) {
      console.error('[API /razorpay/verify-payment] Signature mismatch:', {
        razorpay_order_id,
        razorpay_payment_id,
      });
      return NextResponse.json({ error: 'Invalid payment signature. Payment cannot be verified.' }, { status: 400 });
    }

    // 2. Fetch order from database
    const existingOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.razorpayOrderId, razorpay_order_id))
      .limit(1);

    const order = existingOrders[0];
    if (!order) {
      return NextResponse.json({ error: 'Associated order was not found.' }, { status: 404 });
    }

    // 3. Generate a secure unique token for confirmation & persistent redownloads
    const downloadToken = order.downloadToken || crypto.randomBytes(24).toString('hex');

    const product = getProductConfig();
    const origin = resolveAppOrigin(req);
    const confirmationUrl = `/store/confirmation?token=${downloadToken}`;

    // 4. Atomically transition order status from unpaid -> 'paid' so webhook + client never double-email
    const updatedRows = await db
      .update(orders)
      .set({
        razorpayPaymentId: razorpay_payment_id,
        razorpaySignature: razorpay_signature,
        status: 'paid',
        downloadToken,
      })
      .where(and(eq(orders.id, order.id), ne(orders.status, 'paid')))
      .returning();

    const claimedPayment = updatedRows[0];

    // If webhook already processed & emailed this order, skip duplicate email and return confirmation cleanly
    if (!claimedPayment) {
      // Re-read the order: the webhook may have marked it paid after we read it above,
      // and its saved token is the only one that works.
      const [paidOrder] = await db
        .select()
        .from(orders)
        .where(eq(orders.id, order.id))
        .limit(1);
      const savedToken = paidOrder.downloadToken;
      return NextResponse.json({
        success: true,
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        downloadToken: savedToken,
        confirmationUrl: `/store/confirmation?token=${savedToken}`,
        downloadUrl: `${origin}/api/download?token=${savedToken}`,
        zipPassword: paidOrder.customerEmail,
        emailStatus: paidOrder.emailStatus,
        productName: product.name,
        message: 'Payment already verified.',
      });
    }

    // 5. Generate password-protected ZIP, email receipt + file, and record email status in DB
    const delivery = await deliverOrderEmailAndRecord(claimedPayment, origin);

    return NextResponse.json({
      success: true,
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      downloadToken,
      confirmationUrl,
      downloadUrl: delivery.persistentDownloadUrl,
      zipPassword: delivery.zipPassword,
      zipFilename: delivery.zipFilename,
      emailStatus: delivery.order?.emailStatus || 'pending',
      productName: product.name,
      message: 'Payment verified successfully.',
    });
  } catch (error) {
    console.error('[API /razorpay/verify-payment] Error:', error);
    return NextResponse.json(
      { error: error.message || 'Payment verification failed.' },
      { status: 500 }
    );
  }
}
