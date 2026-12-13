/*
 * Mapa trasy teamu (Leaflet + OpenStreetMap, bez API kľúča).
 *  - očíslované bary v poradí trasy daného teamu, spojené čiarou
 *  - pri každom bare odkaz "Navigovať" → Google Maps (pešia navigácia z aktuálnej polohy)
 *  - odkaz na celú trasu v Google Maps
 *
 * Rozhranie: window.TeamMap.show(team) – vykreslí trasu (volá sa pri otvorení sekcie Mapa)
 *            window.TeamMap.reset()    – pri odhlásení
 */
(function () {
"use strict";

const CONFIG = window.PUBCRAWL;
let map = null;
let routeLayer = null;
let userMarker = null;
let watchId = null;
let shownTeamId = null;

const escapeHtml = (str) =>
  String(str ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function routeFor(team) {
  const bars = CONFIG.bars || [];
  const ids = Array.isArray(team.route) ? team.route : bars.map((b) => b.id);
  return ids.map((id) => bars.find((b) => b.id === id)).filter(Boolean);
}

// ---------- Google Maps odkazy (fungujú bez API kľúča) ----------
const coord = (b) => `${b.lat},${b.lng}`;

function navigateUrl(bar) {
  return `https://www.google.com/maps/dir/?api=1&destination=${coord(bar)}&travelmode=walking`;
}

function fullRouteUrl(stops) {
  // štart = aktuálna poloha, cieľ = posledný bar, ostatné ako zastávky
  const last = stops[stops.length - 1];
  const waypoints = stops.slice(0, -1).map(coord).join("|");
  return `https://www.google.com/maps/dir/?api=1&destination=${coord(last)}` +
    (waypoints ? `&waypoints=${encodeURIComponent(waypoints)}` : "") + "&travelmode=walking";
}

// ---------- Mapa ----------
function ensureMap() {
  if (map) return map;
  map = L.map("map", { zoomControl: false, attributionControl: true });
  L.control.zoom({ position: "bottomleft" }).addTo(map);

  // OpenStreetMap podklady (bez API kľúča); v tmavom režime ich prefarbí CSS
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);

  document.getElementById("locate").addEventListener("click", toggleLocate);
  return map;
}

function numberIcon(n, last) {
  return L.divIcon({
    className: last ? "stop-marker final" : "stop-marker",
    html: `<span>${n}</span>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
  });
}

function drawRoute(stops) {
  if (routeLayer) routeLayer.remove();
  routeLayer = L.layerGroup().addTo(map);
  const points = stops.map((b) => [b.lat, b.lng]);

  if (points.length > 1) {
    L.polyline(points, { color: getAccent(), weight: 3, opacity: 0.8, dashArray: "6 8" }).addTo(routeLayer);
  }
  stops.forEach((b, i) => {
    L.marker([b.lat, b.lng], { icon: numberIcon(i + 1, i === stops.length - 1 && stops.length > 1), title: b.name, zIndexOffset: i === stops.length - 1 ? 1000 : 0 })
      .bindPopup(`<b>${i + 1}. ${escapeHtml(b.name)}</b>${b.address ? `<br>${escapeHtml(b.address)}` : ""}${b.hours ? `<br>Otvorené: ${escapeHtml(b.hours)}` : ""}<br><a href="${navigateUrl(b)}" target="_blank" rel="noopener">Navigovať</a>`)
      .addTo(routeLayer);
  });

  if (points.length) map.fitBounds(points, { padding: [40, 40], maxZoom: 17 });
}

function getAccent() {
  return getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#e8590c";
}

function renderStops(stops) {
  document.getElementById("stops").innerHTML = stops.length
    ? stops.map((b, i) => `
        <li class="stop ${i === stops.length - 1 && stops.length > 1 ? "final" : ""}" data-i="${i}">
          <span class="stop-num">${i + 1}</span>
          <div class="stop-body">
            <div class="stop-name">${escapeHtml(b.name)}</div>
            ${b.address ? `<div class="stop-addr">${escapeHtml(b.address)}</div>` : ""}
            ${b.hours ? `<div class="stop-hours">Otvorené: ${escapeHtml(b.hours)}</div>` : ""}
            ${b.note ? `<div class="stop-note">${escapeHtml(b.note)}</div>` : ""}
          </div>
          <a class="stop-nav" href="${navigateUrl(b)}" target="_blank" rel="noopener">Navigovať</a>
        </li>`).join("")
    : `<li class="placeholder">Trasa zatiaľ nie je zadaná.</li>`;

  const full = document.getElementById("route-gmaps");
  full.hidden = stops.length < 2;
  if (stops.length) full.href = fullRouteUrl(stops);
}

// klik na bar v zozname → priblížiť na mape
document.addEventListener("click", (e) => {
  const li = e.target.closest(".stop");
  if (!li || e.target.closest("a") || !map || !routeLayer) return;
  const marker = routeLayer.getLayers().filter((l) => l instanceof L.Marker)[Number(li.dataset.i)];
  if (!marker) return;
  map.setView(marker.getLatLng(), 17);
  marker.openPopup();
  document.getElementById("map").scrollIntoView({ behavior: "smooth", block: "center" });
});

// ---------- Moja poloha ----------
function toggleLocate() {
  const btn = document.getElementById("locate");
  if (watchId !== null) {
    navigator.geolocation.clearWatch(watchId);
    watchId = null;
    userMarker?.remove();
    userMarker = null;
    btn.classList.remove("active");
    return;
  }
  if (!navigator.geolocation) return;
  btn.classList.add("active");
  let first = true;
  watchId = navigator.geolocation.watchPosition(
    (pos) => {
      const ll = [pos.coords.latitude, pos.coords.longitude];
      if (!userMarker) {
        userMarker = L.circleMarker(ll, { radius: 8, color: "#fff", weight: 3, fillColor: "#1c7ed6", fillOpacity: 1 }).addTo(map);
      } else userMarker.setLatLng(ll);
      if (first) map.setView(ll, Math.max(map.getZoom(), 16));
      first = false;
    },
    () => {
      btn.classList.remove("active");
      watchId = null;
    },
    { enableHighAccuracy: true }
  );
}

// ---------- Verejné rozhranie ----------
window.TeamMap = {
  show(team) {
    if (typeof L === "undefined") {
      document.getElementById("map").innerHTML = `<p class="placeholder">Mapu sa nepodarilo načítať.</p>`;
      return;
    }
    ensureMap();
    // mapa bola skrytá → prepočítať rozmery
    setTimeout(() => map.invalidateSize(), 0);
    if (shownTeamId === team.id) return;
    shownTeamId = team.id;
    const stops = routeFor(team);
    renderStops(stops);
    setTimeout(() => drawRoute(stops), 0);
  },
  reset() {
    shownTeamId = null;
    if (watchId !== null) toggleLocate();
  },
};
})();
