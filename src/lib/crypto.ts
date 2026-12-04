export const ALGO_MESSAGE = 'AES-256-GCM';
export const ALGO_PBE = 'PBKDF2 + AES-256-GCM';
export const ALGO_HASH = 'SHA-256';

const PBKDF2_ITERATIONS = 310_000;
const SALT_BYTES = 16;
const IV_BYTES = 12;
const FILE_MAGIC = new TextEncoder().encode('CSHD');
export const FILE_EXTENSION = '.cshield';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value.replace(/\s+/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function concat(...parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

function randomBytes(length: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(length));
}

export async function generateAesKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
}

export async function exportKey(key: CryptoKey): Promise<string> {
  const raw = await crypto.subtle.exportKey('raw', key);
  return toBase64(new Uint8Array(raw));
}

async function importKey(keyBase64: string): Promise<CryptoKey> {
  const raw = fromBase64(keyBase64);
  if (raw.length !== 32) throw new Error('Invalid key length');
  return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['decrypt']);
}

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveKey',
  ]);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

async function aesEncrypt(key: CryptoKey, data: Uint8Array): Promise<{ iv: Uint8Array; ct: Uint8Array }> {
  const iv = randomBytes(IV_BYTES);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data));
  return { iv, ct };
}

async function aesDecrypt(key: CryptoKey, iv: Uint8Array, ct: Uint8Array): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct));
}

/** Payload format: base64(iv || ciphertext). */
export async function encryptMessage(text: string): Promise<{ payload: string; keyBase64: string }> {
  const key = await generateAesKey();
  const { iv, ct } = await aesEncrypt(key, encoder.encode(text));
  return { payload: toBase64(concat(iv, ct)), keyBase64: await exportKey(key) };
}

export async function decryptMessage(payload: string, keyBase64: string): Promise<string> {
  const bytes = fromBase64(payload);
  const key = await importKey(keyBase64);
  const plain = await aesDecrypt(key, bytes.subarray(0, IV_BYTES), bytes.subarray(IV_BYTES));
  return decoder.decode(plain);
}

/** Payload format: base64(salt || iv || ciphertext). */
export async function encryptWithPassword(text: string, password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const key = await deriveKey(password, salt);
  const { iv, ct } = await aesEncrypt(key, encoder.encode(text));
  return toBase64(concat(salt, iv, ct));
}

export async function decryptWithPassword(payload: string, password: string): Promise<string> {
  const bytes = fromBase64(payload);
  const salt = bytes.subarray(0, SALT_BYTES);
  const iv = bytes.subarray(SALT_BYTES, SALT_BYTES + IV_BYTES);
  const ct = bytes.subarray(SALT_BYTES + IV_BYTES);
  const key = await deriveKey(password, salt);
  return decoder.decode(await aesDecrypt(key, iv, ct));
}

/** File format: "CSHD" || salt || iv || ciphertext. */
export async function encryptFile(file: File, password: string): Promise<{ blob: Blob; name: string }> {
  const data = new Uint8Array(await file.arrayBuffer());
  const salt = randomBytes(SALT_BYTES);
  const key = await deriveKey(password, salt);
  const { iv, ct } = await aesEncrypt(key, data);
  return {
    blob: new Blob([concat(FILE_MAGIC, salt, iv, ct)], { type: 'application/octet-stream' }),
    name: `${file.name}${FILE_EXTENSION}`,
  };
}

export async function decryptFile(file: File, password: string): Promise<{ blob: Blob; name: string }> {
  const data = new Uint8Array(await file.arrayBuffer());
  const magic = data.subarray(0, FILE_MAGIC.length);
  if (!magic.every((b, i) => b === FILE_MAGIC[i])) throw new Error('Not a CryptoShield file');
  let offset = FILE_MAGIC.length;
  const salt = data.subarray(offset, (offset += SALT_BYTES));
  const iv = data.subarray(offset, (offset += IV_BYTES));
  const ct = data.subarray(offset);
  const key = await deriveKey(password, salt);
  const plain = await aesDecrypt(key, iv, ct);
  const name = file.name.endsWith(FILE_EXTENSION)
    ? file.name.slice(0, -FILE_EXTENSION.length)
    : `${file.name}.decrypted`;
  return { blob: new Blob([plain]), name };
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}
