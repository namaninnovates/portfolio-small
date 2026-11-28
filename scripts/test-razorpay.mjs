/**
 * Verifies Razorpay keys, Email SMTP credentials, Neon DB Order table, and R2 bucket access.
 * Usage: node scripts/test-razorpay.mjs
 */

import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = join(__dirname, '..', '.env');

if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^"(.*)"$/, '$1');
    process.env[key] ??= val;
  }
}

async function main() {
  console.log('\n🔍 Store & Razorpay Setup Check');
  console.log('═══════════════════════════════════════');

  // 1. Check Razorpay credentials
  const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    console.log('❌ Razorpay: RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET missing in .env');
  } else {
    try {
      const Razorpay = (await import('razorpay')).default;
      const rzp = new Razorpay({ key_id: keyId, key_secret: keySecret });
      const orders = await rzp.orders.all({ count: 1 });
      const mode = keyId.startsWith('rzp_live_') ? 'LIVE' : 'TEST';
      console.log(`✅ Razorpay (${mode} mode): Connected! Key ${keyId.slice(0, 12)}... (recent orders fetched: ${orders.items?.length ?? 0})`);
    } catch (err) {
      console.log('❌ Razorpay API auth failed:', err.error?.description || err.message);
    }
  }

  // 2. Check Email SMTP (supports Gmail or custom SMTP_HOST like Brevo / Resend)
  const smtpUser = process.env.SMTP_USER || process.env.EMAIL_USER;
  const smtpPass = process.env.SMTP_PASS || process.env.EMAIL_PASS;
  if (!smtpUser || !smtpPass) {
    console.log('⚠️  Email: EMAIL_USER / EMAIL_PASS (or SMTP_USER / SMTP_PASS) missing in .env');
  } else {
    try {
      const nodemailer = (await import('nodemailer')).default;
      const transporter = process.env.SMTP_HOST
        ? nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT || 587),
            secure: Number(process.env.SMTP_PORT) === 465,
            auth: { user: smtpUser, pass: smtpPass },
          })
        : nodemailer.createTransport({
            service: 'gmail',
            auth: { user: smtpUser, pass: smtpPass },
          });
      await transporter.verify();
      console.log(`✅ Email SMTP: Verified (${process.env.SMTP_HOST || 'gmail'} as ${process.env.EMAIL_FROM || smtpUser})`);
    } catch (err) {
      console.log('❌ Email SMTP verify failed:', err.message);
    }
  }

  // 3. Check Neon DB Order table
  try {
    const { neon } = await import('@neondatabase/serverless');
    const sql = neon(process.env.DATABASE_URL);
    const res = await sql`SELECT count(*)::int AS count FROM "Order"`;
    console.log(`✅ Neon DB ("Order" table): Connected (${res[0].count} order(s) recorded)`);
  } catch (err) {
    console.log('❌ Neon DB check failed:', err.message);
  }

  // 4. Check R2 Master ZIP (optional until uploaded)
  const zipKey = process.env.ZIP_FILE_KEY || 'downloads/viral-reels-automation-kit.zip';
  try {
    const { S3Client, HeadObjectCommand } = await import('@aws-sdk/client-s3');
    const r2 = new S3Client({
      region: 'auto',
      endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
      },
    });
    const head = await r2.send(new HeadObjectCommand({ Bucket: process.env.R2_BUCKET_NAME, Key: zipKey }));
    console.log(`✅ R2 Master ZIP (${zipKey}): Found (${(head.ContentLength / (1024 * 1024)).toFixed(2)} MB)`);
  } catch {
    console.log(`ℹ️  R2 Master ZIP (${zipKey}): Not uploaded yet (starter bundle fallback is active)`);
  }

  console.log('');
}

main();
