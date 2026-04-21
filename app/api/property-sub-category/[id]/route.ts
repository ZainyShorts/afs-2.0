import { NextRequest, NextResponse } from "next/server"
import {
  getSubCategoryById,
  updateSubCategory,
  deleteSubCategory,
  getMasterCategoryById,
} from "@/lib/models/product-type"

type Params = { params: Promise<{ id: string }> }

// GET /api/property-sub-category/[id]
export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    const doc = await getSubCategoryById(id)
    if (!doc) {
      return NextResponse.json({ error: "Sub category not found" }, { status: 404 })
    }
    return NextResponse.json(doc)
  } catch (error) {
    console.error("GET /api/property-sub-category/[id] error:", error)
    return NextResponse.json(
      { error: "Failed to fetch sub category", details: (error as Error).message },
      { status: 500 }
    )
  }
}

// PUT /api/property-sub-category/[id]
export async function PUT(request: NextRequest, { params }: Params) {
  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 })
  }

  const missing: string[] = []
  if (!body.name             || String(body.name).trim()             === "") missing.push("name")
  if (!body.masterCategoryId || String(body.masterCategoryId).trim() === "") missing.push("masterCategoryId")
  if (missing.length) {
    return NextResponse.json({ error: "Missing required fields", missing }, { status: 400 })
  }

  // Re-resolve assetClassId in case master category changed
  let assetClassId = ""
  try {
    const mc = await getMasterCategoryById(String(body.masterCategoryId).trim())
    assetClassId = (mc as any)?.assetClassId ?? ""
  } catch {
    // non-fatal
  }

  try {
    const { id } = await params
    const updated = await updateSubCategory(id, {
      name:             String(body.name).trim(),
      masterCategoryId: String(body.masterCategoryId).trim(),
      assetClassId,
    })
    if (!updated) {
      return NextResponse.json({ error: "Sub category not found" }, { status: 404 })
    }
    return NextResponse.json(updated)
  } catch (error: any) {
    if (error?.code === 11000) {
      return NextResponse.json(
        { error: "A sub category with this name already exists under the selected master category." },
        { status: 409 }
      )
    }
    console.error("PUT /api/property-sub-category/[id] error:", error)
    return NextResponse.json(
      { error: "Failed to update sub category", details: (error as Error).message },
      { status: 500 }
    )
  }
}

// DELETE /api/property-sub-category/[id]
export async function DELETE(_req: NextRequest, { params }: Params) {
  try {
    const { id } = await params
    await deleteSubCategory(id)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("DELETE /api/property-sub-category/[id] error:", error)
    return NextResponse.json(
      { error: "Failed to delete sub category", details: (error as Error).message },
      { status: 500 }
    )
  }
}