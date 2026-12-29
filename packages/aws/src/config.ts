// Central AWS configuration. Everything reads from here.
// Local development: AWS_ENDPOINT_URL is set (LocalStack).
// Production: AWS_ENDPOINT_URL is unset, so the real AWS endpoints and the default credential chain are used.

export const isLocal = Boolean(process.env.AWS_ENDPOINT_URL);

export const awsConfig = {
  region: process.env.AWS_REGION ?? "us-east-1",
  endpoint: process.env.AWS_ENDPOINT_URL,
  // Fake keys only for LocalStack. undefined in production → default credential chain.
  credentials: isLocal
    ? {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? "test",
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? "test",
      }
    : undefined,
};

export const ACCOUNT_ID = "000000000000"; // LocalStack's default account ID

// Public base URL for static assets served through CloudFront.
// Set CDN_BASE_URL in .env after running labs/15-cloudfront.ts (or your real distribution domain in production).
// Apps build image URLs as `${cdnBaseUrl}/${key}`, e.g. https://d123.cloudfront.net/products/shirt.jpg
export const cdnBaseUrl = process.env.CDN_BASE_URL ?? "";
