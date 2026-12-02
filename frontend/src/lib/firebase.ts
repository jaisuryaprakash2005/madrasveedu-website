import { getApp, getApps, initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyCNn0pnaLxwv7qia-pApZVhMP8vzR7oKB8',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'probridge-447cc.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'probridge-447cc',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'probridge-447cc.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '145417779758',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:145417779758:web:42b24fb652ebe83a267dbf',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-29NX7FWEL0',
} as const

export const firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig)
export const firebaseAuth = getAuth(firebaseApp)
