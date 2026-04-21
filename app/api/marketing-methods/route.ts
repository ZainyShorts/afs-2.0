import { NextRequest, NextResponse } from "next/server"
import { getDatabase } from "@/lib/mongodb"
import {
  findAllMarketingMethods,
  createMarketingMethod,
  marketingMethodNameExists,
  ensureMarketingMethodIndexes,
} from "@/lib/models/MarketingMethod"

export async function GET(req: NextRequest) {
  try {
    const db     = await getDatabase()
    const search = req.nextUrl.searchParams.get("search")?.trim()
    const data   = await findAllMarketingMethods(db, search || undefined)
    return NextResponse.json(data, { status: 200 })
  } catch (err) {
    console.error("[marketing-methods GET]", err)
    return NextResponse.json({ message: "Failed to fetch marketing methods." }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const db   = await getDatabase()
    const body = await req.json()
    const name = body?.name?.toString().trim()

    if (!name) return NextResponse.json({ message: "Name is required." }, { status: 400 })

    await ensureMarketingMethodIndexes(db)

    if (await marketingMethodNameExists(db, name)) {
      return NextResponse.json({ message: "A marketing method with this name already exists." }, { status: 409 })
    }

    const created = await createMarketingMethod(db, name)
    return NextResponse.json(created, { status: 201 })
  } catch (err) {
    console.error("[marketing-methods POST]", err)
    return NextResponse.json({ message: "Failed to create marketing method." }, { status: 500 })
  }
}