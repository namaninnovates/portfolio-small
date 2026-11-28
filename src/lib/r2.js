import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const accountId = process.env.R2_ACCOUNT_ID;
const accessKeyId = process.env.R2_ACCESS_KEY_ID;
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

export const r2Client = new S3Client({
  region: 'auto',
  endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: accessKeyId,
    secretAccessKey: secretAccessKey,
  },
});

/**
 * Generates an expiring secure presigned URL to download an object from Cloudflare R2
 * @param {string} key - R2 storage key (file path)
 * @param {string} [filename='download.zip'] - Name given to the downloaded file
 * @param {number} [expiresInSeconds=3600] - Expiration time in seconds (default 1 hour)
 */
export async function getPresignedDownloadUrl(key, filename = 'download.zip', expiresInSeconds = 3600) {
  const bucketName = process.env.R2_BUCKET_NAME;
  if (!bucketName) {
    throw new Error('R2_BUCKET_NAME is not configured');
  }

  const command = new GetObjectCommand({
    Bucket: bucketName,
    Key: key,
    ResponseContentDisposition: `attachment; filename="${filename}"`,
  });

  return await getSignedUrl(r2Client, command, { expiresIn: expiresInSeconds });
}

/**
 * Downloads an object from Cloudflare R2 as a Node Buffer.
 * Returns null if the object does not exist or R2 is unconfigured.
 */
export async function getR2ObjectBuffer(key) {
  const bucketName = process.env.R2_BUCKET_NAME;
  if (!bucketName || !key) return null;

  try {
    const command = new GetObjectCommand({
      Bucket: bucketName,
      Key: key,
    });
    const res = await r2Client.send(command);
    if (!res.Body) return null;
    const byteArray = await res.Body.transformToByteArray();
    return Buffer.from(byteArray);
  } catch (err) {
    if (err.name === 'NoSuchKey' || err.$metadata?.httpStatusCode === 404) {
      return null;
    }
    console.warn('[R2] getR2ObjectBuffer warning:', err.message);
    return null;
  }
}
