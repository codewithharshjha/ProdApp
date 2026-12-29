import type { Request, Response } from "express";
import { verifyToken } from "@clerk/express";
import { createProductImageUpload, extensionFor } from "../utils/s3";

// The admin app sends its Clerk session token as a Bearer token. Verify it before issuing an upload URL.
async function requireClerkUser(req: Request, res: Response): Promise<boolean> {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) {
    res.status(401).json({ error: "Missing bearer token" });
    return false;
  }
  try {
    await verifyToken(token, { secretKey: process.env.CLERK_SECRET_KEY });
    return true;
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
    return false;
  }
}

/** POST /products/uploads/presign  { contentType, color } → { uploadUrl, key, publicUrl } */
export async function presignProductImage(req: Request, res: Response) {
  if (!(await requireClerkUser(req, res))) return;

  const { contentType, color } = (req.body ?? {}) as { contentType?: string; color?: string };
  if (!contentType || !extensionFor(contentType)) {
    return res.status(400).json({ error: "contentType must be image/jpeg, image/png, image/webp or image/gif" });
  }
  if (!color) {
    return res.status(400).json({ error: "color is required" });
  }

  try {
    const result = await createProductImageUpload(contentType, color);
    return res.json(result);
  } catch (error) {
    console.error("presign failed:", error);
    return res.status(500).json({ error: "Could not create upload URL" });
  }
}
