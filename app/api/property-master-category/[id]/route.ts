import { NextRequest, NextResponse } from "next/server"
import {
  getMasterCategoryById,
  updateMasterCategory,
  deleteMasterCategory,
} from "@/lib/models/product-type"

type Params = { params: Promise<{ id: string }> }

// GET /api/property-master-category/[id]
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    const doc = await getMasterCategoryById(id)
    if (!doc) {
      return NextResponse.json({ error: "Master category not found" }, { status: 404 })
    }
    return NextResponse.json(doc)
  } catch (error) {
    console.error("GET /api/property-master-category/[id] error:", error)
    return NextResponse.json(
      { error: "Failed to fetch master category", details: (error as Error).message },
      { status: 500 }
    )
  }
}

// PUT /api/property-master-category/[id]
export async function PUT(request: NextRequest, { params }: Params) {
  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 })
  }

  const missing: string[] = []
  if (!body.name         || String(body.name).trim()         === "") missing.push("name")
  if (!body.assetClassId || String(body.assetClassId).trim() === "") missing.push("assetClassId")
  if (missing.length) {
    return NextResponse.json({ error: "Missing required fields", missing }, { status: 400 })
  }

  try {
    const { id } = await params
    const updated = await updateMasterCategory(id, {
      name:         String(body.name).trim(),
      assetClassId: String(body.assetClassId).trim(),
    })
    if (!updated) {
      return NextResponse.json({ error: "Master category not found" }, { status: 404 })
    }
    return NextResponse.json(updated)
  } catch (error: any) {
    if (error?.code === 11000) {
      return NextResponse.json(
        { error: "A master category with this name already exists under the selected asset class." },
        { status: 409 }
      )
    }
    console.error("PUT /api/property-master-category/[id] error:", error)
    return NextResponse.json(
      { error: "Failed to update master category", details: (error as Error).message },
      { status: 500 }
    )
  }
}

// DELETE /api/property-master-category/[id]
export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    await deleteMasterCategory(id)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("DELETE /api/property-master-category/[id] error:", error)
    return NextResponse.json(
      { error: "Failed to delete master category", details: (error as Error).message },
      { status: 500 }
    )
  }
}