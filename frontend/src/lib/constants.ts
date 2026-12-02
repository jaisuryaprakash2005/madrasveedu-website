export const CITIES = [
  'Chennai',
  'Chengalpattu',
  'Coimbatore',
  'Madurai',
  'Tiruchirappalli',
  'Salem',
  'Kanchipuram',
  'Tiruppur',
  'Vellore',
  'Erode',
  'Thanjavur',
  'Tirunelveli',
  'Dindigul',
  'Cuddalore',
  'Kanyakumari',
  'Nagercoil',
  'Hosur',
  'Karur',
  'Kumbakonam',
  'Bangalore',
  'Puducherry',
] as const

export const CITY_LOCALITIES: Record<string, string[]> = {
  Chennai: [
    'Adyar', 'Alwarpet', 'Ambattur', 'Anna Nagar', 'Ashok Nagar', 'Avadi', 'Besant Nagar', 'Chromepet',
    'ECR', 'Egmore', 'Guindy', 'K.K. Nagar', 'Kilpauk', 'Kodambakkam', 'Madipakkam', 'Medavakkam',
    'Mogappair', 'Mylapore', 'Nungambakkam', 'OMR', 'Pallavaram', 'Pallikaranai', 'Perambur', 'Perungudi',
    'Porur', 'Royapettah', 'Saidapet', 'Sholinganallur', 'T. Nagar', 'Tambaram', 'Thoraipakkam',
    'Valasaravakkam', 'Vadapalani', 'Velachery', 'West Mambalam',
  ],
  Coimbatore: [
    'RS Puram', 'Gandhipuram', 'Saibaba Colony', 'Peelamedu', 'Saravanampatti', 'Race Course',
    'Singanallur', 'Ramanathapuram', 'Vadavalli', 'Kovaipudur', 'Kalapatti', 'Thudiyalur',
  ],
  Madurai: [
    'KK Nagar', 'Anna Nagar', 'Mattuthavani', 'Simmakkal', 'SS Colony', 'Tallakulam',
    'Villapuram', 'Thirunagar', 'Othakadai', 'Iyer Bungalow',
  ],
  Tiruchirappalli: [
    'Thillai Nagar', 'Cantonment', 'KK Nagar', 'Srirangam', 'Crawford', 'Ponmalai',
    'Vayalur Road', 'Kattur', 'Woraiyur',
  ],
  Salem: [
    'Fairlands', 'Alagapuram', 'Hasthampatti', 'Suramangalam', 'Meyyanur', 'Ammapet',
    'Shevapet', 'Junction', 'Kannankurichi',
  ],
  Chengalpattu: [
    'Mahindra World City', 'Maraimalai Nagar', 'Singaperumal Koil', 'Guduvanchery', 'Paranur', 'GST Road',
  ],
  Kanchipuram: [
    'Ennaikaran', 'Little Kanchipuram', 'Walajabad', 'Sriperumbudur', 'Pillayar Palayam',
  ],
  Tiruppur: [
    'Avinashi Road', 'Kangeyam Road', 'Palladam Road', 'Dharapuram Road', 'Angeripalayam',
  ],
  Vellore: [
    'Katpadi', 'Gandhi Nagar', 'Sathuvachari', 'Bagayam', 'Thorapadi', 'Rangapuram',
  ],
  Erode: [
    'Perundurai Road', 'Brough Road', 'Thindal', 'Solar', 'Surampatti', 'Veerappanchatram',
  ],
  Thanjavur: [
    'Medical College Road', 'New Bus Stand', 'Vallam', 'Ramanathan Hospital Road', 'Yagappa Nagar',
  ],
  Tirunelveli: [
    'Palayamkottai', 'Vannarpettai', 'Tirunelveli Town', 'Perumalpuram', 'Maharaja Nagar',
  ],
  Bangalore: [
    'Whitefield', 'Indiranagar', 'Koramangala', 'HSR Layout', 'Electronic City',
    'Jayanagar', 'Marathahalli', 'Hebbal', 'Yelahanka',
  ],
  Puducherry: [
    'White Town', 'Heritage Town', 'Lawspet', 'Muthialpet', 'Auroville', 'ECR Road',
  ],
}

export const CHENNAI_LOCALITIES = CITY_LOCALITIES['Chennai']

export const PROPERTY_TYPES = [
  { value: 'apartment', label: 'Apartment' },
  { value: 'independent_house', label: 'Independent House' },
  { value: 'villa', label: 'Villa' },
  { value: 'plot', label: 'Plot / Land' },
  { value: 'commercial_office', label: 'Office Space' },
  { value: 'commercial_shop', label: 'Shop / Showroom' },
]

export const RESIDENTIAL = ['apartment', 'independent_house', 'villa']
export const COMMERCIAL = ['commercial_office', 'commercial_shop']

export const AMENITIES = [
  'Lift', 'Car Parking', 'Two Wheeler Parking', 'Power Backup', 'Security', 'Water Supply 24x7', 'Gym',
  'Swimming Pool', 'Clubhouse', 'Garden', 'Children Play Area', 'Borewell', 'Terrace', 'Central AC',
  'Gated Layout', 'Corner Plot', 'Main Road Facing', 'Road Access', 'Sea View',
]

export const BUDGETS_SALE = [
  { label: 'Under ₹50 Lac', max: 50_00_000 },
  { label: '₹50 Lac – 1 Cr', min: 50_00_000, max: 1_00_00_000 },
  { label: '₹1 – 2 Cr', min: 1_00_00_000, max: 2_00_00_000 },
  { label: 'Above ₹2 Cr', min: 2_00_00_000 },
]

export const BUDGETS_RENT = [
  { label: 'Under ₹15,000', max: 15_000 },
  { label: '₹15,000 – 30,000', min: 15_000, max: 30_000 },
  { label: '₹30,000 – 60,000', min: 30_000, max: 60_000 },
  { label: 'Above ₹60,000', min: 60_000 },
]
