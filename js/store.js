/*
 * Úložisko teamu (postup + názov teamu).
 *  - Firebase Firestore (ak je vyplnený js/firebase-config.js): zdieľané pre celý team, živá synchronizácia
 *  - inak localStorage (len v tomto zariadení)
 *
 * Oba režimy majú rovnaké rozhranie:
 *   const store = await window.openStore({ eventId, teamId, key, onChange })
 *   store.add(taskId, delta)                 – pripočíta/odpočíta (atomicky)
 *   store.set(taskId, value)                 – nastaví hodnotu
 *   store.setTeamName(name, { ifEmpty })     – uloží názov teamu; s ifEmpty len ak ešte nie je
 *                                              → { ok: true } alebo { ok: false, existing: "…" }
 *   store.publishScore(name, score)          – zverejní meno a súčet bodov teamu (pre ostatné teamy)
 *   store.close()
 *   window.fetchScores(eventId)              – body všetkých teamov → [{ teamId, name, score }]
 *   store.mode                               – "firebase" | "local"
 * onChange({ counts, teamName }, meta)       – pri každej zmene (aj z iného mobilu)
 */
(function () {
"use strict";

const firebaseConfig = window.FIREBASE_CONFIG;
const FIREBASE_VERSION = "10.12.2";
const SDK = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}`;

async function openStore(opts) {
  if (firebaseConfig) return openFirebaseStore(opts);
  return openLocalStore(opts);
}

const normalizeData = (d) => ({ counts: d?.counts || {}, teamName: d?.teamName || "" });

// ---------- Firebase ----------
let dbPromise = null;

async function getDb() {
  if (!dbPromise) {
    dbPromise = (async () => {
      const { initializeApp } = await import(`${SDK}/firebase-app.js`);
      const fs = await import(`${SDK}/firebase-firestore.js`);
      const app = initializeApp(firebaseConfig);
      return { db: fs.getFirestore(app), fs };
    })();
  }
  return dbPromise;
}

async function openFirebaseStore({ eventId, teamId, key, onChange }) {
  const { db, fs } = await getDb();
  // kolekcia podľa eventu → nový ročník = čistá tabuľa
  const ref = fs.doc(db, "events", eventId, "progress", key);
  const meta = (m) => ({ mode: "firebase", ...m });

  const unsubscribe = fs.onSnapshot(
    ref,
    { includeMetadataChanges: true },
    (snap) => onChange(normalizeData(snap.data()), meta({ pending: snap.metadata.hasPendingWrites, offline: snap.metadata.fromCache })),
    (err) => {
      console.error("Firestore:", err);
      onChange(null, meta({ error: err }));
    }
  );

  const write = (taskId, value) =>
    fs.setDoc(ref, { teamId, counts: { [taskId]: value }, updatedAt: fs.serverTimestamp() }, { merge: true })
      .catch((err) => {
        console.error("Firestore zápis:", err);
        onChange(null, meta({ error: err }));
      });

  return {
    mode: "firebase",
    add: (taskId, delta) => write(taskId, fs.increment(delta)),
    set: (taskId, value) => write(taskId, value),
    // transakcia → ak dvaja potvrdia naraz, vyhrá len prvý a druhý dostane jeho názov
    setTeamName: (name, { ifEmpty = false } = {}) =>
      fs.runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        const existing = snap.data()?.teamName;
        if (ifEmpty && existing) return { ok: false, existing };
        tx.set(ref, { teamId, teamName: name, updatedAt: fs.serverTimestamp() }, { merge: true });
        return { ok: true };
      }),
    // verejné body teamu (pre ostatných – len meno a súčet)
    publishScore: (name, score) =>
      fs.setDoc(fs.doc(db, "events", eventId, "scores", teamId), { name, score, updatedAt: fs.serverTimestamp() })
        .catch((err) => console.warn("scores:", err)),
    close: unsubscribe,
  };
}

// ---------- localStorage ----------
function openLocalStore({ eventId, teamId, key, onChange }) {
  const storageKey = `pubcrawl.${eventId}.team.${key}`;
  const meta = { mode: "local", pending: false };
  const read = () => {
    try {
      return normalizeData(JSON.parse(localStorage.getItem(storageKey)));
    } catch {
      return normalizeData(null);
    }
  };
  const save = (data) => {
    localStorage.setItem(storageKey, JSON.stringify(data));
    onChange(data, meta);
  };

  // zmena v inej karte toho istého prehliadača
  const onStorage = (e) => {
    if (e.key === storageKey) onChange(read(), meta);
  };
  window.addEventListener("storage", onStorage);
  setTimeout(() => onChange(read(), meta), 0);

  return {
    mode: "local",
    add(taskId, delta) {
      const d = read();
      d.counts[taskId] = Math.max(0, (d.counts[taskId] || 0) + delta);
      save(d);
    },
    set(taskId, value) {
      const d = read();
      d.counts[taskId] = value;
      save(d);
    },
    async setTeamName(name, { ifEmpty = false } = {}) {
      const d = read();
      if (ifEmpty && d.teamName) return { ok: false, existing: d.teamName };
      d.teamName = name;
      save(d);
      return { ok: true };
    },
    async publishScore(name, score) {
      const all = readLocalScores(eventId);
      all[teamId] = { name, score };
      localStorage.setItem(`pubcrawl.${eventId}.scores`, JSON.stringify(all));
    },
    close: () => window.removeEventListener("storage", onStorage),
  };
}

// ---------- Reset kód (úplný reset eventu) ----------
// tools/reset_event.py pri resete zapíše nový kód do meta/reset.
// Appka si pri prihlásení kód zapamätá; keď sa zmení, odhlási sa.
// cb(kód) – "" ak reset ešte nebol, null ak sa kód nepodarilo zistiť
async function watchReset(cb) {
  if (!firebaseConfig) {
    setTimeout(() => cb(""), 0);
    return () => {};
  }
  try {
    const { db, fs } = await getDb();
    return fs.onSnapshot(
      fs.doc(db, "meta", "reset"),
      (snap) => cb(snap.data()?.token || ""),
      (err) => {
        console.warn("meta/reset:", err);
        cb(null);
      }
    );
  } catch (err) {
    console.warn("meta/reset:", err);
    cb(null);
    return () => {};
  }
}

// ---------- Body všetkých teamov ----------
// → [{ teamId, name, score }]
function readLocalScores(eventId) {
  try {
    return JSON.parse(localStorage.getItem(`pubcrawl.${eventId}.scores`)) || {};
  } catch {
    return {};
  }
}

async function fetchScores(eventId) {
  if (!firebaseConfig) {
    return Object.entries(readLocalScores(eventId)).map(([teamId, v]) => ({ teamId, ...v }));
  }
  const { db, fs } = await getDb();
  const snap = await fs.getDocs(fs.collection(db, "events", eventId, "scores"));
  return snap.docs.map((d) => ({ teamId: d.id, name: d.data().name, score: d.data().score }));
}

window.openStore = openStore;
window.watchReset = watchReset;
window.fetchScores = fetchScores;
})();
