import { NextResponse, type NextRequest } from "next/server";
import { getWeapons } from "@/server/services/get-weapons";
import { weaponListQuerySchema } from "@/server/validators/weapons";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const searchParams = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsedQuery = weaponListQuerySchema.safeParse(searchParams);

  if (!parsedQuery.success) {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_QUERY",
          message: "Invalid weapon query parameters.",
          details: parsedQuery.error.flatten().fieldErrors,
        },
      },
      { status: 400 },
    );
  }

  try {
    const result = await getWeapons(parsedQuery.data);

    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    console.error("[GET /api/weapons] Failed to retrieve weapons.", error);

    return NextResponse.json(
      {
        error: {
          code: "WEAPONS_FETCH_FAILED",
          message: "Unable to retrieve weapons right now.",
        },
      },
      { status: 500 },
    );
  }
}
