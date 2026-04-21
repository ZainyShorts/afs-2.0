import { NextRequest, NextResponse } from "next/server"
import { ObjectId } from "mongodb"
import { getDatabase } from "@/lib/mongodb"
import {
  findAllMarketingSources,
  createMarketingSource,
  marketingSourceNameExistsInMethod,
  ensureMarketingSourceIndexes,
} from "@/lib/models/MarketingSource"
import { findMarketingMethodById } from "@/lib/models/MarketingMethod"

// GET /api/marketing-sources?search=&marketingMethodId=
export async function GET(req: NextRequest) {
  try {
    const db               = await getDatabase()
    const search           = req.nextUrl.searchParams.get("search")?.trim()
    const marketingMethodId = req.nextUrl.searchParams.get("marketingMethodId")?.trim()

    const data = await findAllMarketingSources(
      db,
      search           || undefined,
      marketingMethodId || undefined
    )
    return NextResponse.json(data, { status: 200 })
  } catch (err) {
    console.error("[marketing-sources GET]", err)
    return NextResponse.json({ message: "Failed to fetch marketing sources." }, { status: 500 })
  }
}

// POST /api/marketing-sources  { name, marketingMethodId }
export async function POST(req: NextRequest) {
  try {
    const db   = await getDatabase()
    const body = await req.json()
    const name             = body?.name?.toString().trim()
    const marketingMethodId = body?.marketingMethodId?.toString().trim()

    if (!name)             return NextResponse.json({ message: "Name is required." }, { status: 400 })
    if (!marketingMethodId) return NextResponse.json({ message: "Marketing method is required." }, { status: 400 })
    if (!ObjectId.isValid(marketingMethodId)) return NextResponse.json({ message: "Invalid marketing method ID." }, { status: 400 })

    await ensureMarketingSourceIndexes(db)

    // Verify method exists
    const method = await findMarketingMethodById(db, marketingMethodId)
    if (!method) return NextResponse.json({ message: "Marketing method not found." }, { status: 404 })

    if (await marketingSourceNameExistsInMethod(db, name, marketingMethodId)) {
      return NextResponse.json(
        { message: `A marketing source named "${name}" already exists under this method.` },
        { status: 409 }
      )
    }

    const created = await createMarketingSource(db, name, marketingMethodId)
    return NextResponse.json({ ...created, marketingMethod: method }, { status: 201 })
  } catch (err) {
    console.error("[marketing-sources POST]", err)
    return NextResponse.json({ message: "Failed to create marketing source." }, { status: 500 })
  }
}