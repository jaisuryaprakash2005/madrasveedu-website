import type { Property } from './types'

const NOW = new Date().toISOString()

export const MOCK_PROPERTIES: Property[] = [
  {
    id: 101,
    userId: 1,
    title: '3 BHK Sea-Breeze Apartment in Adyar',
    description:
      'Spacious east-facing 3 BHK residence in a gated community near Besant Nagar beach with 24x7 security, covered parking, and landscaped podium.',
    listingType: 'sale',
    propertyType: 'apartment',
    bhk: 3,
    bathrooms: 3,
    areaSqft: 1680,
    price: 16500000,
    locality: 'Adyar',
    city: 'Chennai',
    address: '2nd Main Road, Gandhi Nagar, Adyar',
    furnishing: 'semi_furnished',
    amenities: ['Lift', 'Covered Parking', '24x7 Security', 'Power Backup', 'Gym', 'Club House'],
    images: [
      'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1000&q=80',
    ],
    contactName: 'Karthik Sundaram',
    contactPhone: '+91 98401 11223',
    postedBy: 'owner',
    status: 'approved',
    rejectionReason: null,
    isFeatured: true,
    source: 'website',
    views: 342,
    reviewedAt: NOW,
    extraDetails: { builderName: 'Appaswamy Real Estates', propertyStatus: 'Ready to Move' },
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: 102,
    userId: 2,
    title: '4 BHK Luxury Villa with Private Lawn on ECR',
    description:
      'Architect-designed contemporary villa 400m from the coast with double-height living room, private garden, and modular kitchen.',
    listingType: 'sale',
    propertyType: 'villa',
    bhk: 4,
    bathrooms: 4,
    areaSqft: 3400,
    price: 38500000,
    locality: 'ECR',
    city: 'Chennai',
    address: 'Neelankarai, East Coast Road',
    furnishing: 'semi_furnished',
    amenities: ['Private Garden', 'Swimming Pool', '24x7 Security', 'Covered Parking', 'Solar'],
    images: [
      'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80',
    ],
    contactName: 'Lakshmi Narayanan',
    contactPhone: '+91 98402 33445',
    postedBy: 'builder',
    status: 'approved',
    rejectionReason: null,
    isFeatured: true,
    source: 'website',
    views: 518,
    reviewedAt: NOW,
    extraDetails: { builderName: 'Casagrand', propertyStatus: 'Ready to Move' },
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: 103,
    userId: 1,
    title: '2 BHK Furnished Flat for Rent in Anna Nagar',
    description:
      'Bright, airy 2 BHK apartment walking distance from Anna Nagar Tower Metro station, ideal for families and working professionals.',
    listingType: 'rent',
    propertyType: 'apartment',
    bhk: 2,
    bathrooms: 2,
    areaSqft: 1120,
    price: 34000,
    locality: 'Anna Nagar',
    city: 'Chennai',
    address: '2nd Avenue, Anna Nagar East',
    furnishing: 'fully_furnished',
    amenities: ['AC', 'Modular Kitchen', 'Lift', 'Covered Parking', 'CCTV'],
    images: [
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80',
    ],
    contactName: 'Priya Sharma',
    contactPhone: '+91 98403 55667',
    postedBy: 'owner',
    status: 'approved',
    rejectionReason: null,
    isFeatured: false,
    source: 'website',
    views: 215,
    reviewedAt: NOW,
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: 104,
    userId: 3,
    title: 'CMDA Approved Residential Plot in OMR',
    description:
      'Corner residential plot inside a gated layout near Siruseri IT Park with 30ft blacktop road, street lights, and clear title.',
    listingType: 'sale',
    propertyType: 'plot',
    bhk: null,
    bathrooms: null,
    areaSqft: 1500,
    price: 6800000,
    locality: 'OMR',
    city: 'Chennai',
    address: 'Navalur, Old Mahabalipuram Road',
    furnishing: 'unfurnished',
    amenities: ['Gated Layout', '30ft Road', 'Sweet Ground Water', 'Park'],
    images: [
      'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1000&q=80',
    ],
    contactName: 'Ramesh Babu',
    contactPhone: '+91 98404 77889',
    postedBy: 'owner',
    status: 'approved',
    rejectionReason: null,
    isFeatured: false,
    source: 'website',
    views: 190,
    reviewedAt: NOW,
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: 105,
    userId: 2,
    title: 'Grade-A IT Office Space in Guindy',
    description:
      'Plug-and-play commercial office floor near Guindy Metro with 24-seat workstation setup, conference room, and 100% DG backup.',
    listingType: 'rent',
    propertyType: 'commercial_office',
    bhk: null,
    bathrooms: 2,
    areaSqft: 1850,
    price: 125000,
    locality: 'Guindy',
    city: 'Chennai',
    address: 'SIDCO Industrial Estate, Guindy',
    furnishing: 'fully_furnished',
    amenities: ['100% Power Backup', 'Central AC', 'Lift', 'Basement Parking', '24x7 Access'],
    images: [
      'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1000&q=80',
    ],
    contactName: 'Suresh Menon',
    contactPhone: '+91 98405 99001',
    postedBy: 'agent',
    status: 'approved',
    rejectionReason: null,
    isFeatured: false,
    source: 'website',
    views: 164,
    reviewedAt: NOW,
    createdAt: NOW,
    updatedAt: NOW,
  },
  {
    id: 106,
    userId: 3,
    title: '3 BHK Independent House in Velachery',
    description:
      'Newly built duplex independent house with private terrace, rainwater harvesting, and easy access to Phoenix MarketCity.',
    listingType: 'sale',
    propertyType: 'independent_house',
    bhk: 3,
    bathrooms: 3,
    areaSqft: 2100,
    price: 19500000,
    locality: 'Velachery',
    city: 'Chennai',
    address: 'Vijayanagar, Velachery',
    furnishing: 'semi_furnished',
    amenities: ['Private Terrace', 'Covered Parking', 'Rainwater Harvesting', 'Modular Kitchen'],
    images: [
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1000&q=80',
    ],
    contactName: 'Arvind Kumar',
    contactPhone: '+91 98406 22334',
    postedBy: 'owner',
    status: 'approved',
    rejectionReason: null,
    isFeatured: true,
    source: 'website',
    views: 289,
    reviewedAt: NOW,
    createdAt: NOW,
    updatedAt: NOW,
  },
]

const MOCK_BUILDERS = [
  { id: 1, name: 'Casagrand', logo: '', operatingAreas: 'OMR, ECR, Porur, Pallavaram', totalProjects: 18, ongoingProjects: 7, link: '/properties?builder=Casagrand' },
  { id: 2, name: 'Prestige Group', logo: '', operatingAreas: 'Nungambakkam, Pallavaram, OMR', totalProjects: 12, ongoingProjects: 4, link: '/properties?builder=Prestige%20Group' },
  { id: 3, name: 'Appaswamy Real Estates', logo: '', operatingAreas: 'Adyar, Alwarpet, Velachery', totalProjects: 15, ongoingProjects: 5, link: '/properties?builder=Appaswamy' },
  { id: 4, name: 'Puravankara', logo: '', operatingAreas: 'Nungambakkam, Guindy, Medavakkam', totalProjects: 9, ongoingProjects: 3, link: '/properties?builder=Puravankara' },
]

const MOCK_COMMUNITY_USERS = [
  { id: 1, name: 'Karthik Sundaram', username: 'karthik_adyar', avatarUrl: '', city: 'Chennai', bio: 'Homeowner & Chennai real estate enthusiast sharing neighborhood insights.', postCount: 2, createdAt: NOW },
  { id: 2, name: 'Lakshmi Narayanan', username: 'lakshmi_ecr', avatarUrl: '', city: 'Chennai', bio: 'Villa & coastal architecture curator along ECR and OMR.', postCount: 1, createdAt: NOW },
  { id: 3, name: 'Priya Sharma', username: 'priya_annanagar', avatarUrl: '', city: 'Chennai', bio: 'Helping families find verified zero-brokerage homes in West Chennai.', postCount: 1, createdAt: NOW },
]

const MOCK_COMMUNITY_POSTS = [
  {
    id: 201,
    userId: 1,
    authorName: 'Karthik Sundaram',
    authorUsername: 'karthik_adyar',
    authorAvatar: '',
    title: 'Morning breeze & greenery in Gandhi Nagar, Adyar',
    description:
      'If you are looking for quiet tree-lined streets close to Besant Nagar beach and top schools, Gandhi Nagar & Indira Nagar remain unbeatable in South Chennai.',
    imageUrl: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1000&q=80',
    propertyId: 101,
    propertyTitle: '3 BHK Sea-Breeze Apartment in Adyar',
    propertyPrice: 16500000,
    propertyListingType: 'sale',
    propertyLocality: 'Adyar',
    propertyCity: 'Chennai',
    likeCount: 24,
    createdAt: NOW,
  },
  {
    id: 202,
    userId: 2,
    authorName: 'Lakshmi Narayanan',
    authorUsername: 'lakshmi_ecr',
    authorAvatar: '',
    title: 'Why ECR Neelankarai villas hold long-term value',
    description:
      'Low-density coastal zoning, wider avenue roads, and quick access to OMR IT corridor make Neelankarai one of Chennai’s strongest luxury micro-markets.',
    imageUrl: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1000&q=80',
    propertyId: 102,
    propertyTitle: '4 BHK Luxury Villa with Private Lawn on ECR',
    propertyPrice: 38500000,
    propertyListingType: 'sale',
    propertyLocality: 'ECR',
    propertyCity: 'Chennai',
    likeCount: 38,
    createdAt: NOW,
  },
  {
    id: 203,
    userId: 3,
    authorName: 'Priya Sharma',
    authorUsername: 'priya_annanagar',
    authorAvatar: '',
    title: 'Metro connectivity boost in Anna Nagar East',
    description:
      'Walking distance to Anna Nagar Tower Metro cuts commute times to Guindy & Central in half. Great demand for well-kept 2 & 3 BHK rentals.',
    imageUrl: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80',
    propertyId: 103,
    propertyTitle: '2 BHK Furnished Flat for Rent in Anna Nagar',
    propertyPrice: 34000,
    propertyListingType: 'rent',
    propertyLocality: 'Anna Nagar',
    propertyCity: 'Chennai',
    likeCount: 19,
    createdAt: NOW,
  },
]

const MOCK_COMMENTS = [
  {
    id: 301,
    postId: 201,
    userId: 3,
    parentId: null,
    authorName: 'Priya Sharma',
    authorUsername: 'priya_annanagar',
    authorAvatar: '',
    message: 'Is covered car parking included for this 3 BHK unit?',
    createdAt: NOW,
  },
  {
    id: 302,
    postId: 201,
    userId: 1,
    parentId: 301,
    authorName: 'Karthik Sundaram',
    authorUsername: 'karthik_adyar',
    authorAvatar: '',
    message: 'Yes! One covered stilt parking slot is included.',
    createdAt: NOW,
  },
]

export function getMockResponse(path: string, method = 'GET', body?: unknown): unknown | undefined {
  const [rawPath, rawQuery = ''] = path.split('?')
  const qs = new URLSearchParams(rawQuery)

  if (method !== 'GET') {
    if (/^\/community\/posts\/\d+\/like$/.test(rawPath)) {
      return { liked: method === 'POST' }
    }
    if (/^\/community\/posts\/\d+\/save$/.test(rawPath)) {
      return { saved: method === 'POST' }
    }
    const enqPostMatch = /^\/community\/posts\/(\d+)\/enquiries$/.exec(rawPath)
    if (enqPostMatch && method === 'POST') {
      const msg = typeof (body as { message?: string })?.message === 'string' ? (body as { message: string }).message : ''
      const pid = (body as { parentId?: number })?.parentId ?? null
      return {
        item: {
          id: Date.now(),
          postId: Number(enqPostMatch[1]),
          userId: 1,
          parentId: pid,
          authorName: 'You',
          authorUsername: 'member',
          authorAvatar: '',
          message: msg,
          createdAt: new Date().toISOString(),
        },
      }
    }
    if (/^\/community\/creators\/\d+\/callback$/.test(rawPath)) {
      return { message: 'Callback request recorded (demo mode).' }
    }
    if (/^\/properties\/\d+\/enquiries$/.test(rawPath)) {
      return { message: 'Enquiry sent (demo mode).' }
    }
    if (/^\/shortlist\/\d+$/.test(rawPath)) {
      return { shortlisted: method === 'POST' }
    }
    if (rawPath === '/notifications/read-all') {
      return { ok: true }
    }
    return undefined
  }

  if (rawPath === '/meta/stats') {
    return {
      liveListings: MOCK_PROPERTIES.length,
      localities: [
        { locality: 'Adyar', count: 1 },
        { locality: 'Anna Nagar', count: 1 },
        { locality: 'ECR', count: 1 },
        { locality: 'OMR', count: 1 },
        { locality: 'Velachery', count: 1 },
        { locality: 'Guindy', count: 1 },
      ],
      byType: [
        { propertyType: 'apartment', count: 2 },
        { propertyType: 'villa', count: 1 },
        { propertyType: 'independent_house', count: 1 },
        { propertyType: 'plot', count: 1 },
        { propertyType: 'commercial_office', count: 1 },
      ],
    }
  }

  if (rawPath === '/meta/builders') return { items: MOCK_BUILDERS }
  if (rawPath === '/meta/youtube-links') {
    return {
      items: [
        {
          id: 1,
          title: 'ECR Beachfront Luxury Villa Tour — Neelankarai',
          youtubeUrl: 'https://www.youtube.com/watch?v=ysz5S6PUM-U',
          description: 'Full walkthrough of a 4 BHK contemporary coastal villa with private lawn & pool.',
          category: 'Virtual Tours',
        },
        {
          id: 2,
          title: 'Anna Nagar & Adyar Apartment Market Guide 2026',
          youtubeUrl: 'https://www.youtube.com/watch?v=jNQXAC9IVRw',
          description: 'Comparing carpet area, UDS share, and metro connectivity in prime Chennai neighborhoods.',
          category: 'Market Intelligence',
        },
        {
          id: 3,
          title: 'OMR IT Corridor Plots & Gated Communities',
          youtubeUrl: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
          description: 'How to verify CMDA & TNRERA approvals before buying residential plots on OMR.',
          category: 'Buyer Guide',
        },
        {
          id: 4,
          title: 'Zero-Brokerage Owner Homes in Velachery',
          youtubeUrl: 'https://www.youtube.com/watch?v=ScMzIvxBSi4',
          description: 'Inside ready-to-move 3 BHK duplex homes near Phoenix MarketCity.',
          category: 'Locality Tours',
        },
      ],
    }
  }
  if (rawPath === '/meta/content/top_banners' || rawPath === '/meta/content/youtube') return { items: [] }
  if (rawPath === '/meta/content/ads') {
    return {
      items: [
        {
          id: 'ad-1',
          title: 'OMR & ECR Verified Villas',
          subtitle: 'Hand-picked gated communities across South Chennai',
          imageUrl: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80',
          link: '/properties?locality=ECR',
        },
        {
          id: 'ad-2',
          title: 'Zero Brokerage Owner Homes',
          subtitle: 'Connect directly with verified property owners',
          imageUrl: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=900&q=80',
          link: '/properties?listingType=sale',
        },
      ],
    }
  }
  if (rawPath.startsWith('/meta/content/')) return { items: [] }

  if (rawPath === '/properties') {
    let items = [...MOCK_PROPERTIES]
    const lt = qs.get('listingType')
    const pt = qs.get('propertyType')
    const bhk = qs.get('bhk')
    const city = qs.get('city')?.toLowerCase()
    const loc = qs.get('locality')?.toLowerCase()
    const builder = qs.get('builder')?.toLowerCase()
    const userId = qs.get('userId')
    const q = qs.get('q')?.toLowerCase()
    const minP = Number(qs.get('minPrice') || 0)
    const maxP = Number(qs.get('maxPrice') || 0)

    if (lt) items = items.filter((p) => p.listingType === lt)
    if (pt) {
      const types = pt.split(',')
      items = items.filter((p) => types.includes(p.propertyType))
    }
    if (bhk) {
      const vals = bhk.split(',').map(Number)
      items = items.filter((p) => p.bhk !== null && (vals.includes(p.bhk) || (vals.includes(5) && p.bhk >= 5)))
    }
    if (city) items = items.filter((p) => p.city.toLowerCase().includes(city))
    if (loc) items = items.filter((p) => p.locality.toLowerCase().includes(loc))
    if (builder) items = items.filter((p) => String(p.extraDetails?.builderName ?? '').toLowerCase().includes(builder))
    if (userId) items = items.filter((p) => p.userId === Number(userId))
    if (minP > 0) items = items.filter((p) => p.price >= minP)
    if (maxP > 0) items = items.filter((p) => p.price <= maxP)
    if (q) {
      items = items.filter((p) =>
        `${p.title} ${p.locality} ${p.city} ${p.description}`.toLowerCase().includes(q),
      )
    }
    return { items, total: items.length, page: 1, pages: 1 }
  }

  const propMatch = /^\/properties\/(\d+)$/.exec(rawPath)
  if (propMatch) {
    const found = MOCK_PROPERTIES.find((p) => p.id === Number(propMatch[1])) ?? MOCK_PROPERTIES[0]
    return { property: found }
  }

  if (rawPath === '/community/posts') {
    let items = [...MOCK_COMMUNITY_POSTS]
    const uid = qs.get('userId')
    if (uid) items = items.filter((p) => p.userId === Number(uid))
    return { items, total: items.length, page: 1, pages: 1 }
  }

  if (rawPath === '/community/users') {
    const q = (qs.get('q') ?? '').trim().replace(/^@+/, '').toLowerCase()
    const items = q
      ? MOCK_COMMUNITY_USERS.filter(
          (u) => u.name.toLowerCase().includes(q) || u.username.toLowerCase().includes(q),
        )
      : []
    return { items }
  }

  const creatorMatch = /^\/community\/creators\/(\d+)$/.exec(rawPath)
  if (creatorMatch) {
    const uid = Number(creatorMatch[1])
    const u = MOCK_COMMUNITY_USERS.find((x) => x.id === uid) ?? MOCK_COMMUNITY_USERS[0]
    return {
      creator: {
        id: u.id,
        name: u.name,
        username: u.username,
        email: '',
        bio: u.bio,
        avatarUrl: u.avatarUrl,
        city: u.city,
        postsCount: MOCK_COMMUNITY_POSTS.filter((p) => p.userId === u.id).length,
        propertiesCount: MOCK_PROPERTIES.filter((p) => p.userId === u.id).length,
        createdAt: u.createdAt,
      },
    }
  }

  const enqMatch = /^\/community\/posts\/(\d+)\/enquiries$/.exec(rawPath)
  if (enqMatch) {
    const pid = Number(enqMatch[1])
    return { items: MOCK_COMMENTS.filter((c) => c.postId === pid) }
  }

  if (rawPath === '/community/posts/my' || rawPath === '/community/posts/saved' || rawPath === '/community/posts/liked') {
    return { items: MOCK_COMMUNITY_POSTS }
  }
  if (rawPath === '/my/properties') {
    return { items: MOCK_PROPERTIES.slice(0, 2) }
  }
  if (rawPath === '/community/saved-ids' || rawPath === '/community/liked-ids') return { ids: [] }
  if (rawPath === '/notifications') return { items: [], unreadCount: 0 }

  return undefined
}
