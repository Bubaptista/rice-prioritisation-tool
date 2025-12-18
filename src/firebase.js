// Firebase Configuration
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDkQxR-1yS88eU34Ibkkwp9OR9KaF2Ia1k",
  authDomain: "rice-tool.firebaseapp.com",
  projectId: "rice-tool",
  storageBucket: "rice-tool.firebasestorage.app",
  messagingSenderId: "621564244872",
  appId: "1:621564244872:web:bee2daaf518f1ad4c3003d",
  measurementId: "G-9FG5HX84FS"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize services
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);

export default app;
