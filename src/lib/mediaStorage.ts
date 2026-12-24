import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

export interface UploadResult {
  url: string;
  key: string;
  provider: "cloudflare-r2" | "local";
}

function getR2Config() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET_NAME?.trim();
  const publicUrl = process.env.R2_PUBLIC_URL?.trim()?.replace(/\/+$/, "");

  if (accountId && accessKeyId && secretAccessKey && bucket && publicUrl) {
    return { accountId, accessKeyId, secretAccessKey, bucket, publicUrl };
  }
  return null;
}

function sha256Hex(data: Buffer | string): string {
  return crypto.createHash("sha256").update(data).digest("hex");
}

function hmac(key: Buffer | string, data: string): Buffer {
  return crypto.createHmac("sha256", key).update(data).digest();
}

async function uploadToCloudflareR2(
  key: string,
  buffer: Buffer,
  contentType: string
): Promise<UploadResult> {
  const cfg = getR2Config();
  if (!cfg) {
    throw new Error("Cloudflare R2 credentials are not configured.");
  }

  const host = `${cfg.accountId}.r2.cloudflarestorage.com`;
  const endpoint = `https://${host}/${cfg.bucket}/${key}`;

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const region = "auto";
  const service = "s3";

  const payloadHash = sha256Hex(buffer);
  const canonicalHeaders =
    `content-type:${contentType}\n` +
    `host:${host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`;
  const signedHeaders = "content-type;host;x-amz-content-sha256;x-amz-date";

  const canonicalRequest = [
    "PUT",
    `/${cfg.bucket}/${key}`,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmac(`AWS4${cfg.secretAccessKey}`, dateStamp);
  const kRegion = hmac(kDate, region);
  const kService = hmac(kRegion, service);
  const kSigning = hmac(kService, "aws4_request");
  const signature = crypto
    .createHmac("sha256", kSigning)
    .update(stringToSign)
    .digest("hex");

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${cfg.accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const res = await fetch(endpoint, {
    method: "PUT",
    headers: {
      "Content-Type": contentType,
      "x-amz-content-sha256": payloadHash,
      "x-amz-date": amzDate,
      Authorization: authorization,
    },
    body: new Uint8Array(buffer),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`R2 upload failed (${res.status}): ${errText}`);
  }

  return {
    url: `${cfg.publicUrl}/${key}`,
    key,
    provider: "cloudflare-r2",
  };
}

async function uploadLocally(
  key: string,
  buffer: Buffer
): Promise<UploadResult> {
  const relPath = path.join("uploads", key);
  const fullPath = path.join(process.cwd(), "public", relPath);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, buffer);
  return {
    url: `/${relPath.replace(/\\/g, "/")}`,
    key,
    provider: "local",
  };
}

export async function uploadCrmImage(input: {
  folder: "leads" | "orders" | "tickets" | "catalog";
  filename: string;
  contentType: string;
  buffer: Buffer;
}): Promise<UploadResult> {
  const ext =
    path.extname(input.filename).toLowerCase() ||
    (input.contentType.includes("png") ? ".png" : ".jpg");
  const safeBase = path
    .basename(input.filename, path.extname(input.filename))
    .replace(/[^a-zA-Z0-9_-]/g, "-")
    .slice(0, 40);
  const key = `crm/${input.folder}/${Date.now()}-${safeBase || "image"}${ext}`;

  if (getR2Config()) {
    return uploadToCloudflareR2(key, input.buffer, input.contentType);
  }
  if (process.env.VERCEL === "1" || process.env.NODE_ENV === "production") {
    throw new Error(
      "Cloudflare R2 credentials (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, R2_PUBLIC_URL) are required in production."
    );
  }
  return uploadLocally(key, input.buffer);
}

export function isR2Configured(): boolean {
  return getR2Config() !== null;
}
