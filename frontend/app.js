const MAX_DEST = 6;
const COLORS = ["#D8CFBC", "#FFFBF4", "#A59D86", "#ECE4D1", "#8D8770", "#C3BBA3"];
const RING_LEN = 163.36;
const TITLES = { nav: "Navigasi", graph: "Data graph", algo: "Algoritma", about: "Tentang proyek" };

const state = { nodes: {}, start: null, dests: [], anim: null, totals: { order: null, greedy: null } };
const $ = (id) => document.getElementById(id);
const fmt = (n) => n.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") e.className = v;
    else if (k === "style") e.style.cssText = v;
    else e.setAttribute(k, v);
  }
  e.append(...kids);
  return e;
}
const map = L.map("map").setView([-7.283, 112.795], 14);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: "&copy; kontributor OpenStreetMap",
}).addTo(map);

const edgeLayer = L.layerGroup().addTo(map);
const routeLayer = L.layerGroup().addTo(map);
const badgeLayer = L.layerGroup().addTo(map);
const nodeLayer = L.layerGroup().addTo(map);

function setStatus(text, isError = false) {
  const el = $("status");
  el.textContent = text;
  el.classList.toggle("error", isError);
}

async function loadGraph() {
  const res = await fetch("/api/graph");
  const data = await res.json();
  data.nodes.forEach((n) => (state.nodes[n.id] = n));

  data.edges.forEach((e) => {
    const a = state.nodes[e.a], b = state.nodes[e.b];
    const line = L.polyline([[a.lat, a.lng], [b.lat, b.lng]], { color: "#6D6A5A", weight: 2, opacity: .8, className: "edge-line" });
    line.bindTooltip(fmt(e.km), { permanent: true, direction: "center", className: "edge-label" });
    line.addTo(edgeLayer);
  });

  data.nodes.forEach((n) => {
    const m = L.circleMarker([n.lat, n.lng], { radius: 9, color: "#11120D", weight: 2, fillColor: "#fff", fillOpacity: 1, className: "node-dot" });
    m.bindTooltip(n.name, { permanent: true, direction: "bottom", offset: [0, 6], className: "node-label" });
    m.on("click", () => selectNode(n.id));
    m.addTo(nodeLayer);
  });

  renderGraphTables(data);
}

function renderGraphTables(data) {
  const degree = {};
  data.edges.forEach((e) => {
    degree[e.a] = (degree[e.a] || 0) + 1;
    degree[e.b] = (degree[e.b] || 0) + 1;
  });
  const nodes = $("g-nodes"), edges = $("g-edges");
  nodes.replaceChildren();
  edges.replaceChildren();
  data.nodes.forEach((n) => {
    nodes.append(h("tr", {},
      h("td", {}, n.name),
      h("td", {}, `${n.lat.toFixed(4)}, ${n.lng.toFixed(4)}`),
      h("td", { class: "num" }, String(degree[n.id] || 0))));
  });
  data.edges.forEach((e) => {
    edges.append(h("tr", {},
      h("td", {}, `${state.nodes[e.a].name} ↔ ${state.nodes[e.b].name}`),
      h("td", { class: "num" }, fmt(e.km))));
  });
}

function selectNode(id) {
  clearRoute();
  if (id === state.start || state.dests.includes(id)) {
    setStatus("Titik itu sudah dipilih. Tekan Ulang untuk mulai dari awal.", true);
    return;
  }
  if (!state.start) {
    state.start = id;
    setStatus("Sekarang klik titik antar pertama.");
  } else if (state.dests.length < MAX_DEST) {
    state.dests.push(id);
    setStatus(`${state.dests.length} titik antar dipilih. Tambah lagi atau jalankan rute.`);
  } else {
    setStatus(`Maksimal ${MAX_DEST} titik antar.`, true);
  }
  drawBadges(state.dests);
  updateButtons();
  updateStats(null);
}

function drawBadges(destOrder) {
  badgeLayer.clearLayers();
  if (state.start) addBadge(state.start, "J", "start");
  destOrder.forEach((id, i) => addBadge(id, String(i + 1), ""));
}

function addBadge(id, text, cls) {
  const n = state.nodes[id];
  L.marker([n.lat, n.lng], {
    icon: L.divIcon({ className: "", html: `<div class="badge ${cls}">${text}</div>`, iconSize: [26, 26], iconAnchor: [13, 13] }),
    interactive: false,
  }).addTo(badgeLayer);
}

function updateButtons() {
  const ready = state.start && state.dests.length >= 1;
  ["btn-order", "btn-greedy", "btn-compare"].forEach((id) => ($(id).disabled = !ready));
}

function updateStats(r) {
  const s = state.start && state.nodes[state.start];
  $("st-start").textContent = s ? s.name : "Belum dipilih";
  $("st-start-sub").textContent = s ? "Titik jemput kurir" : "Klik satu tempat di peta";
  $("st-dests").textContent = `${state.dests.length} / ${MAX_DEST}`;
  document.querySelectorAll("#st-dots span").forEach((d, i) => d.classList.toggle("on", i < state.dests.length));

  $("st-total").textContent = r ? fmt(r.total_km) + " km" : "—";
  $("st-total-sub").textContent = r ? (r.mode === "order" ? "Sesuai urutan" : "Otomatis (Greedy)") : "Jalankan rute untuk melihat jarak";
  const bars = $("st-bars");
  bars.replaceChildren();
  if (r) {
    const max = Math.max(...r.legs.map((l) => l.distance_km));
    r.legs.forEach((l, i) => bars.append(h("span", { class: "leg-bg-" + (i % COLORS.length), style: `height:${Math.max(14, (l.distance_km / max) * 100)}%` })));
  }
}

function setRing(key, value, max) {
  $("val-" + key).textContent = value == null ? "—" : fmt(value);
  $("ring-" + key).style.strokeDashoffset = String(RING_LEN * (1 - (value == null ? 0 : value / max)));
}

function updatePills() {
  const { order, greedy } = state.totals;
  const max = Math.max(order ?? 0, greedy ?? 0) || 1;
  setRing("order", order, max);
  setRing("greedy", greedy, max);
}

async function post(url, body) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Terjadi kesalahan.");
  return data;
}

async function run(mode) {
  try {
    const r = await post("/api/route", { start: state.start, destinations: state.dests, mode });
    showRoute(r);
    state.totals[mode] = r.total_km;
    updatePills();
  } catch (e) {
    setStatus(e.message, true);
  }
}

async function compare() {
  try {
    const r = await post("/api/compare", { start: state.start, destinations: state.dests });
    showRoute(r.greedy);
    state.totals = { order: r.order.total_km, greedy: r.greedy.total_km };
    updatePills();
    const diff = r.order.total_km - r.greedy.total_km;
    const el = $("compare");
    el.hidden = false;
    el.textContent =
      `Sesuai urutan: ${fmt(r.order.total_km)} km. Greedy: ${fmt(r.greedy.total_km)} km. ` +
      (Math.abs(diff) < 0.005
        ? "Keduanya sama panjang."
        : diff > 0
        ? `Greedy lebih pendek ${fmt(diff)} km.`
        : `Urutan Anda lebih pendek ${fmt(-diff)} km. Greedy tidak selalu optimal.`);
  } catch (e) {
    setStatus(e.message, true);
  }
}

function showRoute(r) {
  clearRouteVisual();
  const name = (id) => state.nodes[id].name;
  const allCoords = [];

  drawBadges(r.order);
  r.legs.forEach((leg, i) => {
    const color = COLORS[i % COLORS.length];
    L.polyline(leg.coords, { color: "#ffffff", weight: 11, opacity: .9, interactive: false, className: "leg-casing" }).addTo(routeLayer);
    L.polyline(leg.coords, { color, weight: 6, opacity: 1, interactive: false, className: "leg-" + (i % COLORS.length) }).addTo(routeLayer);
    allCoords.push(...(i === 0 ? leg.coords : leg.coords.slice(1)));
  });

  $("result-title").textContent = (r.mode === "order" ? "Sesuai urutan: " : "Otomatis (Greedy): ") + fmt(r.total_km) + " km";
  const rows = $("result-rows");
  rows.replaceChildren();
  r.legs.forEach((leg, i) => {
    const tr = document.createElement("tr");
    const c1 = document.createElement("td");
    const dot = document.createElement("span");
    dot.className = "swatch leg-bg-" + (i % COLORS.length);
    c1.append(dot, `${name(leg.from)} → ${name(leg.to)}`);
    const c2 = document.createElement("td");
    c2.textContent = leg.path.map(name).join(" → ");
    const c3 = document.createElement("td");
    c3.className = "num";
    c3.textContent = fmt(leg.distance_km);
    tr.append(c1, c2, c3);
    rows.append(tr);
  });
  $("result-total").textContent = fmt(r.total_km);
  $("result").hidden = false;

  updateStats(r);
  setStatus(`Urutan kunjungan: ${r.order.map(name).join(" → ")}`);
  map.fitBounds(allCoords, { padding: [60, 60] });
  animateCourier(allCoords);
}

function animateCourier(coords) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || coords.length < 2) return;
  const marker = L.marker(coords[0], {
    icon: L.divIcon({ className: "", html: '<div class="courier">🛵</div>', iconSize: [24, 24], iconAnchor: [12, 12] }),
    interactive: false, zIndexOffset: 1000,
  }).addTo(routeLayer);

  const seg = [];
  let total = 0;
  for (let i = 1; i < coords.length; i++) {
    const d = Math.hypot(coords[i][0] - coords[i - 1][0], coords[i][1] - coords[i - 1][1]);
    seg.push(d);
    total += d;
  }
  const duration = 7000;
  const t0 = performance.now();
  const token = {};
  state.anim = token;

  function frame(now) {
    if (state.anim !== token) return;
    const t = Math.min((now - t0) / duration, 1);
    let dist = t * total, i = 0;
    while (i < seg.length - 1 && dist > seg[i]) { dist -= seg[i]; i++; }
    const f = seg[i] ? dist / seg[i] : 0;
    marker.setLatLng([
      coords[i][0] + (coords[i + 1][0] - coords[i][0]) * f,
      coords[i][1] + (coords[i + 1][1] - coords[i][1]) * f,
    ]);
    if (t < 1) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function clearRouteVisual() {
  state.anim = null;
  routeLayer.clearLayers();
  $("result").hidden = true;
  $("compare").hidden = true;
}

function clearRoute() {
  clearRouteVisual();
  state.totals = { order: null, greedy: null };
  updatePills();
  updateStats(null);
}

function reset() {
  clearRoute();
  state.start = null;
  state.dests = [];
  drawBadges([]);
  updateButtons();
  updateStats(null);
  setStatus("Pilih titik jemput di peta.");
}

function demo() {
  if (!state.nodes.asrama_haji) return;
  clearRoute();
  showView("nav");
  state.start = "asrama_haji";
  state.dests = ["pens", "hang_tuah", "kampus_c_unair", "term_keputih"];
  drawBadges(state.dests);
  updateButtons();
  updateStats(null);
  setStatus("Contoh terisi. Jalankan salah satu cara, lalu bandingkan.");
}

function showView(v) {
  document.querySelectorAll(".view").forEach((s) => (s.hidden = s.id !== "view-" + v));
  document.querySelectorAll(".menu .item").forEach((b) => {
    const on = b.dataset.view === v;
    b.classList.toggle("is-active", on);
    if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
  $("view-title").textContent = TITLES[v];
  if (v === "nav") setTimeout(() => map.invalidateSize(), 50);
}

function applyTheme(t) {
  const dark = t === "dark", b = $("theme-toggle");
  document.documentElement.dataset.theme = t;
  b.innerHTML = dark ? "&#9728;" : "&#9790;";
  b.setAttribute("aria-pressed", String(dark));
  b.setAttribute("aria-label", dark ? "Aktifkan mode terang" : "Aktifkan mode gelap");
  b.title = dark ? "Mode terang" : "Mode gelap";
}

document.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => showView(b.dataset.view)));
$("btn-order").addEventListener("click", () => run("order"));
$("btn-greedy").addEventListener("click", () => run("greedy"));
$("btn-compare").addEventListener("click", compare);
$("btn-reset").addEventListener("click", reset);
$("b-demo").addEventListener("click", demo);
$("toggle-edges").addEventListener("change", (e) => {
  if (e.target.checked) edgeLayer.addTo(map); else map.removeLayer(edgeLayer);
});
$("theme-toggle").addEventListener("click", () => {
  const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  try { localStorage.setItem("theme-v2", t); } catch (e) {}
  applyTheme(t);
});

for (let i = 0; i < MAX_DEST; i++) $("st-dots").append(document.createElement("span"));
applyTheme(document.documentElement.dataset.theme || "dark");
updatePills();
loadGraph().catch(() => setStatus("Gagal memuat data. Pastikan server Flask berjalan.", true));
