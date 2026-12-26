import { initializeApp, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';
import { FirebaseStorage, getStorage } from 'firebase/storage';

const firebaseConfig = {
	apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
	authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
	projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
	storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
	messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
	appId: import.meta.env.VITE_FIREBASE_APP_ID_MSG,
};

function getOrInitApp(name?: string) {
	try {
		return name ? getApp(name) : getApp();
	} catch {
		return name ? initializeApp(firebaseConfig, name) : initializeApp(firebaseConfig);
	}
}

// Default app keeps the signed-in owner. Impersonation uses a separate auth store.
const app = getOrInitApp();
const impersonationApp = getOrInitApp('impersonation');

const ownerDb = getFirestore(app);
const ownerStorage = getStorage(app);
const impersonationDb = getFirestore(impersonationApp);
const impersonationStorage = getStorage(impersonationApp);

export const auth = getAuth(app);
export const impersonationAuth = getAuth(impersonationApp);

/**
 * Live bindings: callers keep importing `db` / `storage`.
 * During impersonation these must follow the learner app, otherwise Firestore
 * rules see the owner's uid and chat/notification reads fail.
 */
export let db: Firestore = ownerDb;
export let storage: FirebaseStorage = ownerStorage;

export function bindFirebaseClientToImpersonation(active: boolean): void {
	db = active ? impersonationDb : ownerDb;
	storage = active ? impersonationStorage : ownerStorage;
}
