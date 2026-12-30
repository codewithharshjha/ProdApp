// Sets up the product-images bucket for the admin upload and the storefront display.
// - Public read: the storefront loads images directly from S3 (dev only; production should use CloudFront with a private bucket).
// - CORS: lets the admin (port 3003) and client (port 3002) upload with PUT and read with GET.
import { CreateBucketCommand, PutBucketPolicyCommand, PutBucketCorsCommand } from "@aws-sdk/client-s3";
import { s3 } from "../src";

const Bucket = "product-images";

try {
  await s3.send(new CreateBucketCommand({ Bucket }));
  console.log("created bucket", Bucket);
} catch {
  console.log("bucket already exists:", Bucket);
}

await s3.send(new PutBucketPolicyCommand({
  Bucket,
  Policy: JSON.stringify({
    Version: "2012-10-17",
    Statement: [{
      Sid: "PublicReadProductImages",
      Effect: "Allow",
      Principal: "*",
      Action: "s3:GetObject",
      Resource: `arn:aws:s3:::${Bucket}/products/*`,
    }],
  }),
}));
console.log("public read enabled for products/*");

await s3.send(new PutBucketCorsCommand({
  Bucket,
  CORSConfiguration: {
    CORSRules: [{
      AllowedOrigins: ["http://localhost:3000", "http://localhost:3002", "http://localhost:3003"],
      AllowedMethods: ["GET", "PUT", "HEAD"],
      AllowedHeaders: ["*"],
      ExposeHeaders: ["ETag"],
      MaxAgeSeconds: 3000,
    }],
  },
}));
console.log("CORS configured for localhost:3000, 3002 and 3003");
