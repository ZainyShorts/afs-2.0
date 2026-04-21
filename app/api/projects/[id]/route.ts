// src/app/api/projects/[id]/route.ts
import { NextRequest, NextResponse } from "next/server"
import { getProjectById, updateProject, deleteProject } from "@/lib/models/project"

// ─── Numeric coerce helper ─────────────────────────────────────
function num(v: any): number | string {
  if (v === "" || v === null || v === undefined) return ""
  const n = Number(v)
  return isNaN(n) ? v : n
}

// ─── Array coerce helper ───────────────────────────────────────
function arr(v: any): string[] {
  if (Array.isArray(v)) return v.map(String)
  return []
}

// GET /api/projects/[id]
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    if (!id) return NextResponse.json({ error: "ID is required" }, { status: 400 })

    const project = await getProjectById(id)
    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 })

    return NextResponse.json({ success: true, data: project })
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch project", details: (error as Error).message },
      { status: 500 }
    )
  }
}

// PUT /api/projects/[id]
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    if (!id) return NextResponse.json({ error: "ID is required" }, { status: 400 })

    let body: any
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 })
    }

    // Build update payload — only include fields present in the request body
    const update: Record<string, any> = {}

   const stringFields = [
  "masterLocationId",                                                        // ← ADD
  "masterLocation", "projectName", "developerName", "plotNumber",
  "plotPermission1", "plotPermission2", "plotPermission3", "plotPermission4", "plotPermission5",
  "launchDate", "completionDate",
  "projectLegalStatus", "projectCompletionStatus", "salesStatus",
]


    const numericFields = [
      "basement", "ground", "podium", "floors", "far",
      "plotSizeSqFt", "plotBuaSqFt",
      "downPayment", "duringConstruction", "uponCompletion", "postHandover",
      "costPlotAed", "costConstructionAed", "costSellingAed",
      "costOtherAed", "costTotalAed", "costTotalPerSqFt",
    ]

    // Array fields — facilities & amenities
    const arrayFields = [
  "facilities", "facilityNames", "subFacilities", "subFacilityNames",       // ← ADD subFacilityNames
  "amenities",  "amenityNames",  "subAmenities",  "subAmenityNames",        // ← ADD subAmenityNames
]

    stringFields.forEach((f) => { if (f in body) update[f] = body[f] ?? "" })
    numericFields.forEach((f) => { if (f in body) update[f] = num(body[f]) })
    arrayFields.forEach((f)  => { if (f in body) update[f] = arr(body[f]) })

    const result = await updateProject(id, update)
    if (!result) return NextResponse.json({ error: "Project not found" }, { status: 404 })

    return NextResponse.json(result)
  } catch (error) {
    console.error("PUT /api/projects/[id] error:", error)
    return NextResponse.json(
      { error: "Failed to update project", details: (error as Error).message },
      { status: 500 }
    )
  }
}

// DELETE /api/projects/[id]
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    if (!id) return NextResponse.json({ error: "ID is required" }, { status: 400 })

    const result = await deleteProject(id)
    if (!result) return NextResponse.json({ error: "Project not found" }, { status: 404 })

    return NextResponse.json({ success: true, message: "Project deleted successfully" })
  } catch (error) {
    console.error("DELETE /api/projects/[id] error:", error)
    return NextResponse.json(
      { error: "Failed to delete project", details: (error as Error).message },
      { status: 500 }
    )
  }
}