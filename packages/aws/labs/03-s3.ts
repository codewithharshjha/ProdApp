// Phase 2: S3. Buckets, objects, and presigned URLs.
import { CreateBucketCommand, PutObjectCommand, GetObjectCommand, ListObjectsV2Command } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3 } from "../src";

const Bucket = "product-images";

try {
  await s3.send(new CreateBucketCommand({ Bucket }));
} catch {
  console.log("bucket already exists");
}

await s3.send(new PutObjectCommand({ Bucket, Key: "lab/hello.txt", Body: "hello from the lab", ContentType: "text/plain" }));

const list = await s3.send(new ListObjectsV2Command({ Bucket, Prefix: "lab/" }));
console.log("keys:", list.Contents?.map((o) => o.Key));

const obj = await s3.send(new GetObjectCommand({ Bucket, Key: "lab/hello.txt" }));
console.log("content:", await obj.Body?.transformToString());

// Presigned upload URL: the browser can PUT directly to S3 with this link, valid for 5 minutes.
const uploadUrl = await getSignedUrl(s3, new PutObjectCommand({ Bucket, Key: "uploads/photo.jpg", ContentType: "image/jpeg" }), { expiresIn: 300 });
console.log("presigned upload URL:", uploadUrl);
