import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import {
  createTicket,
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
    if (!body.clientName?.trim()) {
      return NextResponse.json(
        { error: "Client name is required" },
        { status: 400 }
      );
    }
    const ticket = await createTicket({
      clientName: body.clientName,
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
