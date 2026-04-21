export interface InventoryFormData {
  _id?: string
  locationId: string; locationName: string
  projectId: string; projectName: string
  propertyAssetClassId: string; propertyAssetClassName: string
  propertyMasterCategoryId: string; propertyMasterCategoryName: string
  propertySubCategoryId: string; propertySubCategoryName: string
  purposeId: string; purposeName: string
  subPurposeId: string; subPurposeName: string
  marketingRights: string; customerRemarks: string
  unitNumber: string; plotSqFt: string; buaSqFt: string
  unitFloor: string; unitInterior: string; unitExterior: string
  unitDesignView: string; furnishedStatus: string; unitView: string
  balconyId: string; balconyName: string
  terraceId: string; terraceName: string
  numberOfBedroomsId: string; numberOfBedroomsName: string
  additionalRoom1MasterId: string; additionalRoom1MasterName: string; additionalRoom1SubId: string; additionalRoom1SubName: string
  additionalRoom2MasterId: string; additionalRoom2MasterName: string; additionalRoom2SubId: string; additionalRoom2SubName: string
  additionalRoom3MasterId: string; additionalRoom3MasterName: string; additionalRoom3SubId: string; additionalRoom3SubName: string
  additionalRoom4MasterId: string; additionalRoom4MasterName: string; additionalRoom4SubId: string; additionalRoom4SubName: string
  numberOfWashrooms: string
  perSqFt: string; totalAmount: string
  payment1: string; paymentPlan2: string; paymentPlan3: string
  purchasePrice: string; currentMarketPrice: string; askingPriceResale: string
  marketRate: string; askingPriceRental: string
  paidToDeveloper: string; premiumLoss: string; payableToDeveloper: string
  supplierDate: string
  supplierName: string
  supplierSegmentId: string; supplierSegmentName: string
  supplierType: string; supplierTypeName: string
  supplierSubType: string; supplierSubTypeName: string
  status: string
}

export interface ApiItem {
  _id: string
  name?: string
  label?: string
  assetClassId?: string
  masterCategoryId?: string
  customerPurposeId?: string
  type?: string
  developmentEnglishName?: string
  city?: string
  projectName?: string
}

export interface ApiData {
  locations: ApiItem[]
  projects: ApiItem[]
  assetClasses: ApiItem[]
  masterCategories: ApiItem[]
  subCategories: ApiItem[]
  purposes: ApiItem[]
  subPurposes: ApiItem[]
  outdoorAreas: ApiItem[]
  bedrooms: ApiItem[]
  addlRoomMasters: ApiItem[]
}

export interface SelectOption {
  value: string
  label: string
}

export const EMPTY_API_DATA: ApiData = {
  locations: [], projects: [], assetClasses: [],
  masterCategories: [], subCategories: [], purposes: [],
  subPurposes: [], outdoorAreas: [], bedrooms: [], addlRoomMasters: [],
}

export function emptyForm(): InventoryFormData {
  return {
    locationId: "", locationName: "",
    projectId: "", projectName: "",
    propertyAssetClassId: "", propertyAssetClassName: "",
    propertyMasterCategoryId: "", propertyMasterCategoryName: "",
    propertySubCategoryId: "", propertySubCategoryName: "",
    purposeId: "", purposeName: "",
    subPurposeId: "", subPurposeName: "",
    marketingRights: "", customerRemarks: "",
    unitNumber: "", plotSqFt: "", buaSqFt: "",
    unitFloor: "", unitInterior: "", unitExterior: "",
    unitDesignView: "", furnishedStatus: "", unitView: "",
    balconyId: "", balconyName: "",
    terraceId: "", terraceName: "",
    numberOfBedroomsId: "", numberOfBedroomsName: "",
    additionalRoom1MasterId: "", additionalRoom1MasterName: "", additionalRoom1SubId: "", additionalRoom1SubName: "",
    additionalRoom2MasterId: "", additionalRoom2MasterName: "", additionalRoom2SubId: "", additionalRoom2SubName: "",
    additionalRoom3MasterId: "", additionalRoom3MasterName: "", additionalRoom3SubId: "", additionalRoom3SubName: "",
    additionalRoom4MasterId: "", additionalRoom4MasterName: "", additionalRoom4SubId: "", additionalRoom4SubName: "",
    numberOfWashrooms: "",
    perSqFt: "", totalAmount: "",
    payment1: "", paymentPlan2: "", paymentPlan3: "",
    purchasePrice: "", currentMarketPrice: "", askingPriceResale: "",
    marketRate: "", askingPriceRental: "",
    paidToDeveloper: "", premiumLoss: "", payableToDeveloper: "",
    supplierDate: "",
    supplierName: "",
    supplierSegmentId: "", supplierSegmentName: "",
    supplierType: "", supplierTypeName: "",
    supplierSubType: "", supplierSubTypeName: "",
    status: "active",
  }
}
