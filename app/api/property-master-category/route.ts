import { NextRequest, NextResponse } from "next/server"
import {
  ensureMasterCategoryIndexes,
  getMasterCategories,
  createMasterCategory,
} from "@/lib/models/product-type"

let ready = false
async function init() {
  if (!ready) {
    await ensureMasterCategoryIndexes().catch(console.error)
    ready = true
  }
}

// GET /api/property-master-category
export async function GET(request: NextRequest) {
  await init()
  const sp           = request.nextUrl.searchParams
  const search       = sp.get("search")       ?? undefined
  const assetClassId = sp.get("assetClassId") ?? undefined
  const page         = Math.max(1, Number(sp.get("page"))  || 1)
  const limit        = Math.min(100, Math.max(10, Number(sp.get("limit")) || 50))

  try {
    const result = await getMasterCategories({ search, assetClassId }, page, limit)
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    console.error("GET /api/property-master-category error:", error)
    return NextResponse.json(
      { error: "Failed to fetch master categories", details: (error as Error).message },
      { status: 500 }
    )
  }
}

// POST /api/property-master-category
export async function POST(request: NextRequest) {
  await init()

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
    const result = await createMasterCategory({
      name:         String(body.name).trim(),
      assetClassId: String(body.assetClassId).trim(),
    })
    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    if (error?.code === 11000) {
      return NextResponse.json(
        { error: "A master category with this name already exists under the selected asset class." },
        { status: 409 }
      )
    }
    console.error("POST /api/property-master-category error:", error)
    return NextResponse.json(
      { error: "Failed to create master category", details: (error as Error).message },
      { status: 500 }
    )
  }
}