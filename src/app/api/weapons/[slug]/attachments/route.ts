import { NextResponse, type NextRequest } from "next/server";
import { getWeaponAttachments } from "@/server/services/get-weapon-attachments";
import { weaponSlugSchema } from "@/server/validators/attachments";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

export async function GET(_request: NextRequest, context: RouteContext) {
  const { slug: rawSlug } = await context.params;
  const parsedSlug = weaponSlugSchema.safeParse(rawSlug);

  if (!parsedSlug.success) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_WEAPON_SLUG",
          message: "Invalid weapon slug.",
          details: parsedSlug.error.flatten().formErrors,
        },
      },
      { status: 400 },
    );
  }

  try {
    const result = await getWeaponAttachments(parsedSlug.data);

    if (!result) {
      return NextResponse.json(
        {
          error: {
            code: "WEAPON_NOT_FOUND",
            message: "Weapon not found.",
          },
        },
        { status: 404 },
      );
    }

    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    console.error(
      "[GET /api/weapons/[slug]/attachments] Failed to retrieve weapon attachments.",
      error,
    );

    return NextResponse.json(
      {
        error: {
          code: "WEAPON_ATTACHMENTS_FETCH_FAILED",
          message: "Unable to retrieve weapon attachments right now.",
        },
      },
      { status: 500 },
    );
  }
}
