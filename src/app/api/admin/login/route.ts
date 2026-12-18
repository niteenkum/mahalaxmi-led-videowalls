import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createSessionToken,
  verifyCredentials,
} from "@/lib/adminAuth";
import { verifyApprovedMember } from "@/lib/crmStore";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };

    const email = body.email ?? "";
    const password = body.password ?? "";

    let valid = verifyCredentials(email, password);
    if (!valid) {
      const member = await verifyApprovedMember(email, password);
      valid = member !== null;
    }

    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password (or pending approval)" },
        { status: 401 }
      );
    }

    const token = createSessionToken(email.trim().toLowerCase());
    const res = NextResponse.json({ authenticated: true });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
