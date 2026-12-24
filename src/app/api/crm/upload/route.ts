import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { isR2Configured, uploadCrmImage } from "@/lib/mediaStorage";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({
    provider: isR2Configured() ? "cloudflare-r2" : "local",
  });
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const form = await req.formData();
    const file = form.get("file");
    const folderRaw = String(form.get("folder") ?? "leads");
    const folder = (
      ["leads", "orders", "tickets", "catalog"].includes(folderRaw)
        ? folderRaw
        : "leads"
    ) as "leads" | "orders" | "tickets" | "catalog";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Image file is required" },
        { status: 400 }
      );
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Only JPG, PNG, WebP, or AVIF images are allowed" },
        { status: 400 }
      );
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Image must be 5 MB or smaller" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const result = await uploadCrmImage({
      folder,
      filename: file.name || "photo.jpg",
      contentType: file.type,
      buffer: Buffer.from(arrayBuffer),
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    console.error("POST /api/crm/upload failed:", err);
    const msg = err instanceof Error ? err.message : "Failed to upload image";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
