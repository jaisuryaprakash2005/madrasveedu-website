import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { currentUser, requireAuth, signToken } from '../auth.js';
import { one, run } from '../db.js';
import { HttpError, validate } from '../http.js';
import { toPublicUser } from '../models.js';
import { sendFirebaseVerificationCode, verifyFirebaseIdToken, verifyFirebaseOtpCode } from '../services/firebaseAuth.js';
import { loginInput, registerInput } from '../validation.js';
export const authRouter = Router();
const otpStore = new Map();
function normalizePhone(raw) {
    const digits = raw.replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('91'))
        return digits.slice(2);
    if (digits.length === 11 && digits.startsWith('0'))
        return digits.slice(1);
    return digits;
}
const sendOtpInput = z.object({
    phone: z.string().trim().min(10, 'Enter a valid 10-digit mobile number'),
});
const verifyOtpInput = z.object({
    phone: z.string().trim().min(10, 'Enter a valid 10-digit mobile number'),
    otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit OTP'),
    name: z.string().trim().max(80).optional(),
});
function findOrCreatePhoneUser(phone, name, randomHash) {
    let user = one('SELECT * FROM users WHERE phone = ? OR phone = ? OR phone = ?', phone, `+91${phone}`, `91${phone}`);
    if (!user) {
        const displayName = name?.trim() || `User ${phone.slice(-4)}`;
        const result = run('INSERT INTO users (name, email, phone, password_hash) VALUES (?, ?, ?, ?)', displayName, null, phone, randomHash ?? '');
        user = one('SELECT * FROM users WHERE id = ?', Number(result.lastInsertRowid));
    }
    else if (name?.trim() && user.name !== name.trim()) {
        run('UPDATE users SET name = ? WHERE id = ?', name.trim(), user.id);
        user = { ...user, name: name.trim() };
    }
    if (user.status !== 'active') {
        throw new HttpError(403, 'Your account has been blocked. Please contact support.');
    }
    return user;
}
authRouter.post('/register', async (req, res) => {
    const input = validate(registerInput, req.body);
    if (one('SELECT id FROM users WHERE email = ?', input.email)) {
        throw new HttpError(409, 'An account with this email already exists');
    }
    const hash = await bcrypt.hash(input.password, 10);
    const result = run('INSERT INTO users (name, email, phone, password_hash) VALUES (?, ?, ?, ?)', input.name, input.email, input.phone, hash);
    const user = one('SELECT * FROM users WHERE id = ?', Number(result.lastInsertRowid));
    res.status(201).json({ token: signToken(user.id), user: toPublicUser(user) });
});
authRouter.post('/login', async (req, res) => {
    const input = validate(loginInput, req.body);
    const user = one('SELECT * FROM users WHERE email = ?', input.email);
    if (!user || !(await bcrypt.compare(input.password, user.password_hash))) {
        throw new HttpError(401, 'Incorrect email or password');
    }
    if (user.status !== 'active')
        throw new HttpError(403, 'Your account has been blocked. Please contact support.');
    res.json({ token: signToken(user.id), user: toPublicUser(user) });
});
authRouter.post('/send-otp', async (req, res) => {
    const input = validate(sendOtpInput, req.body);
    const phone = normalizePhone(input.phone);
    if (!/^[6-9]\d{9}$/.test(phone)) {
        throw new HttpError(400, 'Please enter a valid 10-digit Indian mobile number');
    }
    const fbResult = await sendFirebaseVerificationCode(phone);
    if (!fbResult.success || !fbResult.sessionInfo) {
        throw new HttpError(400, fbResult.error || 'Failed to send Firebase SMS OTP.');
    }
    otpStore.set(phone, {
        sessionInfo: fbResult.sessionInfo,
        expiresAt: Date.now() + 5 * 60 * 1000,
        attempts: 0,
    });
    res.json({
        provider: 'firebase',
        message: `OTP sent to +91 ${phone}`,
    });
});
authRouter.post('/verify-otp', async (req, res) => {
    const input = validate(verifyOtpInput, req.body);
    const phone = normalizePhone(input.phone);
    const record = otpStore.get(phone);
    if (!record) {
        throw new HttpError(400, 'OTP expired or not requested. Please request a new OTP.');
    }
    if (Date.now() > record.expiresAt) {
        otpStore.delete(phone);
        throw new HttpError(400, 'OTP has expired. Please request a new OTP.');
    }
    if (record.attempts >= 5) {
        otpStore.delete(phone);
        throw new HttpError(429, 'Too many invalid attempts. Please request a new OTP.');
    }
    const fbVerify = await verifyFirebaseOtpCode(record.sessionInfo, input.otp.trim());
    if (!fbVerify.success) {
        record.attempts += 1;
        throw new HttpError(401, fbVerify.error || 'Invalid or expired Firebase verification code.');
    }
    otpStore.delete(phone);
    const randomHash = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);
    const user = findOrCreatePhoneUser(phone, input.name, randomHash);
    res.json({ token: signToken(user.id), user: toPublicUser(user) });
});
authRouter.post('/firebase-phone-login', async (req, res) => {
    const schema = z.object({
        firebaseToken: z.string().trim().min(10, 'Firebase token is required'),
        phone: z.string().trim().optional(),
        name: z.string().trim().max(80).optional(),
    });
    const input = validate(schema, req.body);
    const verified = await verifyFirebaseIdToken(input.firebaseToken);
    if (!verified.success || !verified.uid) {
        throw new HttpError(401, verified.error || 'Firebase verification failed.');
    }
    const rawPhone = verified.phoneNumber || input.phone || '';
    const phone = normalizePhone(rawPhone);
    if (!/^[6-9]\d{9}$/.test(phone)) {
        throw new HttpError(400, 'Verified Firebase account does not have a valid 10-digit Indian mobile number.');
    }
    const randomHash = await bcrypt.hash(crypto.randomBytes(24).toString('hex'), 10);
    const user = findOrCreatePhoneUser(phone, input.name, randomHash);
    res.json({ token: signToken(user.id), user: toPublicUser(user) });
});
authRouter.patch('/profile', requireAuth, (req, res) => {
    const schema = z.object({
        name: z.string().trim().min(1, 'Name is required').max(80).optional(),
        email: z.string().trim().email('Enter a valid email address').or(z.literal('')).optional(),
    });
    const input = validate(schema, req.body);
    const me = currentUser(req);
    const nextName = input.name?.trim() || me.name;
    const nextEmail = input.email === undefined ? me.email : input.email.trim() || null;
    if (nextEmail) {
        const existing = one('SELECT id FROM users WHERE email = ? AND id != ?', nextEmail, me.id);
        if (existing) {
            throw new HttpError(409, 'This email is already linked to another account.');
        }
    }
    run('UPDATE users SET name = ?, email = ? WHERE id = ?', nextName, nextEmail, me.id);
    const updated = one('SELECT * FROM users WHERE id = ?', me.id);
    res.json({ user: toPublicUser(updated) });
});
authRouter.get('/me', requireAuth, (req, res) => {
    res.json({ user: toPublicUser(currentUser(req)) });
});
