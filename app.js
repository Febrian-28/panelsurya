/* ==========================================================================
   SolarGuard 4D — XGBoost + Entropy/Pakar TOPSIS + 4D Array + Simulasi CSV
   ========================================================================== */

const DEFAULT_BASE_MARGIN = [-0.09484997941700488, 1.2011772940825303, 1.2383286779108689, -2.363458648751322];
const NUMERIK = [
  "irradiance_level","module_temperature","soiling_index","inverter_health","fault_severity",
  "accessibility_score","maintenance_cost","weather_risk","sensor_quality","data_gap_rate"
];
const STATUS = ["degraded","normal","warning"];
const KRITERIA = [
  "fault_severity","inverter_health","soiling_index",
  "weather_risk","accessibility_score","maintenance_cost"
];
const JENIS = {
  fault_severity:"B", inverter_health:"C", soiling_index:"B",
  weather_risk:"B", accessibility_score:"B", maintenance_cost:"C"
};
const LABEL_KRITERIA = {
  fault_severity: "Keparahan Gangguan",
  inverter_health: "Kesehatan Inverter",
  soiling_index: "Kekotoran / Debu",
  weather_risk: "Risiko Cuaca",
  accessibility_score: "Kemudahan Akses",
  maintenance_cost: "Biaya Pemeliharaan"
};
// Preset bobot pakar teknis (mengutamakan keparahan gangguan & inverter)
const PRESET_BOBOT_PAKAR = {
  fault_severity: 0.35,
  inverter_health: 0.25,
  soiling_index: 0.15,
  weather_risk: 0.10,
  accessibility_score: 0.08,
  maintenance_cost: 0.07
};
const WARNA_HEX = { Repair: 0xdc2626, Inspect: 0xf59e0b, Clean: 0x0284c7, Monitor: 0x16a34a };
const WARNA_CSS = { Repair: "#dc2626", Inspect: "#f59e0b", Clean: "#0284c7", Monitor: "#16a34a" };
const LABEL_INDO = {
  Monitor: "Monitor (Aman)",
  Clean: "Clean (Bersihkan Debu)",
  Inspect: "Inspect (Cek Lapangan)",
  Repair: "Repair (Perbaiki Segera)"
};
const PENANGANAN = {
  Monitor: "Kondisi aman. Lanjutkan pemantauan rutin.",
  Clean: "Jadwalkan pembersihan permukaan modul dari debu/soiling.",
  Inspect: "Lakukan pengecekan lapangan pada panel, kabel, dan inverter.",
  Repair: "Prioritas kritis! Segera lakukan perbaikan komponen yang rusak."
};

const CONTOH_SKENARIO = {
  normal:   { irradiance_level:0.62, module_temperature:0.29, soiling_index:0.15, inverter_health:0.74, fault_severity:0.22, accessibility_score:0.71, maintenance_cost:0.52, weather_risk:0.11, sensor_quality:0.82, data_gap_rate:0.10, inverter_status:"normal" },
  kotor:    { irradiance_level:0.36, module_temperature:0.38, soiling_index:0.76, inverter_health:0.56, fault_severity:0.45, accessibility_score:0.72, maintenance_cost:0.42, weather_risk:0.28, sensor_quality:0.79, data_gap_rate:0.15, inverter_status:"warning" },
  inspeksi: { irradiance_level:0.58, module_temperature:0.54, soiling_index:0.40, inverter_health:0.45, fault_severity:0.54, accessibility_score:0.68, maintenance_cost:0.49, weather_risk:0.66, sensor_quality:0.78, data_gap_rate:0.16, inverter_status:"warning" },
  kritis:   { irradiance_level:0.50, module_temperature:0.62, soiling_index:0.67, inverter_health:0.30, fault_severity:0.68, accessibility_score:0.54, maintenance_cost:0.60, weather_risk:0.52, sensor_quality:0.65, data_gap_rate:0.24, inverter_status:"degraded" }
};

const GRUP_FITUR = [
  {
    judul: "1. Kondisi Panel & Lingkungan",
    items: [
      { key: "irradiance_level", nama: "Tingkat Iradiasi", kiri: "Redup", kanan: "Terik", skala: "0 ≈ 0 W/m² • 1 ≈ 1000 W/m²" },
      { key: "module_temperature", nama: "Suhu Modul", kiri: "Dingin", kanan: "Panas", skala: "0 ≈ 25°C • 1 ≈ 75°C" },
      { key: "soiling_index", nama: "Kekotoran / Debu", kiri: "Bersih", kanan: "Kotor", skala: "0 = 0% Debu • 1 = Debu Tebal" },
      { key: "weather_risk", nama: "Risiko Cuaca", kiri: "Aman", kanan: "Ekstrem", skala: "0 = Cerah • 1 = Badai / Ekstrem" }
    ]
  },
  {
    judul: "2. Kesehatan Sistem & Gangguan",
    items: [
      { key: "fault_severity", nama: "Keparahan Gangguan", kiri: "Aman", kanan: "Parah", skala: "0 = Normal • 1 = Kerusakan Berat" },
      { key: "inverter_health", nama: "Kesehatan Inverter", kiri: "Rusak", kanan: "Sehat", skala: "0 = Gagal • 1 = Prima (100%)" }
    ]
  },
  {
    judul: "3. Operasional & Kualitas Data",
    items: [
      { key: "accessibility_score", nama: "Kemudahan Akses", kiri: "Sulit", kanan: "Mudah", skala: "0 = Sulit Dijangkau • 1 = Mudah" },
      { key: "maintenance_cost", nama: "Biaya Perawatan", kiri: "Murah", kanan: "Mahal", skala: "0 = Rendah • 1 = Sangat Tinggi" },
      { key: "sensor_quality", nama: "Kualitas Sensor", kiri: "Buruk", kanan: "Baik", skala: "0 = Bermasalah • 1 = Akurat" },
      { key: "data_gap_rate", nama: "Data Hilang", kiri: "Lengkap", kanan: "Banyak", skala: "0 = 0% Hilang • 1 = 100% Hilang" }
    ]
  }
];

const $ = id => document.getElementById(id);
let DATA_UNGGAH = null;
let DAFTAR_CSV_MANUAL = [];
let HASIL_TERAKHIR = null;
let SKENARIO_TERPILIH = null;
let chartDonutInst = null;
let chartTop10Inst = null;

function showToast(msg, tipe = "dark") {
  const el = $("liveToast");
  el.className = `toast align-items-center border-0 shadow-lg text-bg-${tipe}`;
  $("toastBody").innerHTML = msg;
  bootstrap.Toast.getOrCreateInstance(el, { delay: 3000 }).show();
}

function animateVal(el, target) {
  const start = performance.now();
  function step(now) {
    const p = Math.min((now - start) / 480, 1);
    el.textContent = Math.round((1 - Math.pow(1 - p, 3)) * target);
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/* --- Navigasi Sidebar --- */
const JUDUL_VIEW = {
  dashboard: "Dashboard 4D Pemeliharaan Prediktif",
  simulasi: "Simulasi 1 Skenario & Pembuat File CSV",
  table: "Tabel Prioritas & Rumus Entropy–TOPSIS"
};

function switchView(name) {
  document.querySelectorAll(".app-view").forEach(v => v.classList.add("d-none"));
  $("view-" + name).classList.remove("d-none");
  document.querySelectorAll(".side-link").forEach(a => a.classList.toggle("active", a.dataset.view === name));
  $("pageTitle").textContent = JUDUL_VIEW[name] || "";
  $("sidebar").classList.remove("open");
  if (name === "dashboard") setTimeout(resize3D, 60);
}

document.querySelectorAll(".side-link").forEach(a => {
  a.addEventListener("click", e => { e.preventDefault(); switchView(a.dataset.view); });
});
$("btnToggleSidebar").addEventListener("click", () => $("sidebar").classList.toggle("open"));

/* --- UI Bobot Pakar (Manual) --- */
function initBobotPakarUI() {
  const box = $("inputBobotPakar");
  if (!box) return;
  box.innerHTML = KRITERIA.map(c => `
    <div class="d-flex justify-content-between align-items-center gap-2">
      <label class="text-secondary mb-0" style="font-size:11.5px;">${LABEL_KRITERIA[c]}</label>
      <input type="number" step="0.01" min="0" max="1" id="wp_${c}" value="${PRESET_BOBOT_PAKAR[c]}"
        class="form-control form-control-sm text-center fw-bold py-0" style="width:62px; font-size:12px;">
    </div>`).join("");

  $("modeBobot").addEventListener("change", () => {
    const isPakar = $("modeBobot").value === "pakar";
    $("blokBobotPakar").classList.toggle("d-none", !isPakar);
    jalankanProses(true);
  });

  $("btnResetPakar").addEventListener("click", () => {
    KRITERIA.forEach(c => { $("wp_" + c).value = PRESET_BOBOT_PAKAR[c]; });
    jalankanProses(true);
  });
}

function ambilBobotPakarNormal() {
  const raw = KRITERIA.map(c => Math.max(0, Number($("wp_" + c)?.value || 0)));
  const total = raw.reduce((a, b) => a + b, 0);
  return total > 0 ? raw.map(v => v / total) : new Array(KRITERIA.length).fill(1 / KRITERIA.length);
}

/* ==========================================================================
   ENGINE XGBOOST + ENTROPY / PAKAR TOPSIS + AUTO-DETECT CSV
   ========================================================================== */
function siapkanFitur(baris) {
  const f = {};
  for (const k of NUMERIK) {
    const v = Number(baris[k]);
    if (!Number.isFinite(v)) throw new Error(`Nilai ${k} tidak valid.`);
    f[k] = v;
  }
  for (const s of STATUS) f["inverter_status_" + s] = (String(baris.inverter_status).trim().toLowerCase() === s) ? 1 : 0;
  return f;
}

function skorPohon(node, x) {
  while (!("leaf" in node)) {
    const next = (x[node.split] < node.split_condition) ? node.yes : node.no;
    node = node.children.find(c => c.nodeid === next);
  }
  return node.leaf;
}

function probabilitas(trees, kelasN, x) {
  const def = !MODEL.base_margin || MODEL.base_margin.length !== kelasN || MODEL.base_margin.every(v => v === 0);
  const skor = def ? (kelasN === 4 ? DEFAULT_BASE_MARGIN.slice() : new Array(kelasN).fill(0)) : MODEL.base_margin.slice();
  trees.forEach((t, i) => { skor[i % kelasN] += skorPohon(t, x); });
  const mx = Math.max(...skor);
  const ex = skor.map(s => Math.exp(s - mx));
  const sum = ex.reduce((a, b) => a + b, 0);
  return ex.map(e => e / sum);
}

function argmax(arr) {
  let b = 0;
  for (let i = 1; i < arr.length; i++) if (arr[i] > arr[b]) b = i;
  return b;
}

function bobotEntropy(M) {
  const n = M.length, m = M[0].length, d = [];
  const logN = n > 1 ? Math.log(n) : 1;
  for (let j = 0; j < m; j++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += M[i][j];
    if (s <= 0 || n <= 1) { d.push(0); continue; }
    let plnp = 0;
    for (let i = 0; i < n; i++) {
      const p = M[i][j] / s;
      if (p > 0) plnp += p * Math.log(p);
    }
    d.push(Math.max(0, 1 - (-plnp / logN)));
  }
  const sd = d.reduce((a, b) => a + b, 0);
  return sd <= 0 ? new Array(m).fill(1 / m) : d.map(x => x / sd);
}

function topsisDetail(M, jenis, w) {
  const n = M.length, m = M[0].length, norm = [];
  for (let j = 0; j < m; j++) {
    let s = 0;
    for (let i = 0; i < n; i++) s += M[i][j] * M[i][j];
    norm.push(Math.sqrt(s));
  }
  const V = M.map(row => row.map((x, j) => norm[j] > 0 ? (x / norm[j]) * w[j] : 0));
  const Ap = [], An = [];
  for (let j = 0; j < m; j++) {
    let mx = -Infinity, mn = Infinity;
    for (let i = 0; i < n; i++) { mx = Math.max(mx, V[i][j]); mn = Math.min(mn, V[i][j]); }
    Ap.push(jenis[j] === "B" ? mx : mn);
    An.push(jenis[j] === "B" ? mn : mx);
  }
  const dpArr = [], dnArr = [], C = [];
  V.forEach(row => {
    let dp = 0, dn = 0;
    for (let j = 0; j < m; j++) { dp += (row[j] - Ap[j]) ** 2; dn += (row[j] - An[j]) ** 2; }
    dp = Math.sqrt(dp); dn = Math.sqrt(dn);
    const denom = dp + dn;
    dpArr.push(dp); dnArr.push(dn);
    C.push(denom > 0 ? dn / denom : 0);
  });
  return { C, dp: dpArr, dn: dnArr, Ap, An };
}

function jalankanTopsis(kandidat) {
  const M = kandidat.map(k => KRITERIA.map(c => k.kriteria[c]));
  const modeBobot = $("modeBobot") ? $("modeBobot").value : "entropy";
  const w = modeBobot === "pakar" ? ambilBobotPakarNormal() : bobotEntropy(M);
  const det = topsisDetail(M, KRITERIA.map(c => JENIS[c]), w);
  const urut = kandidat.map((k, i) => ({
    scenario_id: k.scenario_id, kelas: k.kelas,
    C_i: det.C[i], D_plus: det.dp[i], D_minus: det.dn[i], kriteria: k.kriteria
  })).sort((a, b) => b.C_i - a.C_i);
  let rnk = 1;
  urut.forEach((r, i) => {
    if (i > 0 && r.C_i < urut[i - 1].C_i) rnk = i + 1;
    r.peringkat = rnk;
  });
  return { hasil: urut, bobot: w, Ap: det.Ap, An: det.An, modeBobot };
}

/* Auto-deteksi pemisah koma (,) atau titik koma (;) dari Excel Indonesia */
function parseCSV(teks) {
  const cleanText = teks.replace(/^\uFEFF/, "").replace(/\r/g, "");
  const baris = cleanText.split("\n").map(l => l.trim()).filter(Boolean);
  if (baris.length < 2) throw new Error("File CSV kosong.");

  const headerLine = baris[0];
  const sep = (headerLine.split(";").length > headerLine.split(",").length) ? ";" : ",";
  const kepala = headerLine.split(sep).map(h => h.trim().replace(/^"|"$/g, ""));

  const wajib = ["scenario_id", "inverter_status", ...NUMERIK];
  const hilang = wajib.filter(k => !kepala.includes(k));
  if (hilang.length > 0) throw new Error("Kolom wajib hilang: " + hilang.join(", "));

  return baris.slice(1).map((l, idx) => {
    const nilai = l.split(sep);
    if (nilai.length !== kepala.length) throw new Error(`Kolom baris ke-${idx + 1} tidak sesuai header.`);
    const o = {};
    kepala.forEach((k, i) => {
      let val = (nilai[i] ?? "").trim().replace(/^"|"$/g, "");
      if (sep === ";" && NUMERIK.includes(k)) val = val.replace(",", ".");
      o[k] = val;
    });
    return o;
  });
}

/* ==========================================================================
   THREE.JS — REALISTIC 4D SOLAR FARM + RANK LABELS (#1 - #24)
   ========================================================================== */
let scene, camera, renderer, controls, raycaster, mouse;
let sunLight, sunSphere, hemiLight;
let panelMeshes = [];
let beaconMeshes = [];
let smokeParticles = [];
let energyParticles = [];
let selectionRing = null;
let autoTime = false;
let flyTargetCam = null;
let flyTargetLook = null;
let pointerDownPos = { x: 0, y: 0 };

function createRealisticSolarTexture(isDusty = false) {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 160;
  const ctx = c.getContext("2d");

  const grad = ctx.createLinearGradient(0, 0, 256, 160);
  grad.addColorStop(0, "#0b1e3b");
  grad.addColorStop(0.5, "#13315c");
  grad.addColorStop(1, "#09172e");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 160);

  ctx.strokeStyle = "rgba(226, 232, 240, 0.45)";
  ctx.lineWidth = 2;
  for (let x = 32; x < 256; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 160); ctx.stroke(); }
  for (let y = 32; y < 160; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke(); }

  if (isDusty) {
    ctx.fillStyle = "rgba(217, 185, 130, 0.28)";
    ctx.fillRect(0, 0, 256, 160);
  }
  return new THREE.CanvasTexture(c);
}

/* Label Sprite #1, #2, dst. di atas panel 3D agar terbaca di proyektor */
function createRankSprite(rank, kelas) {
  const c = document.createElement("canvas");
  c.width = 128; c.height = 64;
  const ctx = c.getContext("2d");

  const bg = kelas === "Repair" ? "#dc2626" : (rank <= 3 ? "#0f172a" : "rgba(15, 23, 42, 0.82)");
  const txt = rank <= 3 && kelas !== "Repair" ? "#facc15" : "#ffffff";

  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(14, 10, 100, 44, 22);
  ctx.fill();

  ctx.lineWidth = 3;
  ctx.strokeStyle = WARNA_CSS[kelas] || "#ffffff";
  ctx.stroke();

  ctx.fillStyle = txt;
  ctx.font = "bold 28px Inter, Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("#" + rank, 64, 33);

  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.95, 0.48, 1);
  return sprite;
}

function updateSunByHour(hour) {
  const h = Math.floor(hour);
  const m = Math.round((hour - h) * 60);
  $("sunTimeLabel").textContent = `${String(h).padStart(2, "0")}:${String(m === 60 ? 0 : m).padStart(2, "0")}`;

  const t = (hour - 6) / 12;
  const angle = t * Math.PI;
  const radius = 22;
  const sx = -Math.cos(angle) * radius;
  const sy = Math.max(2.5, Math.sin(angle) * radius * 0.85);
  const sz = 9;

  sunLight.position.set(sx, sy, sz);
  sunSphere.position.set(sx, sy, sz);

  const elevation = Math.sin(angle);
  const skyColor = new THREE.Color().lerpColors(
    new THREE.Color(0xfde68a),
    new THREE.Color(0xdbeafe),
    Math.min(1, elevation * 1.3)
  );
  scene.background = skyColor;
  scene.fog.color.copy(skyColor);
  sunLight.intensity = 0.65 + elevation * 0.75;
  sunLight.color.lerpColors(new THREE.Color(0xffb74d), new THREE.Color(0xffffff), Math.min(1, elevation * 1.4));
}

function init3D() {
  const container = $("solar3dContainer");
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdbeafe);
  scene.fog = new THREE.Fog(0xdbeafe, 24, 58);

  camera = new THREE.PerspectiveCamera(40, container.clientWidth / container.clientHeight, 0.1, 120);
  camera.position.set(11.5, 9.5, 14.5);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.maxPolarAngle = Math.PI / 2.12;
  controls.minDistance = 4.5;
  controls.maxDistance = 30;
  controls.target.set(0, 0.4, 0);

  hemiLight = new THREE.HemisphereLight(0xffffff, 0x94a3b8, 0.75);
  scene.add(hemiLight);

  sunLight = new THREE.DirectionalLight(0xffffff, 1.25);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 50;
  const d = 14;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  sunSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.9, 20, 20),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  scene.add(sunSphere);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(56, 56),
    new THREE.MeshStandardMaterial({ color: 0xe8eee9, roughness: 0.92, metalness: 0.05 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const grid = new THREE.GridHelper(26, 26, 0xcbd5e1, 0xdbe3de);
  grid.position.y = 0.01;
  scene.add(grid);

  const hubGroup = new THREE.Group();
  hubGroup.position.set(8.6, 0, 0);
  const hubBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 1.8, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.4 })
  );
  hubBody.position.y = 0.9;
  hubBody.castShadow = true;
  hubBody.receiveShadow = true;
  hubGroup.add(hubBody);

  const hubLed = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.25, 1.4),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  hubLed.position.set(-0.71, 1.4, 0);
  hubGroup.add(hubLed);
  scene.add(hubGroup);

  selectionRing = new THREE.Mesh(
    new THREE.RingGeometry(1.05, 1.24, 36),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
  );
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.y = 0.03;
  selectionRing.visible = false;
  scene.add(selectionRing);

  raycaster = new THREE.Raycaster();
  mouse = new THREE.Vector2();

  renderer.domElement.addEventListener("pointerdown", e => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
    flyTargetCam = null;
  });
  renderer.domElement.addEventListener("pointermove", on3DHover);
  renderer.domElement.addEventListener("pointerup", on3DClick);
  window.addEventListener("resize", resize3D);

  updateSunByHour(Number($("sunTimeSlider").value));
  animate3D();
}

function build3DPanels(daftar) {
  panelMeshes.forEach(m => scene.remove(m.userData.group));
  smokeParticles.forEach(p => scene.remove(p.mesh));
  energyParticles.forEach(p => scene.remove(p.mesh));
  panelMeshes = [];
  beaconMeshes = [];
  smokeParticles = [];
  energyParticles = [];

  const cleanTex = createRealisticSolarTexture(false);
  const dustyTex = createRealisticSolarTexture(true);
  const cols = Math.min(6, Math.max(1, daftar.length));
  const spacingX = 2.45;
  const spacingZ = 2.65;
  const rows = Math.ceil(daftar.length / cols);

  daftar.forEach((item, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = (col - (cols - 1) / 2) * spacingX - 0.8;
    const z = (row - (rows - 1) / 2) * spacingZ;
    const warna = WARNA_HEX[item.kelas] || 0x0284c7;

    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const base = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.14, 0.6),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9 })
    );
    base.position.y = 0.07;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const legGeo = new THREE.CylinderGeometry(0.055, 0.07, 0.82, 10);
    const legMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.3 });
    [-0.3, 0.3].forEach(ox => {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(ox, 0.48, 0);
      leg.castShadow = true;
      group.add(leg);
    });

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(1.92, 0.08, 1.3),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.65, roughness: 0.25 })
    );
    frame.position.y = 0.94;
    frame.rotation.x = 0.38;
    frame.castShadow = true;
    group.add(frame);

    const surface = new THREE.Mesh(
      new THREE.BoxGeometry(1.78, 0.09, 1.16),
      new THREE.MeshStandardMaterial({
        map: item.kelas === "Clean" ? dustyTex : cleanTex,
        metalness: 0.45,
        roughness: item.kelas === "Clean" ? 0.65 : 0.18
      })
    );
    surface.position.y = 0.96;
    surface.rotation.x = 0.38;
    surface.castShadow = true;
    surface.userData = { item, group, x, z };
    group.add(surface);
    panelMeshes.push(surface);

    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 14, 14),
      new THREE.MeshStandardMaterial({ color: warna, emissive: warna, emissiveIntensity: 0.9 })
    );
    beacon.position.set(0.82, 1.28, -0.48);
    beacon.userData = { kelas: item.kelas };
    group.add(beacon);
    beaconMeshes.push(beacon);

    // Label Peringkat #1 - #24 di atas panel
    const rankLabel = createRankSprite(item.peringkat, item.kelas);
    rankLabel.position.set(0, 1.72, 0);
    group.add(rankLabel);

    if (item.kelas === "Repair") {
      for (let s = 0; s < 5; s++) {
        const sm = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.35 })
        );
        sm.position.set(x + (Math.random() - 0.5) * 0.6, 1.2 + Math.random() * 1.4, z + (Math.random() - 0.5) * 0.4);
        scene.add(sm);
        smokeParticles.push({ mesh: sm, baseX: x, baseZ: z, phase: Math.random() * 6 });
      }
    }

    const ep = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 8, 8),
      new THREE.MeshBasicMaterial({ color: item.kelas === "Repair" ? 0xef4444 : 0xfacc15 })
    );
    scene.add(ep);
    energyParticles.push({
      mesh: ep,
      startX: x,
      startZ: z,
      progress: Math.random(),
      speed: 0.003 + Math.random() * 0.002
    });

    scene.add(group);
  });

  highlight3DSelected(SKENARIO_TERPILIH, false);
}

function highlight3DSelected(sid, fly = false) {
  const found = panelMeshes.find(m => m.userData.item.scenario_id === sid);
  if (found && selectionRing) {
    selectionRing.position.set(found.userData.x, 0.03, found.userData.z);
    selectionRing.visible = true;
    if (fly) {
      flyTargetLook = new THREE.Vector3(found.userData.x, 0.8, found.userData.z);
      flyTargetCam = new THREE.Vector3(found.userData.x + 3.2, 4.4, found.userData.z + 4.8);
    }
  } else if (selectionRing) {
    selectionRing.visible = false;
  }
}

function on3DHover(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  const hits = raycaster.intersectObjects(panelMeshes);
  const tip = $("solar3dTooltip");
  if (hits.length > 0) {
    const it = hits[0].object.userData.item;
    renderer.domElement.style.cursor = "pointer";
    tip.classList.remove("d-none");
    tip.style.left = (e.clientX - rect.left + 14) + "px";
    tip.style.top = (e.clientY - rect.top - 12) + "px";
    tip.innerHTML = `<b>#${it.peringkat} &bull; ${it.scenario_id}</b><br><span style="color:${WARNA_CSS[it.kelas]}">${it.kelas}</span> &middot; C<sub>i</sub>: ${it.C_i.toFixed(4)}`;
  } else {
    renderer.domElement.style.cursor = "grab";
    tip.classList.add("d-none");
  }
}

function on3DClick(e) {
  const dx = Math.abs(e.clientX - pointerDownPos.x);
  const dy = Math.abs(e.clientY - pointerDownPos.y);
  if (dx > 5 || dy > 5) return;
  raycaster.setFromCamera(mouse, camera);
  const hits = raycaster.intersectObjects(panelMeshes);
  if (hits.length > 0) {
    const it = hits[0].object.userData.item;
    tampilkanInspector(it);
    highlight3DSelected(it.scenario_id, true);
    renderTabelHasil();
  }
}

function resize3D() {
  if (!renderer || !camera) return;
  const c = $("solar3dContainer");
  if (!c || c.clientWidth === 0) return;
  camera.aspect = c.clientWidth / c.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(c.clientWidth, c.clientHeight);
}

function animate3D() {
  requestAnimationFrame(animate3D);
  const t = performance.now() * 0.005;

  if (autoTime) {
    let val = Number($("sunTimeSlider").value) + 0.015;
    if (val > 18) val = 6;
    $("sunTimeSlider").value = val.toFixed(2);
    updateSunByHour(val);
  }

  beaconMeshes.forEach(b => {
    if (b.userData.kelas === "Repair") {
      const s = 1 + Math.sin(t * 2.2) * 0.35;
      b.scale.set(s, s, s);
    }
  });

  smokeParticles.forEach(p => {
    p.mesh.position.y += 0.012;
    p.mesh.position.x = p.baseX + Math.sin(t * 0.5 + p.phase) * 0.25;
    const h = p.mesh.position.y - 1.2;
    p.mesh.material.opacity = Math.max(0, 0.38 - h * 0.22);
    const sc = 0.8 + h * 0.9;
    p.mesh.scale.set(sc, sc, sc);
    if (p.mesh.position.y > 2.9) p.mesh.position.y = 1.2;
  });

  energyParticles.forEach(ep => {
    ep.progress += ep.speed;
    if (ep.progress > 1) ep.progress = 0;
    const u = ep.progress;
    ep.mesh.position.set(ep.startX + (8.0 - ep.startX) * u, 0.12, ep.startZ + (0 - ep.startZ) * u);
  });

  if (flyTargetCam && flyTargetLook) {
    camera.position.lerp(flyTargetCam, 0.07);
    controls.target.lerp(flyTargetLook, 0.07);
    if (camera.position.distanceTo(flyTargetCam) < 0.08) {
      flyTargetCam = null;
      flyTargetLook = null;
    }
  }

  if (selectionRing && selectionRing.visible) selectionRing.rotation.z += 0.025;
  controls.update();
  renderer.render(scene, camera);
}

$("sunTimeSlider").addEventListener("input", e => updateSunByHour(Number(e.target.value)));
$("btnAutoTime").addEventListener("click", function () {
  autoTime = !autoTime;
  this.classList.toggle("btn-warning", autoTime);
  this.classList.toggle("btn-light", !autoTime);
});
$("btnCamReset").addEventListener("click", () => {
  flyTargetCam = new THREE.Vector3(11.5, 9.5, 14.5);
  flyTargetLook = new THREE.Vector3(0, 0.4, 0);
});
$("btnCamTop").addEventListener("click", () => {
  flyTargetCam = new THREE.Vector3(0, 21, 0.1);
  flyTargetLook = new THREE.Vector3(0, 0, 0);
});

/* ==========================================================================
   INSPECTOR, CHARTS, TABLE & MODAL PERHITUNGAN
   ========================================================================== */
function tampilkanInspector(item) {
  if (!item || !HASIL_TERAKHIR) return;
  SKENARIO_TERPILIH = item.scenario_id;
  $("inspRankBadge").textContent = "#" + item.peringkat;
  const k = item.kriteria;

  const bars = KRITERIA.map(c => {
    const pct = Math.min(100, Math.max(0, k[c] * 100)).toFixed(0);
    return `
      <div class="mb-2">
        <div class="d-flex justify-content-between small fw-semibold mb-1">
          <span class="text-secondary">${LABEL_KRITERIA[c]}</span>
          <span class="text-dark">${pct}%</span>
        </div>
        <div class="progress" style="height:7px;">
          <div class="progress-bar bg-warning" style="width:${pct}%"></div>
        </div>
      </div>`;
  }).join("");

  const labelMode = HASIL_TERAKHIR.modeBobot === "pakar" ? "Bobot Pakar (Manual)" : "Bobot Entropy (Otomatis)";

  $("inspectorBody").innerHTML = `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h4 class="fw-bold text-dark mb-0">${item.scenario_id}</h4>
      <span class="status-pill pill-${item.kelas}">${LABEL_INDO[item.kelas]}</span>
    </div>

    <div class="p-3 rounded-3 bg-light border mb-3 d-flex justify-content-between align-items-center">
      <div>
        <div class="small fw-semibold text-secondary">Skor TOPSIS (C<sub>i</sub>) &middot; ${labelMode}</div>
        <div class="fs-2 fw-bold text-dark lh-1 mt-1">${item.C_i.toFixed(4)}</div>
      </div>
      <div class="text-end small text-secondary">
        <div>D<sup>+</sup>: <b class="text-dark">${item.D_plus.toFixed(4)}</b></div>
        <div>D<sup>-</sup>: <b class="text-dark">${item.D_minus.toFixed(4)}</b></div>
      </div>
    </div>

    ${bars}

    <div class="p-3 rounded-3 bg-warning-subtle border border-warning-subtle mt-3 small">
      <div class="fw-bold text-dark mb-1"><i class="bi bi-wrench-adjustable me-1"></i>Rekomendasi Tindakan</div>
      <div class="text-dark">${PENANGANAN[item.kelas]}</div>
    </div>`;

  $("calcPanelId").textContent = `${item.scenario_id} (#${item.peringkat})`;
  $("calcPanelDetail").innerHTML = `
    <div class="row g-2 mb-2 text-center">
      <div class="col-4"><div class="p-2 bg-white rounded-3 border"><small class="text-muted d-block">Jarak Ideal Positif (D<sup>+</sup>)</small><strong class="fs-5">${item.D_plus.toFixed(5)}</strong></div></div>
      <div class="col-4"><div class="p-2 bg-white rounded-3 border"><small class="text-muted d-block">Jarak Ideal Negatif (D<sup>-</sup>)</small><strong class="fs-5">${item.D_minus.toFixed(5)}</strong></div></div>
      <div class="col-4"><div class="p-2 bg-warning-subtle rounded-3 border border-warning"><small class="text-dark d-block">Skor Preferensi (C<sub>i</sub>)</small><strong class="fs-5">${item.C_i.toFixed(6)}</strong></div></div>
    </div>
    <div class="formula-box">
      C_i = D⁻ / (D⁺ + D⁻) = ${item.D_minus.toFixed(5)} / (${item.D_plus.toFixed(5)} + ${item.D_minus.toFixed(5)}) = ${item.C_i.toFixed(6)}
    </div>`;
}

function renderCharts(nR, nI, nC, nM, top10) {
  if (chartDonutInst) chartDonutInst.destroy();
  chartDonutInst = new Chart($("chartDonut"), {
    type: "doughnut",
    data: {
      labels: ["Repair", "Inspect", "Clean", "Monitor"],
      datasets: [{
        data: [nR, nI, nC, nM],
        backgroundColor: ["#dc2626", "#f59e0b", "#0284c7", "#16a34a"],
        borderWidth: 2,
        borderColor: "#ffffff"
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: "66%",
      plugins: { legend: { position: "bottom", labels: { font: { size: 13, weight: "bold" } } } }
    }
  });

  if (chartTop10Inst) chartTop10Inst.destroy();
  chartTop10Inst = new Chart($("chartTop10"), {
    type: "bar",
    data: {
      labels: top10.map(x => x.scenario_id),
      datasets: [{
        label: "Skor C_i",
        data: top10.map(x => Number(x.C_i.toFixed(4))),
        backgroundColor: top10.map(x => WARNA_CSS[x.kelas]),
        borderRadius: 8
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false }, ticks: { font: { size: 12, weight: "bold" } } },
        y: { min: 0, max: 1, grid: { color: "#e2e8f0" }, ticks: { font: { size: 12 } } }
      }
    }
  });
}

function renderRincian(r) {
  const judulBobot = r.modeBobot === "pakar" ? "Bobot Pakar (Manual)" : "Bobot Entropy (Otomatis)";
  $("isiRincian").innerHTML = `
    <div class="mb-2"><span class="badge text-bg-dark">${judulBobot}</span></div>
    <div class="table-responsive">
      <table class="table table-sm table-bordered align-middle mb-0">
        <thead class="table-light">
          <tr><th>Kriteria</th><th>Jenis</th><th>${judulBobot} (w<sub>j</sub>)</th><th>Ideal A<sup>+</sup></th><th>Ideal A<sup>-</sup></th></tr>
        </thead>
        <tbody>
          ${KRITERIA.map((c, i) => `<tr>
            <td class="fw-semibold">${c}</td>
            <td><span class="badge ${JENIS[c]==='B'?'text-bg-primary':'text-bg-secondary'}">${JENIS[c]==='B'?'Benefit (+)':'Cost (-)'}</span></td>
            <td class="fw-bold">${r.bobot[i].toFixed(6)}</td>
            <td>${r.Ap[i].toFixed(6)}</td>
            <td>${r.An[i].toFixed(6)}</td>
          </tr>`).join("")}
        </tbody>
      </table>
    </div>`;

  $("tabelBobotModal").innerHTML = `
    <thead class="table-light">
      <tr><th>Kriteria</th><th>Jenis</th><th>${judulBobot} (w<sub>j</sub>)</th><th>A<sup>+</sup></th><th>A<sup>-</sup></th></tr>
    </thead>
    <tbody>
      ${KRITERIA.map((c, i) => `<tr>
        <td class="fw-semibold">${c}</td>
        <td>${JENIS[c]==='B'?'Benefit':'Cost'}</td>
        <td class="fw-bold">${r.bobot[i].toFixed(6)}</td>
        <td>${r.Ap[i].toFixed(6)}</td>
        <td>${r.An[i].toFixed(6)}</td>
      </tr>`).join("")}
    </tbody>`;
}

function renderTabelHasil() {
  if (!HASIL_TERAKHIR) return;
  const kata = $("cariId").value.trim().toLowerCase();
  const kelas = $("filterKelas").value;
  const list = HASIL_TERAKHIR.urut.filter(x => (kelas === "SEMUA" || x.kelas === kelas) && x.scenario_id.toLowerCase().includes(kata));

  $("tabelHasil").innerHTML = `
    <thead class="sticky-top">
      <tr><th>Rank</th><th>ID Panel</th><th>Kelas</th><th>Skor C<sub>i</sub></th><th>D<sup>+</sup></th><th>D<sup>-</sup></th><th>fault_severity</th><th>inverter_health</th><th>soiling_index</th></tr>
    </thead>
    <tbody>
      ${list.map(x => `
        <tr class="row-klik ${x.scenario_id === SKENARIO_TERPILIH ? 'row-aktif' : ''}" data-id="${x.scenario_id}">
          <td class="fw-bold">#${x.peringkat}</td>
          <td class="fw-bold">${x.scenario_id}</td>
          <td><span class="status-pill pill-${x.kelas}" style="padding:3px 10px; font-size:0.82rem;">${x.kelas}</span></td>
          <td class="fw-bold">${x.C_i.toFixed(4)}</td>
          <td>${x.D_plus.toFixed(4)}</td>
          <td>${x.D_minus.toFixed(4)}</td>
          <td>${x.kriteria.fault_severity.toFixed(3)}</td>
          <td>${x.kriteria.inverter_health.toFixed(3)}</td>
          <td>${x.kriteria.soiling_index.toFixed(3)}</td>
        </tr>`).join("")}
    </tbody>`;

  document.querySelectorAll("#tabelHasil tr.row-klik").forEach(tr => {
    tr.addEventListener("click", () => {
      const it = HASIL_TERAKHIR.urut.find(u => u.scenario_id === tr.dataset.id);
      if (it) {
        tampilkanInspector(it);
        switchView("dashboard");
        setTimeout(() => highlight3DSelected(it.scenario_id, true), 100);
      }
    });
  });
}

/* ==========================================================================
   PROSES UTAMA MULTI-SKENARIO
   ========================================================================== */
function jalankanProses(notif = true, customDataset = null) {
  try {
    const sumber = $("sumberSelect").value;
    let data = customDataset;
    if (!data) {
      if (sumber === "unggah" && !DATA_UNGGAH) throw new Error("Pilih file CSV terlebih dahulu.");
      data = sumber === "referensi" ? MODEL.data_referensi : DATA_UNGGAH;
    }
    const pakaiOOF = $("pakaiOOF").checked && sumber === "referensi" && !customDataset;

    const hasil = data.map(row => {
      const sid = String(row.scenario_id);
      const proba = probabilitas(MODEL.trees, MODEL.kelas.length, siapkanFitur(row));
      const modelKelas = MODEL.kelas[argmax(proba)];
      const kelas = (pakaiOOF && MODEL.oof && MODEL.oof[sid] !== undefined) ? MODEL.oof[sid] : modelKelas;
      const kriteria = {};
      for (const c of KRITERIA) kriteria[c] = Number(row[c]);
      return { scenario_id: sid, kelas, kriteria };
    });

    const kandidat = hasil.filter(h => h.kelas !== "Monitor");
    if (kandidat.length < 2) throw new Error("Minimal butuh 2 panel non-Monitor untuk menghitung peringkat TOPSIS.");
    const { hasil: urut, bobot, Ap, An, modeBobot } = jalankanTopsis(kandidat);

    HASIL_TERAKHIR = { total: hasil.length, nKandidat: kandidat.length, urut, bobot, Ap, An, modeBobot };

    const nR = urut.filter(x => x.kelas === "Repair").length;
    const nI = urut.filter(x => x.kelas === "Inspect").length;
    const nC = urut.filter(x => x.kelas === "Clean").length;
    const nM = hasil.length - kandidat.length;

    animateVal($("kpiTotal"), hasil.length);
    animateVal($("kpiRepair"), nR);
    animateVal($("kpiInspect"), nI);
    animateVal($("kpiClean"), nC);
    animateVal($("kpiMonitor"), nM);

    const top1 = urut[0];
    const teksBobot = modeBobot === "pakar" ? "Bobot Pakar" : "Entropy";
    $("execSub").innerHTML = `Prioritas #1: <b class="text-dark">${top1.scenario_id}</b> (${top1.kelas}, C<sub>i</sub> = ${top1.C_i.toFixed(4)}) &middot; Mode: <b>${teksBobot}</b>`;

    tampilkanInspector(top1);
    build3DPanels(urut.slice(0, 24));
    renderCharts(nR, nI, nC, nM, urut.slice(0, 10));
    renderRincian(HASIL_TERAKHIR);
    renderTabelHasil();

    if (notif) showToast(`Analisis selesai (${teksBobot})! ${kandidat.length} kandidat diurutkan.`, "success");
  } catch (err) {
    showToast(err.message, "danger");
  }
}

$("sumberSelect").addEventListener("change", () => {
  $("blokUnggah").classList.toggle("d-none", $("sumberSelect").value !== "unggah");
});
$("fileCsv").addEventListener("change", e => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      DATA_UNGGAH = parseCSV(r.result);
      showToast(`${DATA_UNGGAH.length} baris CSV terbaca otomatis. Klik Jalankan Analisis.`, "dark");
    } catch (err) {
      DATA_UNGGAH = null;
      showToast(err.message, "danger");
    }
  };
  r.readAsText(f);
});
$("btnTemplate").addEventListener("click", () => {
  const csv = [
    "scenario_id,irradiance_level,module_temperature,soiling_index,inverter_health,fault_severity,accessibility_score,maintenance_cost,weather_risk,sensor_quality,data_gap_rate,inverter_status",
    "S0001,0.6156,0.2864,0.1538,0.685,0.2327,0.7111,0.5275,0.1095,0.2804,0.3519,normal",
    "S0002,0.5,0.6103,0.6705,0.3142,0.6365,0.5233,0.6039,0.3089,0.4335,0.5532,degraded"
  ].join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "template_panel_surya.csv";
  a.click();
});
function unduhHasilCsv() {
  if (!HASIL_TERAKHIR) return;
  const baris = ["scenario_id,kelas_tindakan,C_i,peringkat"].concat(
    HASIL_TERAKHIR.urut.map(x => `${x.scenario_id},${x.kelas},${x.C_i},${x.peringkat}`)
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([baris.join("\n")], { type: "text/csv" }));
  a.download = "hasil_prioritas_solarguard.csv";
  a.click();
  showToast("Hasil prioritas CSV berhasil diunduh.", "dark");
}
$("btnUnduh").addEventListener("click", unduhHasilCsv);
$("btnUnduhTop").addEventListener("click", unduhHasilCsv);
$("btnProses").addEventListener("click", () => jalankanProses(true));
$("cariId").addEventListener("input", renderTabelHasil);
$("filterKelas").addEventListener("change", renderTabelHasil);

/* ==========================================================================
   SIMULASI 1 SKENARIO & BUILDER INPUT PANEL MANUAL -> EKSPOR CSV
   ========================================================================== */
$("formSatu").innerHTML = GRUP_FITUR.map(g => `
  <div class="small fw-bold text-uppercase text-secondary mt-3 mb-2">${g.judul}</div>
  <div class="row g-2">
    ${g.items.map(it => `
      <div class="col-sm-6 col-xl-3">
        <div class="slider-card-light h-100">
          <div class="d-flex justify-content-between align-items-center mb-1 gap-1">
            <span class="small fw-bold text-dark">${it.nama}</span>
            <input type="number" step="0.01" min="0" max="1" value="0.5" id="s_${it.key}"
              class="form-control form-control-sm text-center fw-bold" style="width:68px;"
              oninput="syncSlider('${it.key}', this.value, 'num')">
          </div>
          <input type="range" step="0.01" min="0" max="1" value="0.5" id="r_${it.key}" class="form-range"
            oninput="syncSlider('${it.key}', this.value, 'range')">
          <div class="d-flex justify-content-between text-muted" style="font-size:11px;">
            <span>${it.kiri} (0)</span><span>${it.kanan} (1)</span>
          </div>
          <div class="text-secondary mt-1 pt-1 border-top" style="font-size:10.5px;">${it.skala}</div>
        </div>
      </div>`).join("")}
  </div>`).join("");

function syncSlider(key, val, src) {
  if (src === "num") $("r_" + key).value = val;
  else $("s_" + key).value = val;
  if ($("autoSimulasi").checked) jalankanSatuSkenario();
}

function isiContoh(tipe) {
  const c = CONTOH_SKENARIO[tipe];
  NUMERIK.forEach(k => { $("s_" + k).value = c[k]; $("r_" + k).value = c[k]; });
  $("statusSatu").value = c.inverter_status;
  jalankanSatuSkenario();
}

function resetFormSatu() {
  NUMERIK.forEach(k => { $("s_" + k).value = 0.5; $("r_" + k).value = 0.5; });
  $("statusSatu").value = "normal";
  jalankanSatuSkenario();
}

function ambilObjekInput() {
  const obj = {
    scenario_id: $("inputIdPanel").value.trim() || ("P_UJI_" + String(DAFTAR_CSV_MANUAL.length + 1).padStart(2, "0")),
    inverter_status: $("statusSatu").value
  };
  NUMERIK.forEach(k => obj[k] = Number($("s_" + k).value));
  return obj;
}

function jalankanSatuSkenario() {
  try {
    const baris = ambilObjekInput();
    const p = probabilitas(MODEL.trees, MODEL.kelas.length, siapkanFitur(baris));
    const idx = argmax(p);
    const kelas = MODEL.kelas[idx];
    const persen = (p[idx] * 100).toFixed(1);

    $("msgSatu").innerHTML = `
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
        <span class="status-pill pill-${kelas}">${LABEL_INDO[kelas]}</span>
        <span class="small fw-semibold text-secondary">Keyakinan: <b class="text-dark">${persen}%</b></span>
      </div>
      <div class="p-2 rounded-3 bg-light border small text-dark mb-3">
        <b>Saran:</b> ${PENANGANAN[kelas]}
      </div>
      <div class="vstack gap-2">
        ${MODEL.kelas.map((c, i) => `
          <div>
            <div class="d-flex justify-content-between small fw-semibold mb-1">
              <span>${c}</span><span>${(p[i] * 100).toFixed(2)}%</span>
            </div>
            <div class="progress" style="height:7px;">
              <div class="progress-bar" style="width:${(p[i] * 100).toFixed(1)}%; background:${WARNA_CSS[c]};"></div>
            </div>
          </div>`).join("")}
      </div>`;
    return kelas;
  } catch (err) {
    showToast(err.message, "danger");
    return "Monitor";
  }
}

function renderDaftarManual() {
  const n = DAFTAR_CSV_MANUAL.length;
  $("countManual").textContent = n;
  $("badgeManual").textContent = n;
  $("badgeManual").classList.toggle("d-none", n === 0);
  $("btnClearManual").classList.toggle("d-none", n === 0);
  $("btnSimpanCsvManual").disabled = n === 0;
  $("btnUjiManual4D").disabled = n < 2;

  if (n === 0) {
    $("listManualBox").innerHTML = `
      <div class="text-center text-muted small py-3">
        Belum ada panel ditambahkan. Atur slider di kiri lalu klik <b>Tambah ke Daftar CSV</b>.
      </div>`;
    return;
  }

  $("listManualBox").innerHTML = DAFTAR_CSV_MANUAL.map((row, idx) => `
    <div class="manual-row">
      <div>
        <div class="fw-bold small text-dark">${row.scenario_id}</div>
        <div style="font-size:11.5px;" class="text-secondary">Inverter: ${row.inverter_status} &middot; Fault: ${row.fault_severity}</div>
      </div>
      <div class="d-flex align-items-center gap-2">
        <span class="status-pill pill-${row._pred}" style="padding:2px 9px; font-size:11.5px;">${row._pred}</span>
        <button type="button" class="btn btn-sm btn-outline-danger py-0 px-2" onclick="hapusBarisManual(${idx})" title="Hapus">
          <i class="bi bi-x-lg"></i>
        </button>
      </div>
    </div>`).join("");
}

function hapusBarisManual(idx) {
  DAFTAR_CSV_MANUAL.splice(idx, 1);
  renderDaftarManual();
}

$("btnTambahCsv").addEventListener("click", () => {
  const obj = ambilObjekInput();
  const pred = jalankanSatuSkenario();
  DAFTAR_CSV_MANUAL.push({ ...obj, _pred: pred });
  $("inputIdPanel").value = "P_UJI_" + String(DAFTAR_CSV_MANUAL.length + 1).padStart(2, "0");
  renderDaftarManual();
  showToast(`Panel <b>${obj.scenario_id}</b> (${pred}) ditambahkan ke daftar CSV.`, "success");
});

$("btnClearManual").addEventListener("click", () => {
  DAFTAR_CSV_MANUAL = [];
  $("inputIdPanel").value = "P_UJI_01";
  renderDaftarManual();
  showToast("Daftar input manual dikosongkan.", "secondary");
});

$("btnSimpanCsvManual").addEventListener("click", () => {
  if (DAFTAR_CSV_MANUAL.length === 0) return;
  const cols = ["scenario_id", ...NUMERIK, "inverter_status"];
  const lines = [cols.join(",")].concat(
    DAFTAR_CSV_MANUAL.map(r => cols.map(c => r[c]).join(","))
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
  a.download = "data_panel_manual.csv";
  a.click();
  showToast(`File <b>data_panel_manual.csv</b> (${DAFTAR_CSV_MANUAL.length} panel) tersimpan!`, "success");
});

$("btnUjiManual4D").addEventListener("click", () => {
  if (DAFTAR_CSV_MANUAL.length < 2) return;
  DATA_UNGGAH = DAFTAR_CSV_MANUAL.map(r => {
    const clean = { ...r };
    delete clean._pred;
    return clean;
  });
  $("sumberSelect").value = "unggah";
  $("blokUnggah").classList.remove("d-none");
  jalankanProses(true, DATA_UNGGAH);
  switchView("dashboard");
});

$("statusSatu").addEventListener("change", () => { if ($("autoSimulasi").checked) jalankanSatuSkenario(); });
$("btnPrediksiSatu").addEventListener("click", jalankanSatuSkenario);

/* --- Start --- */
window.addEventListener("DOMContentLoaded", () => {
  initBobotPakarUI();
  init3D();
  jalankanProses(false);
  jalankanSatuSkenario();
  renderDaftarManual();
});