/*
 * ============================================================
 *  FIREBASE – nastavenie
 * ============================================================
 *  Kým je tu null, appka beží v LOKÁLNOM režime (postup len v zariadení).
 *
 *  Ako to zapnúť (postup je aj v README):
 *   1. https://console.firebase.google.com → Add project
 *   2. Build → Firestore Database → Create database (production mode)
 *   3. Firestore → Rules → vlož obsah súboru firestore.rules → Publish
 *   4. Project settings → Your apps → Web (</>) → zaregistruj appku
 *   5. Skopíruj objekt firebaseConfig sem namiesto null.
 *
 *  Tieto údaje nie sú tajné, môžu byť verejne na GitHube.
 *  Ochranu zabezpečujú pravidlá vo firestore.rules.
 */
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyCX-YTWKunf_PU-EdV97Np6Zhs9LRPU11o",
  authDomain: "pubcrawl-565b6.firebaseapp.com",
  projectId: "pubcrawl-565b6",
  storageBucket: "pubcrawl-565b6.firebasestorage.app",
  messagingSenderId: "889791448044",
  appId: "1:889791448044:web:d0bc3b13dcae095a7eb6c9",
};

/* Príklad:
window.FIREBASE_CONFIG = {
  apiKey: "AIza...",
  authDomain: "best-pubcrawl.firebaseapp.com",
  projectId: "best-pubcrawl",
  storageBucket: "best-pubcrawl.appspot.com",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abc123",
};
*/
