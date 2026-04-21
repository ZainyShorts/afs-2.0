import { ObjectId } from 'mongodb'
import { getDatabase } from '@/lib/mongodb'

export interface MasterLocation {
  _id?: ObjectId
  country: string
  city: string
  roadLocation: string
  developmentEnglishName: string
  developmentArabicName: string
  locationQuality: string
  subDevelopment: string

  buaAreaSqft: number
  facilityAreaSqft: number
  amenitiesAreaSqft: number
  totalLandSizeSqft: number

  costLandAed: number 
    subFacilities: ObjectId[]   // ← add
  subAmenities: ObjectId[]   
  costInfrastructureAed: number
  costOtherAed: number
  costTotalAed: number
  costTotalPerSqftAed: number

  // ← Arrays of referenced ObjectIds
  facilities: ObjectId[]
  amenities: ObjectId[]

  createdAt: Date
  updatedAt: Date
  status: 'active' | 'inactive'
  searchText: string
}

export async function ensureIndexes() {
  const db = await getDatabase()
  const col = db.collection<MasterLocation>('master_locations')

  await Promise.all([
    col.createIndex({ searchText: 'text' }, { name: 'text_search' }),
    col.createIndex({ country: 1, city: 1, status: 1 }, { name: 'country_city_status' }),
    col.createIndex({ country: 1 }, { name: 'country' }),
    col.createIndex({ city: 1 }, { name: 'city' }),
    col.createIndex({ locationQuality: 1 }, { name: 'location_quality' }),
    col.createIndex({ subDevelopment: 1 }, { name: 'sub_development' }),
    col.createIndex({ costTotalAed: 1, totalLandSizeSqft: 1 }, { name: 'cost_size' }),
    col.createIndex({ createdAt: -1 }, { name: 'created_at_desc' }),
    col.createIndex({ updatedAt: -1 }, { name: 'updated_at_desc' }),
    col.createIndex({ status: 1 }, { name: 'status' }),
    col.createIndex({ country: 1, city: 1, createdAt: -1 }, { name: 'region_time' }),
    // Index for fast $pull on cascade delete
    col.createIndex({ facilities: 1 }, { name: 'facilities' }),
    col.createIndex({ amenities: 1 }, { name: 'amenities' }),
  ])
}

export async function createLocation(
  data: Omit<MasterLocation, '_id' | 'createdAt' | 'updatedAt' | 'searchText'>
) {
  const db = await getDatabase()
  const col = db.collection<MasterLocation>('master_locations')

  const searchText = [
    data.country,
    data.city,
    data.developmentEnglishName,
    data.developmentArabicName,
    data.roadLocation,
    data.subDevelopment,
  ]
    .filter(Boolean)
    .join(' ')

  const doc: MasterLocation = {
  ...data,
  facilities: (data.facilities ?? []).map((id) =>
    id instanceof ObjectId ? id : new ObjectId(id as unknown as string)
  ),
  amenities: (data.amenities ?? []).map((id) =>
    id instanceof ObjectId ? id : new ObjectId(id as unknown as string)
  ),
  subFacilities: (data.subFacilities ?? []).map((id) =>   // ← add
    id instanceof ObjectId ? id : new ObjectId(id as unknown as string)
  ),
  subAmenities: (data.subAmenities ?? []).map((id) =>     // ← add
    id instanceof ObjectId ? id : new ObjectId(id as unknown as string)
  ),
  searchText,
  createdAt: new Date(),
  updatedAt: new Date(),
  status: 'active',
}

  const result = await col.insertOne(doc)
  return { _id: result.insertedId.toString(), ...doc }
}

export interface QueryFilters {
  country?: string
  city?: string
  locationQuality?: string
  subDevelopment?: string
  developmentEnglishName?: string
  search?: string
  status?: 'active' | 'inactive'
  costMin?: number
  costMax?: number
  sizeMin?: number
  sizeMax?: number
  facilityId?: string   // filter locations that contain this facility
  amenityId?: string    // filter locations that contain this amenity
}

export async function getLocations(
  filters: QueryFilters = {},
  sort: { field: string; order: 1 | -1 } = { field: 'createdAt', order: -1 },
  page = 1,
  limit = 50
) {
  const db = await getDatabase()
  const col = db.collection<MasterLocation>('master_locations')

  const query: Record<string, unknown> = {
    status: filters.status ?? 'active',
  }

  if (filters.country) query.country = filters.country
  if (filters.city) query.city = filters.city
  if (filters.locationQuality) query.locationQuality = filters.locationQuality
  if (filters.subDevelopment) query.subDevelopment = filters.subDevelopment
  if (filters.developmentEnglishName)
    query.developmentEnglishName = new RegExp(filters.developmentEnglishName, 'i')

  if (filters.search && filters.search.length >= 4)
    query.$text = { $search: filters.search }

  if (filters.costMin !== undefined || filters.costMax !== undefined) {
    const range: Record<string, number> = {}
    if (filters.costMin !== undefined) range.$gte = filters.costMin
    if (filters.costMax !== undefined) range.$lte = filters.costMax
    query.costTotalAed = range
  }

  if (filters.sizeMin !== undefined || filters.sizeMax !== undefined) {
    const range: Record<string, number> = {}
    if (filters.sizeMin !== undefined) range.$gte = filters.sizeMin
    if (filters.sizeMax !== undefined) range.$lte = filters.sizeMax
    query.totalLandSizeSqft = range
  }

  // Reference filters — find all locations linked to a specific facility/amenity
  if (filters.facilityId) query.facilities = new ObjectId(filters.facilityId)
  if (filters.amenityId) query.amenities = new ObjectId(filters.amenityId)

  const sortObj: Record<string, 1 | -1> = { [sort.field]: sort.order }
  const skip = (page - 1) * limit

  // Aggregation pipeline to $lookup and populate names
 const pipeline: object[] = [
  { $match: query },
  { $sort: sortObj },
  { $skip: skip },
  { $limit: limit },
  {
    $lookup: {
      from: 'facilities',
      localField: 'facilities',
      foreignField: '_id',
      as: 'facilitiesData',
      pipeline: [{ $project: { _id: 1, name: 1 } }],
    },
  },
  {
    $lookup: {
      from: 'amenities',
      localField: 'amenities',
      foreignField: '_id',
      as: 'amenitiesData',
      pipeline: [{ $project: { _id: 1, name: 1 } }],
    },
  },
  // ── add these two ──────────────────────────────────────────
  {
    $lookup: {
      from: 'sub_facilities',
      localField: 'subFacilities',
      foreignField: '_id',
      as: 'subFacilitiesData',
      pipeline: [{ $project: { _id: 1, name: 1 } }],
    },
  },
  {
    $lookup: {
      from: 'sub_amenities',
      localField: 'subAmenities',
      foreignField: '_id',
      as: 'subAmenitiesData',
      pipeline: [{ $project: { _id: 1, name: 1 } }],
    },
  },
]

  const [locations, totalArr] = await Promise.all([
    col.aggregate(pipeline).toArray(),
    col.aggregate([{ $match: query }, { $count: 'total' }]).toArray(),
  ])

  const total = totalArr[0]?.total ?? 0

  return {
    locations: locations.map((loc) => ({
      ...loc,
      _id: loc._id?.toString(),
      facilities: loc.facilitiesData ?? [],
      amenities: loc.amenitiesData ?? [], 
       subFacilities: loc.subFacilitiesData ?? [],   // ← add
  subAmenities:  loc.subAmenitiesData  ?? [], 
    })),
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    },
  }
}

export async function getLocationById(id: string) {
  const db = await getDatabase()
  const col = db.collection<MasterLocation>('master_locations')

  const pipeline = [
    { $match: { _id: new ObjectId(id) } },
    {
      $lookup: {
        from: 'facilities',
        localField: 'facilities',
        foreignField: '_id',
        as: 'facilitiesData',
        pipeline: [{ $project: { _id: 1, name: 1 } }],
      },
    },
    {
      $lookup: {
        from: 'amenities',
        localField: 'amenities',
        foreignField: '_id',
        as: 'amenitiesData',
        pipeline: [{ $project: { _id: 1, name: 1 } }],
      },
    },
  ]

  const [loc] = await col.aggregate(pipeline).toArray()
  if (!loc) return null
  return {
    ...loc,
    _id: loc._id?.toString(),
    facilities: loc.facilitiesData ?? [],
    amenities: loc.amenitiesData ?? [],
  }
}

export async function updateLocation(
  id: string,
  data: Partial<Omit<MasterLocation, '_id' | 'createdAt' | 'updatedAt' | 'searchText'>>
) {
  const db = await getDatabase()
  const col = db.collection<MasterLocation>('master_locations')

  const updateData: Record<string, unknown> = { ...data, updatedAt: new Date() }

  if (Array.isArray(data.facilities))
  updateData.facilities = data.facilities.map((id) => new ObjectId(id as unknown as string))
if (Array.isArray(data.amenities))
  updateData.amenities = data.amenities.map((id) => new ObjectId(id as unknown as string))
// ── add ──
if (Array.isArray(data.subFacilities))
  updateData.subFacilities = data.subFacilities.map((id) => new ObjectId(id as unknown as string))
if (Array.isArray(data.subAmenities))
  updateData.subAmenities = data.subAmenities.map((id) => new ObjectId(id as unknown as string))

  const needsSearchRebuild =
    data.country || data.city || data.developmentEnglishName ||
    data.developmentArabicName || data.roadLocation || data.subDevelopment

  if (needsSearchRebuild) {
    const existing = await col.findOne({ _id: new ObjectId(id) })
    if (existing) {
      updateData.searchText = [
        data.country ?? existing.country,
        data.city ?? existing.city,
        data.developmentEnglishName ?? existing.developmentEnglishName,
        data.developmentArabicName ?? existing.developmentArabicName,
        data.roadLocation ?? existing.roadLocation,
        data.subDevelopment ?? existing.subDevelopment,
      ]
        .filter(Boolean)
        .join(' ')
    }
  }

  const result = await col.findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: updateData },
    { returnDocument: 'after' }
  )

  return result ? { ...result, _id: result._id?.toString() } : null
}

export async function deleteLocation(id: string) {
  const db = await getDatabase()
  const col = db.collection<MasterLocation>('master_locations')
  const result = await col.deleteOne({ _id: new ObjectId(id) })
  return result.deletedCount > 0
}

/**
 * Called by the Facility/Amenity DELETE APIs to cascade-remove references.
 */
export async function removeReferenceFromLocations(
  field: 'facilities' | 'amenities',
  refId: string
) {
  const db = await getDatabase()
  const col = db.collection<MasterLocation>('master_locations')
  await col.updateMany(
    { [field]: new ObjectId(refId) },
    { $pull: { [field]: new ObjectId(refId) } as any }
  )
}