// Firebase web config: public by design (security comes from firestore.rules).
import type { FirebaseOptions } from 'firebase/app';

export const firebaseConfig: FirebaseOptions | null = {
  apiKey: 'AIzaSyApRoaGqTGO16khkE8weW8jxiV2AxBihVY',
  authDomain: 'baktana-cd90a.firebaseapp.com',
  projectId: 'baktana-cd90a',
  storageBucket: 'baktana-cd90a.firebasestorage.app',
  messagingSenderId: '554163653733',
  appId: '1:554163653733:web:5a857624fd52834deb4a8c',
};

// Public VAPID key for Web Push (the private key lives only in GitHub Secrets).
export const VAPID_PUBLIC_KEY = 'BDHWllcHj6sxCAMVbYgKOwk0bvopZ3b57P-vsav16cJTndXpOi113L2M2725JfjPzdcSUTEtDa6l9DXD3lPNSKI';
