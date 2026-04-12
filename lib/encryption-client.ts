import { 
  generateKeyPair, 
  generateGroupKey, 
  groupEncrypt, 
  groupDecrypt,
  computeKeyFingerprint,
  type KeyPair
} from './encryption';

const STORAGE_KEY = 'studyverse_keys';
const GROUP_KEYS_STORAGE = 'studyverse_group_keys';

export interface UserKeys {
  keyPair: KeyPair;
  fingerprint: string;
  createdAt: number;
}

export interface GroupKeyData {
  keyId: string;
  key: string;
  roomId: string;
  addedAt: number;
}

export async function generateUserKeys(): Promise<UserKeys> {
  const keyPair = await generateKeyPair();
  const fingerprint = await computeKeyFingerprint(keyPair.publicKey);
  
  const keys: UserKeys = {
    keyPair,
    fingerprint,
    createdAt: Date.now()
  };
  
  localStorage.setItem(STORAGE_KEY, JSON.stringify(keys));
  
  return keys;
}

export function getUserKeys(): UserKeys | null {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return null;
  
  try {
    return JSON.parse(stored) as UserKeys;
  } catch {
    return null;
  }
}

export async function getOrCreateUserKeys(): Promise<UserKeys> {
  const existing = getUserKeys();
  if (existing) return existing;
  
  return await generateUserKeys();
}

export async function getPublicKeyFingerprint(): Promise<string> {
  const keys = await getOrCreateUserKeys();
  return keys.fingerprint;
}

export async function getPublicKey(): Promise<string> {
  const keys = await getOrCreateUserKeys();
  return keys.keyPair.publicKey;
}

export async function getPrivateKey(): Promise<string> {
  const keys = await getOrCreateUserKeys();
  return keys.keyPair.privateKey;
}

export function storeGroupKey(roomId: string, keyId: string, key: string): void {
  const existing = getGroupKeys(roomId);
  const updated = [...existing, { keyId, key, roomId, addedAt: Date.now() }];
  localStorage.setItem(`${GROUP_KEYS_STORAGE}_${roomId}`, JSON.stringify(updated));
}

export function getGroupKeys(roomId: string): GroupKeyData[] {
  const stored = localStorage.getItem(`${GROUP_KEYS_STORAGE}_${roomId}`);
  if (!stored) return [];
  
  try {
    return JSON.parse(stored) as GroupKeyData[];
  } catch {
    return [];
  }
}

export function getGroupKey(roomId: string, keyId: string): string | null {
  const keys = getGroupKeys(roomId);
  const keyData = keys.find(k => k.keyId === keyId);
  return keyData?.key || null;
}

export async function createGroupEncryption(roomId: string): Promise<{ keyId: string; key: string }> {
  const { key, keyId } = await generateGroupKey();
  // Export the key for storage
  const exportedKey = await crypto.subtle.exportKey('raw', key);
  const keyBase64 = btoa(String.fromCharCode(...new Uint8Array(exportedKey)));
  storeGroupKey(roomId, keyId, keyBase64);
  return { keyId, key: keyBase64 };
}

export async function encryptGroupMessage(message: string, roomId: string, keyId: string): Promise<{
  ciphertext: string;
  iv: string;
  authTag: string;
  keyId: string;
} | null> {
  const keyBase64 = getGroupKey(roomId, keyId);
  if (!keyBase64) return null;
  
  // Import the key from storage
  const keyBinary = atob(keyBase64);
  const keyBuffer = new Uint8Array(keyBinary.length);
  for (let i = 0; i < keyBinary.length; i++) {
    keyBuffer[i] = keyBinary.charCodeAt(i);
  }
  
  const key = await crypto.subtle.importKey(
    'raw',
    keyBuffer,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
  
  const result = await groupEncrypt(message, key);
  
  return {
    ...result,
    keyId
  };
}

export async function decryptGroupMessage(
  ciphertext: string,
  iv: string,
  authTag: string,
  roomId: string
): Promise<string | null> {
  const keys = getGroupKeys(roomId);
  if (keys.length === 0) return null;
  
  for (const keyData of keys) {
    try {
      // Import the key from storage
      const keyBinary = atob(keyData.key);
      const keyBuffer = new Uint8Array(keyBinary.length);
      for (let i = 0; i < keyBinary.length; i++) {
        keyBuffer[i] = keyBinary.charCodeAt(i);
      }
      
      const key = await crypto.subtle.importKey(
        'raw',
        keyBuffer,
        { name: 'AES-GCM', length: 256 },
        true,
        ['encrypt', 'decrypt']
      );
      
      return await groupDecrypt(ciphertext, iv, authTag, key);
    } catch {
      continue;
    }
  }
  
  return null;
}

export async function verifyKeyFingerprint(publicKey: string, expectedFingerprint: string): Promise<boolean> {
  const computed = await computeKeyFingerprint(publicKey);
  return computed === expectedFingerprint;
}

export async function exportPublicKey(): Promise<string> {
  return await getPublicKey();
}

export function importGroupKey(roomId: string, keyBase64: string): string {
  // Generate keyId from the key data
  const keyId = keyBase64.substring(0, 16);
  storeGroupKey(roomId, keyId, keyBase64);
  return keyId;
}

export function clearGroupKeys(roomId: string): void {
  localStorage.removeItem(`${GROUP_KEYS_STORAGE}_${roomId}`);
}
