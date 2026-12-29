import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  CopyObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "@/lib/env";

let _s3: S3Client | null = null;

export function getR2Client(): S3Client {
  if (!_s3) {
    _s3 = new S3Client({
      region: "auto",
      endpoint: env.r2Endpoint,
      credentials: {
        accessKeyId: env.r2AccessKeyId,
        secretAccessKey: env.r2SecretAccessKey,
      },
    });
  }
  return _s3;
}

export async function createPresignedUploadUrl(params: {
  bucket: string;
  key: string;
  contentType: string;
  expiresInSeconds?: number;
}) {
  const cmd = new PutObjectCommand({
    Bucket: params.bucket,
    Key: params.key,
    ContentType: params.contentType,
  });
  return getSignedUrl(getR2Client(), cmd, {
    expiresIn: params.expiresInSeconds ?? 300,
  });
}

export async function createPresignedDownloadUrl(params: {
  bucket: string;
  key: string;
  filename?: string;
  expiresInSeconds?: number;
}) {
  const cmd = new GetObjectCommand({
    Bucket: params.bucket,
    Key: params.key,
    ResponseContentDisposition: params.filename
      ? `attachment; filename="${params.filename.replace(/"/g, "")}"`
      : undefined,
  });
  return getSignedUrl(getR2Client(), cmd, {
    expiresIn: Math.min(120, Math.max(60, params.expiresInSeconds ?? 90)),
  });
}

export async function putObjectBuffer(params: {
  bucket: string;
  key: string;
  body: Uint8Array | Buffer;
  contentType: string;
}) {
  await getR2Client().send(
    new PutObjectCommand({
      Bucket: params.bucket,
      Key: params.key,
      Body: params.body,
      ContentType: params.contentType,
    })
  );
}

export async function getObjectBuffer(bucket: string, key: string) {
  const res = await getR2Client().send(
    new GetObjectCommand({ Bucket: bucket, Key: key })
  );
  const bytes = await res.Body?.transformToByteArray();
  return {
    bytes: bytes ?? new Uint8Array(),
    contentType: res.ContentType ?? "application/octet-stream",
    contentLength: res.ContentLength ?? 0,
  };
}

export async function headObject(bucket: string, key: string) {
  return getR2Client().send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
}

export async function promoteObject(params: {
  sourceBucket: string;
  sourceKey: string;
  destBucket: string;
  destKey: string;
  contentType: string;
}) {
  await getR2Client().send(
    new CopyObjectCommand({
      Bucket: params.destBucket,
      Key: params.destKey,
      CopySource: `${params.sourceBucket}/${params.sourceKey}`,
      ContentType: params.contentType,
      MetadataDirective: "REPLACE",
    })
  );
  await getR2Client().send(
    new DeleteObjectCommand({
      Bucket: params.sourceBucket,
      Key: params.sourceKey,
    })
  );
}

export async function deleteObject(bucket: string, key: string) {
  await getR2Client().send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

export function getPublicMediaUrl(objectKey: string | null | undefined): string {
  if (!objectKey) return "";
  if (env.r2PublicBaseUrl) {
    return `${env.r2PublicBaseUrl.replace(/\/$/, "")}/${objectKey}`;
  }
  return `/api/media/${objectKey}`;
}
