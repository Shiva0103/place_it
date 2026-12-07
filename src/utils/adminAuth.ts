import { User } from '../types';

/**
 * Super Admin Cryptographic Authentication Utility
 *
 * Security Rules:
 * 1. Identifier: Gmail 'shivakumarkodityala@gmail' (or 'shivakumarkodityala@gmail.com') OR Mobile '9440987964'
 * 2. Password: Verified strictly via salted SHA-256 cryptographic digest.
 * 3. Zero DB persistence: Plaintext passwords & raw credentials are NEVER saved to Supabase or any database table.
 */

const ADMIN_SALT = 'pickit_super_admin_salt_2026_x9#k!';

// Pre-computed salted SHA-256 cryptographic digests:
const ADMIN_PASSWORD_HASH = 'f14e60d072f1fb26c7e9ca6fa2201581f5be4ff8445d18014f3b9413aae4cbbb';

const VALID_IDENTIFIER_HASHES = new Set([
  '28220102fbb3865f3008c0fd4bced9c2e7a15976bd793d06cf23126a5e6732e6', // shivakumarkodityala@gmail.com
  '7ae3913f561ac32f7e035a030fbed01890162b6307526273779f2e67db6b0b7f', // shivakumarkodityala@gmail
  '0610ccdf2690344816c49be4c37d3534a8bd2f583c6f8f199dd067d0ea279184'  // 9440987964
]);

/**
 * Pure JS FIPS 180-4 SHA-256 fallback (ensures cryptographic verification works even over HTTP LAN IPs)
 */
export function sha256PureJS(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  const H = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
  ];
  const l = bytes.length;
  const totalLen = Math.ceil((l + 9) / 64) * 64;
  const padded = new Uint8Array(totalLen);
  padded.set(bytes);
  padded[l] = 0x80;
  const bitLen = l * 8;
  const view = new DataView(padded.buffer);
  view.setUint32(totalLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(totalLen - 4, bitLen >>> 0, false);

  const ror = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  const w = new Int32Array(64);

  for (let i = 0; i < totalLen; i += 64) {
    for (let t = 0; t < 16; t++) w[t] = view.getInt32(i + t * 4, false);
    for (let t = 16; t < 64; t++) {
      const s0 = ror(w[t - 15], 7) ^ ror(w[t - 15], 18) ^ (w[t - 15] >>> 3);
      const s1 = ror(w[t - 2], 17) ^ ror(w[t - 2], 19) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let t = 0; t < 64; t++) {
      const S1 = ror(e, 6) ^ ror(e, 11) ^ ror(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[t] + w[t]) | 0;
      const S0 = ror(a, 2) ^ ror(a, 13) ^ ror(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + temp1) | 0;
      d = c; c = b; b = a; a = (temp1 + temp2) | 0;
    }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0;
    H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
    H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0;
    H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  return H.map((v) => (v >>> 0).toString(16).padStart(8, '0')).join('');
}

/**
 * Hash a string using Web Crypto API SHA-256 with salt, falling back seamlessly to pure-JS SHA-256
 */
export async function hashCredential(text: string, salt: string = ADMIN_SALT): Promise<string> {
  const payload = salt + text;

  if (typeof window !== 'undefined' && window.crypto && window.crypto.subtle) {
    try {
      const data = new TextEncoder().encode(payload);
      const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
    } catch {
      return sha256PureJS(payload);
    }
  }

  if (typeof globalThis !== 'undefined' && (globalThis as any).crypto?.subtle) {
    try {
      const data = new TextEncoder().encode(payload);
      const hashBuffer = await (globalThis as any).crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
    } catch {
      return sha256PureJS(payload);
    }
  }

  return sha256PureJS(payload);
}

/**
 * Super Admin Profile (No plaintext or hashed password stored here)
 */
export const SUPER_ADMIN_PROFILE: User = {
  id: 'usr-admin-shiva',
  name: 'Shiva Kumar',
  email: 'shivakumarkodityala@gmail.com',
  phone: '+91 94409 87964',
  role: 'super_admin',
  isVerified: true,
  isActive: true,
  avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
  createdAt: '2026-01-01T00:00:00.000Z'
};

/**
 * Check if the given identifier matches the Super Admin's encrypted identifiers
 */
export async function isSuperAdminIdentifier(identifier: string): Promise<boolean> {
  if (!identifier) return false;
  const raw = identifier.trim().toLowerCase();
  const rawDigits = identifier.replace(/\D/g, '');
  const last10 = rawDigits.slice(-10);

  const [hRaw, hDigits, h10] = await Promise.all([
    hashCredential(raw),
    rawDigits ? hashCredential(rawDigits) : Promise.resolve(''),
    last10 && last10.length === 10 ? hashCredential(last10) : Promise.resolve('')
  ]);

  return (
    VALID_IDENTIFIER_HASHES.has(hRaw) ||
    (Boolean(rawDigits) && VALID_IDENTIFIER_HASHES.has(hDigits)) ||
    (Boolean(last10) && VALID_IDENTIFIER_HASHES.has(h10))
  );
}

/**
 * Authenticate Super Admin using cryptographic verification
 */
export async function verifySuperAdminCredentials(
  identifier: string,
  rawPassword: string
): Promise<{ success: boolean; user?: User; error?: string }> {
  if (!identifier || !rawPassword) {
    return { success: false, error: 'Please enter your Super Admin Gmail/Mobile and Password.' };
  }

  // 1. Verify encrypted identifier & password hashes
  const passHash = await hashCredential(rawPassword.trim());
  const isMatched = await isSuperAdminIdentifier(identifier);

  if (!isMatched || passHash !== ADMIN_PASSWORD_HASH) {
    return {
      success: false,
      error: 'Invalid Super Admin Gmail/Mobile or Password. Authorized access only.'
    };
  }

  // Verified successfully! Return profile (clean, with NO password field)
  return {
    success: true,
    user: { ...SUPER_ADMIN_PROFILE }
  };
}
