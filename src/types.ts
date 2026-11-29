export interface Property {
  id: string
  name: string
  address: string
  zip: string
  phone: string
  managementCompany: string
  units: number
  propertyType: string
  propertyTypeRaw: string
  communityArea: string
  communityAreaNumber: string
  lat: number | null
  lng: number | null
}

export interface Note {
  id: number
  propertyId: string
  text: string
  postedDate: number
}

export interface Filters {
  types: string[]
  communities: string[]
  query: string
}
