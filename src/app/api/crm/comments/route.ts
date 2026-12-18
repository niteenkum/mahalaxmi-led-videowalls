import { NextResponse } from "next/server";
import { getAuthenticatedEmail, isAdminAuthenticated } from "@/lib/adminAuth";
import { createComment, listComments, type CrmComment } from "@/lib/crmStore";

export async function GET(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const entityType = (searchParams.get("entityType") ?? "lead") as CrmComment["entityType"];
  const entityId = searchParams.get("entityId") ?? "";
  if (!entityId) {
    return NextResponse.json({ error: "entityId required" }, { status: 400 });
  }
  const comments = await listComments(entityType, entityId);
  return NextResponse.json({ comments });
}

export async function POST(req: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await req.json()) as {
    entityType?: CrmComment["entityType"];
    entityId?: string;
    body?: string;
  };
  if (!body.entityId || !body.body?.trim()) {
    return NextResponse.json(
      { error: "entityId and comment body are required" },
      { status: 400 }
    );
  }
  const authorEmail = (await getAuthenticatedEmail()) ?? "admin@mahalaxmi.com";
  const comment = await createComment({
    entityType: body.entityType ?? "lead",
    entityId: body.entityId,
    authorEmail,
    body: body.body,
  });
  return NextResponse.json({ comment }, { status: 201 });
}
