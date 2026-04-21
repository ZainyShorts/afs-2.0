import { NextRequest, NextResponse } from "next/server"
import {
  getOutdoorAreas,
  createOutdoorArea,
  ensureIndexes,
} from "@/lib/models/outdoor-areas"
import type { OutdoorAreaType } from "@/lib/models/outdoor-areas"

await ensureIndexes().catch(console.error)

export async function GET(req: NextRequest) {
  try {
    const sp     = req.nextUrl.searchParams
    const type   = sp.get("type") as OutdoorAreaType | null
    const search = sp.get("search") ?? undefined
    const page   = Math.max(1, Number(sp.get("page") ?? 1))
    const limit  = Math.min(100, Math.max(1, Number(sp.get("limit") ?? 50)))

    const result = await getOutdoorAreas({ type: type ?? undefined, search }, page, limit)
    return NextResponse.json(result)
  } catch {
    return NextResponse.json({ error: "Failed to fetch outdoor areas" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  let body: any
  try { body = await req.json() }
  catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }) }

  const { name, type } = body ?? {}
  if (!name || !String(name).trim()) {
    return NextResponse.json({ error: "Name is required." }, { status: 400 })
  }
  if (!["balcony", "terrace"].includes(type)) {
    return NextResponse.json({ error: "Type must be 'balcony' or 'terrace'." }, { status: 400 })
  }

  try {
    const created = await createOutdoorArea({ name: String(name).trim(), type })
    return NextResponse.json(created, { status: 201 })
  } catch (error: any) {
    if (error.message?.includes("already exists")) {
      return NextResponse.json({ error: error.message }, { status: 409 })
    }
    return NextResponse.json({ error: "Failed to create outdoor area" }, { status: 500 })
  }
}