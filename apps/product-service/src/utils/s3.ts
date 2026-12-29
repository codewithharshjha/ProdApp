import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";

const bucket = process.env.S3_BUCKET ?? "product-images";
const region = process.env.AWS_REGION ?? "us-east-1";

// Local dev: S3_PUBLIC_ENDPOINT=http://localhost:4566 so presigned URLs and public links work from the browser.
// Production: leave unset to use the regional AWS endpoint.
const publicEndpoint = process.env.S3_PUBLIC_ENDPOINT;

const isLocal = Boolean(publicEndpoint);

const s3 = new S3Client({
  region,
  endpoint: publicEndpoint,
  forcePathStyle: isLocal,
  credentials: isLocal
    ? { accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? "test", secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? "test" }
    : undefined,
});

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export function extensionFor(contentType: string): string | null {
  return ALLOWED_TYPES[contentType] ?? null;
}

/** Creates a short-lived URL the browser can PUT the file to, plus the key and the public URL to save. */
export async function createProductImageUpload(contentType: string, color: string) {
  const ext = extensionFor(contentType);
  if (!ext) throw new Error("Unsupported image type");

  // Keys are generated on the server, so clients can't overwrite arbitrary objects.
  const safeColor = color.replace(/[^a-z-]/gi, "").toLowerCase() || "default";
  const key = `products/${safeColor}-${randomUUID()}.${ext}`;

  const uploadUrl = await getSignedUrl(
    s3,
    new PutObjectCommand({ Bucket: bucket, Key: key, ContentType: contentType }),
    { expiresIn: 300 }
  );

  return { uploadUrl, key, publicUrl: publicUrlFor(key) };
}

export function publicUrlFor(key: string): string {
  const base = publicEndpoint
    ? `${publicEndpoint.replace(/\/+$/, "")}/${bucket}`
    : `https://${bucket}.s3.${region}.amazonaws.com`;
  return `${base}/${key}`;
}
