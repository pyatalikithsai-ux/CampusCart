// src/firebase/db.js
// All Firestore database operations for CampusCart

import {
  doc, getDoc, setDoc, updateDoc, addDoc,
  collection, query, where,
  onSnapshot, serverTimestamp, getDocs,
  increment, runTransaction, writeBatch
} from 'firebase/firestore';
import { db } from './config';

// ═══════════════════════════════════════
// USERS
// ═══════════════════════════════════════

// Create user profile after signup
export async function createUserProfile(uid, data) {
  await setDoc(doc(db, 'USERS', uid), {
    uid,
    name: data.name,
    phone: data.phone,
    rollNumber: data.rollNumber,
    degree: data.degree,
    college: data.college || 'My College',
    rating: 0,
    totalDeliveries: 0,
    totalOrders: 0,
    tipsEarned: 0,
    fcmToken: null,
    createdAt: serverTimestamp(),
  });
}

// Get user profile
export async function getUserProfile(uid) {
  const snap = await getDoc(doc(db, 'USERS', uid));
  return snap.exists() ? snap.data() : null;
}

// Real-time listener — the signed-in user's own profile.
// Fires again when the document is created (signup) or changed (stats).
export function listenToUserProfile(uid, callback, onError) {
  return onSnapshot(
    doc(db, 'USERS', uid),
    (snap) => callback(snap.exists() ? snap.data() : null),
    onError
  );
}

// Update FCM token for push notifications
export async function updateFCMToken(uid, token) {
  await updateDoc(doc(db, 'USERS', uid), { fcmToken: token });
}

// ═══════════════════════════════════════
// RUNNER STATUS
// ═══════════════════════════════════════

// Go live — runner enters canteen/store zone
export async function goLive(uid, zone, durationMinutes = 30, profile = {}) {
  const expiresAt = new Date(Date.now() + durationMinutes * 60 * 1000);
  await setDoc(doc(db, 'RUNNER_STATUS', uid), {
    uid,
    name: profile.name || 'Runner',
    rating: profile.rating || 0,
    totalDeliveries: profile.totalDeliveries || 0,
    isLive: true,
    zoneId: zone.id,
    zoneName: zone.name,
    latitude: zone.lat,
    longitude: zone.lng,
    wentLiveAt: serverTimestamp(),
    expiresAt,
  });
}

// Update runner's live location
export async function updateRunnerLocation(uid, lat, lng) {
  await updateDoc(doc(db, 'RUNNER_STATUS', uid), {
    latitude: lat,
    longitude: lng,
    updatedAt: serverTimestamp(),
  });
}

// Go offline — manual or auto
export async function goOffline(uid) {
  await updateDoc(doc(db, 'RUNNER_STATUS', uid), {
    isLive: false,
    wentOfflineAt: serverTimestamp(),
  });
}

// Extend live time by 30 more minutes
export async function extendLiveTime(uid) {
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
  await updateDoc(doc(db, 'RUNNER_STATUS', uid), { expiresAt });
}

// Real-time listener — all live runners
// Returns unsubscribe function — call it to stop listening
// Real-time listener — a single runner's live status (for map tracking)
export function listenToRunnerStatus(runnerUid, callback) {
  return onSnapshot(doc(db, 'RUNNER_STATUS', runnerUid), (snap) => {
    callback(snap.exists() ? snap.data() : null);
  });
}

// One-time read of a runner's live status — used on app/page load to
// restore "isLive" after a refresh, since that's only ever kept in
// local component state otherwise.
export async function getRunnerStatus(uid) {
  const snap = await getDoc(doc(db, 'RUNNER_STATUS', uid));
  return snap.exists() ? snap.data() : null;
}

export function listenToLiveRunners(callback) {
  const q = query(
    collection(db, 'RUNNER_STATUS'),
    where('isLive', '==', true)
  );
  return onSnapshot(q, (snap) => {
    const runners = snap.docs.map((d) => d.data());
    callback(runners);
  });
}

// ═══════════════════════════════════════
// ORDERS
// ═══════════════════════════════════════

// Create a new order
// data.items: [{ id, name, qty }] — structured list so the runner can mark
// each item available/unavailable at the canteen instead of guessing from text.
export async function createOrder(ordererUid, runnerUid, data) {
  const items = (data.items || []).map((it) => ({
    id: it.id,
    name: it.name,
    qty: it.qty,
    available: null, // null = not checked yet, true = available, false = unavailable
  }));
  const ref = await addDoc(collection(db, 'ORDERS'), {
    ordererUid,
    ordererName: data.ordererName || 'Student',
    runnerUid,
    items,
    itemsText: data.itemsText, // human-readable summary, kept for chat/history previews
    dropLocation: data.dropLocation,
    dropLat: data.dropLat ?? null,
    dropLng: data.dropLng ?? null,
    tipAmount: data.tipAmount,
    paymentMode: data.paymentMode, // 'cash' or 'upi'
    status: 'pending',
    createdAt: serverTimestamp(),
    deliveredAt: null,
  });
  // Keep the orderer's "Orders" count on their profile in sync.
  // Never let a stats failure break a successfully placed order.
  try {
    await updateDoc(doc(db, 'USERS', ordererUid), { totalOrders: increment(1) });
  } catch (e) {
    console.log('totalOrders update failed:', e);
  }
  return ref.id;
}

// Accept order (runner)
// Returns true if accepted, false if the order is no longer pending
// (e.g. the orderer cancelled in the meantime) — checked atomically.
export async function acceptOrder(orderId) {
  const ref = doc(db, 'ORDERS', orderId);
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists() || snap.data().status !== 'pending') return false;
    tx.update(ref, { status: 'accepted', acceptedAt: serverTimestamp() });
    return true;
  });
}

// Decline order (runner) — order stops showing for this runner
// so the orderer knows to pick someone else.
// reason: optional string, e.g. "Item not available" — shown to the orderer
export async function declineOrder(orderId, reason = '') {
  await updateDoc(doc(db, 'ORDERS', orderId), {
    status: 'declined',
    declineReason: reason,
    declinedAt: serverTimestamp(),
  });
}

// Runner marks a single item available/unavailable at the canteen.
// Rewrites the whole items array since Firestore can't patch one array entry in place.
export async function setItemAvailability(orderId, items, itemId, available) {
  const updatedItems = items.map((it) =>
    it.id === itemId ? { ...it, available } : it
  );
  await updateDoc(doc(db, 'ORDERS', orderId), { items: updatedItems });
  return updatedItems;
}

// Mark as picked up (runner bought the items)
export async function markPickedUp(orderId) {
  await updateDoc(doc(db, 'ORDERS', orderId), {
    status: 'picked_up',
    pickedUpAt: serverTimestamp(),
  });
}

// Mark as delivered
// Returns true if this call delivered it, false if it was already delivered
// (so a double-tap can't count the trip / tip twice).
// The order update and the runner's stats update happen together or not at all.
export async function markDelivered(orderId, runnerUid, tipAmount = 0) {
  const orderRef = doc(db, 'ORDERS', orderId);
  const snap = await getDoc(orderRef);
  if (!snap.exists() || snap.data().status === 'delivered') return false;

  const batch = writeBatch(db);
  batch.update(orderRef, {
    status: 'delivered',
    deliveredAt: serverTimestamp(),
  });
  batch.update(doc(db, 'USERS', runnerUid), {
    totalDeliveries: increment(1),
    tipsEarned: increment(Number(tipAmount) || 0),
  });
  await batch.commit();
  return true;
}

// Cancel order
// Only works while the order is still pending. Returns true if cancelled,
// false if the runner already accepted it (checked atomically).
export async function cancelOrder(orderId) {
  const ref = doc(db, 'ORDERS', orderId);
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists() || snap.data().status !== 'pending') return false;
    tx.update(ref, { status: 'cancelled', cancelledAt: serverTimestamp() });
    return true;
  });
}

// Get the orderer's current in-progress order (if any). Used on app/page
// load to resume the tracking screen after a refresh — route params and
// component state don't survive a full page reload, but Firestore still
// has the order, so we look it up directly by uid instead.
export async function getActiveOrderForOrderer(uid) {
  const snap = await getDocs(
    query(
      collection(db, 'ORDERS'),
      where('ordererUid', '==', uid),
      where('status', 'in', ['pending', 'accepted', 'picked_up'])
    )
  );
  const orders = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  if (orders.length === 0) return null;
  orders.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
  return orders[0];
}

// Same idea, for the runner side — the order they're currently working on.
export async function getActiveOrderForRunner(uid) {
  const snap = await getDocs(
    query(
      collection(db, 'ORDERS'),
      where('runnerUid', '==', uid),
      where('status', 'in', ['accepted', 'picked_up'])
    )
  );
  const orders = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  if (orders.length === 0) return null;
  orders.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
  return orders[0];
}

// Real-time listener — specific order status changes
export function listenToOrder(orderId, callback) {
  return onSnapshot(doc(db, 'ORDERS', orderId), (snap) => {
    if (snap.exists()) callback(snap.data());
  });
}

// Real-time listener — incoming orders for a runner
export function listenToIncomingOrders(runnerUid, callback) {
  const q = query(
    collection(db, 'ORDERS'),
    where('runnerUid', '==', runnerUid),
    where('status', '==', 'pending')
  );
  return onSnapshot(q, (snap) => {
    const orders = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    callback(orders);
  });
}

// Get order history for a user
export async function getOrderHistory(uid) {
  // No query-level sorting here: combining where() with a sort needs a
  // Firestore composite index. Sorting newest-first in code avoids that.
  const byNewest = (a, b) =>
    (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0);

  // Orders where user is orderer
  const asOrderer = await getDocs(
    query(collection(db, 'ORDERS'), where('ordererUid', '==', uid))
  );
  // Orders where user is runner
  const asRunner = await getDocs(
    query(collection(db, 'ORDERS'), where('runnerUid', '==', uid))
  );
  return {
    asOrderer: asOrderer.docs.map((d) => ({ id: d.id, ...d.data() })).sort(byNewest),
    asRunner: asRunner.docs.map((d) => ({ id: d.id, ...d.data() })).sort(byNewest),
  };
}

// ═══════════════════════════════════════
// MESSAGES (Chat)
// ═══════════════════════════════════════

// Send a message
export async function sendMessage(orderId, senderUid, text) {
  await addDoc(collection(db, 'MESSAGES'), {
    orderId,
    senderUid,
    text,
    sentAt: serverTimestamp(),
  });
}

// Real-time listener — chat messages for an order
export function listenToMessages(orderId, callback) {
  // No query-level sorting (avoids needing a composite index) — sorted in code.
  const q = query(collection(db, 'MESSAGES'), where('orderId', '==', orderId));
  return onSnapshot(q, (snap) => {
    // Just-sent messages have no server timestamp yet — put them last.
    const ts = (m) => m.sentAt?.toMillis?.() ?? Number.MAX_SAFE_INTEGER;
    const messages = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => ts(a) - ts(b));
    callback(messages);
  });
}

// ═══════════════════════════════════════
// RATINGS
// ═══════════════════════════════════════

// Submit a rating
export async function submitRating(orderId, fromUid, toUid, stars, comment, tags) {
  await addDoc(collection(db, 'RATINGS'), {
    orderId,
    fromUid,
    toUid,
    stars,
    comment,
    tags,
    createdAt: serverTimestamp(),
  });
  // Recalculate runner's average rating
  const ratingsSnap = await getDocs(
    query(collection(db, 'RATINGS'), where('toUid', '==', toUid))
  );
  const allRatings = ratingsSnap.docs.map((d) => d.data().stars);
  const avg = allRatings.reduce((a, b) => a + b, 0) / allRatings.length;
  await updateDoc(doc(db, 'USERS', toUid), {
    rating: Math.round(avg * 10) / 10,
  });
}

// Mark an order as rated so the rating prompt doesn't show again
export async function markOrderRated(orderId) {
  await updateDoc(doc(db, 'ORDERS', orderId), { rated: true });
}