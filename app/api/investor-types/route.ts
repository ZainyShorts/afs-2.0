import { NextRequest, NextResponse } from "next/server"
import {
  ensureInvestorTypeIndexes,
  getInvestorTypes,
  createInvestorType,
} from "@/lib/models/customer-purpose"

let ready = false
async function init() {
  if (!ready) {
    await ensureInvestorTypeIndexes().catch(console.error)
    ready = true
  }
}

// GET /api/investor-types
export async function GET(request: NextRequest) {
  await init()
  const sp     = request.nextUrl.searchParams
  const search = sp.get("search") ?? undefined
  const all    = sp.get("all") === "true"
  const page   = Math.max(1, Number(sp.get("page")) || 1)
  const limit  = all ? 1000 : Math.min(100, Math.max(10, Number(sp.get("limit")) || 50))

  try {
    const result = await getInvestorTypes(search, page, limit)
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch investor types" }, { status: 500 })
  }
}

// POST /api/investor-types
export async function POST(request: NextRequest) {
  await init()
  let body: any
  try { body = await request.json() } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 })
  }
  if (!body.name || String(body.name).trim() === "")
    return NextResponse.json({ error: "Name is required" }, { status: 400 })

  try {
    const result = await createInvestorType(String(body.name).trim())
    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    if (error?.code === 11000)
      return NextResponse.json({ error: "An investor type with this name already exists." }, { status: 409 })
    return NextResponse.json({ error: "Failed to create investor type" }, { status: 500 })
  }
}