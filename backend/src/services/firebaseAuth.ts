/**
 * Firebase Phone Number Verification via Google Identity Toolkit REST API.
 */

function getApiKey(): string {
  return process.env.FIREBASE_API_KEY || process.env.REACT_APP_FIREBASE_API_KEY || '';
}

export function formatE164(phone: string): string {
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.startsWith('91') && digits.length === 12) return `+${digits}`;
  return `+${digits}`;
}

export async function sendFirebaseVerificationCode(
  phone: string,
  customToken?: string,
): Promise<{ success: boolean; sessionInfo?: string; error?: string }> {
  const apiKey = getApiKey();
  const phoneNumber = formatE164(phone);

  if (!apiKey) {
    return {
      success: false,
      error: 'FIREBASE_API_KEY is not configured.',
    };
  }

  try {
    const bodyPayload: Record<string, string> = { phoneNumber };
    if (customToken && customToken.trim()) {
      bodyPayload.recaptchaToken = customToken.trim();
    }

    const url = `https://identitytoolkit.googleapis.com/v1/accounts:sendVerificationCode?key=${apiKey}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bodyPayload),
    });

    const data = (await res.json().catch(() => ({}))) as {
      sessionInfo?: string;
      error?: { message?: string };
    };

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
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Network error reaching Firebase Identity Toolkit.',
    };
  }
}

export async function verifyFirebaseOtpCode(
  sessionInfo: string,
  code: string,
): Promise<{ success: boolean; idToken?: string; phoneNumber?: string; localId?: string; error?: string }> {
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

    const data = (await res.json().catch(() => ({}))) as {
      idToken?: string;
      phoneNumber?: string;
      localId?: string;
      error?: { message?: string };
    };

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
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Network error verifying code with Firebase.',
    };
  }
}

export async function verifyFirebaseIdToken(
  idToken: string,
): Promise<{
  success: boolean;
  uid?: string;
  phoneNumber?: string;
  email?: string;
  displayName?: string;
  photoUrl?: string;
  error?: string;
}> {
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

    const data = (await res.json().catch(() => ({}))) as {
      users?: Array<{
        localId?: string;
        phoneNumber?: string;
        email?: string;
        displayName?: string;
        photoUrl?: string;
      }>;
      error?: { message?: string };
    };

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
      email: fbUser.email,
      displayName: fbUser.displayName,
      photoUrl: fbUser.photoUrl,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Network error verifying Firebase token.',
    };
  }
}
