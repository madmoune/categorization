// Remplace ces valeurs par celles de Firebase Console > Project settings > Your apps.
export const firebaseConfig = {
  apiKey: 'A_REMPLACER', authDomain: 'A_REMPLACER.firebaseapp.com', projectId: 'A_REMPLACER',
  storageBucket: 'A_REMPLACER.firebasestorage.app', messagingSenderId: 'A_REMPLACER', appId: 'A_REMPLACER',
};
export const firebaseIsConfigured = !Object.values(firebaseConfig).some(value => value === 'A_REMPLACER' || value.includes('A_REMPLACER'));
