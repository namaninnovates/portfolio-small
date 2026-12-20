import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { orders } from '@/db/schema';
import { getRazorpayClient, getProductConfig } from '@/lib/razorpay';
import { getKitById, getOrderPrice } from '@/lib/pricing';

export async function POST(req) {
  try {
    const body = await req.json();
    const { name, email, phone, acceptedLicense, kitId, promoCode } = body;

    if (!acceptedLicense) {
      return NextResponse.json(
        { error: 'You must confirm the no-resale license agreement before checkout.' },
        { status: 400 }
      );
    }

    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!normalizedEmail || normalizedEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return NextResponse.json({ error: 'A valid email address is required.' }, { status: 400 });
    }
    const product = getProductConfig();
    const kit = getKitById(kitId);
    const price = await getOrderPrice(kit, promoCode);
    if (price.error) {
      return NextResponse.json({ error: price.error, promoRejected: true }, { status: 409 });
    }
    const razorpay = getRazorpayClient();

    // Create an order in Razorpay using server-enforced pricing
    const receiptId = `rcpt_${Date.now().toString().slice(-8)}`;
    const razorpayOrder = await razorpay.orders.create({
      amount: price.amountInPaise,
      currency: product.currency,
      receipt: receiptId,
      notes: {
        productId: kit.id,
        kitTier: kit.tier,
        customerName: name || '',
        customerEmail: normalizedEmail,
        customerPhone: phone || '',
        promoApplied: price.promoCode || 'NONE',
      },
    });

    // Record order in our database
    await db.insert(orders).values({
      razorpayOrderId: razorpayOrder.id,
      amount: price.amountInPaise,
      currency: product.currency,
      status: 'created',
      customerName: name ? String(name).trim() : null,
      customerEmail: normalizedEmail,
      customerPhone: phone ? String(phone).trim() : null,
      productId: kit.id,
      promoCode: price.promoCode,
    });

    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID;

    return NextResponse.json({
      success: true,
      orderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      keyId,
      productName: `${kit.name} (${kit.tier})`,
      customer: {
        name: name || '',
        email,
        phone: phone || '',
      },
    });
  } catch (error) {
    console.error('[API /razorpay/create-order] Error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create payment order.' },
      { status: 500 }
    );
  }
}

