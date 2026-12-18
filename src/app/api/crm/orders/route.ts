import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import {
  createOrder,
  listOrders,
  updateOrder,
  type OrderStage,
} from "@/lib/crmStore";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const orders = await listOrders();
  return NextResponse.json({ orders });
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    if (!body.clientName?.trim() || !body.screenSpec?.trim()) {
      return NextResponse.json(
        { error: "Client name and screen spec are required" },
        { status: 400 }
      );
    }
    const order = await createOrder({
      clientName: body.clientName,
      company: body.company ?? "",
      phone: body.phone ?? "",
      city: body.city ?? "",
      branch: body.branch ?? "Nagpur Head Office",
      screenSpec: body.screenSpec,
      totalAmount: Number(body.totalAmount ?? 0),
      paidAmount: Number(body.paidAmount ?? 0),
      stage: body.stage ?? "advance_paid",
      deliveryDate: body.deliveryDate ?? "",
      photoUrl: body.photoUrl ?? "",
    });
    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    console.error("POST /api/crm/orders failed:", err);
    return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await req.json()) as {
    id?: string;
    stage?: OrderStage;
    paidAmount?: number;
  };
  if (!body.id) {
    return NextResponse.json({ error: "id required" }, { status: 400 });
  }
  const ok = await updateOrder(body.id, {
    stage: body.stage,
    paidAmount: body.paidAmount,
  });
  return NextResponse.json({ ok });
}
