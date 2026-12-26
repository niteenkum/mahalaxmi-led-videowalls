import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import {
  createQuotation,
  deleteQuotation,
  getClientById,
  listQuotations,
  updateQuotation,
  updateQuotationStatus,
  type CrmQuotation,
  type QuotationLineItem,
} from "@/lib/crmStore";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const quotations = await listQuotations();
  return NextResponse.json({ quotations });
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const items: QuotationLineItem[] = Array.isArray(body.items) ? body.items : [];
    const first = items[0];
    if (!body.productId && !first?.productId) {
      return NextResponse.json(
        { error: "At least one LED product is required" },
        { status: 400 }
      );
    }
    const client = await getClientById(String(body.clientId ?? ""));
    if (!client) {
      return NextResponse.json(
        { error: "Please select a client from the Clients directory" },
        { status: 400 }
      );
    }
    const quotation = await createQuotation({
      leadId: body.leadId ?? "",
      clientId: client.id,
      clientName: client.name,
      company: client.company,
      phone: client.phone,
      productId: first?.productId ?? body.productId,
      productName:
        items.length > 1
          ? `${first.productName} (+${items.length - 1} more)`
          : first?.productName ?? body.productName ?? "",
      widthFt: Number(first?.widthFt ?? body.widthFt ?? 10),
      heightFt: Number(first?.heightFt ?? body.heightFt ?? 6),
      areaSqFt: items.reduce((s, it) => s + Number(it.areaSqFt || 0), 0) || Number(body.areaSqFt ?? 60),
      ratePerSqFt: Number(first?.ratePerSqFt ?? body.ratePerSqFt ?? 0),
      items,
      processorCost: Number(body.processorCost ?? 0),
      structureCost: Number(body.structureCost ?? 0),
      installationCost: Number(body.installationCost ?? 0),
      subtotal: Number(body.subtotal ?? 0),
      gstAmount: Number(body.gstAmount ?? 0),
      totalAmount: Number(body.totalAmount ?? 0),
      status: body.status ?? "sent",
    });
    return NextResponse.json({ quotation }, { status: 201 });
  } catch (err) {
    console.error("POST /api/crm/quotations failed:", err);
    return NextResponse.json(
      { error: "Failed to create quotation" },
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
  if (Object.keys(body).length === 2 && body.status) {
    const ok = await updateQuotationStatus(body.id, body.status as CrmQuotation["status"]);
    return NextResponse.json({ ok });
  }
  const items: QuotationLineItem[] = Array.isArray(body.items) ? body.items : [];
  const first = items[0];
  const client = await getClientById(String(body.clientId ?? ""));
  if (!client) {
    return NextResponse.json(
      { error: "Please select a client from the Clients directory" },
      { status: 400 }
    );
  }
  const quotation = await updateQuotation(body.id, {
    leadId: body.leadId ?? "",
    clientId: client.id,
    clientName: client.name,
    company: client.company,
    phone: client.phone,
    productId: first?.productId ?? body.productId ?? "",
    productName:
      items.length > 1
        ? `${first.productName} (+${items.length - 1} more)`
        : first?.productName ?? body.productName ?? "",
    widthFt: Number(first?.widthFt ?? body.widthFt ?? 10),
    heightFt: Number(first?.heightFt ?? body.heightFt ?? 6),
    areaSqFt: items.reduce((s, it) => s + Number(it.areaSqFt || 0), 0) || Number(body.areaSqFt ?? 60),
    ratePerSqFt: Number(first?.ratePerSqFt ?? body.ratePerSqFt ?? 0),
    items,
    processorCost: Number(body.processorCost ?? 0),
    structureCost: Number(body.structureCost ?? 0),
    installationCost: Number(body.installationCost ?? 0),
    subtotal: Number(body.subtotal ?? 0),
    gstAmount: Number(body.gstAmount ?? 0),
    totalAmount: Number(body.totalAmount ?? 0),
    status: body.status ?? "sent",
  });
  if (!quotation) {
    return NextResponse.json({ error: "Quotation not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, quotation });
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
  const ok = await deleteQuotation(id);
  return NextResponse.json({ ok });
}
