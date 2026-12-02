export const LISTING_TYPES = ['sale', 'rent'];
export const PROPERTY_TYPES = [
    'apartment',
    'independent_house',
    'villa',
    'plot',
    'commercial_office',
    'commercial_shop',
];
export const FURNISHING = ['unfurnished', 'semi_furnished', 'fully_furnished'];
export const POSTED_BY = ['owner', 'agent', 'builder'];
function parseList(json) {
    try {
        const v = JSON.parse(json);
        return Array.isArray(v) ? v.map(String) : [];
    }
    catch {
        return [];
    }
}
function parseObject(json) {
    if (!json)
        return {};
    try {
        const v = JSON.parse(json);
        return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    }
    catch {
        return {};
    }
}
export function toPublicUser(u) {
    const email = u.email && !u.email.endsWith('@madrasveedu.local') ? u.email : '';
    return { id: u.id, name: u.name, email, phone: u.phone, role: u.role, createdAt: u.created_at };
}
/** Maps a DB row to the API shape. Contact phone is only included when `withContact` is true. */
export function toProperty(r, opts = {}) {
    return {
        id: r.id,
        userId: r.user_id,
        title: r.title,
        description: r.description,
        listingType: r.listing_type,
        propertyType: r.property_type,
        bhk: r.bhk,
        bathrooms: r.bathrooms,
        areaSqft: r.area_sqft,
        price: r.price,
        locality: r.locality,
        city: r.city,
        address: r.address,
        furnishing: r.furnishing,
        amenities: parseList(r.amenities),
        images: parseList(r.images),
        contactName: r.contact_name,
        contactPhone: opts.withContact ? r.contact_phone : null,
        postedBy: r.posted_by,
        status: r.status,
        rejectionReason: r.rejection_reason,
        isFeatured: r.is_featured === 1,
        source: r.source,
        views: r.views,
        reviewedAt: r.reviewed_at,
        extraDetails: parseObject(r.extra_details),
        createdAt: r.created_at,
        updatedAt: r.updated_at,
    };
}
export function imageList(r) {
    return parseList(r.images);
}
