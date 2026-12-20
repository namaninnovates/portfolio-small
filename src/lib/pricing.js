import { db } from '@/lib/db';
import { orders } from '@/db/schema';
import { and, count, eq } from 'drizzle-orm';
import { cache } from 'react';

// The current promo code. A "use" is a paid order placed with the code.
export const PROMO = {
  code: 'NAMAN25',
  discountPercent: 25,
  maxUses: 100,
};

export const STORE_KITS = [
  {
    id: 'viral-reels-basic',
    tier: 'BASIC',
    name: 'Basic — Your first paper reel today',
    tagline: 'Your first paper reel, without learning to edit.',
    basePriceInRupees: 332,
    zipKey: 'downloads/Origin-Paper-Kit-Basic.zip',
    badge: 'STARTER',
    accent: 'bg-background text-on-background',
    features: [
      '1-Click Setup (Mac & Win) + PDF Guide',
      '2 Scene Worlds (india, fable) + Base Cast',
      '6 Fixed Face Presets + Daylight Ink Look',
      '1 Example Script (nvidia-story) + Demo Film',
    ],
  },
  {
    id: 'viral-reels-intermediate',
    tier: 'INTERMEDIATE',
    name: 'Intermediate — 7 worlds. 30 reels.',
    tagline: 'A new story world every day of the week.',
    basePriceInRupees: 665,
    zipKey: 'downloads/Origin-Paper-Kit-Intermediate.zip',
    badge: 'POPULAR',
    accent: 'bg-primary-container text-on-background',
    features: [
      '7 Scene Worlds (India, USA, South, Jungle, Folk, Ramayana, Fable)',
      'Expressive ElevenLabs Voice Emotion + Audio Tags',
      'Quality Checks (op sheet, op framing, hook_gaps)',
      '2 Example Scripts + Slides & Zoom Dissolve',
    ],
  },
  {
    id: 'viral-reels-pro',
    tier: 'PRO',
    name: 'Pro — Full Fable Engine + 1-on-1',
    tagline: 'Characters that act, plus 20-min 1-on-1 setup call.',
    basePriceInRupees: 1732,
    zipKey: 'downloads/Origin-Paper-Kit-Pro.zip',
    badge: 'FULL ENGINE',
    accent: 'bg-cobalt text-white',
    features: [
      '7 Worlds + Animal-Fable Pack (6 Worlds + promo.js)',
      'Emotion Engine: 21 Presets + Wet Eyes & Tears',
      '4 Grades + 4 Caption Styles in Anton Font',
      '5-Part Series Template + One 20-min 1-on-1 Call',
    ],
  },
];

export function getKitById(kitId) {
  return (
    STORE_KITS.find((k) => k.id === kitId) ||
    STORE_KITS.find((k) => k.id === 'viral-reels-intermediate')
  );
}

function applyDiscount(priceInRupees) {
  return Math.round(priceInRupees * (1 - PROMO.discountPercent / 100));
}

/**
 * Live promo status, sent to the browser. Never include usage numbers here:
 * how many people have bought is private to the admin page. If usage can't be read, the promo is treated as unavailable
 * so the store never advertises a discount that checkout can't honour.
 */
async function getPromoStatus() {
  let isActive = false;
  try {
    const [row] = await db
      .select({ value: count() })
      .from(orders)
      .where(and(eq(orders.status, 'paid'), eq(orders.promoCode, PROMO.code)));
    isActive = Number(row?.value || 0) < PROMO.maxUses;
  } catch (err) {
    console.error('[pricing] Could not read promo usage, disabling promo:', err.message);
  }
  return { code: PROMO.code, discountPercent: PROMO.discountPercent, isActive };
}

/**
 * Everything the store page needs to show prices. Cached per request so the
 * page and its metadata share one query.
 */
export const getStorePricing = cache(async () => ({
  kits: STORE_KITS.map(({ zipKey, ...kit }) => ({
    ...kit,
    promoPriceInRupees: applyDiscount(kit.basePriceInRupees),
  })),
  promo: await getPromoStatus(),
}));

/**
 * Server-side price for an order. Returns an error instead of falling back to
 * full price when a submitted code is invalid, so nobody pays more than they were shown.
 */
export async function getOrderPrice(kit, submittedCode) {
  const code = String(submittedCode || '').trim().toUpperCase();
  if (!code) {
    return { amountInPaise: kit.basePriceInRupees * 100, promoCode: null };
  }
  if (code !== PROMO.code) {
    return { error: 'This promo code is not valid.' };
  }
  const promo = await getPromoStatus();
  if (!promo.isActive) {
    return { error: `${PROMO.code} is no longer available. Prices have been updated.` };
  }
  return { amountInPaise: applyDiscount(kit.basePriceInRupees) * 100, promoCode: PROMO.code };
}
