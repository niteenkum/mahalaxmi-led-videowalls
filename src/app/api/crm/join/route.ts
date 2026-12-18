import { NextResponse } from "next/server";
import { createJoinRequest } from "@/lib/crmStore";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      password?: string;
    };

    const name = body.name?.trim() ?? "";
    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";

    if (!name || !email || password.length < 4) {
      return NextResponse.json(
        { error: "Name, valid email, and password (min 4 chars) are required" },
        { status: 400 }
      );
    }

    const result = await createJoinRequest({ name, email, password });
    if (!result.ok) {
      if (result.reason === "exists") {
        return NextResponse.json(
          { error: "An approved account with this email already exists. Please sign in." },
          { status: 409 }
        );
      }
      return NextResponse.json(
        { error: "A join request for this email is already pending approval." },
        { status: 409 }
      );
    }

    return NextResponse.json({ member: result.member }, { status: 201 });
  } catch (err) {
    console.error("POST /api/crm/join failed:", err);
    return NextResponse.json(
      { error: "Failed to submit join request" },
      { status: 500 }
    );
  }
}
