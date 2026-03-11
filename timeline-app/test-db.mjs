import { initializeApp } from 'firebase/app';
import { getDatabase, ref, get } from 'firebase/database';

const app = initializeApp({
    apiKey: 'AIzaSyAsngFA-OhU4VTV57kjFzZ_lNPZVISa5kA',
    databaseURL: 'https://smartkart-88a6c-default-rtdb.firebaseio.com',
    projectId: 'smartkart-88a6c'
});
const db = getDatabase(app);

const snap = await get(ref(db, 'profiles'));
console.log('PROFILES:', JSON.stringify(snap.val(), null, 2));
process.exit(0);
