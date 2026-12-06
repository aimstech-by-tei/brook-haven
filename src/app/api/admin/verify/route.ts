import { NextResponse } from "next/server";
import { verifyAdminRequest } from "@/lib/firebase/verifyAdminToken";

export async function GET(request: Request) {
  const result = await verifyAdminRequest(request);
  if (!result.ok) {
    return NextResponse.json(
      { authorized: false, error: result.error },
      { status: result.status }
    );
  }

  return NextResponse.json({ authorized: true, email: result.email });
}
