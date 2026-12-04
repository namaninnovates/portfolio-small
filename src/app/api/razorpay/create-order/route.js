import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { orders } from '@/db/schema';
import { getRazorpayClient, getProductConfig } from '@/lib/razorpay';
import { getDynamicStorePricing, getKitById } from '@/lib/pricing';

export async function POST(req) {
  try {
    const body = await req.json();
    const { name, email, phone, acceptedLicense, kitId } = body;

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
    const pricing = await getDynamicStorePricing(kit.id);
    const razorpay = getRazorpayClient();

    // Create an order in Razorpay using server-enforced dynamic pricing
    const receiptId = `rcpt_${Date.now().toString().slice(-8)}`;
    const razorpayOrder = await razorpay.orders.create({
      amount: pricing.amountInPaise,
      currency: product.currency,
      receipt: receiptId,
      notes: {
        productId: kit.id,
        kitTier: kit.tier,
        customerName: name || '',
        customerEmail: normalizedEmail,
        customerPhone: phone || '',
        promoApplied: pricing.isPromoActive ? 'FIRST_100_25_OFF' : 'NONE',
      },
    });

    // Record order in our database
    await db.insert(orders).values({
      razorpayOrderId: razorpayOrder.id,
      amount: pricing.amountInPaise,
      currency: product.currency,
      status: 'created',
      customerName: name ? String(name).trim() : null,
      customerEmail: normalizedEmail,
      customerPhone: phone ? String(phone).trim() : null,
      productId: kit.id,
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

