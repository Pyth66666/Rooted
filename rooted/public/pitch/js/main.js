// ROOTED — Beyond the bottle. Beat controller, camera, overlays and presenter tools.
// Everything on screen is a function of (beat, seconds into the beat); the frame loop only
// damps towards it, so going back or jumping a beat always lands in the right state.
import * as THREE from "/pitch/vendor/three.module.js";
import { RoomEnvironment } from "/pitch/vendor/RoomEnvironment.js";
import {
  BEATS, beatByN, TOTAL_SECONDS, aishaAt, doorsAt, claimAt, lookFor, floaterAt, FLOAT, spaceFor, FOLD_AT,
  wallAt, signAt, phoneAt, bottleAt, lineAt, engineAt, SPOT_TIMES, LINE_TIMES, PICK_TIMES, READY_AT,
} from "/pitch/js/beats.js";
import { buildWorld, FLOOR_Y } from "/pitch/js/scene.js";
import { createSound } from "/pitch/js/sound.js";
import { BAY, PICKS, CLAIMS, SHORTCUTS } from "/pitch/js/wall.js";
import { buildStudio, STUDIO, PHONE_AT, BOTTLE_AT, INGREDIENTS, PICK_ORDER } from "/pitch/js/studio.js";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const DEV = params.has("fps") || ["localhost", "127.0.0.1"].includes(location.hostname);
const motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
let reducedMotion = motionQuery.matches || params.has("reduced");
motionQuery.addEventListener("change", (e) => { reducedMotion = e.matches || params.has("reduced"); });

// ---- Renderer ----------------------------------------------------------------------
const canvas = $("stage");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap; // three r186 removed PCFSoftShadowMap

const scene = new THREE.Scene();
scene.fog = new THREE.Fog("#4c4a55", 22, 90);
const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 500);

await document.fonts.load("500 92px 'Inter Tight'").catch(() => {});
await document.fonts.load("600 46px 'Inter Tight'").catch(() => {});
await document.fonts.load("400 64px 'Newsreader'").catch(() => {});
// A soft studio reflection for plastic and glass (not used as scene lighting).
const pmrem = new THREE.PMREMGenerator(renderer);
const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
pmrem.dispose();
const world = buildWorld(scene, envMap);
const studio = buildStudio(scene, envMap);
const wall = world.wall;

// ---- Quality modes -----------------------------------------------------------------
const QUALITY = {
  normal: { label: "Normal quality", pixelRatio: Math.min(devicePixelRatio, 1), // 125% Windows scaling would otherwise cost ~1.5x the pixels
    shadows: true, shadowSize: 2048, lights: 3, allProducts: true, grain: true },
  low: { label: "Low quality", pixelRatio: 0.75, shadows: false, shadowSize: 512, lights: 2, allProducts: false, grain: false },
};
let quality = localStorage.getItem("rooted-pitch-quality") === "low" ? "low" : "normal";

function applyQuality(name, announce) {
  const q = QUALITY[name];
  quality = name;
  localStorage.setItem("rooted-pitch-quality", name);
  renderer.setPixelRatio(q.pixelRatio);
  resize();
  if (renderer.shadowMap.enabled !== q.shadows) {
    renderer.shadowMap.enabled = q.shadows;
    scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
  }
  if (world.dusk.shadow.mapSize.x !== q.shadowSize) {
    world.dusk.shadow.mapSize.set(q.shadowSize, q.shadowSize);
    world.dusk.shadow.map?.dispose();
    world.dusk.shadow.map = null;
  }
  applyStage(stage || "street", true);
  document.body.classList.toggle("grain-off", !q.grain);
  warm();
  if (announce) toast(q.label);
}

// Which lights and products each part of the film needs. warm() compiles every combination
// up front, so switching sets never stalls a frame.
const L = world.lights;
const LIGHT_SETS = {
  street: { 3: [L.street, L.interior[0], L.interior[1]], 2: [L.street, L.interior[0]] },
  aisle: { 3: [L.interior[0], L.interior[1], L.interior[2]], 2: [L.interior[0], L.interior[2]] },
  // The bay is lit by the nearest ceiling light and its own wash; the lights further up the aisle add ~1%.
  bay: { 3: [L.interior[2], world.wall.wash], 2: [L.interior[2], world.wall.wash] },
  // The studio is lit by the sky and one key light: no point lights at all.
  studio: { 3: [], 2: [] },
};
const allPoints = [L.street, ...L.interior, world.wall.wash];
const STUDIO_V = new THREE.Vector3(...STUDIO);
const IVORY = new THREE.Color("#f6f2e9");
const HEMI = {
  store: [new THREE.Color("#c3c9d6"), new THREE.Color("#9a8a74")],
  studio: [new THREE.Color("#fffaf0"), new THREE.Color("#cfc5b2")],
};
function stageFor(n, space) {
  if (space === "studio") return "studio";
  return n <= 2 ? "street" : n === 3 ? "aisle" : "bay";
}
let stage = "";
function applyStage(name, force) {
  if (name === stage && !force) return;
  stage = name;
  const q = QUALITY[quality];
  const on = LIGHT_SETS[name][q.lights];
  for (const l of allPoints) l.visible = on.includes(l);
  const inStudio = name === "studio";
  // Inside the bay the dusk sun is behind a roof: no shadow pass, no light. In the studio it is the key light.
  const dusk = world.dusk;
  if (inStudio) {
    dusk.position.copy(STUDIO_V).add(new THREE.Vector3(-5, 10, 7));
    dusk.target.position.copy(STUDIO_V).add(new THREE.Vector3(0, 0, -5));
    dusk.color.set("#fff3e2");
    dusk.intensity = 1.5;
    dusk.castShadow = q.shadows;
  } else {
    dusk.position.set(-12, 14, 14);
    dusk.target.position.set(0, 0, -4);
    dusk.color.set("#ffd2a8");
    dusk.intensity = name === "bay" ? 0 : 1.4;
    dusk.castShadow = q.shadows && name !== "bay";
  }
  dusk.target.updateMatrixWorld();
  world.hemi.color.copy(HEMI[inStudio ? "studio" : "store"][0]);
  world.hemi.groundColor.copy(HEMI[inStudio ? "studio" : "store"][1]);
  world.sky.visible = !inStudio;
  scene.background = inStudio ? IVORY : null;
  studio.root.visible = inStudio;
  // From the bay only the products on the centre aisle can be seen.
  for (const m of world.products) m.count = q.allProducts && name !== "bay" ? m.userData.full : m.userData.aisle;
}

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // Keep the horizontal framing on narrow windows.
  camera.fov = w / h < 1.5 ? 40 * (1.5 / (w / h)) ** 0.6 : 40;
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);

// ---- Camera paths ------------------------------------------------------------------
const v3 = (a) => new THREE.Vector3(...a);
function preparePath(c) {
  if (c.pos.length < 2) return; // a still frame
  c.posCurve = new THREE.CatmullRomCurve3(c.pos.map(v3), false, "centripetal");
  c.lookCurve = new THREE.CatmullRomCurve3(c.look.map(v3), false, "centripetal");
}
for (const b of BEATS) {
  if (!b.camera) continue;
  preparePath(b.camera);
  if (b.camera.after) preparePath(b.camera.after);
}
const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2); // ≈ cubic-bezier(.65,0,.35,1)
const easeOut = (x) => 1 - (1 - x) ** 3;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, u) => a + (b - a) * u;

const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
const fromPos = new THREE.Vector3(), fromLook = new THREE.Vector3();
const tmpPos = new THREE.Vector3(), tmpLook = new THREE.Vector3();

// A beat may cut to a second path part way through (the page fold, the return to the shop).
function segmentFor(beat, t) {
  const c = beat.camera;
  return c.after && t >= c.after.at ? { c: c.after, t: t - c.after.at, cut: true } : { c, t, cut: false };
}
function cameraFor(beat, t, outPos, outLook) {
  const { c, t: lt } = segmentFor(beat, t);
  if (!c.posCurve) {
    outPos.set(...c.pos[0]);
    outLook.set(...c.look[0]);
    return;
  }
  // Reduced motion: only the last stretch of each move, at a fifth of the distance.
  const u = reducedMotion ? 0.8 + 0.2 * easeInOut(clamp01(lt / c.duration)) : easeInOut(clamp01(lt / c.duration));
  c.posCurve.getPoint(u, outPos);
  c.lookCurve.getPoint(u, outLook);
  if (!reducedMotion) {
    // A slow breathing drift so the frame is never dead-still, until a beat freezes it.
    const d = beat.freezeAt ? 1 - clamp01((t - beat.freezeAt + 1.2) / 1.2) : beat.n === 5 ? 0 : 1;
    outPos.x += Math.sin(t * 0.31) * 0.025 * d;
    outPos.y += Math.sin(t * 0.23 + 1) * 0.015 * d;
  }
}

// ---- Presentation state -------------------------------------------------------------
let started = false;
let index = 0; // 0-based beat
let beatStart = 0; // seconds (performance clock)
let timerStart = 0;
let blendSeconds = 1.6;
let folded = false; // beat 7: has the page fold happened yet
let snapLook = true;
// ?capture: a clock the deck exporter steps by hand, and no HTML overlays (the deck draws its own text).
const CAPTURE = params.has("capture");
let captureClock = 0;
if (CAPTURE) document.documentElement.classList.add("capture");
const now = () => (CAPTURE ? captureClock : performance.now() / 1000);
const builtCount = BEATS.filter((b) => b.built).length;

function goTo(next) {
  if (next < 0) return;
  if (slideAt >= 0) { slideAt = -1; deckEl.classList.remove("show"); document.body.classList.remove("on-deck"); renderFlow(); }
  if (next >= builtCount) {
    if (next < BEATS.length) toast(`Beats ${builtCount + 1}–${BEATS.length} arrive in the next build stage`);
    return;
  }
  if (next === index && started) return;
  fromPos.copy(camPos);
  fromLook.copy(camLook);
  // A jump of more than one beat, going back, or reduced motion cuts through a short fade instead of flying.
  const jump = Math.abs(next - index) > 1 || next < index || (next === index + 1 && BEATS[next].cutIn);
  const prevSpace = spaceNow();
  index = next;
  beatStart = now();
  folded = false;
  armBeat();
  // Moving into a different world can't fly: cut (the beats are built so the cut lands on ivory).
  const crossing = spaceNow() !== prevSpace;
  if (reducedMotion || jump) { fade(); blendSeconds = 0; snapLook = true; } else if (crossing) { blendSeconds = 0; snapLook = true; } else blendSeconds = 1.6;
  showBeat();
}

const sound = createSound();

function begin() {
  sound.start();
  started = true;
  timerStart = now();
  beatStart = now();
  index = 0;
  armBeat();
  document.body.classList.add("started");
  showBeat();
}

// The film plays faster than the clock: every camera move, cue and headline is scaled by PACE.
const PACE = new URLSearchParams(location.search).has("slow") ? 1 : 1.4;
const realBeatTime = () => (started ? now() - beatStart : 0);

// ---- The presenter sets the pace: every pop-up waits for a click ----------------------------
// Each beat's pop-ups (cues, headlines, claim tags, spotlights, ingredient lines, the fold) are
// stops on its clock. The clock runs up to just before the next stop and holds there; a click
// releases it. Pop-ups within GROUP seconds of each other arrive on one click; after one, the
// clock runs SETTLE more seconds so its animation finishes, then holds again.
const GROUP = 1.0, SETTLE = 1.6, CATCH_UP = 0.5; // beat-seconds, beat-seconds, real seconds
// What each pop-up is called in the presenter view ("" = rides along with another).
const CUE_NAMES = {
  persona: "Aisha's card", stats: "", "stat-1": "8 in 10", "stat-2": "55.6%", "stats-note": "", reveal: "ROOTED",
  "profile-caption": "", "ingredient-note": "", picks: "", "picks-note": "", "pick-0": "Pick 1: Gentle",
  "pick-1": "Pick 2: Scalp-focused", "pick-2": "Pick 3: Budget-friendly", dashboard: "Retailer dashboard",
};
function stopsFor(b) {
  const ev = (b.cues ?? []).map((c) => ({ t: c.at, label: CUE_NAMES[c.id] ?? "" }));
  if (b.headline) for (const p of b.headline.parts ?? [{ text: b.headline.text, delay: b.headline.delay ?? 0 }]) ev.push({ t: p.delay, label: `"${p.text}"` });
  if (b.n === 4) b.claimTimes.forEach((t, k) => ev.push({ t, label: `Tag: ${CLAIMS[k].text}` }));
  if (b.n === 6) SPOT_TIMES.forEach((t, k) => ev.push({ t, label: `Bottle: ${SHORTCUTS[k].text}` }));
  if (b.n === 7) ev.push({ t: FOLD_AT, label: "Fold to" });
  if (b.n === 8) { PICK_ORDER.forEach((k, i) => ev.push({ t: PICK_TIMES[i], label: `Select: ${k.split(":")[1]}` })); ev.push({ t: READY_AT, label: "See my matches" }); }
  if (b.n === 9) LINE_TIMES.forEach((t, k) => ev.push({ t, label: `Card: ${INGREDIENTS[k].name}` }));
  ev.sort((x, y) => x.t - y.t);
  const groups = [];
  for (const e of ev) {
    if (!groups.length || e.t - groups.at(-1).at > GROUP) groups.push({ at: e.t, last: e.t, labels: [] });
    const g = groups.at(-1);
    g.last = e.t;
    if (e.label) g.labels.push(e.label);
  }
  for (const g of groups) g.label = g.labels.join(" ").replace(/^Fold to ROOTED$/, "Fold to the ROOTED page") || "Next pop-up";
  return groups;
}
// For the presenter: which click of this beat we are on, and what the next one shows.
function clickInfo() {
  const fl = slideAt >= 0 ? SLIDES[slideAt].flow : null;
  if (fl) return { done: flowStep, total: fl.length, next: fl[flowStep] ?? null };
  if (slideAt >= 0 || !started) return null;
  return { done: stopIx, total: stops.length, next: stops[stopIx]?.label ?? null };
}
let stops = [], stopIx = 0, cap = Infinity;
let playFrom = 0, playStart = 0, rushTo = 0, rate = PACE;
function armBeat() {
  stops = CAPTURE ? [] : stopsFor(BEATS[index]); // the deck exporter steps the clock itself
  stopIx = 0;
  playFrom = 0; playStart = now(); rushTo = 0; rate = PACE;
  cap = stops.length ? stops[0].at - 0.01 : Infinity;
}
// Release the next stop. A pop-up still some way ahead is reached quickly, so a click feels instant.
function releaseStop() {
  if (!started || stopIx >= stops.length) return false;
  const s = stops[stopIx++], next = stops[stopIx];
  playFrom = beatTime(); playStart = now();
  const gap = s.at - playFrom;
  rushTo = gap > 0 ? s.at : playFrom;
  rate = gap > 0 ? Math.max(PACE, gap / CATCH_UP) : PACE;
  cap = next ? Math.min(s.last + SETTLE, next.at - 0.01) : Infinity;
  renderNotes(true);
  return true;
}
function beatTime() {
  if (!started) return 0;
  const real = now() - playStart;
  const rushFor = (rushTo - playFrom) / rate; // real seconds spent catching up
  const t = real < rushFor ? playFrom + real * rate : rushTo + (real - rushFor) * PACE;
  return Math.min(t, cap);
}
const spaceNow = () => spaceFor(started ? BEATS[index].n : 1, beatTime(), folded);

// ---- Overlays ------------------------------------------------------------------------
const headline = $("headline");
const persona = $("persona");
const scrim = $("scrim");
let headlineParts = [];

// A headline is one or more parts; each part's words rise in turn at its own delay.
function setHeadline(cfg) {
  headlineParts = [];
  headline.classList.remove("show");
  scrim.classList.remove("show");
  headline.innerHTML = "";
  if (!cfg) return;
  const parts = cfg.parts ?? [{ text: cfg.text, delay: cfg.delay ?? 0 }];
  parts.forEach((part, pi) => {
    const words = part.text.split(" ").map((word, i) => {
      const w = document.createElement("span");
      w.className = "word";
      w.style.transitionDelay = `${i * 55}ms`;
      w.textContent = word;
      headline.append(w, " ");
      return w;
    });
    if (pi < parts.length - 1) headline.append(document.createElement("br"));
    headlineParts.push({ at: part.delay, words, scrim: !!cfg.scrim, shown: false });
  });
}
function updateHeadline(bt) {
  if (!started || slideAt >= 0) return;
  for (const p of headlineParts) {
    if (p.shown || bt < p.at) continue;
    p.shown = true;
    headline.classList.add("show");
    if (p.scrim) scrim.classList.add("show");
    p.words.forEach((w) => w.classList.add("in"));
  }
}

function showBeat() {
  const b = BEATS[index];
  setHeadline(b.headline);
  headline.dataset.place = b.headline?.place ?? "bottom";
  headline.classList.toggle("thought", !!b.headline?.italic);
  headline.dataset.tone = b.headline?.tone ?? "light";
  persona.classList.toggle("street", b.persona === "street");
  renderDots();
  renderNotes(true);
}

const dots = $("dots");
BEATS.forEach((b) => {
  const d = document.createElement("span");
  d.className = "dot";
  d.title = `${BEATS.indexOf(b) + 1}. ${b.title}`;
  dots.append(d);
});
function renderDots() {
  [...dots.children].forEach((d, i) => {
    d.className = "dot" + (i < index ? " done" : i === index ? " current" : "") + (BEATS[i].built ? "" : " unbuilt");
  });
  dots.setAttribute("aria-label", `Beat ${index + 1} of ${BEATS.length}`);
}

const fmt = (s) => {
  const sign = s < 0 ? "−" : "";
  s = Math.abs(Math.floor(s));
  return `${sign}${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const plannedBefore = (i) => BEATS.slice(0, i).reduce((a, b) => a + b.seconds, 0);
let lastNotesSecond = -1;
// Presenter view: /pitch/presenter.html in a second window, on the laptop screen, while this
// window is on the projector. They talk over a BroadcastChannel (same browser, same computer).
const presenter = "BroadcastChannel" in window ? new BroadcastChannel("rooted-pitch") : null;
presenter?.addEventListener("message", ({ data }) => {
  if (data?.type === "step") { if (!started) begin(); else step(data.dir); }
  if (data?.type === "hello") renderNotes(true);
});
function renderNotes(force) {
  const elapsed = started ? now() - timerStart : 0;
  const sec = Math.floor(elapsed);
  if (!force && sec === lastNotesSecond) return;
  lastNotesSecond = sec;
  const sl = slideAt >= 0 ? SLIDES[slideAt] : null;
  const b = sl ? { title: sl.title, act: sl.speaker ? `CIP Spark slides · ${sl.speaker} speaks` : "CIP Spark slides", cue: sl.cue, seconds: 30 } : { ...BEATS[index], act: BEATS[index].speaker ? `${BEATS[index].act} · ${BEATS[index].speaker} speaks` : BEATS[index].act };
  const inBeat = realBeatTime();
  $("n-beat").textContent = sl ? `Slide ${slideAt + 1} of ${SLIDES.length}` : `Beat ${index + 1} of ${BEATS.length}`;
  $("n-title").textContent = b.title;
  $("n-act").textContent = b.act;
  $("n-cue").textContent = b.cue;
  $("n-time").textContent = `${fmt(inBeat)} of ${fmt(b.seconds)}`;
  $("n-plan").textContent = `Planned start ${fmt(plannedBefore(index))}`;
  $("n-elapsed").textContent = fmt(elapsed);
  $("n-remaining").textContent = fmt(TOTAL_SECONDS - elapsed);
  const next = sl ? SLIDES[slideAt + 1] : BEATS[index + 1] ?? SLIDES[0];
  $("n-next").textContent = next ? `Next: ${next.title}` : "Last slide";
  const warn = $("n-warn");
  const level = elapsed >= 300 ? 3 : elapsed >= 270 ? 2 : elapsed >= 240 ? 1 : 0;
  warn.textContent = ["", "4:00 — one minute left", "4:30 — thirty seconds left", "5:00 — time"][level];
  $("notes").dataset.warn = level;
  document.body.dataset.warn = level;
  // The presenter window (P) gets the same notes; the audience screen shows none of them.
  presenter?.postMessage({
    type: "state", started, label: $("n-beat").textContent, title: b.title, act: b.act, cue: b.cue,
    next: $("n-next").textContent, inBeat: $("n-time").textContent, elapsed: fmt(elapsed),
    remaining: fmt(TOTAL_SECONDS - elapsed), warn: warn.textContent, level, slide: sl && !sl.flow ? sl.src : null,
    clicks: clickInfo(),
  });
}

let toastTimer = 0;
function toast(text) {
  const t = $("toast");
  t.textContent = text;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 1600);
}

function fade() {
  const f = $("fade");
  f.classList.remove("run");
  void f.offsetWidth;
  f.classList.add("run");
}

// ---- The page fold (beat 7): the last frame of the shop folds in half and falls away ----------
const foldEl = $("fold");
const foldLeft = foldEl.querySelector(".leaf-l canvas");
const foldRight = foldEl.querySelector(".leaf-r canvas");
function pageFold() {
  if (reducedMotion) { fade(); return; }
  const w = Math.ceil(innerWidth / 2), h = innerHeight;
  const sw = canvas.width / 2, sh = canvas.height;
  for (const [c, sx] of [[foldLeft, 0], [foldRight, sw]]) {
    c.width = w; c.height = h;
    c.getContext("2d").drawImage(canvas, sx, 0, sw, sh, 0, 0, w, h); // straight after render, so the buffer is intact
  }
  foldEl.classList.remove("run");
  void foldEl.offsetWidth;
  foldEl.classList.add("run");
}
foldEl.addEventListener("animationend", (e) => { if (e.target === foldEl) foldEl.classList.remove("run"); });

// ---- The CIP Spark slides: after the last beat, each click shows the next slide ----------------
const SLIDES = [
  // Speaker notes copied word for word from the CIP Spark draft deck.
  {"title": "Executive summary", "speaker": "Ming Ming", "cue": "Rooted is building the intelligence layer for personalised haircare, which we have developed the MVP.\nFor retailers and pharmacies, we help them deliver personalised shopping experiences and better understand their customers.\nFor consumers, we match their hair concerns with suitable products through evidence-led recommendations.\nMore importantly, these insights allow us to identify underserved needs and eventually develop our own science-backed haircare products."},
  {"title": "Market opportunity", "speaker": "Ming Ming", "cue": "Malaysia's haircare market is estimated at RM1.7 billion, with shampoo representing an estimated RM765 million opportunity.\nHowever, we are taking a bottom-up approach.\nOur initial annual revenue target is RM60,000, based on securing one retail partner and acquiring 100 paying consumers.\nThis gives us a focused and measurable starting point."},
  {"title": "How Rooted works: B2B and B2C", "speaker": "Adief", "flow": ["B2B: Shampoo Advisor in store", "B2C: Scan a product", "The learning loop"], "cue": "So, how does Rooted's technology actually work?\nOur intelligence engine combines three key data layers: consumer intelligence, scientific knowledge and product intelligence.\nWhen consumers complete an assessment, our engine identifies suitable ingredients, matches them with available products and explains the science behind each recommendation.\nWhat makes this technology scalable is that the same engine serves two markets.\nFor B2B, we integrate with retailers' existing product catalogues, enabling personalised recommendations online or in-store.\nFor B2C, consumers access Rooted directly to discover products suited to their individual needs.\nWith consent, both channels feed consumer insights back into our engine, helping us continuously refine our recommendations.\nOne intelligence engine, two market applications, and a continuous learning loop."},
  {"title": "How Rooted works: our own products", "speaker": "Adief", "cue": "The second opportunity comes from what we learn through the platform.\nFor example, if consumers with sensitive scalps repeatedly report dissatisfaction with existing anti-hair-fall products, this signals a potential market gap.\nWe can validate that need and work with universities and formulation partners to develop a targeted solution.\nInstead of developing products and searching for customers, we identify customer needs before developing products."},
  {"title": "Go-to-market strategy", "speaker": "Adief", "cue": "Our 18-month roadmap is structured into four phases: Build, Pilot, Prove and Commercialise.\nWe begin by developing our intelligence engine and securing our first retail pilot partner.\nNext, we deploy the platform, onboard users and collect real consumer insights.\nWe then refine our recommendations, validate consumer demand and identify unmet product needs.\nFinally, we focus on commercial readiness, expanding retail partnerships and developing our first formulation prototype.\nOur goal is to prove technical feasibility, consumer demand and commercial viability."},
  {"title": "Roadmap", "speaker": "Adief", "cue": "By month 18, we aim to deliver a commercially ready platform, secure one retail pilot, collect 300–500 consumer profiles, validate one unmet product need and build a pipeline of two additional retail partners."},
  {"title": "Competitive landscape", "speaker": "Ming Ming", "cue": "Existing players such as Revieve, Haut.AI and Prose validate the personalisation opportunity.\nOur differentiation lies in our Malaysia-first haircare focus, evidence-linked recommendations and the intelligence loop connecting consumer outcomes to future product development.\nOver time, this specialised dataset can become our competitive advantage."},
  {"title": "Funding ask", "speaker": "Ming Ming", "cue": "We are seeking RM150,000, with 70% allocated to technology and scientific development, and 30% to market validation and commercialisation.\nWith Cradle's support, we want to build the intelligence behind better haircare decisions and ultimately, better haircare products."},
].map((s, i) => ({ ...s, src: `/pitch/slides/slide-${String(i + 1).padStart(2, "0")}.jpg` }));
let slideAt = -1; // -1: still in the film
const deckEl = $("deck");
const deckImgs = [$("deck-a"), $("deck-b")];
let deckFront = 0;
SLIDES.forEach((s) => { const im = new Image(); im.src = s.src; }); // preload, so no slide arrives blank

// The live B2B/B2C scene: the real MVP in a store kiosk and on a phone, revealed click by click.
const flowEl = $("flow");
let flowStep = 0;
function loadFlowFrames() {
  for (const f of flowEl.querySelectorAll("iframe[data-src]")) { f.src = f.dataset.src; f.removeAttribute("data-src"); }
}
function fitDevices() {
  const big = flowEl.querySelector(".device.big");
  for (const d of flowEl.querySelectorAll(".device")) {
    const w = +d.dataset.w, h = +d.dataset.h;
    const sc = d === big ? Math.min((innerHeight * 0.86) / h, (innerWidth * 0.8) / w)
      : d.classList.contains("phone") ? Math.min((innerHeight * 0.6) / h, (innerWidth * 0.17) / w)
      : Math.min((innerHeight * 0.6) / h, (innerWidth * 0.21) / w);
    d.style.setProperty("--w", w); d.style.setProperty("--h", h); d.style.setProperty("--s", sc.toFixed(4));
  }
}
function zoomDevice(d) {
  const on = d && !d.classList.contains("big");
  for (const x of flowEl.querySelectorAll(".device")) x.classList.toggle("big", on && x === d);
  flowEl.classList.toggle("zoomed", on);
  fitDevices();
}
function renderFlow() {
  const on = slideAt >= 0 && !!SLIDES[slideAt].flow;
  flowEl.classList.toggle("show", on);
  flowEl.dataset.step = on ? flowStep : 0;
  if (!on) zoomDevice(null);
}
addEventListener("resize", fitDevices);
fitDevices();
flowEl.addEventListener("click", (e) => {
  const z = e.target.closest(".device-zoom");
  if (z) zoomDevice(z.closest(".device"));
  else if (flowEl.classList.contains("zoomed") && !e.target.closest(".device")) zoomDevice(null);
});

function showSlide(i, fromAfter = false) {
  slideAt = i;
  flowStep = fromAfter && i >= 0 && SLIDES[i].flow ? SLIDES[i].flow.length : 0;
  if (i >= 0) loadFlowFrames(); // ready before the scene comes up
  renderFlow();
  deckEl.classList.toggle("show", i >= 0);
  document.body.classList.toggle("on-deck", i >= 0);
  if (i < 0) { showBeat(); return; }
  const s = SLIDES[i];
  deckFront = 1 - deckFront;
  const front = deckImgs[deckFront], back = deckImgs[1 - deckFront];
  front.src = s.src;
  front.alt = s.title;
  front.classList.add("on");
  back.classList.remove("on");
  $("deck-count").textContent = `${i + 1} / ${SLIDES.length}`;
  setHeadline(null);
  persona.classList.remove("show");
  renderDots();
  renderNotes(true);
}

// One step forward or back through the film, then the slides.
function step(dir) {
  if (slideAt >= 0) {
    const fl = SLIDES[slideAt].flow;
    if (fl && flowEl.classList.contains("zoomed")) return zoomDevice(null);
    if (fl && dir > 0 && flowStep < fl.length) { flowStep++; renderFlow(); return renderNotes(true); }
    if (fl && dir < 0 && flowStep > 0) { flowStep--; renderFlow(); return renderNotes(true); }
    const next = slideAt + dir;
    if (next >= SLIDES.length) return toast("End of the pitch");
    return showSlide(next, dir < 0);
  }
  if (dir > 0 && releaseStop()) return;
  if (dir > 0 && index === builtCount - 1) return showSlide(0);
  goTo(index + dir);
}

// ---- Input ---------------------------------------------------------------------------
function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen?.();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}
addEventListener("keydown", (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key;
  if (k === "f" || k === "F") return toggleFullscreen();
  if (k === "n" || k === "N") return document.body.classList.toggle("notes-open");
  if (k === "p" || k === "P") {
    const w = open("/pitch/presenter.html", "rooted-presenter", "popup,width=1000,height=680");
    if (!w) toast("Allow pop-ups to open the presenter view");
    return;
  }
  if (k === "q" || k === "Q") return applyQuality(quality === "normal" ? "low" : "normal", true);
  if (k === "m" || k === "M") return toast(sound.toggle() ? "Sound on" : "Sound off");
  if (k === "ArrowRight" || k === " " || k === "PageDown" || k === "Enter") {
    e.preventDefault();
    return started ? step(1) : begin();
  }
  if (k === "ArrowLeft" || k === "PageUp") { e.preventDefault(); if (started) step(-1); }
});
addEventListener("click", (e) => {
  if (e.button !== 0 || e.target.closest("#notes, #flow .device, #flow .device-zoom") || flowEl.classList.contains("zoomed")) return;
  started ? step(1) : begin();
});

// Phones and tablets: swipe left for next, swipe right for back; a tap on the left quarter goes
// back, a tap anywhere else goes forward. The touch handles it, so the click that follows is dropped.
let touchFrom = null;
addEventListener("touchstart", (e) => {
  if (e.touches.length !== 1 || e.target.closest("#notes, #flow .device, #flow .device-zoom") || flowEl.classList.contains("zoomed")) { touchFrom = null; return; }
  const t = e.touches[0];
  touchFrom = { x: t.clientX, y: t.clientY, at: performance.now() };
}, { passive: true });
addEventListener("touchend", (e) => {
  if (!touchFrom) return;
  const t = e.changedTouches[0];
  const dx = t.clientX - touchFrom.x, dy = t.clientY - touchFrom.y;
  const from = touchFrom;
  touchFrom = null;
  e.preventDefault(); // no synthetic click, no double-tap zoom
  if (!started) return begin();
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) return step(dx < 0 ? 1 : -1);
  if (Math.hypot(dx, dy) > 15 || performance.now() - from.at > 600) return; // a drag or a long press
  step(from.x < innerWidth * 0.25 ? -1 : 1);
}, { passive: false });

// ---- Act 02: claims, the look of the frame, floating bottles ------------------------------
const look = { sat: 1, bright: 1, hemi: 1.15, interior: 1, spot: 0, near: 22, far: 90 };
const fogColor = new THREE.Color(0x4c4a55);
const fogTarget = new THREE.Color();
let filterText = "";
const floatLabel = $("float-label");
const easeOutBack = (x) => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;
const fv = new THREE.Vector3(), fw = new THREE.Vector3();

function floatHome(k, out) {
  const p = wall.floaters[k].product;
  return out.set(BAY.front + 0.075, p.y, p.z);
}
function floatSpot(k, out) {
  const [cx, cy, cz] = FLOAT.centre;
  const o = k - (wall.floaters.length - 1) / 2; // centred however many there are
  const back = -o * o * 0.035; // the outer two sit a little nearer the camera
  return out.set(
    cx + FLOAT.right[0] * o * FLOAT.spacing + FLOAT.forward[0] * back,
    cy + (k % 2 ? 0.03 : -0.02),
    cz + FLOAT.right[1] * o * FLOAT.spacing + FLOAT.forward[1] * back,
  );
}

function updateLook(n, bt, space, dt) {
  const target = lookFor(n, bt, space);
  const k = snapLook ? 1 : 1 - Math.exp(-dt * 6);
  for (const key of ["sat", "bright", "hemi", "interior", "spot"]) look[key] += (target[key] - look[key]) * k;
  // Fog distances damp in log space so a fully ivory frame clears evenly.
  look.near = Math.exp(lerp(Math.log(look.near), Math.log(target.fog[1]), k));
  look.far = Math.exp(lerp(Math.log(look.far), Math.log(target.fog[2]), k));
  fogColor.lerp(fogTarget.setHex(target.fog[0]), k);
  snapLook = false;
  scene.fog.color.copy(fogColor);
  scene.fog.near = look.near;
  scene.fog.far = look.far;
  world.hemi.intensity = look.hemi;
  for (const l of L.interior) l.intensity = 13 * look.interior;
  wall.wash.intensity = 2.2 * look.interior;
  // The studio reflection is not a light: dim it with the room, or the plastic glows in the dark.
  const room = space === "studio" ? 1 : look.hemi / 1.15;
  wall.bottleMaterials[0].envMapIntensity = 0.7 * room;
  wall.bottleMaterials[1].envMapIntensity = 0.45 * room;
  const f = Math.abs(look.sat - 1) < 0.004 && Math.abs(look.bright - 1) < 0.004 ? "" : `saturate(${look.sat.toFixed(3)}) brightness(${look.bright.toFixed(3)})`;
  if (f !== filterText) { canvas.style.filter = f; filterText = f; }
}

function updateWall(n, bt) {
  // Claim tags swing down off the shelf edge, sway, then settle when the frame freezes.
  const freeze = beatByN(4).freezeAt;
  wall.claims.forEach((c, k) => {
    const a = claimAt(k, n, bt);
    c.mat.opacity = Math.min(1, a * 1.6) * Math.max(0, 1 - 1.25 * wallAt(n, bt).dim);
    const sway = n === 4 ? Math.sin(bt * 2.1 + k * 1.7) * 0.06 * (1 - clamp01((bt - freeze + 1.5) / 1.5)) : 0;
    c.hinge.rotation.x = (1 - (reducedMotion ? a : easeOutBack(a))) * -1.3 + sway;
    c.pivot.visible = a > 0;
  });

  // Beat 6: four bottles leave the shelf, each is lit in turn, then fades away.
  const inSix = n === 6;
  wall.spot.visible = inSix;
  let litMax = 0, litK = -1;
  wall.floaters.forEach((fl, k) => {
    const s = floaterAt(k, n, bt);
    const lift = reducedMotion ? (s.lift > 0 ? 1 : 0) : s.lift;
    const show = inSix && s.gone < 1;
    wall.setOnShelf(fl.product.n, !inSix);
    fl.group.visible = show;
    if (!show) return;
    floatHome(k, fv);
    floatSpot(k, fw);
    const g = fl.group;
    g.position.lerpVectors(fv, fw, lift);
    g.position.y += Math.sin(lift * Math.PI) * 0.12 + Math.sin(bt * 1.1 + k * 1.3) * 0.012 * lift - s.gone * 0.06;
    g.scale.setScalar((1 + (FLOAT.scale - 1) * lift) * fl.product.scale * (1 - 0.08 * s.gone));
    g.rotation.y = Math.sin(bt * 0.35 + k) * 0.35 * lift;
    const op = (reducedMotion ? clamp01(bt / 0.8) : 1) * (1 - s.gone);
    for (const m of fl.mats) { m.opacity = op; m.depthWrite = op > 0.98; m.envMapIntensity = m.userData.env * (0.18 + 0.82 * s.lit); }
    if (s.lit > litMax) { litMax = s.lit; litK = k; }
  });
  if (litK >= 0) {
    const g = wall.floaters[litK].group;
    wall.spot.position.set(g.position.x - 0.55, g.position.y + 1.5, g.position.z + 0.1);
    wall.spot.target.position.set(g.position.x, g.position.y + 0.15, g.position.z);
  }
  wall.spot.intensity = 16 * litMax * look.spot;
  if (litK >= 0 && litMax > 0.01) {
    const fl = wall.floaters[litK];
    fv.copy(fl.group.position);
    fv.y += fl.height * fl.group.scale.y / fl.product.scale + 0.09;
    placeAt(floatLabel, fv);
    if (floatLabel.dataset.k !== String(litK)) {
      floatLabel.dataset.k = litK;
      floatLabel.querySelector("b").textContent = String(litK + 1).padStart(2, "0");
      floatLabel.querySelector(".txt").textContent = fl.text;
    }
    floatLabel.style.opacity = litMax;
  } else floatLabel.style.opacity = 0;

  // Beats 10 and 13: the other bottles dim; warm glows rise behind the picks or three sections.
  const w = wallAt(n, bt);
  const keep = w.keep === "picks" ? PICK_SET : w.keep === "sections" ? SECTION_SET : EMPTY;
  wall.setDim(w.dim, keep);
  world.productMat.color.setScalar(1 - 0.78 * w.dim);
  wall.pickGlows.forEach((g) => { g.visible = w.picks > 0.001; g.material.opacity = w.picks; });
  wall.sectionGlows.forEach((g) => { g.visible = w.sections > 0.001; g.material.opacity = 0.7 * w.sections; });

  // The ROOTED sign.
  const sg = signAt(n, bt);
  wall.sign.visible = sg.visible;
  wall.signMat.emissiveIntensity = 0.62 * sg.glow;

  // Grain and drift stop when the frame freezes.
  document.body.classList.toggle("frozen", (n === 4 && bt > freeze) || n === 5);
}
const PICK_SET = new Set(PICKS.map((p) => p.product));
const SECTION_SET = new Set(wall.products.filter((p) => wall.sectionSlots.some((s) => s.includes(p.slot))).map((p) => p.n));
const EMPTY = new Set();

// ---- The studio: phone, bottle, ingredient lines and the engine ----------------------------
const PHONE_V = new THREE.Vector3(...PHONE_AT);
const BOTTLE_V = new THREE.Vector3(...BOTTLE_AT);
// The ingredient lines face where the camera ends up in beat 9.
const LINE_FACE = new THREE.Vector3(...beatByN(9).camera.pos.at(-1));
// Positions are local to the studio root (which already sits at STUDIO).
const lineHome = studio.lines.map((m, k) => new THREE.Vector3(0.75, 1.48 - k * 0.195, -2.4));
studio.root.updateMatrixWorld(true);
studio.lines.forEach((m, k) => { m.position.copy(lineHome[k]); m.updateMatrixWorld(); m.lookAt(LINE_FACE); });
const lineQuat = studio.lines.map((m) => m.quaternion.clone());

function updateStudio(n, bt) {
  const ph = phoneAt(n, bt);
  studio.phone.visible = ph.visible;
  if (ph.visible) {
    const r = reducedMotion ? 1 : ph.rise;
    studio.phone.position.copy(PHONE_V).setY(PHONE_V.y - 0.28 * (1 - r));
    studio.phone.rotation.set(0.04, 0.2 - 0.6 * (1 - r) + Math.sin(ph.t * 0.35) * 0.025, 0);
    studio.setScreen(ph.count, ph.ready);
  }

  const bo = bottleAt(n, bt);
  studio.bottle.visible = bo.visible;
  if (bo.visible) studio.bottle.rotation.y = Math.PI / 2 + Math.PI * (reducedMotion ? (bo.turn > 0 ? 1 : 0) : bo.turn) + Math.sin(bt * 0.3) * 0.04;
  studio.lines.forEach((m, k) => {
    const u = lineAt(k, n, bt);
    m.visible = u > 0;
    if (!m.visible) return;
    const p = reducedMotion ? 1 : u;
    // Each line starts on the back label and lifts out into the column beside the bottle.
    fv.set(-0.02, 0.468 + (2.5 - k) * 0.05, 0.2).add(BOTTLE_V);
    m.position.lerpVectors(fv, lineHome[k], p);
    m.quaternion.copy(lineQuat[k]);
    m.scale.setScalar(0.3 + 0.7 * p);
    m.material.opacity = u;
  });

  const en = engineAt(n, bt);
  studio.engine.visible = en.visible;
  if (en.visible) {
    const t = bt + (n === 13 ? 25 : 0);
    studio.engine.scale.setScalar(1 - 0.3 * en.converge);
    studio.core.scale.setScalar(Math.max(0.001, en.core));
    studio.shell.scale.setScalar(Math.max(0.001, en.core * (1 + 0.04 * Math.sin(t * 1.3))));
    studio.shell.rotation.y = t * 0.12;
    studio.glowRing.scale.setScalar(Math.max(0.001, en.core * (1 + 0.06 * Math.sin(t * 2))));
    studio.flyRing.scale.setScalar(Math.max(0.001, en.ring));
    studio.flySteps.forEach((b) => { b.visible = en.ring > 0.05; b.scale.setScalar(en.ring); });
    const a = -Math.PI / 2 + t * 0.55;
    studio.runner.visible = en.ring > 0.3;
    studio.runner.position.set(Math.cos(a) * studio.FLY_R * en.ring, 0, Math.sin(a) * studio.FLY_R * en.ring);
    studio.streams.forEach((s, i) => {
      const u = en.streams[i];
      const c = 1 - en.converge;
      s.node.visible = u > 0.01;
      s.node.position.copy(s.home).multiplyScalar(c);
      s.node.scale.setScalar(Math.max(0.001, u * (0.4 + 0.6 * c)));
      // The tube grows out from the core, and draws back in when the streams converge.
      const count = s.tube.geometry.index.count;
      s.tube.visible = u * c > 0.01;
      s.tube.geometry.setDrawRange(0, Math.floor((count / 6) * u * c) * 6);
      s.flow.visible = en.flow > 0.01 && u > 0.5;
      if (s.flow.visible) {
        for (let j = 0; j < 6; j++) {
          s.curve.getPoint(((t * 0.22 + j / 6) % 1) * c, fw);
          mtx.makeTranslation(fw.x, fw.y, fw.z);
          s.flow.setMatrixAt(j, mtx);
        }
        s.flow.instanceMatrix.needsUpdate = true;
      }
    });
    studio.flowMat.opacity = en.flow;
  }
}
const mtx = new THREE.Matrix4();

// ---- HTML labels pinned to 3D points ------------------------------------------------------
function placeAt(el, worldPos) {
  fw.copy(worldPos).project(camera);
  const behind = fw.z > 1;
  el.style.transform = `translate(${((fw.x + 1) / 2) * innerWidth}px, ${((1 - fw.y) / 2) * innerHeight}px)`;
  el.style.visibility = behind ? "hidden" : "";
}
const anchors = [
  { el: $("engine-label"), at: () => studio.core.getWorldPosition(fv).setY(fv.y + 0.95 * studio.engine.scale.y) },
  ...studio.streams.map((s, i) => ({ el: $(`stream-${i}`), at: () => s.node.getWorldPosition(fv).setY(fv.y + 0.12) })),
  ...studio.flySteps.map((b, i) => ({ el: $(`fly-${i}`), at: () => b.getWorldPosition(fv) })),
];
function updateAnchors() {
  for (const a of anchors) placeAt(a.el, a.at());
  // Beat 10: lines from each pick card up to its bottle on the shelf.
  if ($("picks").classList.contains("show")) {
    PICKS.forEach((pk, i) => {
      const p = wall.products[pk.product];
      fw.set(BAY.front + 0.02, p.y + 0.11, p.z).project(camera);
      const x1 = ((fw.x + 1) / 2) * innerWidth, y1 = ((1 - fw.y) / 2) * innerHeight;
      const r = pickCards[i].getBoundingClientRect();
      const [line, dot] = pickLines[i].children;
      line.setAttribute("x1", r.left + r.width / 2); line.setAttribute("y1", r.top);
      line.setAttribute("x2", x1); line.setAttribute("y2", y1);
      dot.setAttribute("cx", x1); dot.setAttribute("cy", y1);
    });
  }
}
const pickCards = PICKS.map((_, i) => $(`pick-${i}`));
const pickLines = PICKS.map((_, i) => $(`pick-line-${i}`));

// Overlays that appear at set times within a beat.
const cueEls = new Map();
for (const b of BEATS) for (const c of b.cues ?? []) cueEls.set(c.id, $(c.id));
function updateCues(beat, bt) {
  for (const [id, el] of cueEls) {
    const c = started ? beat.cues?.find((x) => x.id === id) : null;
    const on = !!c && bt >= c.at && (c.until == null || bt < c.until);
    if (el.classList.contains("show") !== on) el.classList.toggle("show", on);
  }
}

// Compile every shader the presentation can need, so no beat stalls on its first frame.
function warm() {
  const keepStage = stage;
  const restore = [];
  const showAll = (o) => { restore.push([o, o.visible]); o.visible = true; };
  wall.floaters.forEach((f) => showAll(f.group));
  wall.claims.forEach((c) => showAll(c.pivot));
  [wall.sign, ...wall.pickGlows, ...wall.sectionGlows, studio.phone, studio.bottle, studio.engine, ...studio.lines, studio.root].forEach(showAll);
  const cast = world.dusk.castShadow;
  for (const name of Object.keys(LIGHT_SETS)) {
    applyStage(name, true);
    studio.root.visible = true;
    for (const shadow of [true, false]) for (const spot of [true, false]) {
      world.dusk.castShadow = shadow && renderer.shadowMap.enabled;
      wall.spot.visible = spot;
      renderer.compile(scene, camera);
    }
  }
  world.dusk.castShadow = cast;
  wall.spot.visible = false;
  for (const [o, v] of restore) o.visible = v;
  applyStage(keepStage || "street", true);
}

// ---- Frame loop -------------------------------------------------------------------------
const aisha = world.aisha;
const aPos = new THREE.Vector2();
let aDir = 0, walkPhase = 0, walkAmount = 0, doors = 0;
let last = now();
let fpsFrames = 0, fpsSince = now();
const fpsEl = $("fps");
if (DEV) fpsEl.hidden = false;

function frame() {
  const t = now();
  const dt = Math.min(0.1, t - last);
  last = t;
  const beat = BEATS[index];
  const n = started ? beat.n : 1;
  const bt = beatTime();
  updateHeadline(bt);
  sound.update(n, bt, dt, started);

  // Beat 7 folds the shop away: render one last shop frame, capture it, then switch worlds.
  const foldNow = started && n === 7 && !folded && bt >= FOLD_AT;
  const space = spaceFor(n, bt, folded);
  applyStage(stageFor(n, space));

  // Camera: the beat's path, blended in from wherever the camera was; cuts inside a beat are hard.
  cameraFor(beat, foldNow ? FOLD_AT - 0.001 : bt, tmpPos, tmpLook);
  const seg = segmentFor(beat, bt);
  if (started && blendSeconds > 0 && bt < blendSeconds && !seg.cut) {
    const w = easeOut(bt / blendSeconds);
    camPos.lerpVectors(fromPos, tmpPos, w);
    camLook.lerpVectors(fromLook, tmpLook, w);
  } else {
    camPos.copy(tmpPos);
    camLook.copy(tmpLook);
  }
  camera.position.copy(camPos);
  camera.lookAt(camLook);

  // Doors ease towards where the story wants them.
  const doorTarget = started ? doorsAt(n, bt) : 0;
  doors += (doorTarget - doors) * (1 - Math.exp(-dt * 6));
  for (const d of world.doors) d.position.x = d.userData.restX + d.userData.side * 1.22 * easeInOut(clamp01(doors));

  // Aisha follows her path; damping hides the jump when the presenter goes back a beat.
  const a = started ? aishaAt(n, bt) : aishaAt(1, 0);
  const k = 1 - Math.exp(-dt * 8);
  const px = aPos.x, pz = aPos.y;
  aPos.x += (a.x - aPos.x) * k;
  aPos.y += (a.z - aPos.y) * k;
  const moved = Math.hypot(aPos.x - px, aPos.y - pz);
  walkPhase += moved * 5.2;
  walkAmount += ((a.moving ? 1 : 0) - walkAmount) * (1 - Math.exp(-dt * 5));
  let dd = a.dir - aDir;
  dd = Math.atan2(Math.sin(dd), Math.cos(dd));
  aDir += dd * (1 - Math.exp(-dt * 5));
  const bob = aisha.pose(walkPhase, walkAmount);
  aisha.group.position.set(aPos.x, FLOOR_Y + bob, aPos.y);
  aisha.group.rotation.y = aDir;
  // Beat 7 pushes in to the kiosk past where she stands: keep her out of the shot.
  aisha.group.visible = !(started && n === 7);

  updateLook(n, bt, space, dt);
  updateWall(n, bt);
  updateStudio(n, bt);
  updateCues(beat, bt);

  renderer.render(scene, camera);
  updateAnchors();
  if (foldNow) {
    pageFold();
    folded = true;
    snapLook = true;
  }
  renderNotes(false);

  if (DEV) {
    fpsFrames++;
    if (t - fpsSince >= 0.5) {
      fpsEl.textContent = `${Math.round(fpsFrames / (t - fpsSince))} fps · ${quality}`;
      window.__fps = fpsFrames / (t - fpsSince);
      fpsFrames = 0;
      fpsSince = t;
    }
  }
  requestAnimationFrame(frame);
}

// Start Aisha at her opening mark, warm the shaders, then show the cover.
const start = aishaAt(1, 0);
aPos.set(start.x, start.z);
aDir = start.dir;
cameraFor(BEATS[0], 0, camPos, camLook);
camera.position.copy(camPos);
camera.lookAt(camLook);
applyQuality(quality, false);
renderDots();
renderNotes(true);
document.body.classList.add("ready");
requestAnimationFrame(frame);

// Exposed for automated checks in the browser.
window.__pitch = { get beat() { return index + 1; }, get started() { return started; }, get quality() { return quality; }, goTo: (n) => goTo(n - 1), begin, sound };
if (CAPTURE) {
  // Advance the clock by dt seconds of real time and draw one frame, so damped motion matches playback.
  window.__pitch.step = (dt) => new Promise((res) => { captureClock += dt; requestAnimationFrame(() => requestAnimationFrame(res)); });
}
if (DEV) {
  // Average GPU+CPU milliseconds per frame, independent of the display's frame cap.
  window.__pitch.bench = (frames = 60) => {
    const gl = renderer.getContext();
    renderer.render(scene, camera);
    gl.finish();
    const t0 = performance.now();
    for (let i = 0; i < frames; i++) renderer.render(scene, camera);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); // waits for the GPU
    return (performance.now() - t0) / frames;
  };
  window.__pitch.dev = { renderer, scene, world, studio, THREE, camera, skipTimer: (s) => { timerStart -= s; } };
}
