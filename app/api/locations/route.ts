import { NextRequest, NextResponse } from 'next/server'
import { ensureIndexes, createLocation, getLocations, QueryFilters } from '@/lib/models/location'

// Initialize indexes on first request
let indexesInitialized = false

async function initializeIndexes() {
  if (!indexesInitialized) {
    try {
      await ensureIndexes()
      indexesInitialized = true
    } catch (error) {
      console.error('Error initializing indexes:', error)
    }
  }
}

// GET: Fetch locations with filtering, sorting, and pagination
export async function GET(request: NextRequest) {
  try {
    await initializeIndexes()
    
    const searchParams = request.nextUrl.searchParams
    
    // Extract filter parameters
    const filters: QueryFilters = {
      country: searchParams.get('country') || undefined,
      city: searchParams.get('city') || undefined,
      locationQuality: searchParams.get('quality') || undefined,
      subDevelopment: searchParams.get('subDev') || undefined,
      developmentEnglishName: searchParams.get('name') || undefined,
      search: searchParams.get('search') || undefined,
      status: (searchParams.get('status') as 'active' | 'inactive') || undefined,
      costMin: searchParams.get('costMin') ? Number(searchParams.get('costMin')) : undefined,
      costMax: searchParams.get('costMax') ? Number(searchParams.get('costMax')) : undefined,
      sizeMin: searchParams.get('sizeMin') ? Number(searchParams.get('sizeMin')) : undefined,
      sizeMax: searchParams.get('sizeMax') ? Number(searchParams.get('sizeMax')) : undefined,
    }
    
    // Remove undefined values
    Object.keys(filters).forEach(
      (key) => filters[key as keyof QueryFilters] === undefined && delete filters[key as keyof QueryFilters]
    )
    
    // Extract sorting
    const sortField = searchParams.get('sortBy') || 'createdAt'
    const sortOrder = (searchParams.get('sortOrder') === 'asc' ? 1 : -1) as 1 | -1
    
    // Extract pagination
    const page = Math.max(1, Number(searchParams.get('page')) || 1)
    const limit = Math.min(100, Math.max(10, Number(searchParams.get('limit')) || 50))
    
    const result = await getLocations(filters, { field: sortField, order: sortOrder }, page, limit)
    
    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'no-store',
      },
    })
  } catch (error) {
    console.error('GET /api/locations error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch locations', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

// POST: Create a new location
export async function POST(request: NextRequest) {
  try {
    await initializeIndexes()
    
    const body = await request.json()
    
    // Validate required fields
    const requiredFields = [
      'country',
      'city',
      'developmentEnglishName',
      'buaAreaSqft',
      'facilityAreaSqft',
      'amenitiesAreaSqft',
      'totalLandSizeSqft',
      'costLandAed',
      'costInfrastructureAed',
      'costOtherAed',
      'costTotalAed',
      'costTotalPerSqftAed',
    ]
    
    const missingFields = requiredFields.filter((field) => !(field in body) || body[field] === '' || body[field] === null)
    
    if (missingFields.length > 0) {
      return NextResponse.json(
        { error: 'Missing required fields', missingFields },
        { status: 400 }
      )
    }
    
    // Convert string numbers to actual numbers
    const locationData = {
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
    }
    
    const result = await createLocation(locationData)
    
    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    console.error('POST /api/locations error:', error)
    return NextResponse.json(
      { error: 'Failed to create location', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
