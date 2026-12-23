import { Injectable, signal } from '@angular/core';
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { collection, getDocs, getFirestore, query, where } from 'firebase/firestore';
import { firebaseConfig, firebaseIsConfigured } from './firebase.config';

@Injectable({ providedIn: 'root' })
export class FirebaseService {
  readonly user = signal<User | null>(null);
  readonly configured = firebaseIsConfigured;
  private readonly auth = firebaseIsConfigured ? getAuth(initializeApp(firebaseConfig)) : null;
  private readonly db = firebaseIsConfigured ? getFirestore() : null;
  constructor() { if (this.auth) onAuthStateChanged(this.auth, user => this.user.set(user)); }
  async signInWithGoogle() { if (!this.auth) throw new Error('Firebase n’est pas configuré.'); await signInWithPopup(this.auth, new GoogleAuthProvider()); }
  async signOut() { if (this.auth) await signOut(this.auth); }
  async loadItems() { if (!this.db || !this.user()) return []; const snapshot = await getDocs(query(collection(this.db, 'items'), where('ownerId', '==', this.user()!.uid))); return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })); }
}
