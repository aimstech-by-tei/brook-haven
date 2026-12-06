export type AdminVerifyResult =
  | { ok: true; email: string }
  | { ok: false; status: number; error: string };

interface LookupResponse {
  users?: Array<{
    localId?: string;
    email?: string;
    disabled?: boolean;
  }>;
  error?: { message?: string };
}

export async function verifyAdminRequest(request: Request): Promise<AdminVerifyResult> {
  const authHeader = request.headers.get("authorization") ?? "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const idToken = match?.[1]?.trim();

  if (!idToken) {
    return { ok: false, status: 401, error: "Missing bearer token." };
  }

  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  // ADMIN_EMAIL accepts one address or a comma-separated list of admins.
  const adminEmails = (process.env.ADMIN_EMAIL ?? "")
    .split(/[,;\s]+/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (!apiKey || adminEmails.length === 0) {
    return {
      ok: false,
      status: 500,
      error: "Server admin authentication is not configured (missing API key or ADMIN_EMAIL).",
    };
  }

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
        cache: "no-store",
      }
    );

    if (!res.ok) {
      return { ok: false, status: 401, error: "Invalid or expired Firebase ID token." };
    }

    const data = (await res.json()) as LookupResponse;
    const user = data.users?.[0];

    if (!user || user.disabled || !user.email) {
      return { ok: false, status: 403, error: "Account is unavailable or disabled." };
    }

    if (!adminEmails.includes(user.email.toLowerCase())) {
      return { ok: false, status: 403, error: "This account is not authorized as the site admin." };
    }

    return { ok: true, email: user.email };
  } catch {
    return { ok: false, status: 500, error: "Failed to verify Firebase token." };
  }
}
