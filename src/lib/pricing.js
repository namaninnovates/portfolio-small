import { db } from '@/lib/db';
import { orders } from '@/db/schema';
import { count, eq } from 'drizzle-orm';

const PROMO_LIMIT = 100;
const DISCOUNT_PERCENT = 25;

export const STORE_KITS = [
  {
    id: 'viral-reels-basic',
    tier: 'BASIC',
    name: 'Basic — Your first paper reel today',
    tagline: 'Your first paper reel, without learning to edit.',
    basePriceInRupees: 332,
    finalPriceInRupees: 249,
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
    finalPriceInRupees: 499,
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
    finalPriceInRupees: 1299,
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
 * Computes live store pricing from Neon DB for a given kit (or all kits):
 * First 100 paid buyers get 25% off; afterwards reverts to base price.
 */
export async function getDynamicStorePricing(kitId = 'viral-reels-intermediate') {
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

  const kit = getKitById(kitId);
  const isPromoActive = paidCount < PROMO_LIMIT;
  const spotsRemaining = Math.max(0, PROMO_LIMIT - paidCount);
  const finalPriceInRupees = isPromoActive ? kit.finalPriceInRupees : kit.basePriceInRupees;

  const kits = STORE_KITS.map((k) => {
    const price = isPromoActive ? k.finalPriceInRupees : k.basePriceInRupees;
    return {
      ...k,
      activePriceInRupees: price,
      amountInPaise: price * 100,
      discountPercent: isPromoActive ? DISCOUNT_PERCENT : 0,
    };
  });

  return {
    kitId: kit.id,
    basePriceInRupees: kit.basePriceInRupees,
    finalPriceInRupees,
    amountInPaise: finalPriceInRupees * 100,
    discountPercent: isPromoActive ? DISCOUNT_PERCENT : 0,
    promoLimit: PROMO_LIMIT,
    paidCount,
    spotsRemaining,
    isPromoActive,
    kits,
  };
}
