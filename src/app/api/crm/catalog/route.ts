import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import {
  createCatalogItem,
  deleteCatalogItem,
  listCatalog,
  updateCatalogItem,
  updateCatalogRate,
} from "@/lib/crmStore";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const catalog = await listCatalog();
  return NextResponse.json({ catalog });
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    if (!body.name?.trim() || !body.pitchLabel?.trim()) {
      return NextResponse.json(
        { error: "Product name and pitch label are required" },
        { status: 400 }
      );
    }
    const item = await createCatalogItem({
      series: body.series ?? "Custom Series",
      name: body.name,
      environment: body.environment ?? "Indoor",
      pitchMm: Number(body.pitchMm ?? 2.5),
      pitchLabel: body.pitchLabel,
      moduleSizeMm: body.moduleSizeMm ?? "320x160",
      cabinetSizeMm: body.cabinetSizeMm ?? "960x960",
      lampBrand: body.lampBrand ?? "Kinglight",
      brightnessNits: Number(body.brightnessNits ?? 1000),
      refreshRateHz: Number(body.refreshRateHz ?? 3840),
      maxPowerWPerSqm: Number(body.maxPowerWPerSqm ?? 500),
      avgPowerWPerSqm: Number(body.avgPowerWPerSqm ?? 170),
      weightKgPerSqm: Number(body.weightKgPerSqm ?? 28),
      ratePerSqFt: Number(body.ratePerSqFt ?? 6500),
      ipRating: body.ipRating ?? "IP40",
      photoUrl: body.photoUrl ?? "",
      photos: Array.isArray(body.photos) ? body.photos : undefined,
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    console.error("POST /api/crm/catalog failed:", err);
    return NextResponse.json(
      { error: "Failed to add catalog product" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  if (!body.id) {
    return NextResponse.json({ error: "id is required" }, { status: 400 });
  }
  if (Object.keys(body).length === 2 && body.ratePerSqFt !== undefined) {
    const ok = await updateCatalogRate(body.id, Number(body.ratePerSqFt));
    return NextResponse.json({ ok });
  }
  const item = await updateCatalogItem(body.id, body);
  if (!item) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, item });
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
  const ok = await deleteCatalogItem(id);
  return NextResponse.json({ ok });
}
