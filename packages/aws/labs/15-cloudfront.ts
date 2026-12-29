// CloudFront in front of the product-images S3 bucket.
// Flow: upload an image to S3 (private bucket) -> CloudFront fetches it using an Origin Access Control (OAC) -> clients get it from the CDN.
import { CreateOriginAccessControlCommand, CreateDistributionCommand, GetDistributionCommand } from "@aws-sdk/client-cloudfront";
import { PutObjectCommand, CreateBucketCommand, PutBucketPolicyCommand } from "@aws-sdk/client-s3";
import { cloudfront, s3, ACCOUNT_ID } from "../src";

const Bucket = "product-images";
const ACCOUNT = ACCOUNT_ID;

// 1. Make sure the bucket exists and is private (no public access; CloudFront will be the only reader).
try {
  await s3.send(new CreateBucketCommand({ Bucket }));
} catch {
  // already exists
}

// 2. Origin Access Control: CloudFront signs its requests to S3 with SigV4.
const oac = await cloudfront.send(new CreateOriginAccessControlCommand({
  OriginAccessControlConfig: {
    Name: "product-images-oac",
    Description: "Lets CloudFront read the private product-images bucket",
    OriginAccessControlOriginType: "s3",
    SigningBehavior: "always",
    SigningProtocol: "sigv4",
  },
}));
const oacId = oac.OriginAccessControl?.Id!;

// 3. Distribution with the S3 bucket as its origin.
const dist = await cloudfront.send(new CreateDistributionCommand({
  DistributionConfig: {
    CallerReference: `product-images-${Date.now()}`,
    Comment: "Product images CDN",
    Enabled: true,
    Origins: {
      Quantity: 1,
      Items: [{
        Id: "s3-product-images",
        DomainName: `${Bucket}.s3.us-east-1.amazonaws.com`,
        OriginAccessControlId: oacId,
        S3OriginConfig: { OriginAccessIdentity: "" },
      }],
    },
    DefaultCacheBehavior: {
      TargetOriginId: "s3-product-images",
      ViewerProtocolPolicy: "redirect-to-https",
      AllowedMethods: { Quantity: 2, Items: ["GET", "HEAD"], CachedMethods: { Quantity: 2, Items: ["GET", "HEAD"] } },
      ForwardedValues: { QueryString: false, Cookies: { Forward: "none" } },
      MinTTL: 0,
      DefaultTTL: 86400,  // cache images for a day
      MaxTTL: 31536000,
      Compress: true,
      TrustedSigners: { Enabled: false, Quantity: 0 },
    },
  },
}));

const distId = dist.Distribution?.Id!;
const distDomain = dist.Distribution?.DomainName!;
const distArn = dist.Distribution?.ARN ?? `arn:aws:cloudfront::${ACCOUNT}:distribution/${distId}`;

// 4. Bucket policy: only this distribution may read objects.
await s3.send(new PutBucketPolicyCommand({
  Bucket,
  Policy: JSON.stringify({
    Version: "2012-10-17",
    Statement: [{
      Sid: "AllowCloudFrontRead",
      Effect: "Allow",
      Principal: { Service: "cloudfront.amazonaws.com" },
      Action: "s3:GetObject",
      Resource: `arn:aws:s3:::${Bucket}/*`,
      Condition: { StringEquals: { "AWS:SourceArn": distArn } },
    }],
  }),
}));

// 5. Upload an image under the same key layout the app will use.
const key = "products/demo-shirt.txt";
await s3.send(new PutObjectCommand({ Bucket, Key: key, Body: "pretend this is an image", ContentType: "text/plain" }));

// 6. Show how to fetch it through CloudFront.
const check = await cloudfront.send(new GetDistributionCommand({ Id: distId }));
console.log("distribution id:    ", distId);
console.log("distribution domain:", distDomain);
console.log("status:             ", check.Distribution?.Status);
console.log("");
console.log("Fetch the object through CloudFront at:");
console.log(`  https://${distDomain}/${key}`);
console.log("(In LocalStack, use the URL LocalStack prints above or in its logs, and set CDN_BASE_URL to it.)");
