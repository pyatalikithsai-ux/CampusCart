// src/firebase/config.js
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBWy0o5hF6TzVD9hEpsbyNcFMBFV7sAKaU",
  authDomain: "campus-cart-a8f96.firebaseapp.com",
  projectId: "campus-cart-a8f96",
  storageBucket: "campus-cart-a8f96.firebasestorage.app",
  messagingSenderId: "635970080905",
  appId: "1:635970080905:web:370b1b557eef02cbb83658"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export services
export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
