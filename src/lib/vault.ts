/** Encrypts journal entries and their files with a passcode. The passcode itself is never stored. */
export interface Lock { salt: string; iv: string; data: string }
const b64 = (b: ArrayBuffer | Uint8Array) => { const u = b instanceof Uint8Array ? b : new Uint8Array(b); let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const raw = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export { b64 as toBase64, raw as fromBase64 };
export const newSalt = () => b64(crypto.getRandomValues(new Uint8Array(16)));
export async function keyFrom(pass: string, salt: string) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: raw(salt), iterations: 310_000 }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
export async function sealBytes(key: CryptoKey, data: BufferSource) { const iv = crypto.getRandomValues(new Uint8Array(12)); return { iv, data: await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, data) }; }
export const openBytes = (key: CryptoKey, iv: Uint8Array<ArrayBuffer>, data: BufferSource) => crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, data);
export async function seal(key: CryptoKey, salt: string, value: unknown): Promise<Lock> { const r = await sealBytes(key, new TextEncoder().encode(JSON.stringify(value))); return { salt, iv: b64(r.iv), data: b64(r.data) }; }
export async function unseal(key: CryptoKey, l: Lock): Promise<unknown> { return JSON.parse(new TextDecoder().decode(await openBytes(key, raw(l.iv), raw(l.data)))); }
