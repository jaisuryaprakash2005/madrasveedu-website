import { z } from 'zod';
import { FURNISHING, LISTING_TYPES, POSTED_BY, PROPERTY_TYPES } from './models.js';
/** Multipart forms send arrays as JSON strings; JSON bodies send real arrays. */
function jsonArray(value) {
    if (value === undefined || value === null || value === '')
        return [];
    if (Array.isArray(value))
        return value;
    if (typeof value === 'string') {
        try {
            return JSON.parse(value);
        }
        catch {
            return value.split(',').map((s) => s.trim()).filter(Boolean);
        }
    }
    return value;
}
function jsonObject(value) {
    if (value === undefined || value === null || value === '')
        return {};
    if (typeof value === 'string') {
        try {
            return JSON.parse(value);
        }
        catch {
            return {};
        }
    }
    return value;
}
const optionalCount = z.preprocess((v) => (v === '' || v === undefined || v === null || v === 'null' ? null : v), z.coerce.number().int().min(0).max(20).nullable());
export const phoneSchema = z
    .string()
    .trim()
    .regex(/^\+?[0-9][0-9\s-]{7,14}$/, 'Enter a valid phone number');
export const propertyInput = z.object({
    title: z.string().trim().min(5, 'Title must be at least 5 characters').max(120),
    description: z.string().trim().max(4000).default(''),
    listingType: z.enum(LISTING_TYPES),
    propertyType: z.enum(PROPERTY_TYPES),
    bhk: optionalCount,
    bathrooms: optionalCount,
    areaSqft: z.coerce.number().int('Area must be a whole number').positive('Area is required').max(10_000_000),
    price: z.coerce.number().int('Price must be a whole number').positive('Price is required').max(10_000_000_000),
    locality: z.string().trim().min(2, 'Locality is required').max(80),
    city: z.string().trim().min(2).max(60).default('Chennai'),
    address: z.string().trim().max(300).default(''),
    furnishing: z.enum(FURNISHING).default('unfurnished'),
    amenities: z.preprocess(jsonArray, z.array(z.string().trim().max(40)).max(30)),
    contactName: z.string().trim().min(2, 'Contact name is required').max(80),
    contactPhone: phoneSchema,
    postedBy: z.enum(POSTED_BY).default('owner'),
    extraDetails: z.preprocess(jsonObject, z.record(z.string(), z.unknown())).default({}),
});
export const keepImagesInput = z.preprocess(jsonArray, z.array(z.string()).max(20));
export const registerInput = z.object({
    name: z.string().trim().min(2, 'Name is required').max(80),
    email: z.email('Enter a valid email').trim().toLowerCase(),
    phone: phoneSchema,
    password: z.string().min(6, 'Password must be at least 6 characters').max(100),
});
export const loginInput = z.object({
    email: z.email('Enter a valid email').trim().toLowerCase(),
    password: z.string().min(1, 'Password is required'),
});
export const enquiryInput = z.object({
    name: z.string().trim().min(2, 'Name is required').max(80),
    email: z.union([z.email('Enter a valid email'), z.literal('')]).default(''),
    phone: phoneSchema,
    message: z.string().trim().max(1000).default(''),
});
