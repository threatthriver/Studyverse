import { useCallback, useEffect, useState } from 'react';
import {
  getOrCreateUserKeys,
  getPublicKey,
  getPrivateKey,
  getPublicKeyFingerprint,
  createGroupEncryption,
  encryptGroupMessage,
  decryptGroupMessage,
  getGroupKeys,
  storeGroupKey,
  type UserKeys
} from '@/lib/encryption-client';

export interface EncryptedContent {
  ciphertext: string;
  iv: string;
  authTag: string;
  keyId: string;
  senderFingerprint: string;
  timestamp: number;
}

export interface DecryptedMessage {
  id: string;
  text: string;
  senderId: string;
  senderName: string;
  senderPhoto: string;
  timestamp: any;
  isEncrypted: boolean;
  isGroupMessage: boolean;
}

export function useEncryption(roomId?: string) {
  const [keys, setKeys] = useState<UserKeys | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [groupKeyId, setGroupKeyId] = useState<string | null>(null);

  useEffect(() => {
    const loadKeys = async () => {
      const userKeys = await getOrCreateUserKeys();
      setKeys(userKeys);
      setIsReady(true);
    };
    loadKeys();
  }, []);

  useEffect(() => {
    if (roomId) {
      const existingKeys = getGroupKeys(roomId);
      if (existingKeys.length > 0) {
        setGroupKeyId(existingKeys[0].keyId);
      }
    }
  }, [roomId]);

  const getPublicKeyForSharing = useCallback(async () => {
    return await getPublicKey();
  }, []);

  const getMyFingerprint = useCallback(async () => {
    return await getPublicKeyFingerprint();
  }, []);

  const initializeGroupEncryption = useCallback(async (rId: string) => {
    const { keyId } = await createGroupEncryption(rId);
    setGroupKeyId(keyId);
    return keyId;
  }, []);

  const encryptForGroup = useCallback(async (text: string, rId: string): Promise<EncryptedContent | null> => {
    const keys = getGroupKeys(rId);
    let keyId = keys.length > 0 ? keys[0].keyId : null;
    
    if (!keyId) {
      const newKeys = await createGroupEncryption(rId);
      keyId = newKeys.keyId;
    }
    
    const result = await encryptGroupMessage(text, rId, keyId);
    if (result) {
      const fingerprint = await getPublicKeyFingerprint();
      return {
        ...result,
        senderFingerprint: fingerprint,
        timestamp: Date.now()
      };
    }
    return null;
  }, []);

  const decryptFromGroup = useCallback(async (content: EncryptedContent, rId: string): Promise<string | null> => {
    return await decryptGroupMessage(
      content.ciphertext,
      content.iv,
      content.authTag,
      rId
    );
  }, []);

  const addGroupKey = useCallback((rId: string, keyId: string, keyBase64: string) => {
    storeGroupKey(rId, keyId, keyBase64);
    setGroupKeyId(keyId);
  }, []);

  const isGroupEncrypted = useCallback((rId: string): boolean => {
    return getGroupKeys(rId).length > 0;
  }, []);

  return {
    isReady,
    publicKey: keys?.keyPair.publicKey || '',
    fingerprint: keys?.fingerprint || '',
    groupKeyId,
    getPublicKeyForSharing,
    getMyFingerprint,
    initializeGroupEncryption,
    encryptForGroup,
    decryptFromGroup,
    addGroupKey,
    isGroupEncrypted
  };
}

export function useMessageEncryption(roomId?: string) {
  const {
    isReady,
    publicKey,
    fingerprint,
    groupKeyId,
    getPublicKeyForSharing,
    getMyFingerprint,
    initializeGroupEncryption,
    encryptForGroup,
    decryptFromGroup
  } = useEncryption(roomId);

  const encrypt = useCallback(async (text: string): Promise<EncryptedContent | null> => {
    if (!roomId) return null;
    
    const encrypted = await encryptForGroup(text, roomId);
    if (encrypted) {
      const fingerprint = await getMyFingerprint();
      return {
        ...encrypted,
        senderFingerprint: fingerprint,
        timestamp: Date.now()
      };
    }
    return null;
  }, [roomId, encryptForGroup, getMyFingerprint]);

  const decrypt = useCallback(async (content: EncryptedContent): Promise<string | null> => {
    if (!roomId) return null;
    return await decryptFromGroup(content, roomId);
  }, [roomId, decryptFromGroup]);

  return {
    isReady,
    publicKey,
    fingerprint,
    groupKeyId,
    getPublicKeyForSharing,
    initializeGroupEncryption,
    encrypt,
    decrypt
  };
}