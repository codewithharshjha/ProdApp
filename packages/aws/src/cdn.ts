import { cdnBaseUrl } from "./config";

// Builds the public URL for a static asset stored in the S3 bucket and served through CloudFront.
// The app stores only the object key (e.g. "products/shirt.jpg") in the database, never the full URL,
// so switching from LocalStack to real CloudFront is only a change to CDN_BASE_URL.
export function cdnUrl(key: string): string {
  if (!cdnBaseUrl) {
    throw new Error("CDN_BASE_URL is not set. Add it to .env (see labs/15-cloudfront.ts).");
  }
  return `${cdnBaseUrl.replace(/\/+$/, "")}/${key.replace(/^\/+/, "")}`;
}
