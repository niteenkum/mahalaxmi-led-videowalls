import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import {
  createLead,
  deleteLead,
  listLeads,
  updateLeadStage,
  type LeadStage,
} from "@/lib/crmStore";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const leads = await listLeads();
  return NextResponse.json({ leads });
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    if (!body.clientName?.trim() || !body.phone?.trim()) {
      return NextResponse.json(
        { error: "Client name and phone are required" },
        { status: 400 }
      );
    }
    const lead = await createLead({
      clientName: body.clientName,
      company: body.company ?? "",
      phone: body.phone,
      email: body.email ?? "",
      city: body.city ?? "",
      branch: body.branch ?? "Nagpur Head Office",
      requirement: body.requirement ?? "",
      stage: body.stage ?? "new",
      estimatedValue: Number(body.estimatedValue ?? 0),
      followUpDate: body.followUpDate ?? "",
      notes: body.notes ?? "",
      photoUrl: body.photoUrl ?? "",
    });
    return NextResponse.json({ lead }, { status: 201 });
  } catch (err) {
    console.error("POST /api/crm/leads failed:", err);
    return NextResponse.json({ error: "Failed to create lead" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await req.json()) as { id?: string; stage?: LeadStage };
  if (!body.id || !body.stage) {
    return NextResponse.json({ error: "id and stage required" }, { status: 400 });
  }
  const ok = await updateLeadStage(body.id, body.stage);
  return NextResponse.json({ ok });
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
  const ok = await deleteLead(id);
  return NextResponse.json({ ok });
}
