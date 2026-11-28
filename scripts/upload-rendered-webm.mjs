/**
 * Converts the 5 local rendered MP4 reels into lightweight WebM (VP9/Opus)
 * and uploads them to Cloudflare R2 so the Next.js server serves zero video traffic.
 */

import { spawn } from 'child_process';
import { existsSync, mkdirSync, readFileSync, statSync, rmSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = join(__dirname, '..', '.env');

for (const line of readFileSync(envPath, 'utf8').split('\n')) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const eqIdx = trimmed.indexOf('=');
  if (eqIdx === -1) continue;
  const key = trimmed.slice(0, eqIdx).trim();
  const val = trimmed.slice(eqIdx + 1).trim().replace(/^"(.*)"$/, '$1');
  process.env[key] ??= val;
}

const RENDERED_DIR = '/Users/guptanaman/faceless-shorts/rendered';
const TMP_OUT = join(__dirname, '..', '.tmp-rendered-webm');
if (!existsSync(TMP_OUT)) mkdirSync(TMP_OUT, { recursive: true });

const VIDEOS = [
  'jensen-story',
  'croc-heart',
  'galti-sapna',
  'har-salaam',
  'shravan-kumar',
];

const r2 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

const BUCKET = process.env.R2_BUCKET_NAME;
const PUBLIC_URL = process.env.R2_PUBLIC_URL.replace(/\/$/, '');

function encodeWebM(inputPath, outputPath) {
  return new Promise((resolve, reject) => {
    const args = [
      '-y',
      '-i', inputPath,
      '-vf', 'scale=360:-2',
      '-c:v', 'libvpx-vp9',
      '-crf', '38',
      '-b:v', '0',
      '-g', '48',
      '-deadline', 'good',
      '-cpu-used', '4',
      '-row-mt', '1',
      '-c:a', 'libopus',
      '-b:a', '48k',
      '-ac', '2',
      outputPath,
    ];
    const proc = spawn('ffmpeg', args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    proc.stderr.on('data', (d) => { stderr += d; });
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exit ${code}: ${stderr.slice(-800)}`));
    });
  });
}

async function run() {
  try {
    const results = [];
    for (const slug of VIDEOS) {
      const mp4Path = join(RENDERED_DIR, slug, `${slug}.mp4`);
      const webmPath = join(TMP_OUT, `${slug}.webm`);
      if (!existsSync(mp4Path)) {
        console.warn(`Missing: ${mp4Path}`);
        continue;
      }

      const origMB = (statSync(mp4Path).size / (1024 * 1024)).toFixed(2);
      console.log(`Encoding ${slug}.mp4 (${origMB} MB) -> WebM...`);
      await encodeWebM(mp4Path, webmPath);

      const webmBytes = statSync(webmPath).size;
      const webmMB = (webmBytes / (1024 * 1024)).toFixed(2);
      const r2Key = `store/${slug}.webm`;

      console.log(`Uploading ${r2Key} (${webmMB} MB) to R2...`);
      await r2.send(new PutObjectCommand({
        Bucket: BUCKET,
        Key: r2Key,
        Body: readFileSync(webmPath),
        ContentType: 'video/webm',
        CacheControl: 'public, max-age=31536000, immutable',
      }));

      const url = `${PUBLIC_URL}/${r2Key}`;
      console.log(`Done: ${url} (${webmMB} MB)`);
      results.push({ slug, url, origMB, webmMB });
    }

    console.log('\nALL DONE:\n' + JSON.stringify(results, null, 2));
  } finally {
    rmSync(TMP_OUT, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
