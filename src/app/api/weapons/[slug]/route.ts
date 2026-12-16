import { NextResponse, type NextRequest } from "next/server";
import { getWeaponDetail } from "@/server/services/get-weapon-detail";
import { weaponSlugSchema } from "@/server/validators/weapons";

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
    const result = await getWeaponDetail(parsedSlug.data);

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
      "[GET /api/weapons/[slug]] Failed to retrieve weapon.",
      error,
    );

    return NextResponse.json(
      {
        error: {
          code: "WEAPON_FETCH_FAILED",
          message: "Unable to retrieve the weapon right now.",
        },
      },
      { status: 500 },
    );
  }
}
