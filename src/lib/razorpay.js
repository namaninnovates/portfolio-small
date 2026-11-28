import Razorpay from 'razorpay';
import crypto from 'crypto';

/**
 * Returns an instance of the Razorpay SDK client.
 */
export function getRazorpayClient() {
  const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new Error('Razorpay keys (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET) are not configured in environment variables.');
  }

  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
}

/**
 * Verifies Razorpay payment signature with HMAC-SHA256
 * @param {Object} params
 * @param {string} params.orderId
 * @param {string} params.paymentId
 * @param {string} params.signature
 * @returns {boolean}
 */
export function verifyRazorpaySignature({ orderId, paymentId, signature }) {
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    throw new Error('RAZORPAY_KEY_SECRET is not configured in environment variables.');
  }

  const generatedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const sigBuf = Buffer.from(String(signature || ''), 'utf8');
  const genBuf = Buffer.from(generatedSignature, 'utf8');
  if (sigBuf.length !== genBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(sigBuf, genBuf);
}

/**
 * Returns product and download configuration with fallbacks
 */
export function getProductConfig() {
  const priceInRupees = Number(process.env.PRODUCT_PRICE || 199);
  return {
    id: 'viral-reels-agent-engine',
    name: process.env.PRODUCT_NAME || 'Viral Reels Agent Engine (Skill + Assets)',
    tagline:
      process.env.PRODUCT_TAGLINE ||
      'Skill file + ElevenLabs MCP + custom SFX + full viral scripting workflow.',
    description:
      process.env.PRODUCT_DESCRIPTION ||
      '1-click setup for Claude Code or any coding agent to generate high-retention reels with ElevenLabs MCP, custom SFX, and viral scripts.',
    priceInRupees,
    amountInPaise: Math.round(priceInRupees * 100),
    currency: process.env.PRODUCT_CURRENCY || 'INR',
    zipKey: process.env.ZIP_FILE_KEY || 'downloads/viral-reels-automation-kit.zip',
    zipFilename: process.env.ZIP_FILENAME || 'viral-reels-automation-kit.zip',
    zipPassword: process.env.ZIP_FILE_PASSWORD || 'ViralVault@199',
  };
}

