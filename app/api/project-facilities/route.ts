import { NextRequest, NextResponse } from "next/server"
import { getFacilities , createFacility } from "@/lib/db/project-facilities-amenities"

export async function GET(req: NextRequest) {
  try {
    const search = req.nextUrl.searchParams.get("search") ?? undefined
    const data = await getFacilities(search)  // ✅ added await
    return NextResponse.json({ success: true, data }, { status: 200 })
  } catch (err) {
    console.error("[GET /api/project-facilities]", err)
    return NextResponse.json(
      { success: false, message: "Failed to fetch facilities." },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const name: string = (body?.name ?? "").trim()

    if (!name) {
      return NextResponse.json(
        { success: false, message: "Name is required." },
        { status: 400 }
      )
    }

    if (name.length > 100) {
      return NextResponse.json(
        { success: false, message: "Name must be 100 characters or fewer." },
        { status: 400 }
      )
    }

    const item = await createFacility(name)  // ✅ added await
    return NextResponse.json({ success: true, data: item }, { status: 201 })
  } catch (err) {
    console.error("[POST /api/project-facilities]", err)
    return NextResponse.json(
      { success: false, message: "Failed to create facility." },
      { status: 500 }
    )
  }
}