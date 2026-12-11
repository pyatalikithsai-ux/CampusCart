// src/utils/gps.js
// GPS geofencing logic for CampusCart
// Detects when student enters canteen / store zone

// ─────────────────────────────────────────────
// 🔴 SET YOUR COLLEGE CANTEEN GPS COORDINATES
// How to find them: Open Google Maps → long press on canteen → copy coordinates
// ─────────────────────────────────────────────
export const CAMPUS_ZONES = [
  {
    id: 'canteen',
    name: 'Main Canteen',
    emoji: '🍱',
    lat: 17.559246069944795,
    lng: 78.45341289193463,
    radius: 500,   // widened for easier testing — shrink to 100 once GPS is confirmed working
  },
  {
    id: 'store',
    name: 'Stationery Store',
    emoji: '✏️',
    lat: 17.559246069944795,
    lng: 78.45341289193463,
    radius: 500,
  },
];

// ─────────────────────────────────────────────
// Haversine formula — calculates distance between
// two GPS coordinates in metres
// ─────────────────────────────────────────────
export function getDistanceMetres(lat1, lng1, lat2, lng2) {
  const R = 6371000; // Earth radius in metres
  const toRad = (deg) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
    Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) *
    Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // distance in metres
}

// ─────────────────────────────────────────────
// Check which zone (if any) the student is inside
// Returns zone object or null
// ─────────────────────────────────────────────
export function getZoneForLocation(userLat, userLng) {
  for (const zone of CAMPUS_ZONES) {
    const distance = getDistanceMetres(userLat, userLng, zone.lat, zone.lng);
    if (distance <= zone.radius) {
      return { ...zone, distance: Math.round(distance) };
    }
  }
  return null;
}

// ─────────────────────────────────────────────
// Check if student is approaching any zone (within 200m)
// Used to start faster GPS polling
// ─────────────────────────────────────────────
export function isApproachingZone(userLat, userLng) {
  for (const zone of CAMPUS_ZONES) {
    const distance = getDistanceMetres(userLat, userLng, zone.lat, zone.lng);
    if (distance <= 200) return true;
  }
  return false;
}

// ─────────────────────────────────────────────
// Basic GPS spoofing check
// If speed > 50 km/h between two readings, reject
// ─────────────────────────────────────────────
export function isSuspiciousMovement(prevLat, prevLng, prevTime, newLat, newLng, newTime) {
  const distanceMetres = getDistanceMetres(prevLat, prevLng, newLat, newLng);
  const timeSeconds = (newTime - prevTime) / 1000;
  const speedKmH = (distanceMetres / timeSeconds) * 3.6;
  return speedKmH > 50; // flag if moving faster than 50 km/h
}
