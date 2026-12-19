import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import {
  createOrReuseCatalogShare,
  deleteCatalogShare,
  listCatalogShares,
} from "@/lib/crmStore";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const shares = await listCatalogShares();
  return NextResponse.json({ shares });
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = (await req.json()) as {
      productIds?: string[];
      title?: string;
    };
    const productIds = Array.isArray(body.productIds) ? body.productIds : [];
    if (productIds.length === 0) {
      return NextResponse.json(
        { error: "Select at least one LED product" },
        { status: 400 }
      );
    }
    const result = await createOrReuseCatalogShare({
      productIds,
      title: body.title,
    });
    return NextResponse.json(result, { status: result.reused ? 200 : 201 });
  } catch (err) {
    console.error("POST /api/crm/catalog-shares failed:", err);
    return NextResponse.json(
      { error: "Failed to create shareable link" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id required" }, { status: 400 });
  }
  const ok = await deleteCatalogShare(id);
  return NextResponse.json({ ok });
}
