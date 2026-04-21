import { NextRequest, NextResponse } from "next/server"
import {
  getInventories,
  createInventory,
  ensureIndexes,
} from "@/lib/models/projectInventory"

export async function GET(req: NextRequest) {
  try {
    await ensureIndexes()

    const { searchParams } = new URL(req.url)
    const search     = searchParams.get("search")     ?? ""
    const status     = searchParams.get("status")     ?? ""
    const projectId  = searchParams.get("projectId")  ?? ""
    const locationId = searchParams.get("locationId") ?? ""
    const sortField  = searchParams.get("sortField")  ?? "createdAt"
    const sortOrder  = (searchParams.get("sortOrder") ?? "-1") === "1" ? 1 : -1
    const page       = parseInt(searchParams.get("page")  ?? "1", 10)
    const limit      = parseInt(searchParams.get("limit") ?? "50", 10)

    const result = await getInventories(
      { search, status, projectId, locationId },
      { field: sortField, order: sortOrder as 1 | -1 },
      page,
      limit
    )

    return NextResponse.json({ success: true, ...result })
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    // Basic validation
    if (!body.projectId || !body.locationId) {
      return NextResponse.json(
        { success: false, error: "projectId and locationId are required" },
        { status: 400 }
      )
    }

    const inventory = await createInventory({ ...body, status: body.status ?? "active" })
    return NextResponse.json({ success: true, data: inventory }, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}