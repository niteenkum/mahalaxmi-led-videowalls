import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import {
  convertLeadToClient,
  createClient,
  deleteClient,
  listClients,
  updateClient,
} from "@/lib/crmStore";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const clients = await listClients();
  return NextResponse.json({ clients });
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    if (body.leadId) {
      const client = await convertLeadToClient(String(body.leadId));
      if (!client) {
        return NextResponse.json({ error: "Lead not found" }, { status: 404 });
      }
      return NextResponse.json({ client }, { status: 201 });
    }

    if (!body.name?.trim() || !body.phone?.trim()) {
      return NextResponse.json(
        { error: "Client name and phone are required" },
        { status: 400 }
      );
    }

    const client = await createClient({
      name: body.name,
      company: body.company ?? "",
      phone: body.phone,
      email: body.email ?? "",
      city: body.city ?? "",
      address: body.address ?? "",
      gstin: body.gstin ?? "",
      branch: body.branch ?? "Nagpur Head Office",
      sourceLeadId: body.sourceLeadId ?? "",
      notes: body.notes ?? "",
    });
    return NextResponse.json({ client }, { status: 201 });
  } catch (err) {
    console.error("POST /api/crm/clients failed:", err);
    return NextResponse.json(
      { error: "Failed to save client" },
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
  const client = await updateClient(body.id, body);
  if (!client) {
    return NextResponse.json({ error: "Client not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, client });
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
  const ok = await deleteClient(id);
  return NextResponse.json({ ok });
}
