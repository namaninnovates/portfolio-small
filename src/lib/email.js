import nodemailer from 'nodemailer';

const MAX_ATTACHMENT_BYTES = 20 * 1024 * 1024; // 20 MB safety threshold for SMTP/Gmail

/**
 * Sends payment receipt from IAMNAMANG along with the password-protected ZIP file
 * (attached directly when under 20 MB, plus persistent backup download link).
 */
export function createEmailTransporter() {
  const smtpHost = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER || process.env.EMAIL_USER;
  const pass = process.env.SMTP_PASS || process.env.EMAIL_PASS;

  if (!user || !pass) {
    return null;
  }

  if (smtpHost) {
    const port = Number(process.env.SMTP_PORT || 587);
    return nodemailer.createTransport({
      host: smtpHost,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
  }

  return nodemailer.createTransport({
    service: 'gmail',
    auth: { user, pass },
  });
}

export async function sendOrderConfirmationEmail({
  to,
  customerName,
  orderId,
  paymentId,
  downloadUrl,
  confirmationUrl,
  zipPassword,
  zipBuffer,
  zipFilename,
  productName,
  amountInRupees,
}) {
  const fromEmail = process.env.EMAIL_FROM || process.env.EMAIL_USER;
  const transporter = createEmailTransporter();

  if (!transporter || !fromEmail) {
    console.warn('[EMAIL] Email credentials not set in environment. Skipping email delivery.');
    return { success: false, skipped: true, reason: 'Credentials not provided' };
  }

  try {

    const greeting = customerName ? `Hello ${customerName},` : 'Hello,';
    const shouldAttachZip = Buffer.isBuffer(zipBuffer) && zipBuffer.length <= MAX_ATTACHMENT_BYTES;

    // Wording depends on whether this particular send carries the ZIP.
    const buildHtml = (isZipAttached) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #fbfaee; color: #1b1c15; margin: 0; padding: 24px; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; border: 4px solid #1b1c15; box-shadow: 8px 8px 0px #1b1c15; padding: 32px; }
    .badge { display: inline-block; background-color: #ccff00; border: 2px solid #1b1c15; color: #1b1c15; font-weight: 800; font-size: 12px; text-transform: uppercase; padding: 4px 12px; margin-bottom: 16px; }
    h1 { font-size: 28px; text-transform: uppercase; margin: 0 0 12px; font-weight: 900; letter-spacing: -0.5px; }
    p { font-size: 15px; line-height: 1.6; color: #444933; margin: 0 0 18px; }
    .password-card { background: #efeee3; border: 3px solid #1b1c15; padding: 20px; margin: 22px 0; text-align: center; }
    .password-label { font-size: 11px; text-transform: uppercase; letter-spacing: 1px; font-weight: bold; color: #506600; margin-bottom: 6px; }
    .password-code { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 18px; font-weight: 900; background: #ffffff; border: 2px dashed #1b1c15; padding: 10px 16px; display: inline-block; color: #d43f00; }
    .btn { display: inline-block; background: #0047FF; color: #ffffff !important; text-decoration: none; font-weight: 800; text-transform: uppercase; font-size: 15px; padding: 14px 28px; border: 3px solid #1b1c15; box-shadow: 4px 4px 0px #1b1c15; margin: 12px 0; text-align: center; }
    .receipt-table { width: 100%; border-collapse: collapse; margin-top: 24px; font-size: 13px; border-top: 2px solid #1b1c15; }
    .receipt-table td { padding: 8px 0; color: #506600; border-bottom: 1px solid #e4e3d7; }
    .receipt-table td.val { text-align: right; color: #1b1c15; font-weight: 700; font-family: monospace; }
    .footer { font-size: 12px; color: #747a60; margin-top: 28px; border-top: 1px solid #e4e3d7; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="badge">Payment Receipt &amp; Vault Delivery</div>
    <h1>Thank You! Your Vault Is Ready</h1>
    <p>${greeting}</p>
    <p>This is your official payment receipt from <strong>IAMNAMANG</strong> for <strong>${productName}</strong> (₹${amountInRupees}). You will also receive a separate payment receipt directly from Razorpay.</p>

    ${
      isZipAttached
        ? `<p><strong>Your password-protected file (<code>${zipFilename}</code>) is attached directly to this email</strong>, and you can also download it anytime below:</p>`
        : `<p>Download your password-protected ZIP file anytime using the button below:</p>`
    }

    <div style="text-align: center; margin: 22px 0;">
      <a href="${downloadUrl}" class="btn" target="_blank" rel="noopener noreferrer">Download Protected ZIP</a>
      ${
        confirmationUrl
          ? `<div style="margin-top: 8px;"><a href="${confirmationUrl}" style="font-size: 12px; color: #0047FF; font-weight: bold;" target="_blank" rel="noopener noreferrer">Open Order Confirmation &amp; Setup Page →</a></div>`
          : ''
      }
    </div>

    <div class="password-card">
      <div class="password-label">Your ZIP Extraction Password (Your Email ID)</div>
      <div class="password-code">${zipPassword}</div>
      <p style="font-size: 12px; margin: 10px 0 0; color: #444933;">
        Enter your email address above when prompted to unlock and extract the archive.
      </p>
    </div>

    <table class="receipt-table">
      <tr>
        <td>Receipt From:</td>
        <td class="val">IAMNAMANG</td>
      </tr>
      <tr>
        <td>Amount Paid:</td>
        <td class="val">₹${amountInRupees} INR</td>
      </tr>
      <tr>
        <td>Order ID:</td>
        <td class="val">${orderId}</td>
      </tr>
      <tr>
        <td>Razorpay Payment ID:</td>
        <td class="val">${paymentId}</td>
      </tr>
      <tr>
        <td>Archive File:</td>
        <td class="val">${zipFilename || 'vault.zip'}</td>
      </tr>
      <tr>
        <td>Status:</td>
        <td class="val">PAID &amp; VERIFIED</td>
      </tr>
    </table>

    <div class="footer">
      <strong>How to open:</strong> Double-click on macOS/Windows (or use 7-Zip / WinRAR) and enter <code>${zipPassword}</code> as the password.<br/><br/>
      Need help? Reply directly to this email.
    </div>
  </div>
</body>
</html>
    `;

    const mailOptions = {
      from: `"IAMNAMANG" <${fromEmail}>`,
      to,
      subject: `Payment Receipt & Your Protected ZIP (${zipFilename || productName})`,
      html: buildHtml(shouldAttachZip),
      ...(shouldAttachZip
        ? {
            attachments: [
              {
                filename: zipFilename || `${to}.zip`,
                content: zipBuffer,
                contentType: 'application/zip',
              },
            ],
          }
        : {}),
    };

    try {
      const info = await transporter.sendMail(mailOptions);
      console.log('[EMAIL] Receipt & protected ZIP sent:', info.messageId);
      return { success: true, messageId: info.messageId, attachedZip: shouldAttachZip };
    } catch (attachErr) {
      if (shouldAttachZip) {
        console.warn('[EMAIL] Send with ZIP attachment failed, retrying with download link only:', attachErr.message);
        const { attachments: _ignored, ...fallbackOptions } = mailOptions;
        const fallbackInfo = await transporter.sendMail({
          ...fallbackOptions,
          html: buildHtml(false),
        });
        console.log('[EMAIL] Fallback receipt (link only) sent:', fallbackInfo.messageId);
        return { success: true, messageId: fallbackInfo.messageId, attachedZip: false };
      }
      throw attachErr;
    }
  } catch (err) {
    console.error('[EMAIL] Failed to send confirmation email:', err);
    return { success: false, error: err.message };
  }
}
