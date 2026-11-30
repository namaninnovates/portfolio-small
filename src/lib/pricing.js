import { db } from '@/lib/db';
import { orders } from '@/db/schema';
import { count, eq } from 'drizzle-orm';

const BASE_PRICE_INR = 665;
const PROMO_LIMIT = 100;
const DISCOUNT_PERCENT = 25;

/**
 * Computes live store pricing from Neon DB:
 * First 100 paid buyers get 25% off ₹665 (net ₹499); afterwards reverts to ₹665.
 */
export async function getDynamicStorePricing() {
  let paidCount = 0;
  try {
    const [row] = await db
      .select({ value: count() })
      .from(orders)
      .where(eq(orders.status, 'paid'));
    paidCount = Number(row?.value || 0);
  } catch (err) {
    console.warn('[pricing] Could not fetch paid order count, defaulting to 0:', err.message);
  }

  const isPromoActive = paidCount < PROMO_LIMIT;
  const spotsRemaining = Math.max(0, PROMO_LIMIT - paidCount);
  const finalPriceInRupees = isPromoActive
    ? Math.round(BASE_PRICE_INR * (1 - DISCOUNT_PERCENT / 100)) // ₹499
    : BASE_PRICE_INR;

  return {
    basePriceInRupees: BASE_PRICE_INR,
    finalPriceInRupees,
    amountInPaise: finalPriceInRupees * 100,
    discountPercent: isPromoActive ? DISCOUNT_PERCENT : 0,
    promoLimit: PROMO_LIMIT,
    paidCount,
    spotsRemaining,
    isPromoActive,
  };
}
