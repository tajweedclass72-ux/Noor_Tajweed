import { initializeApp } from 'firebase/app';
import { doc, getFirestore, onSnapshot, setDoc } from 'firebase/firestore';

// TajweedClass Firebase Web App configuration (Spark free plan)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAP5Q3PUgVWFoyBTsGLhoaUo3MZENxlEAw',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'tajweedclass.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'tajweedclass',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'tajweedclass.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '1011182343831',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:1011182343831:web:1446807594194984143bd2',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-J97GBM655J'
};

const app = initializeApp(firebaseConfig);
export const firestore = getFirestore(app);

const ACADEMY_DOC_REF = doc(firestore, 'academy', 'main');

/**
 * Persists the entire academy state to Cloud Firestore (single document
 * keeps reads to 1 per page load — ideal for 2,000+ students on Spark free tier).
 */
export async function saveAcademyToCloud(data) {
  await setDoc(ACADEMY_DOC_REF, {
    announcement: data.announcement,
    teachers: data.teachers,
    classes: data.classes,
    results: data.results,
    notes: data.notes,
    updatedAt: new Date().toISOString()
  });
}

/**
 * Subscribes to real-time updates from Cloud Firestore.
 * Calls `onData` immediately whenever any teacher updates a class, result, note, or roster.
 * If the database document does not exist yet, calls `onEmpty` so the app can seed it once.
 */
export function subscribeToAcademy({ onData, onEmpty, onError }) {
  return onSnapshot(
    ACADEMY_DOC_REF,
    (snapshot) => {
      if (snapshot.exists()) {
        const remote = snapshot.data();
        if (remote && Array.isArray(remote.teachers) && remote.teachers.length) {
          onData(remote);
          return;
        }
      }
      if (onEmpty) onEmpty();
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}
