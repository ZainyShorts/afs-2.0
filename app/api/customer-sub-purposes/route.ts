import { NextRequest, NextResponse } from "next/server"
import {
  ensureCustomerSubPurposeIndexes,
  getCustomerSubPurposes,
  createCustomerSubPurpose,
} from "@/lib/models/customer-purpose"

let ready = false
async function init() {
  if (!ready) {
    await ensureCustomerSubPurposeIndexes().catch(console.error)
    ready = true
  }
}

// GET /api/customer-sub-purposes
export async function GET(request: NextRequest) {
  await init()
  const sp                = request.nextUrl.searchParams
  const search            = sp.get("search")            ?? undefined
  const customerPurposeId = sp.get("customerPurposeId") ?? undefined
  const investorTypeId    = sp.get("investorTypeId")    ?? undefined
  const page              = Math.max(1, Number(sp.get("page")) || 1)
  const limit             = Math.min(100, Math.max(10, Number(sp.get("limit")) || 50))

  try {
    const result = await getCustomerSubPurposes({ search, customerPurposeId, investorTypeId }, page, limit)
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch customer sub purposes" }, { status: 500 })
  }
}

// POST /api/customer-sub-purposes
export async function POST(request: NextRequest) {
  await init()
  let body: any
  try { body = await request.json() } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 })
  }
  if (!body.name || String(body.name).trim() === "")
    return NextResponse.json({ error: "Name is required" }, { status: 400 })
  if (!body.customerPurposeId)
    return NextResponse.json({ error: "Customer purpose is required" }, { status: 400 })

  try {
    const result = await createCustomerSubPurpose({
      name:              String(body.name).trim(),
      customerPurposeId: body.customerPurposeId,
      investorTypeId:    body.investorTypeId ?? "",
    })
    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    if (error?.code === 11000)
      return NextResponse.json({ error: "A sub purpose with this name already exists for this purpose." }, { status: 409 })
    return NextResponse.json({ error: "Failed to create customer sub purpose" }, { status: 500 })
  }
}