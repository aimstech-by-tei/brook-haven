import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { CMS_TAGS } from "@/lib/cms";
import { verifyAdminRequest } from "@/lib/firebase/verifyAdminToken";

const ALLOWED_TAGS = new Set<string>(Object.values(CMS_TAGS));

export async function POST(request: Request) {
  const authResult = await verifyAdminRequest(request);
  if (!authResult.ok) {
    return NextResponse.json(
      { revalidated: false, error: authResult.error },
      { status: authResult.status }
    );
  }

  let requestedTags: string[] = [];
  try {
    const body = (await request.json()) as { tags?: unknown };
    if (Array.isArray(body?.tags)) {
      requestedTags = body.tags.filter((t): t is string => typeof t === "string" && ALLOWED_TAGS.has(t));
    }
  } catch {
    // Empty or invalid body defaults to revalidating all CMS tags.
  }

  const tagsToRevalidate = requestedTags.length > 0 ? requestedTags : Array.from(ALLOWED_TAGS);
  for (const tag of tagsToRevalidate) {
    revalidateTag(tag, { expire: 0 });
  }

  return NextResponse.json({
    revalidated: true,
    tags: tagsToRevalidate,
  });
}
