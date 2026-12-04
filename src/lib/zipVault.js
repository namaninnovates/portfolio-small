import {
  BlobReader,
  BlobWriter,
  TextReader,
  ZipReader,
  ZipWriter,
  Uint8ArrayReader,
  Uint8ArrayWriter,
} from '@zip.js/zip.js';
import { getR2ObjectBuffer } from '@/lib/r2';
import { getProductConfig } from '@/lib/razorpay';
import { getKitById } from '@/lib/pricing';

/**
 * Produces a safe ZIP filename based on the buyer's email ID (e.g. "you@email.com.zip").
 */
export function getZipFilenameForEmail(customerEmail) {
  const clean = String(customerEmail || 'vault').trim().toLowerCase();
  const safe = clean.replace(/["\\/:*?<>|\r\n]/g, '_');
  return `${safe}.zip`;
}

function isEntryIncludedForKit(filename, productId) {
  if (!productId || productId === 'viral-reels-pro' || productId === 'viral-reels-agent-engine') {
    return true;
  }
  const clean = filename.replace(/^origin-paper-kit\//, '');
  const isBasic =
    clean.startsWith('skill/') ||
    clean === 'Origin-Paper-Setup-Guide.pdf' ||
    clean === 'README.md' ||
    clean === 'AGENTS.md' ||
    clean === 'CLAUDE.md' ||
    clean === 'LICENSE.md' ||
    clean === 'THIRD_PARTY_NOTICES.md';

  if (productId === 'viral-reels-basic') {
    return isBasic;
  }

  if (productId === 'viral-reels-intermediate') {
    return (
      isBasic ||
      clean.startsWith('music/') ||
      clean.startsWith('demo/') ||
      clean.toLowerCase().startsWith('setup.') ||
      clean === 'op' ||
      clean.startsWith('op.')
    );
  }

  return true;
}

/**
 * Builds a password-protected ZIP Buffer encrypted with the customer's email ID.
 * If a master archive exists in Cloudflare R2 at ZIP_FILE_KEY, all its files are
 * repackaged and encrypted specifically for this buyer; otherwise a clean starter
 * bundle is packaged so local & test purchases work end-to-end.
 */
export async function createProtectedZipBuffer(customerEmail, orderMeta = {}) {
  const password = String(customerEmail).trim().toLowerCase();
  const product = getProductConfig();

  const writer = new ZipWriter(new BlobWriter('application/zip'), {
    password,
    zipCrypto: true,
  });

  const kit = getKitById(orderMeta.productId);
  const zipKey = kit?.zipKey || product.zipKey;

  let copiedFromMaster = false;
  const masterBuffer = await getR2ObjectBuffer(zipKey);

  if (masterBuffer && masterBuffer.length > 0) {
    try {
      const reader = new ZipReader(new Uint8ArrayReader(new Uint8Array(masterBuffer)));
      const entries = await reader.getEntries();

      for (const entry of entries) {
        if (entry.directory) continue;
        let data;
        try {
          data = await entry.getData(new Uint8ArrayWriter());
        } catch {
          // Retry with configured master zip password in case master archive is pre-encrypted
          data = await entry.getData(new Uint8ArrayWriter(), {
            password: product.zipPassword,
          });
        }
        await writer.add(entry.filename, new Uint8ArrayReader(data));
      }

      await reader.close();
      copiedFromMaster = true;
    } catch (err) {
      console.warn('[zipVault] Could not read master R2 zip, using starter package:', err.message);
    }
  }

  if (!copiedFromMaster) {
    await writer.add(
      '1-CLICK-SETUP.md',
      new TextReader(
        `# ${product.name}\n\n` +
          `Licensed to: ${password}\n` +
          `Order ID: ${orderMeta.razorpayOrderId || 'N/A'}\n\n` +
          `## Quickstart\n` +
          `1. Copy \`viral-reels.skill.md\` into Claude Code, Cursor, or Antigravity.\n` +
          `2. Add your ElevenLabs API key to \`elevenlabs-mcp.json\`.\n` +
          `3. Prompt your coding agent and ship your first reel.\n`
      )
    );

    await writer.add(
      'viral-reels.skill.md',
      new TextReader(
        `# Viral Reels Skill\n\n` +
          `Use this skill with Claude Code / Cursor / Any Coding Agent to generate high-retention 9:16 reels.\n`
      )
    );

    await writer.add(
      'elevenlabs-mcp.json',
      new TextReader(
        JSON.stringify(
          {
            mcpServers: {
              elevenlabs: {
                command: 'npx',
                args: ['-y', 'elevenlabs-mcp'],
                env: {
                  ELEVENLABS_API_KEY: 'YOUR_ELEVENLABS_API_KEY',
                },
              },
            },
          },
          null,
          2
        )
      )
    );
  }

  // Always embed a personalized receipt license inside the protected archive
  await writer.add(
    'LICENSE-RECEIPT.txt',
    new TextReader(
      `IAMNAMANG DIGITAL VAULT — LICENSED COPY\n` +
        `========================================\n` +
        `Product: ${product.name}\n` +
        `Licensed Email: ${password}\n` +
        `ZIP Password: ${password}\n` +
        `Razorpay Order ID: ${orderMeta.razorpayOrderId || 'N/A'}\n` +
        `Razorpay Payment ID: ${orderMeta.razorpayPaymentId || 'N/A'}\n` +
        `Issued At: ${new Date().toISOString()}\n`
    )
  );

  const zipBlob = await writer.close();
  return Buffer.from(await zipBlob.arrayBuffer());
}
