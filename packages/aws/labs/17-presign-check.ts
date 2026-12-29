// Checks the same presign flow the product service uses: sign -> PUT from "browser" -> GET via public URL.
import { createProductImageUpload } from "../../../apps/product-service/src/utils/s3";

const { uploadUrl, publicUrl } = await createProductImageUpload("image/png", "Red");
const put = await fetch(uploadUrl, { method: "PUT", headers: { "Content-Type": "image/png" }, body: Buffer.from("fake-png-bytes") });
console.log("PUT status:", put.status);
const get = await fetch(publicUrl);
console.log("GET status:", get.status, "bytes:", (await get.arrayBuffer()).byteLength);
console.log("public URL:", publicUrl);
