/* common.js */
import { auth, db } from './firebase-config.js';
import {
  doc, setDoc, getDoc, addDoc, collection, serverTimestamp, query, where, getDocs, orderBy
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
import {
  onAuthStateChanged, signOut
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

/* ---- UI --------------------------------------------------- */
export function mountNav(where, title='Cruise Ship App') {
  const el = document.querySelector(where);
  if (!el) return;
  el.innerHTML = `
    <header class="nav">
      <div class="brand">${title}</div>
      <nav class="nav-right">
        <a href="dashboard.html">Voyager</a>
        <a href="manager.html">Manager</a>
        <a href="headcook.html">Head-Cook</a>
        <a href="supervisor.html">Supervisor</a>
        <a href="admin.html">Admin</a>
        <button id="logoutBtn" class="btn">Logout</button>
      </nav>
    </header>`;
  document.getElementById('logoutBtn')?.addEventListener('click', async () => {
    await signOut(auth);
    window.location.href = 'login.html';
  });
}

/* ---- Auth / Roles ---------------------------------------- */
export function watchUserRole(cb) {
  return onAuthStateChanged(auth, async (user) => {
    if (!user) { cb(null, null); return; }
    const uref = doc(db, 'users', user.uid);
    const snap = await getDoc(uref);
    cb(user, snap.exists() ? snap.data() : null);
  });
}

export async function requireRole(roleArray) {
  return new Promise((resolve) => {
    watchUserRole((user, profile) => {
      if (!user) { window.location.href = 'login.html'; return; }
      const ok = profile && roleArray.includes(profile.role);
      if (!ok) { alert('Unauthorized for this page.'); window.location.href = 'dashboard.html'; return; }
      resolve({ user, profile });
    });
  });
}

/* ---- Logging --------------------------------------------- */
export async function logAction(user, action, details={}) {
  try {
    await addDoc(collection(db, 'logs'), {
      uid: user?.uid || null,
      email: user?.email || null,
      action,
      details,
      ts: serverTimestamp()
    });
  } catch (e) {
    console.warn('logAction failed', e);
  }
}

/* ---- Convenience Queries --------------------------------- */
export const col = (name) => collection(db, name);
export const add = (c, data) => addDoc(collection(db, c), data);
export const getAll = (c) => getDocs(query(collection(db, c), orderBy('createdAt','desc')));
export const nowField = () => ({ createdAt: serverTimestamp(), updatedAt: serverTimestamp() });

export async function getBookingsByType(type) {
  const q = query(collection(db, 'bookings'), where('type', '==', type), orderBy('createdAt','desc'));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}
