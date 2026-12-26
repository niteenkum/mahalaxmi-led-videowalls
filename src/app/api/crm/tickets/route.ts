import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import {
  createTicket,
  getClientById,
  listTickets,
  updateTicketStatus,
  type TicketStatus,
} from "@/lib/crmStore";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const tickets = await listTickets();
  return NextResponse.json({ tickets });
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const client = await getClientById(String(body.clientId ?? ""));
    if (!client) {
      return NextResponse.json(
        { error: "Please select a client from the Clients directory" },
        { status: 400 }
      );
    }
    const ticket = await createTicket({
      clientId: client.id,
      clientName: client.name,
      siteLocation: body.siteLocation ?? "",
      screenModel: body.screenModel ?? "",
      issueType: body.issueType ?? "AMC Visit",
      priority: body.priority ?? "medium",
      status: body.status ?? "open",
      assignedEngineer: body.assignedEngineer ?? "",
      notes: body.notes ?? "",
      photoUrl: body.photoUrl ?? "",
    });
    return NextResponse.json({ ticket }, { status: 201 });
  } catch (err) {
    console.error("POST /api/crm/tickets failed:", err);
    return NextResponse.json({ error: "Failed to create ticket" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await req.json()) as { id?: string; status?: TicketStatus };
  if (!body.id || !body.status) {
    return NextResponse.json({ error: "id and status required" }, { status: 400 });
  }
  const ok = await updateTicketStatus(body.id, body.status);
  return NextResponse.json({ ok });
}
