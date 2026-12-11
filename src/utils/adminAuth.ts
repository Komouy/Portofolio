// Domain-specific cryptographic salt to prevent rainbow-table and dictionary attacks
const SALT_PREFIX = 'kadalapi_foxrunner_sec_';
const SALT_SUFFIX = '_201007_komouy_vault_v3';

// Salted SHA-256 for default admin PIN '201007'
const DEFAULT_PIN_HASH = '1fcb3454cedfa317bdf688646689ea4af24a2f1b0bd5a7b2684943dab2d1daa6';
const LEGACY_PIN_HASH = '707ff98bce3074eaf5e77a679353b1091999b5b76b7e5f1d4c26f10a04b62107';
const PIN_STORAGE_KEY = 'portfolio_admin_pin_hash';

/** Anti-Brute Force Lockout Constants */
export const MAX_ATTEMPTS_BEFORE_LOCK = 3;
const COOLDOWN_TIER_1 = 30; // 30 seconds
const COOLDOWN_TIER_2 = 120; // 2 minutes
const COOLDOWN_TIER_3 = 300; // 5 minutes

export function getLockoutState(): { isLocked: boolean; remainingSec: number } {
  try {
    const until = parseInt(sessionStorage.getItem('kd_admin_lockout') || '0', 10);
    const now = Date.now();
    if (until > now) {
      return { isLocked: true, remainingSec: Math.ceil((until - now) / 1000) };
    }
  } catch {
    // Ignore storage access errors
  }
  return { isLocked: false, remainingSec: 0 };
}

export function getFailedAttempts(): number {
  try {
    return parseInt(sessionStorage.getItem('kd_admin_attempts') || '0', 10);
  } catch {
    return 0;
  }
}

export function recordFailedAttempt(): number {
  try {
    const cur = getFailedAttempts() + 1;
    sessionStorage.setItem('kd_admin_attempts', cur.toString());
    let duration = 0;
    if (cur >= 5) duration = COOLDOWN_TIER_3;
    else if (cur >= 4) duration = COOLDOWN_TIER_2;
    else if (cur >= 3) duration = COOLDOWN_TIER_1;

    if (duration > 0) {
      const until = Date.now() + duration * 1000;
      sessionStorage.setItem('kd_admin_lockout', until.toString());
      return duration;
    }
    return 0;
  } catch {
    return 0;
  }
}

export function clearLockoutState(): void {
  try {
    sessionStorage.removeItem('kd_admin_attempts');
    sessionStorage.removeItem('kd_admin_lockout');
  } catch {
    // Ignore storage access errors
  }
}

/**
 * Pure JS SHA-256 fallback algorithm to guarantee consistent cryptographic hashing
 * even on insecure origins (HTTP local IPs) where crypto.subtle is restricted.
 */
function pureSha256(ascii: string): string {
  function rightRotate(value: number, amount: number) {
    return (value >>> amount) | (value << (32 - amount));
  }
  const asciiBitLength = ascii.length * 8;
  const words: number[] = [];
  const hash = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const k = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  for (let i = 0; i < asciiBitLength; i += 8) {
    words[i >> 5] |= (ascii.charCodeAt(i / 8) & 0xff) << (24 - (i % 32));
  }
  words[asciiBitLength >> 5] |= 0x80 << (24 - (asciiBitLength % 32));
  words[(((asciiBitLength + 64) >> 9) << 4) + 15] = asciiBitLength;

  const w = new Array(64);
  for (let i = 0; i < words.length; i += 16) {
    let [a, b, c, d, e, f, g, h] = hash;
    for (let j = 0; j < 64; j++) {
      if (j < 16) {
        w[j] = words[i + j] | 0;
      } else {
        const gamma0 = rightRotate(w[j - 15], 7) ^ rightRotate(w[j - 15], 18) ^ (w[j - 15] >>> 3);
        const gamma1 = rightRotate(w[j - 2], 17) ^ rightRotate(w[j - 2], 19) ^ (w[j - 2] >>> 10);
        w[j] = (w[j - 16] + gamma0 + w[j - 7] + gamma1) | 0;
      }
      const ch = (e & f) ^ (~e & g);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const sigma0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22);
      const sigma1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25);
      const t1 = (h + sigma1 + ch + k[j] + w[j]) | 0;
      const t2 = (sigma0 + maj) | 0;
      h = g;
      g = f;
      f = e;
      e = (d + t1) | 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) | 0;
    }
    hash[0] = (hash[0] + a) | 0;
    hash[1] = (hash[1] + b) | 0;
    hash[2] = (hash[2] + c) | 0;
    hash[3] = (hash[3] + d) | 0;
    hash[4] = (hash[4] + e) | 0;
    hash[5] = (hash[5] + f) | 0;
    hash[6] = (hash[6] + g) | 0;
    hash[7] = (hash[7] + h) | 0;
  }

  let result = '';
  for (let i = 0; i < 8; i++) {
    for (let j = 3; j >= 0; j--) {
      const byte = (hash[i] >> (8 * j)) & 255;
      result += (byte < 16 ? '0' : '') + byte.toString(16);
    }
  }
  return result;
}

async function rawSha256(ascii: string): Promise<string> {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    try {
      const buf = new TextEncoder().encode(ascii);
      const hash = await crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(hash))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // Fallback to pure JS implementation
    }
  }
  return pureSha256(ascii);
}

/** Compute salted SHA-256 for admin PIN */
export async function hashPin(pin: string): Promise<string> {
  const salted = `${SALT_PREFIX}${pin.trim()}${SALT_SUFFIX}`;
  return rawSha256(salted);
}

/** Verify PIN against stored hash with backward-compatibility auto-upgrade */
export async function verifyPin(pin: string): Promise<boolean> {
  const trimmed = pin.trim();
  if (!trimmed) return false;
  const saltedHash = await hashPin(trimmed);
  const storedHash = localStorage.getItem(PIN_STORAGE_KEY) || DEFAULT_PIN_HASH;

  if (saltedHash === storedHash) {
    return true;
  }

  if (storedHash === LEGACY_PIN_HASH) {
    const rawLegacy = await rawSha256(trimmed);
    if (rawLegacy === LEGACY_PIN_HASH) {
      localStorage.setItem(PIN_STORAGE_KEY, saltedHash);
      return true;
    }
  }
  return false;
}

/** Validate and update admin PIN without native prompt/alert dialogs */
export async function updateAdminPin(
  currentPin: string,
  newPin: string,
  confirmPin: string
): Promise<{ ok: boolean; error?: string }> {
  const trimmedOld = currentPin.trim();
  const trimmedNew = newPin.trim();
  const trimmedConfirm = confirmPin.trim();

  if (!trimmedOld) {
    return { ok: false, error: 'PIN lama wajib diisi.' };
  }

  const isOldValid = await verifyPin(trimmedOld);
  if (!isOldValid) {
    return { ok: false, error: 'PIN lama salah. Akses ditolak.' };
  }

  if (trimmedNew.length < 6) {
    return { ok: false, error: 'PIN baru minimal 6 karakter.' };
  }

  if (trimmedNew === trimmedOld) {
    return { ok: false, error: 'PIN baru tidak boleh sama dengan PIN lama.' };
  }

  if (trimmedNew !== trimmedConfirm) {
    return { ok: false, error: 'Konfirmasi PIN baru tidak cocok.' };
  }

  const hashedNew = await hashPin(trimmedNew);
  localStorage.setItem(PIN_STORAGE_KEY, hashedNew);
  return { ok: true };
}
