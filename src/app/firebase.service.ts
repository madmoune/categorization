import { Injectable, signal } from '@angular/core';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { firebaseConfig } from './firebase.config';

@Injectable({ providedIn: 'root' })
export class FirebaseService {
  private readonly app = initializeApp(firebaseConfig);
  private readonly auth = getAuth(this.app);
  readonly user = signal<User | null>(null);
  watch(listener: (uid: string | null) => void) {
    return onAuthStateChanged(this.auth, (user) => {
      this.user.set(user);
      listener(user?.uid ?? null);
    });
  }
  async signInWithGoogle() {
    await signInWithPopup(this.auth, new GoogleAuthProvider());
  }
  async signOut() {
    await signOut(this.auth);
  }
  async load(uid: string) {
    const { doc, getFirestore, getDocFromServer } = await import('firebase/firestore');
    const snap = await getDocFromServer(doc(getFirestore(this.app), 'workspaces', uid));
    return snap.exists()
      ? { raw: snap.get('data') as string, revision: snap.get('revision') as number }
      : { raw: null, revision: 0 };
  }
  async save(uid: string, raw: string, revision: number) {
    const { doc, getFirestore, runTransaction } = await import('firebase/firestore');
    const db = getFirestore(this.app);
    const ref = doc(db, 'workspaces', uid);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if ((snap.exists() ? snap.get('revision') : 0) !== revision) throw new Error('conflict');
      tx.set(ref, { data: raw, revision: revision + 1 });
    });
  }
}
