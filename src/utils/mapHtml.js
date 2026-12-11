// src/utils/mapHtml.js
// Builds the map HTML page shared by the web (iframe) and native
// (WebView) live-tracking map — one HTML string, two hosts.
//
// Uses Leaflet + OpenStreetMap tiles (free, no API key) for rendering,
// and the public OSRM demo server (router.project-osrm.org) to draw the
// actual road route between runner and orderer instead of a straight
// "as the crow flies" line. No turn-by-turn animation is needed here —
// we just draw the route once and drop a marker at each end.
//
// If you outgrow the public OSRM demo server (rate-limited, not for
// production traffic), point OSRM_BASE_URL at your own OSRM instance —
// see https://project-osrm.org/docs/v5.24.0/api/ for hosting docs.
export const OSRM_BASE_URL = 'https://router.project-osrm.org';

const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';

// ── Safety helpers ───────────────────────────────────────────
// Runner names and coordinates come from Firestore, i.e. from other users.
// They get written into the map page's JavaScript, so they must never be
// pasted in raw — a crafted name could otherwise run code on other
// people's devices.
const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};
const escHtml = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
// Embeds a value as a safe JS string literal (tooltips render as HTML, so
// HTML-escape first, then JSON-encode).
const jsStr = (s) =>
  JSON.stringify(escHtml(s))
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');

const BASE_STYLE = `
  html, body, #map { height: 100%; margin: 0; padding: 0; background: #eef2f5; }
  .runner-label {
    background: #1C1C1C; color: #fff; font-size: 11px; font-weight: 700;
    padding: 3px 8px; border-radius: 10px; white-space: nowrap;
    box-shadow: 0 2px 8px rgba(0,0,0,0.25);
  }
  .emoji-pin { font-size: 26px; line-height: 1; text-align: center; transform: translate(-50%, -50%); }
  .emoji-pin.you-pin { font-size: 20px; }
`;

export function buildMapHtml(opts) {
  const runnerLat = num(opts.runnerLat);
  const runnerLng = num(opts.runnerLng);
  const hasYou = opts.youLat != null && opts.youLng != null;
  const youLat = num(opts.youLat);
  const youLng = num(opts.youLng);
  const safeName = jsStr(opts.runnerName || 'Runner');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="initial-scale=1.0, width=device-width">
  <link rel="stylesheet" href="${LEAFLET_CSS}" />
  <style>${BASE_STYLE}</style>
</head>
<body>
  <div id="map"></div>
  <script src="${LEAFLET_JS}"></script>
  <script>
    var map = L.map('map', { zoomControl: true, attributionControl: false }).setView([${runnerLat}, ${runnerLng}], 17);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(map);

    var runnerIcon = L.divIcon({ className: '', html: '<div class="emoji-pin">🛵</div>', iconSize: [30, 30] });
    var runnerMarker = L.marker([${runnerLat}, ${runnerLng}], { icon: runnerIcon, zIndexOffset: 100 }).addTo(map);
    runnerMarker.bindTooltip(${safeName}, { permanent: false, direction: 'top', className: 'runner-label', offset: [0, -14] });

    ${hasYou ? `
    var youIcon = L.divIcon({ className: '', html: '<div class="emoji-pin you-pin">📍</div>', iconSize: [24, 24] });
    var youMarker = L.marker([${youLat}, ${youLng}], { icon: youIcon, zIndexOffset: 50 }).addTo(map);

    var bounds = L.latLngBounds([[${runnerLat}, ${runnerLng}], [${youLat}, ${youLng}]]);
    map.fitBounds(bounds, { padding: [60, 60] });

    function drawStraightFallback() {
      // OSRM unreachable, rate-limited, or found no route on the road
      // graph (common on campuses — footpaths between buildings often
      // aren't mapped as "drivable" roads) — fall back to a simple
      // dashed straight line so the UI still shows direction.
      L.polyline([[${runnerLat}, ${runnerLng}], [${youLat}, ${youLng}]], {
        color: '#FF5200',
        weight: 3,
        opacity: 0.8,
        dashArray: '8, 8',
      }).addTo(map);
    }

    // Ask OSRM for the actual route so the line follows paths/streets
    // instead of cutting straight across campus. "foot" profile fits
    // a campus runner far better than "driving".
    fetch('${OSRM_BASE_URL}/route/v1/foot/${runnerLng},${runnerLat};${youLng},${youLat}?overview=full&geometries=geojson')
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var route = data && data.routes && data.routes[0];
        if (!route) {
          drawStraightFallback();
          return;
        }
        var latlngs = route.geometry.coordinates.map(function (c) { return [c[1], c[0]]; });
        L.polyline(latlngs, {
          color: '#FF5200',
          weight: 4,
          opacity: 0.9,
          lineCap: 'round',
        }).addTo(map);
      })
      .catch(function () {
        drawStraightFallback();
      });
    ` : ''}
  </script>
</body>
</html>`;
}

// ─────────────────────────────────────────────
// Home-screen map — shows every currently-live runner at once,
// plus the viewer's own "You" pin. This is what renders inline on
// the home screen (no "view map" tap needed), Rapido/Swiggy-style.
// ─────────────────────────────────────────────
export function buildRunnersMapHtml({ runners = [], youLat: rawYouLat, youLng: rawYouLng, centerLat, centerLng }) {
  const hasYou = rawYouLat != null && rawYouLng != null;
  const youLat = num(rawYouLat);
  const youLng = num(rawYouLng);

  const validRunners = runners.filter(
    (r) =>
      r.latitude != null && r.longitude != null &&
      Number.isFinite(Number(r.latitude)) && Number.isFinite(Number(r.longitude))
  );

  const center = hasYou
    ? { lat: youLat, lng: youLng }
    : {
        lat: num(centerLat ?? validRunners[0]?.latitude),
        lng: num(centerLng ?? validRunners[0]?.longitude),
      };

  const markersJs = validRunners
    .map((r) => `
      (function() {
        var icon = L.divIcon({ className: '', html: '<div class="emoji-pin">🛵</div>', iconSize: [28, 28] });
        var m = L.marker([${num(r.latitude)}, ${num(r.longitude)}], { icon: icon, zIndexOffset: 100 }).addTo(map);
        bounds.extend(m.getLatLng());
      })();
    `)
    .join('\n');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="initial-scale=1.0, width=device-width">
  <link rel="stylesheet" href="${LEAFLET_CSS}" />
  <style>${BASE_STYLE}</style>
</head>
<body>
  <div id="map"></div>
  <script src="${LEAFLET_JS}"></script>
  <script>
    var map = L.map('map', { zoomControl: false, attributionControl: false }).setView([${center.lat}, ${center.lng}], 16);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(map);

    var bounds = L.latLngBounds([]);

    ${hasYou ? `
    var youIcon = L.divIcon({ className: '', html: '<div class="emoji-pin you-pin">📍</div>', iconSize: [22, 22] });
    var youMarker = L.marker([${youLat}, ${youLng}], { icon: youIcon, zIndexOffset: 50 }).addTo(map);
    bounds.extend(youMarker.getLatLng());
    ` : ''}

    ${markersJs}

    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 17 });
    }
  </script>
</body>
</html>`;
}
