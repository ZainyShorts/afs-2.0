// src/app/api/projects/route.ts
import { NextRequest, NextResponse } from "next/server"
import { ensureIndexes, createProject, getProjects, QueryFilters } from "@/lib/models/project"
import {
  getSubFacilityById,
  getSubAmenityById,
  getFacilityById,
  getAmenityById,
} from "@/lib/db/project-facilities-amenities"

let indexesInitialized = false
async function initIndexes() {
  if (!indexesInitialized) {
    await ensureIndexes().catch(console.error)
    indexesInitialized = true
  }
}

function num(v: any): number | string {
  if (v === "" || v === null || v === undefined) return ""
  const n = Number(v)
  return isNaN(n) ? v : n
}

function arr(v: any): string[] {
  if (Array.isArray(v)) return v.map(String)
  return []
}

// ─── Extract display name ──────────────────────────────────────
function extractName(doc: any, id: string): string | null {
  if (!doc) return null

  const name =
    doc.name ??
    doc.title ??
    doc.facilityName ??
    doc.amenityName ??
    doc.subFacilityName ??
    doc.subAmenityName ??
    doc.label ??
    null

  if (name) return String(name)

  console.warn(`[resolveIds] Missing name for id=${id}`, Object.keys(doc))
  return null
}

// ─── Resolve IDs → Names ───────────────────────────────────────
async function resolveIds(
  ids: string[],
  fetcher: (id: string) => Promise<any | null>,
  label: string
): Promise<Record<string, string | null>> {
  const unique = [...new Set(ids.filter(Boolean))]
  if (unique.length === 0) return {}

  const pairs = await Promise.all(
    unique.map(async (id) => {
      try {
        const doc = await fetcher(id)
        const name = extractName(doc, id)
        return [id, name] as const
      } catch (err) {
        console.error(`[${label}] error for id=${id}`, err)
        return [id, null] as const
      }
    })
  )

  return Object.fromEntries(pairs)
}

// ───────────────────────── GET ─────────────────────────
export async function GET(request: NextRequest) {
  await initIndexes()

  const sp = request.nextUrl.searchParams

  // ✅ FIXED FILTER MAPPING
  const filters: QueryFilters = {
    search: sp.get("search") ?? undefined,

    // 🔥 CORRECT: keep ID separate
    masterLocationId: sp.get("masterLocationId") ?? undefined,

    // optional text filter
    masterLocation: sp.get("masterLocation") ?? undefined,

    developerName: sp.get("developerName") ?? undefined,
    salesStatus: sp.get("salesStatus") ?? undefined,
    projectLegalStatus: sp.get("projectLegalStatus") ?? undefined,
    projectCompletionStatus: sp.get("projectCompletionStatus") ?? undefined,
    status: (sp.get("status") as "active" | "inactive") ?? undefined,
  }

  // ✅ Remove empty values
  ;(Object.keys(filters) as (keyof QueryFilters)[]).forEach((k) => {
    if (filters[k] === undefined || filters[k] === "") {
      delete filters[k]
    }
  })

  const sortField = sp.get("sortBy") ?? "createdAt"
  const sortOrder = sp.get("sortOrder") === "asc" ? 1 : -1
  const page = Math.max(1, Number(sp.get("page")) || 1)
  const limit = Math.min(100, Math.max(10, Number(sp.get("limit")) || 50))

  try {
    const result = await getProjects(filters, { field: sortField, order: sortOrder }, page, limit)

    // ── Collect IDs ─────────────────────────────
    const allFacilityIds: string[] = []
    const allSubFacilityIds: string[] = []
    const allAmenityIds: string[] = []
    const allSubAmenityIds: string[] = []

    for (const p of result.data) {
      if (Array.isArray(p.facilities)) allFacilityIds.push(...p.facilities)
      if (Array.isArray(p.subFacilities)) allSubFacilityIds.push(...p.subFacilities)
      if (Array.isArray(p.amenities)) allAmenityIds.push(...p.amenities)
      if (Array.isArray(p.subAmenities)) allSubAmenityIds.push(...p.subAmenities)
    }

    // ── Resolve Names ───────────────────────────
    const [fMap, sfMap, aMap, saMap] = await Promise.all([
      resolveIds(allFacilityIds, getFacilityById, "facility"),
      resolveIds(allSubFacilityIds, getSubFacilityById, "subFacility"),
      resolveIds(allAmenityIds, getAmenityById, "amenity"),
      resolveIds(allSubAmenityIds, getSubAmenityById, "subAmenity"),
    ])

    // ── Attach Names ────────────────────────────
    const enriched = result.data.map((p: any) => ({
      ...p,
      facilityNames: (p.facilities || []).map((id: string) => fMap[id]).filter(Boolean),
      subFacilityNames: (p.subFacilities || []).map((id: string) => sfMap[id]).filter(Boolean),
      amenityNames: (p.amenities || []).map((id: string) => aMap[id]).filter(Boolean),
      subAmenityNames: (p.subAmenities || []).map((id: string) => saMap[id]).filter(Boolean),
    }))

    return NextResponse.json(
      { ...result, data: enriched },
      { headers: { "Cache-Control": "no-store" } }
    )
  } catch (error) {
    console.error("GET /api/projects error:", error)

    return NextResponse.json(
      {
        error: "Failed to fetch projects",
        details: (error as Error).message,
      },
      { status: 500 }
    )
  }
}

// ───────────────────────── POST (UNCHANGED) ─────────────────────────
export async function POST(request: NextRequest) {
  await initIndexes()

  let body: any
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 })
  }

  const missing = ["masterLocationId", "masterLocation", "projectName"].filter(
    (f) => !body[f] || String(body[f]).trim() === ""
  )

  if (missing.length) {
    return NextResponse.json({ error: "Missing required fields", missing }, { status: 400 })
  }

  try {
    const result = await createProject(body)
    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    console.error("POST error:", error)

    return NextResponse.json(
      { error: "Failed to create project", details: (error as Error).message },
      { status: 500 }
    )
  }
}