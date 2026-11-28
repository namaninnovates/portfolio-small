'use server';

import { db } from '@/lib/db';
import { orders } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { verifyAdmin } from '@/lib/auth';
import { deliverOrderEmailAndRecord, resolveAppOrigin } from '@/lib/orderDelivery';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';

/**
 * Admin-only action to resend the receipt & password-protected ZIP email for a paid order.
 */
export async function resendOrderEmailAction(orderId) {
  await verifyAdmin();

  const rows = await db
    .select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1);

  const order = rows[0];
  if (!order) {
    return { error: 'Order not found.' };
  }
  if (order.status !== 'paid' || !order.downloadToken) {
    return { error: 'Order is not marked as paid yet.' };
  }

  const reqHeaders = await headers();
  const origin = resolveAppOrigin({ headers: reqHeaders });
  const result = await deliverOrderEmailAndRecord(order, origin);

  revalidatePath('/admin');
  return { success: true, order: result.order };
}
