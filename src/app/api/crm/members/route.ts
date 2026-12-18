import { NextResponse } from "next/server";
import { getAuthenticatedEmail, isAdminAuthenticated } from "@/lib/adminAuth";
import {
  deleteMember,
  listMembers,
  updateMemberStatus,
  type MemberStatus,
} from "@/lib/crmStore";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const members = await listMembers();
  return NextResponse.json({ members });
}

export async function PATCH(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await req.json()) as { id?: string; status?: MemberStatus };
  if (!body.id || !body.status) {
    return NextResponse.json(
      { error: "id and status are required" },
      { status: 400 }
    );
  }
  const approver = (await getAuthenticatedEmail()) ?? "admin";
  const ok = await updateMemberStatus(body.id, body.status, approver);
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
  const ok = await deleteMember(id);
  return NextResponse.json({ ok });
}
