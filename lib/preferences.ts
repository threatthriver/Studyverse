import { useState, useEffect } from 'react';
import { doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';

export function usePreferences<T>(uid: string | undefined, key: string, defaultValue: T) {
  const [value, setValue] = useState<T>(defaultValue);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!uid) return;

    const prefRef = doc(db, "userPreferences", uid);
    const unsubscribe = onSnapshot(prefRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data[key] !== undefined) {
          setValue(data[key]);
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [uid, key]);

  const setPreference = async (newValue: T) => {
    if (!uid) return;
    const prefRef = doc(db, "userPreferences", uid);
    try {
      await setDoc(prefRef, { [key]: newValue }, { merge: true });
      setValue(newValue);
    } catch (err) {
      console.error("Failed to save preference:", err);
    }
  };

  return [value, setPreference, loading] as const;
}
