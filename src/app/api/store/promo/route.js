import { NextResponse } from 'next/server';
import { checkPromoCode } from '@/lib/pricing';

/**
 * Checks a typed promo code on the server, so codes that are not advertised
 * never have to be shipped to the browser.
 */
export async function POST(req) {
  try {
    const { code } = await req.json();
    const result = await checkPromoCode(code);
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 404 });
    }
    return NextResponse.json({ code: result.code, discountPercent: result.discountPercent });
  } catch {
    return NextResponse.json({ error: 'Could not check this code. Please try again.' }, { status: 500 });
  }
}
