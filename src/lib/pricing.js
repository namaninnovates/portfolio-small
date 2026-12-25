import { db } from '@/lib/db';
import { orders } from '@/db/schema';
import { and, count, eq } from 'drizzle-orm';
import { cache } from 'react';
import { applyDiscount } from '@/lib/discount';

// Promo codes. A "use" is a paid order placed with the code.
// Only public codes are advertised on the store; the others work when typed
// in but are never sent to the browser.
export const PROMOS = [
  { code: 'NAMAN25', discountPercent: 25, maxUses: 100, isPublic: true },
  { code: 'EXPLAIN30', discountPercent: 30, maxUses: 100, isPublic: false },
];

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

/**
 * Whether a promo still has uses left. Never send usage numbers to the browser:
 * how many people have bought is private to the admin page. If usage can't be
 * read, the promo is treated as unavailable so the store never offers a
 * discount that checkout can't honour.
 */
async function isPromoAvailable(promo) {
  try {
    const [row] = await db
      .select({ value: count() })
      .from(orders)
      .where(and(eq(orders.status, 'paid'), eq(orders.promoCode, promo.code)));
    return Number(row?.value || 0) < promo.maxUses;
  } catch (err) {
    console.error(`[pricing] Could not read ${promo.code} usage, disabling it:`, err.message);
    return false;
  }
}

/**
 * Everything the store page needs to show prices. Cached per request so the
 * page and its metadata share one query.
 */
export const getStorePricing = cache(async () => {
  const promo = PROMOS.find((p) => p.isPublic);
  return {
    kits: STORE_KITS.map(({ zipKey, ...kit }) => kit),
    promo: promo
      ? {
          code: promo.code,
          discountPercent: promo.discountPercent,
          isActive: await isPromoAvailable(promo),
        }
      : { isActive: false },
  };
});

/** Looks up a typed code, public or not. */
export async function checkPromoCode(submittedCode) {
  const code = String(submittedCode || '').trim().toUpperCase();
  const promo = PROMOS.find((p) => p.code === code);
  if (!promo) {
    return { error: 'This promo code is not valid.' };
  }
  if (!(await isPromoAvailable(promo))) {
    return { error: `${promo.code} is no longer available. Prices have been updated.` };
  }
  return promo;
}

/**
 * Server-side price for an order. Returns an error instead of falling back to
 * full price when a submitted code is invalid, so nobody pays more than they were shown.
 */
export async function getOrderPrice(kit, submittedCode) {
  if (!String(submittedCode || '').trim()) {
    return { amountInPaise: kit.basePriceInRupees * 100, promoCode: null };
  }
  const promo = await checkPromoCode(submittedCode);
  if (promo.error) {
    return { error: promo.error };
  }
  return {
    amountInPaise: applyDiscount(kit.basePriceInRupees, promo.discountPercent) * 100,
    promoCode: promo.code,
  };
}
