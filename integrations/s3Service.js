import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'us-east-1', endpoint: process.env.S3_ENDPOINT,
  credentials: { accessKeyId: process.env.AWS_ACCESS_KEY_ID, secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY },
  forcePathStyle: true,
});
export const uploadFileToS3 = async (fileBuffer, fileName, mimeType) => {
  const Key = `crm-uploads/${Date.now()}-${fileName}`;
  await s3Client.send(new PutObjectCommand({ Bucket: process.env.S3_BUCKET_NAME, Key, Body: fileBuffer, ContentType: mimeType }));
  return { success: true, fileUrl: `${process.env.S3_ENDPOINT}/${process.env.S3_BUCKET_NAME}/${Key}` };
};
