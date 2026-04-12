// Browser-compatible cryptographic functions using Web Crypto API

const ALGORITHM = 'AES-GCM';
const KEY_LENGTH = 256;
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 128;

export interface KeyPair {
  publicKey: string;
  privateKey: string;
}

export interface EncryptedMessage {
  ciphertext: string;
  iv: string;
  authTag: string;
  senderKeyFingerprint: string;
  timestamp: number;
}

// Convert ArrayBuffer to Base64
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  bytes.forEach(byte => binary += String.fromCharCode(byte));
  return btoa(binary);
}

// Convert Base64 to ArrayBuffer
function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

// Generate RSA key pair for asymmetric encryption
export async function generateKeyPair(): Promise<KeyPair> {
  const keyPair = await crypto.subtle.generateKey(
    {
      name: 'RSA-OAEP',
      modulusLength: 4096,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['encrypt', 'decrypt']
  );

  const publicKey = await crypto.subtle.exportKey('spki', keyPair.publicKey);
  const privateKey = await crypto.subtle.exportKey('pkcs8', keyPair.privateKey);

  return {
    publicKey: arrayBufferToBase64(publicKey),
    privateKey: arrayBufferToBase64(privateKey),
  };
}

// Generate a random session key (symmetric)
export async function generateSessionKey(): Promise<CryptoKey> {
  return await crypto.subtle.generateKey(
    {
      name: ALGORITHM,
      length: KEY_LENGTH,
    },
    true,
    ['encrypt', 'decrypt']
  );
}

// Derive a key from password using PBKDF2
export async function deriveKey(password: string, salt: ArrayBuffer): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: ALGORITHM, length: KEY_LENGTH },
    true,
    ['encrypt', 'decrypt']
  );
}

// Encrypt with symmetric key
export async function encryptWithKey(
  plaintext: string,
  key: CryptoKey
): Promise<{ ciphertext: string; iv: string; authTag: string }> {
  const encoder = new TextEncoder();
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));

  const encrypted = await crypto.subtle.encrypt(
    {
      name: ALGORITHM,
      iv: iv,
    },
    key,
    encoder.encode(plaintext)
  );

  // Extract auth tag (last 16 bytes)
  const encryptedArray = new Uint8Array(encrypted);
  const ciphertext = encryptedArray.slice(0, -16);
  const authTag = encryptedArray.slice(-16);

  return {
    ciphertext: arrayBufferToBase64(ciphertext.buffer),
    iv: arrayBufferToBase64(iv.buffer),
    authTag: arrayBufferToBase64(authTag.buffer),
  };
}

// Decrypt with symmetric key
export async function decryptWithKey(
  ciphertext: string,
  iv: string,
  authTag: string,
  key: CryptoKey
): Promise<string> {
  const ivBuffer = base64ToArrayBuffer(iv);
  const ciphertextBuffer = base64ToArrayBuffer(ciphertext);
  const authTagBuffer = base64ToArrayBuffer(authTag);

  // Combine ciphertext and auth tag
  const combined = new Uint8Array(ciphertextBuffer.byteLength + authTagBuffer.byteLength);
  combined.set(new Uint8Array(ciphertextBuffer), 0);
  combined.set(new Uint8Array(authTagBuffer), ciphertextBuffer.byteLength);

  const decrypted = await crypto.subtle.decrypt(
    {
      name: ALGORITHM,
      iv: new Uint8Array(ivBuffer),
    },
    key,
    combined
  );

  const decoder = new TextDecoder();
  return decoder.decode(decrypted);
}

// Hybrid encryption: encrypt message with session key, then encrypt session key with recipient's public key
export async function hybridEncrypt(
  plaintext: string,
  recipientPublicKey: string
): Promise<EncryptedMessage> {
  const sessionKey = await generateSessionKey();
  const { ciphertext, iv, authTag } = await encryptWithKey(plaintext, sessionKey);

  // Encrypt the session key with recipient's public key
  const publicKeyBuffer = base64ToArrayBuffer(recipientPublicKey);
  const publicKey = await crypto.subtle.importKey(
    'spki',
    publicKeyBuffer,
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    true,
    ['encrypt']
  );

  const exportedSessionKey = await crypto.subtle.exportKey('raw', sessionKey);
  const encryptedKey = await crypto.subtle.encrypt(
    { name: 'RSA-OAEP' },
    publicKey,
    exportedSessionKey
  );

  const fingerprint = await computeKeyFingerprint(recipientPublicKey);

  return {
    ciphertext,
    iv,
    authTag,
    senderKeyFingerprint: fingerprint,
    timestamp: Date.now(),
  };
}

// Hybrid decryption: decrypt session key with private key, then decrypt message
export async function hybridDecrypt(
  encryptedMessage: EncryptedMessage,
  privateKey: string
): Promise<string> {
  throw new Error('Use group encryption for messages');
}

// Generate SHA-256 hash of a message
export async function generateMessageHash(message: string): Promise<string> {
  const encoder = new TextEncoder();
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoder.encode(message));
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Generate a group key for symmetric encryption
export async function generateGroupKey(): Promise<{ key: CryptoKey; keyId: string }> {
  const key = await generateSessionKey();
  const exportedKey = await crypto.subtle.exportKey('raw', key);
  const hashBuffer = await crypto.subtle.digest('SHA-256', exportedKey);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const keyId = hashArray.map(b => b.toString(16).padStart(2, '0')).join('').substring(0, 16);
  
  return { key, keyId };
}

// Encrypt with group key
export async function groupEncrypt(
  plaintext: string,
  groupKey: CryptoKey
): Promise<{ ciphertext: string; iv: string; authTag: string }> {
  return await encryptWithKey(plaintext, groupKey);
}

// Decrypt with group key
export async function groupDecrypt(
  ciphertext: string,
  iv: string,
  authTag: string,
  groupKey: CryptoKey
): Promise<string> {
  return await decryptWithKey(ciphertext, iv, authTag, groupKey);
}

// Compute fingerprint of a public key
export async function computeKeyFingerprint(publicKey: string): Promise<string> {
  const publicKeyBuffer = base64ToArrayBuffer(publicKey);
  const hashBuffer = await crypto.subtle.digest('SHA-256', publicKeyBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  const fingerprint = hash.substring(0, 32).toUpperCase();
  return fingerprint.match(/.{4}/g)?.join(':') || '';
}
