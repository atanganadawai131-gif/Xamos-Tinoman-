import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAiqdVGpuW3Nq9dzO6q30GeMgkLsZ3UlJM",
  authDomain: "abiding-kite-1x6pd.firebaseapp.com",
  projectId: "abiding-kite-1x6pd",
  storageBucket: "abiding-kite-1x6pd.firebasestorage.app",
  messagingSenderId: "164810997359",
  appId: "1:164810997359:web:7be57b94f306e7d848579a"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();
