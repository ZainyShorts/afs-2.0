import { NextRequest, NextResponse } from "next/server"
import {
  ensureAssetClassIndexes,
  getAssetClasses,
  createAssetClass,
} from "@/lib/models/product-type"

let ready = false
async function init() {
  if (!ready) {
    await ensureAssetClassIndexes().catch(console.error)
    ready = true
  }
}

// GET /api/property-asset-class
export async function GET(request: NextRequest) {
  await init()
  const sp    = request.nextUrl.searchParams
  const search = sp.get("search") ?? undefined
  const page   = Math.max(1, Number(sp.get("page")) || 1)
  const limit  = Math.min(100, Math.max(10, Number(sp.get("limit")) || 50))

  try {
    const result = await getAssetClasses(search, page, limit)
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    console.error("GET /api/property-asset-class error:", error)
    return NextResponse.json(
      { error: "Failed to fetch asset classes", details: (error as Error).message },
      { status: 500 }
    )
  }
}

// POST /api/property-asset-class
export async function POST(request: NextRequest) {
  await init()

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
    const result = await createAssetClass({ name: String(body.name).trim() })
    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    if (error?.code === 11000) {
      return NextResponse.json(
        { error: "An asset class with this name already exists." },
        { status: 409 }
      )
    }
    console.error("POST /api/property-asset-class error:", error)
    return NextResponse.json(
      { error: "Failed to create asset class", details: (error as Error).message },
      { status: 500 }
    )
  }
}