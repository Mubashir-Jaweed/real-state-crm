import crypto from 'crypto';
import path from 'path';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'us-east-1',
  endpoint: process.env.S3_ENDPOINT,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
  },
  forcePathStyle: true
});

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

// mime type -> extension that we store the file under (we never trust the original extension)
export const ALLOWED_UPLOAD_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'application/pdf': '.pdf',
  'audio/mpeg': '.mp3',
  'audio/wav': '.wav',
  'audio/ogg': '.ogg',
  'audio/mp4': '.m4a',
  'text/csv': '.csv'
};

export function sanitizeFileName(fileName) {
  const base = path.basename(String(fileName || 'file')).replace(/\.[^.]*$/, '');
  const cleaned = base.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  return cleaned || 'file';
}

export const uploadFileToS3 = async (fileBuffer, fileName, mimeType) => {
  const type = String(mimeType || '').toLowerCase();
  const extension = ALLOWED_UPLOAD_TYPES[type];
  if (!extension) {
    return { success: false, error: 'File type is not allowed.' };
  }

  const size = fileBuffer?.length ?? fileBuffer?.byteLength ?? 0;
  if (!size) return { success: false, error: 'File is empty.' };
  if (size > MAX_UPLOAD_BYTES) {
    return { success: false, error: 'File is too large (max 10 MB).' };
  }

  const Key = `crm-uploads/${crypto.randomUUID()}-${sanitizeFileName(fileName)}${extension}`;
  await s3Client.send(
    new PutObjectCommand({
      Bucket: process.env.S3_BUCKET_NAME,
      Key,
      Body: fileBuffer,
      ContentType: type
    })
  );
  return { success: true, fileUrl: `${process.env.S3_ENDPOINT}/${process.env.S3_BUCKET_NAME}/${Key}` };
};
