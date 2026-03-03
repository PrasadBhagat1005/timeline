import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
    apiKey: "AIzaSyAsngFA-OhU4VTV57kjFzZ_lNPZVISa5kA",
    authDomain: "smartkart-88a6c.firebaseapp.com",
    databaseURL: "https://smartkart-88a6c-default-rtdb.firebaseio.com",
    projectId: "smartkart-88a6c",
    storageBucket: "smartkart-88a6c.firebasestorage.app",
    messagingSenderId: "914782587187",
    appId: "1:914782587187:web:131d44c0bdc7c3ed541646",
    measurementId: "G-LTKPXXL8YC"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getDatabase(app);
export const storage = getStorage(app);

export default app;