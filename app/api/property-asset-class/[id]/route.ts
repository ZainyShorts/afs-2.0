import { NextRequest, NextResponse } from "next/server"
import {
  getAssetClassById,
  updateAssetClass,
  deleteAssetClass,
} from "@/lib/models/product-type"

type Params = { params: Promise<{ id: string }> }

// GET /api/property-asset-class/[id]
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    const doc = await getAssetClassById(id)
    if (!doc) {
      return NextResponse.json({ error: "Asset class not found" }, { status: 404 })
    }
    return NextResponse.json(doc)
  } catch (error) {
    console.error("GET /api/property-asset-class/[id] error:", error)
    return NextResponse.json(
      { error: "Failed to fetch asset class", details: (error as Error).message },
      { status: 500 }
    )
  }
}

// PUT /api/property-asset-class/[id]
export async function PUT(request: NextRequest, { params }: Params) {
  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 })
  }

  if (!body.name || String(body.name).trim() === "") {
    return NextResponse.json({ error: "Name is required" }, { status: 400 })
  }

  try {
    const { id } = await params
    const updated = await updateAssetClass(id, { name: String(body.name).trim() })
    if (!updated) {
      return NextResponse.json({ error: "Asset class not found" }, { status: 404 })
    }
    return NextResponse.json(updated)
  } catch (error: any) {
    if (error?.code === 11000) {
      return NextResponse.json(
        { error: "An asset class with this name already exists." },
        { status: 409 }
      )
    }
    console.error("PUT /api/property-asset-class/[id] error:", error)
    return NextResponse.json(
      { error: "Failed to update asset class", details: (error as Error).message },
      { status: 500 }
    )
  }
}

// DELETE /api/property-asset-class/[id]
export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    await deleteAssetClass(id)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("DELETE /api/property-asset-class/[id] error:", error)
    return NextResponse.json(
      { error: "Failed to delete asset class", details: (error as Error).message },
      { status: 500 }
    )
  }
}