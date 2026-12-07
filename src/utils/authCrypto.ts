import { hashCredential } from './adminAuth';

/**
 * Confidential User Auth Vault
 *
 * Keeps all confidential user password hashes strictly isolated from
 * non-confidential user profile objects (`User`) and Admin UI/DB tables.
 * Admin can manage all non-confidential user profile data, while passwords
 * stay encrypted/hashed client-side (or inside Supabase Auth).
 */

const USER_SALT = 'pickit_user_auth_vault_2026_s7!';
const VAULT_STORAGE_KEY = 'pickit_auth_vault';

// Pre-computed salted SHA-256 hashes for initial accounts (zero plaintext passwords in code/DB)
const INITIAL_PASSWORD_HASHES: Record<string, string> = {
  'usr-vendor-1': '5677dd77bae1766984f2f3a370565f451b7cdbfc72ac23f17feb28aa3889074b', // apollo@pickit.com
  'usr-vendor-2': '5677dd77bae1766984f2f3a370565f451b7cdbfc72ac23f17feb28aa3889074b', // royaltents@pickit.com
  'usr-driver-1': '19f3ef7c0368f9ba84bde5a785d119e22c2aaaaab1b62e09fc99e0fe04d84ce8', // rider@pickit.com
  'usr-cust-1': '25872f88da7626be5bf16793609d9c87f39da85aa0b821fdbc141164e9f253ae'   // rahul@gmail.com
};

function loadVault(): Record<string, string> {
  if (typeof window === 'undefined') return { ...INITIAL_PASSWORD_HASHES };
  try {
    const raw = localStorage.getItem(VAULT_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(INITIAL_PASSWORD_HASHES));
      return { ...INITIAL_PASSWORD_HASHES };
    }
    const parsed = JSON.parse(raw);
    return { ...INITIAL_PASSWORD_HASHES, ...parsed };
  } catch {
    return { ...INITIAL_PASSWORD_HASHES };
  }
}

function saveVault(vault: Record<string, string>): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(vault));
  } catch {
    // ignore storage quota errors gracefully
  }
}

export async function setUserPasswordHash(userId: string, rawPassword: string): Promise<void> {
  if (!userId || !rawPassword) return;
  const hash = await hashCredential(rawPassword, USER_SALT);
  const vault = loadVault();
  vault[userId] = hash;
  saveVault(vault);
}

export async function verifyUserPasswordHash(userId: string, rawPassword: string): Promise<boolean> {
  if (!userId || !rawPassword) return false;
  const vault = loadVault();
  const storedHash = vault[userId];
  if (!storedHash) return false;
  const computed = await hashCredential(rawPassword, USER_SALT);
  return computed === storedHash;
}

export function hasUserPasswordSet(userId: string): boolean {
  const vault = loadVault();
  return Boolean(vault[userId]);
}

export async function changeUserPasswordHash(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<{ success: boolean; error?: string }> {
  if (!newPassword || newPassword.length < 4) {
    return { success: false, error: 'New password must be at least 4 characters long.' };
  }
  const hasExisting = hasUserPasswordSet(userId);
  if (hasExisting) {
    const valid = await verifyUserPasswordHash(userId, currentPassword);
    if (!valid) {
      return { success: false, error: 'Current password is incorrect.' };
    }
  }
  await setUserPasswordHash(userId, newPassword);
  return { success: true };
}

export function removeUserFromVault(userId: string): void {
  const vault = loadVault();
  if (vault[userId]) {
    delete vault[userId];
    saveVault(vault);
  }
}

