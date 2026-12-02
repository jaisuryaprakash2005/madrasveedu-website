export type ListingType = 'sale' | 'rent'
export type PropertyStatus = 'pending' | 'approved' | 'rejected'

export interface User {
  id: number
  name: string
  email: string
  phone: string
  role: 'user' | 'admin'
  username?: string
  bio?: string
  avatarUrl?: string
  city?: string
  communityOnboarded?: boolean
  createdAt: string
}

export interface Property {
  id: number
  userId: number
  title: string
  description: string
  listingType: ListingType
  propertyType: string
  bhk: number | null
  bathrooms: number | null
  areaSqft: number
  price: number
  locality: string
  city: string
  address: string
  furnishing: string
  amenities: string[]
  images: string[]
  contactName: string
  contactPhone: string | null
  postedBy: string
  status: PropertyStatus
  rejectionReason: string | null
  isFeatured: boolean
  source: string
  views: number
  reviewedAt: string | null
  extraDetails?: Record<string, unknown>
  createdAt: string
  updatedAt: string
  isOwner?: boolean
  isShortlisted?: boolean
}

export interface Paged<T> {
  items: T[]
  total: number
  page: number
  pages: number
}

export interface Enquiry {
  id: number
  name: string
  email: string
  phone: string
  message: string
  source?: string
  createdAt: string
  propertyId: number | null
  propertyTitle: string
}
