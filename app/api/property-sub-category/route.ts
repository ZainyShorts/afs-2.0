import { NextRequest, NextResponse } from "next/server"
import {
  ensureSubCategoryIndexes,
  getSubCategories,
  createSubCategory,
  getMasterCategoryById,
} from "@/lib/models/product-type"

let ready = false
async function init() {
  if (!ready) {
    await ensureSubCategoryIndexes().catch(console.error)
    ready = true
  }
}

// GET /api/property-sub-category
export async function GET(request: NextRequest) {
  await init()
  const sp               = request.nextUrl.searchParams
  const search           = sp.get("search")           ?? undefined
  const masterCategoryId = sp.get("masterCategoryId") ?? undefined
  const assetClassId     = sp.get("assetClassId")     ?? undefined
  const page             = Math.max(1, Number(sp.get("page"))  || 1)
  const limit            = Math.min(100, Math.max(10, Number(sp.get("limit")) || 50))

  try {
    const result = await getSubCategories({ search, masterCategoryId, assetClassId }, page, limit)
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    console.error("GET /api/property-sub-category error:", error)
    return NextResponse.json(
      { error: "Failed to fetch sub categories", details: (error as Error).message },
      { status: 500 }
    )
  }
}

// POST /api/property-sub-category
export async function POST(request: NextRequest) {
  await init()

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

  // Resolve assetClassId from master category so it's denormalised on the doc
  let assetClassId = ""
  try {
    const mc = await getMasterCategoryById(String(body.masterCategoryId).trim())
    assetClassId = (mc as any)?.assetClassId ?? ""
  } catch {
    // non-fatal — just won't have assetClassId
  }

  try {
    const result = await createSubCategory({
      name:             String(body.name).trim(),
      masterCategoryId: String(body.masterCategoryId).trim(),
      assetClassId,
    })
    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    if (error?.code === 11000) {
      return NextResponse.json(
        { error: "A sub category with this name already exists under the selected master category." },
        { status: 409 }
      )
    }
    console.error("POST /api/property-sub-category error:", error)
    return NextResponse.json(
      { error: "Failed to create sub category", details: (error as Error).message },
      { status: 500 }
    )
  }
}