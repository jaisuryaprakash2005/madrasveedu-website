/**
 * Firebase Phone Number Verification via Google Identity Toolkit REST API.
 */
function getApiKey() {
    return process.env.FIREBASE_API_KEY || process.env.REACT_APP_FIREBASE_API_KEY || '';
}
export function formatE164(phone) {
    const digits = String(phone).replace(/\D/g, '');
    if (digits.length === 10)
        return `+91${digits}`;
    if (digits.startsWith('91') && digits.length === 12)
        return `+${digits}`;
    return `+${digits}`;
}
export async function sendFirebaseVerificationCode(phone, customToken) {
    const apiKey = getApiKey();
    const phoneNumber = formatE164(phone);
    if (!apiKey) {
        return {
            success: false,
            error: 'FIREBASE_API_KEY is not configured.',
        };
    }
    try {
        const bodyPayload = { phoneNumber };
        if (customToken && customToken.trim()) {
            bodyPayload.recaptchaToken = customToken.trim();
        }
        const url = `https://identitytoolkit.googleapis.com/v1/accounts:sendVerificationCode?key=${apiKey}`;
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(bodyPayload),
        });
        const data = (await res.json().catch(() => ({})));
        if (!res.ok || !data.sessionInfo) {
            return {
                success: false,
                error: data.error?.message || `Firebase error HTTP ${res.status}`,
            };
        }
        return {
            success: true,
            sessionInfo: data.sessionInfo,
        };
    }
    catch (err) {
        return {
            success: false,
            error: err instanceof Error ? err.message : 'Network error reaching Firebase Identity Toolkit.',
        };
    }
}
export async function verifyFirebaseOtpCode(sessionInfo, code) {
    const apiKey = getApiKey();
    if (!apiKey || !sessionInfo || !code) {
        return {
            success: false,
            error: 'Firebase API key, sessionInfo, and code are required.',
        };
    }
    try {
        const url = `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPhoneNumber?key=${apiKey}`;
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                sessionInfo,
                code: String(code).trim(),
            }),
        });
        const data = (await res.json().catch(() => ({})));
        if (!res.ok || !data.idToken) {
            return {
                success: false,
                error: data.error?.message || 'Invalid or expired Firebase verification code.',
            };
        }
        return {
            success: true,
            idToken: data.idToken,
            phoneNumber: data.phoneNumber,
            localId: data.localId,
        };
    }
    catch (err) {
        return {
            success: false,
            error: err instanceof Error ? err.message : 'Network error verifying code with Firebase.',
        };
    }
}
export async function verifyFirebaseIdToken(idToken) {
    const apiKey = getApiKey();
    if (!apiKey || !idToken) {
        return { success: false, error: 'Firebase API key and idToken are required.' };
    }
    try {
        const url = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${apiKey}`;
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken }),
        });
        const data = (await res.json().catch(() => ({})));
        const fbUser = data.users?.[0];
        if (!res.ok || !fbUser?.localId) {
            return {
                success: false,
                error: data.error?.message || 'Invalid Firebase ID token.',
            };
        }
        return {
            success: true,
            uid: fbUser.localId,
            phoneNumber: fbUser.phoneNumber,
        };
    }
    catch (err) {
        return {
            success: false,
            error: err instanceof Error ? err.message : 'Network error verifying Firebase token.',
        };
    }
}
