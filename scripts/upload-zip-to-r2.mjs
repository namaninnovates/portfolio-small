/**
 * Upload Password-Protected ZIP to Cloudflare R2
 *
 * Usage:
 *   node scripts/upload-zip-to-r2.mjs <path-to-local-zip> [custom-r2-key]
 *
 * Example:
 *   node scripts/upload-zip-to-r2.mjs ./my-files.zip
 *   node scripts/upload-zip-to-r2.mjs ./my-files.zip downloads/portfolio-assets.zip
 */

import { readFileSync, existsSync, statSync, createReadStream } from 'fs';
import { join, dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Load .env
const envPath = join(__dirname, '..', '.env');
if (existsSync(envPath)) {
  const envContent = readFileSync(envPath, 'utf8');
  for (const line of envContent.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^"(.*)"$/, '$1');
    process.env[key] ??= val;
  }
}

const localFilePath = process.argv[2];
const customKey = process.argv[3] || process.env.ZIP_FILE_KEY || 'downloads/portfolio-assets.zip';

if (!localFilePath) {
  console.log('\n❌ Please provide the path to your local ZIP file:');
  console.log('   node scripts/upload-zip-to-r2.mjs <path-to-zip> [r2-key]\n');
  process.exit(1);
}

const absolutePath = resolve(process.cwd(), localFilePath);

if (!existsSync(absolutePath)) {
  console.error(`\n❌ File not found at: ${absolutePath}\n`);
  process.exit(1);
}

const fileSizeMB = (statSync(absolutePath).size / (1024 * 1024)).toFixed(2);
console.log(`\n📦 File: ${absolutePath} (${fileSizeMB} MB)`);
console.log(`🎯 Destination R2 Key: ${customKey}`);

const accountId = process.env.R2_ACCOUNT_ID;
const accessKeyId = process.env.R2_ACCESS_KEY_ID;
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
const bucketName = process.env.R2_BUCKET_NAME;

if (!accountId || !accessKeyId || !secretAccessKey || !bucketName) {
  console.error('\n❌ Missing R2 credentials in .env (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME)\n');
  process.exit(1);
}

const r2Client = new S3Client({
  region: 'auto',
  endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId,
    secretAccessKey,
  },
});

async function upload() {
  try {
    console.log(`⏳ Uploading to bucket "${bucketName}"...`);
    const fileStream = createReadStream(absolutePath);

    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: customKey,
      Body: fileStream,
      ContentType: 'application/zip',
    });

    await r2Client.send(command);

    console.log('\n✅ Upload completed successfully!');
    console.log(`🔑 R2 Key: ${customKey}`);
    console.log(`\n👉 Make sure your .env has:\nZIP_FILE_KEY=${customKey}\n`);
  } catch (err) {
    console.error('\n❌ Upload failed:', err.message);
    process.exit(1);
  }
}

upload();

