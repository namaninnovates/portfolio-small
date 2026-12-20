import { db } from '@/lib/db';
import { orders } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { getProductConfig } from '@/lib/razorpay';
import { STORE_KITS } from '@/lib/pricing';
import { createProtectedZipBuffer, getZipFilenameForEmail } from '@/lib/zipVault';
import { sendOrderConfirmationEmail } from '@/lib/email';

/**
 * Resolves the public base URL from env or incoming request headers.
 */
export function resolveAppOrigin(req) {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '');
  }
  if (req?.headers) {
    const originHeader = req.headers.get('origin');
    if (originHeader) return originHeader.replace(/\/$/, '');
    const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
    if (host) {
      const defaultProto = host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https';
      const proto = req.headers.get('x-forwarded-proto') || defaultProto;
      return `${proto}://${host}`;
    }
  }
  return 'https://iamnamang.in';
}

/**
 * Generates the buyer's email-protected ZIP archive, emails the receipt + archive,
 * and records the delivery outcome (emailStatus, emailMessageId, emailSentAt, attachedZip) on the Order row.
 */
export async function deliverOrderEmailAndRecord(order, origin = resolveAppOrigin()) {
  const product = getProductConfig();
  // Orders from before the three kits existed have no matching kit.
  const kit = STORE_KITS.find((k) => k.id === order.productId);
  const productName = kit ? `${product.name} - ${kit.tier} KIT` : product.name;
  const persistentDownloadUrl = `${origin}/api/download?token=${order.downloadToken}`;
  const confirmationUrl = `${origin}/store/confirmation?token=${order.downloadToken}`;
  const zipFilename = getZipFilenameForEmail(order.customerEmail);
  const zipPassword = order.customerEmail;

  let emailStatus = 'failed';
  let emailMessageId = null;
  let emailSentAt = null;
  let emailError = null;
  let attachedZip = false;

  try {
    const zipBuffer = await createProtectedZipBuffer(order.customerEmail, order);
    const res = await sendOrderConfirmationEmail({
      to: order.customerEmail,
      customerName: order.customerName,
      orderId: order.razorpayOrderId,
      paymentId: order.razorpayPaymentId || 'N/A',
      downloadUrl: persistentDownloadUrl,
      confirmationUrl,
      zipPassword,
      zipBuffer,
      zipFilename,
      productName,
      amountInRupees: Math.round(order.amount / 100),
    });

    if (res.success) {
      emailStatus = res.attachedZip ? 'sent' : 'sent_link_only';
      emailMessageId = res.messageId || null;
      emailSentAt = new Date();
      attachedZip = Boolean(res.attachedZip);
    } else if (res.skipped) {
      emailStatus = 'skipped';
      emailError = res.reason || 'Email credentials missing';
    } else {
      emailStatus = 'failed';
      emailError = res.error || 'Unknown SMTP failure';
    }
  } catch (err) {
    emailStatus = 'failed';
    emailError = err.message || 'Failed during ZIP creation or email send';
    console.error('[deliverOrderEmailAndRecord] Error:', err);
  }

  const [updatedOrder] = await db
    .update(orders)
    .set({
      emailStatus,
      emailMessageId,
      emailSentAt,
      emailError,
      attachedZip,
    })
    .where(eq(orders.id, order.id))
    .returning();

  return {
    order: updatedOrder,
    persistentDownloadUrl,
    zipFilename,
    zipPassword,
  };
}
