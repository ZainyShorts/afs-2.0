import { NextRequest, NextResponse } from 'next/server'
import { getLocationById, updateLocation, deleteLocation } from '@/lib/models/location'

// GET: Fetch a single location by ID
import { ensureIndexes, createLocation, getLocations, QueryFilters } from '@/lib/models/location'
import { ObjectId } from 'mongodb'

let indexesInitialized = false
async function initializeIndexes() {
  if (!indexesInitialized) {
    await ensureIndexes().catch(console.error)
    indexesInitialized = true
  }
}

export async function GET(request: NextRequest) {
  await initializeIndexes()
  const sp = request.nextUrl.searchParams

  const filters: QueryFilters = {
    country: sp.get('country') ?? undefined,
    city: sp.get('city') ?? undefined,
    locationQuality: sp.get('quality') ?? undefined,
    subDevelopment: sp.get('subDev') ?? undefined,
    developmentEnglishName: sp.get('name') ?? undefined,
    search: sp.get('search') ?? undefined,
    status: (sp.get('status') as 'active' | 'inactive') ?? undefined,
    costMin: sp.get('costMin') ? Number(sp.get('costMin')) : undefined,
    costMax: sp.get('costMax') ? Number(sp.get('costMax')) : undefined,
    sizeMin: sp.get('sizeMin') ? Number(sp.get('sizeMin')) : undefined,
    sizeMax: sp.get('sizeMax') ? Number(sp.get('sizeMax')) : undefined,
    facilityId: sp.get('facilityId') ?? undefined,
    amenityId: sp.get('amenityId') ?? undefined,
  }

  // Drop undefined keys
  ;(Object.keys(filters) as (keyof QueryFilters)[]).forEach(
    (k) => filters[k] === undefined && delete filters[k]
  )

  const sortField = sp.get('sortBy') ?? 'createdAt'
  const sortOrder = sp.get('sortOrder') === 'asc' ? (1 as const) : (-1 as const)
  const page = Math.max(1, Number(sp.get('page')) || 1)
  const limit = Math.min(100, Math.max(10, Number(sp.get('limit')) || 50))

  try {
    const result = await getLocations(filters, { field: sortField, order: sortOrder }, page, limit)
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch locations', details: (error as Error).message },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  await initializeIndexes()

  const body = await request.json()

  const requiredFields = [
    'country', 'city', 'developmentEnglishName',
    'buaAreaSqft', 'facilityAreaSqft', 'amenitiesAreaSqft',
    'totalLandSizeSqft', 'costLandAed', 'costInfrastructureAed',
    'costOtherAed', 'costTotalAed', 'costTotalPerSqftAed',
  ]

  const missing = requiredFields.filter((f) => !(f in body) || body[f] === '' || body[f] === null)
  if (missing.length)
    return NextResponse.json({ error: 'Missing required fields', missing }, { status: 400 })

  try {
    const result = await createLocation({
      ...body,
      buaAreaSqft: Number(body.buaAreaSqft),
      facilityAreaSqft: Number(body.facilityAreaSqft),
      amenitiesAreaSqft: Number(body.amenitiesAreaSqft),
      totalLandSizeSqft: Number(body.totalLandSizeSqft),
      costLandAed: Number(body.costLandAed),
      costInfrastructureAed: Number(body.costInfrastructureAed),
      costOtherAed: Number(body.costOtherAed),
      costTotalAed: Number(body.costTotalAed),
      costTotalPerSqftAed: Number(body.costTotalPerSqftAed),
      locationQuality: body.locationQuality || 'A',
      roadLocation: body.roadLocation || '',
      developmentArabicName: body.developmentArabicName || '',
      subDevelopment: body.subDevelopment || '',
      facilities: body.facilities ?? [],
      amenities: body.amenities ?? [],
    })
    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to create location', details: (error as Error).message },
      { status: 500 }
    )
  }
}

// PUT: Update a location
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    
    if (!id) {
      return NextResponse.json(
        { error: 'Location ID is required' },
        { status: 400 }
      )
    }
    
    const body = await request.json()
    
    // Convert string numbers to actual numbers if present
    const updateData: any = { ...body }
    if (body.buaAreaSqft !== undefined) updateData.buaAreaSqft = Number(body.buaAreaSqft)
    if (body.facilityAreaSqft !== undefined) updateData.facilityAreaSqft = Number(body.facilityAreaSqft)
    if (body.amenitiesAreaSqft !== undefined) updateData.amenitiesAreaSqft = Number(body.amenitiesAreaSqft)
    if (body.totalLandSizeSqft !== undefined) updateData.totalLandSizeSqft = Number(body.totalLandSizeSqft)
    if (body.costLandAed !== undefined) updateData.costLandAed = Number(body.costLandAed)
    if (body.costInfrastructureAed !== undefined) updateData.costInfrastructureAed = Number(body.costInfrastructureAed)
    if (body.costOtherAed !== undefined) updateData.costOtherAed = Number(body.costOtherAed)
    if (body.costTotalAed !== undefined) updateData.costTotalAed = Number(body.costTotalAed)
    if (body.costTotalPerSqftAed !== undefined) updateData.costTotalPerSqftAed = Number(body.costTotalPerSqftAed)
    
    const result = await updateLocation(id, updateData)
    
    if (!result) {
      return NextResponse.json(
        { error: 'Location not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json(result)
  } catch (error) {
    console.error('PUT /api/locations/[id] error:', error)
    return NextResponse.json(
      { error: 'Failed to update location', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

// DELETE: Delete a location
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    
    if (!id) {
      return NextResponse.json(
        { error: 'Location ID is required' },
        { status: 400 }
      )
    }
    
    const result = await deleteLocation(id)
    
    if (!result) {
      return NextResponse.json(
        { error: 'Location not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({ message: 'Location deleted successfully' })
  } catch (error) {
    console.error('DELETE /api/locations/[id] error:', error)
    return NextResponse.json(
      { error: 'Failed to delete location', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
