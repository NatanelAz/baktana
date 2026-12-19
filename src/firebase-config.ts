// Firebase web config: public by design (security comes from firestore.rules).
// Paste the object from Firebase console → Project settings → Your apps → Web app.
import type { FirebaseOptions } from 'firebase/app';

export const firebaseConfig: FirebaseOptions | null = null;

// Public VAPID key for Web Push (the private key lives only in GitHub Secrets).
export const VAPID_PUBLIC_KEY = '';
