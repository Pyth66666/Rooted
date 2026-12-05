// The digital space (Acts 03–06): an ivory studio that holds the phone profile (beat 8),
// the ingredient decoding (beat 9) and the intelligence engine (beats 12–13).
// It sits far behind the pharmacy; main.js switches the camera and lights between them.
import * as THREE from "/pitch/vendor/three.module.js";

export const STUDIO = [0, 0, -120];
export const PHONE_AT = [-0.32, 1.36, 0]; // relative to STUDIO
export const BOTTLE_AT = [0, 0.32, -3.2];
export const ENGINE_AT = [0, 1.2, -14];

const IVORY = "#f6f2e9", SAGE = "#2f4a3a", YELLOW = "#f3cf5a", CHARCOAL = "#22231f";

// ---- Phone profile content (beat 8). Aisha's selections are illustrative. -------------------
export const PROFILE = [
  { label: "Concerns", options: ["Hair fall", "Dryness", "Dandruff", "Frizz", "Breakage"], pick: ["Hair fall"] },
  { label: "Scalp", options: ["Sensitive", "Oily", "Dry", "Normal"], pick: ["Sensitive"] },
  { label: "Hair type", options: ["Straight", "Wavy", "Curly", "Coily"], pick: ["Straight"] },
  { label: "Lifestyle", options: ["Wears tudung", "Humid weather", "Frequent washing", "Heat styling"], pick: ["Wears tudung", "Humid weather"] },
  { label: "Budget", options: ["RM20–40", "RM40–60", "RM60–100", "Flexible"], pick: ["RM40–60"] },
];
export const PICK_ORDER = PROFILE.flatMap((s) => s.pick.map((p) => s.label + ":" + p));

// ---- Ingredient decoding (beat 9). Simplified demo content, cautious wording. ---------------
export const INGREDIENTS = [
  { name: "SLES", note: "Cleanser. Can irritate some sensitive scalps.", tag: "Potential sensitivity consideration", kind: "watch" },
  { name: "Biotin", note: "Evidence for hair fall is limited.", tag: "Limited evidence", kind: "limited" },
  { name: "Caffeine", note: "Some early studies; results vary.", tag: "Early evidence", kind: "early" },
  { name: "Panthenol", note: "Moisturising and conditioning.", tag: "Cosmetic function", kind: "cosmetic" },
  { name: "Hydrolyzed keratin", note: "Conditions the hair surface.", tag: "Cosmetic function", kind: "cosmetic" },
  { name: "Fragrance", note: "Can irritate some sensitive scalps.", tag: "Potential sensitivity consideration", kind: "watch" },
];
const TAG_STYLE = {
  watch: { bg: "#f6e3d9", fg: "#8a3f2a" },
  limited: { bg: "#ece8de", fg: "#5d5a50" },
  early: { bg: "#fbefc6", fg: "#6d5510" },
  cosmetic: { bg: "#dde7e0", fg: "#2f4a3a" },
};

function canvasTexture(w, h, draw, scale = 2) {
  const c = document.createElement("canvas");
  c.width = w * scale; c.height = h * scale;
  const g = c.getContext("2d");
  g.scale(scale, scale);
  draw(g, c);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function roundRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

// ---- The phone screen, redrawn as Aisha's choices fill in ------------------------------------
const SW = 420, SH = 920; // CSS pixels of the screen canvas (drawn at 2x)
function drawScreen(g, picked, ready) {
  g.clearRect(0, 0, SW, SH);
  g.save();
  g.beginPath(); g.roundRect(0, 0, SW, SH, 44); g.clip();
  g.fillStyle = IVORY; g.fillRect(0, 0, SW, SH);
  // Status bar
  g.fillStyle = CHARCOAL; g.font = "600 15px 'Inter Tight', Arial, sans-serif"; g.textBaseline = "middle";
  g.fillText("9:41", 34, 30);
  g.fillRect(SW - 62, 25, 26, 11); g.fillRect(SW - 34, 28, 3, 5);
  g.beginPath(); g.roundRect(SW / 2 - 52, 16, 104, 28, 14); g.fill(); // camera island
  // Header
  g.fillStyle = SAGE; g.font = "600 13px 'Inter Tight', Arial, sans-serif";
  g.letterSpacing = "4px"; g.fillText("ROOTED", 30, 78); g.letterSpacing = "0px";
  g.fillStyle = CHARCOAL; g.font = "400 34px 'Newsreader', Georgia, serif"; g.textBaseline = "alphabetic";
  g.fillText("Your hair profile", 30, 130);
  g.fillStyle = "#6b736c"; g.font = "400 14px 'Inter Tight', Arial, sans-serif";
  g.fillText("Aisha · persona for illustration", 30, 154);
  // Progress
  const done = picked.size / PICK_ORDER.length;
  g.fillStyle = "#e3ddd0"; g.fillRect(30, 172, SW - 60, 4);
  g.fillStyle = SAGE; g.fillRect(30, 172, (SW - 60) * done, 4);

  let y = 206;
  for (const sec of PROFILE) {
    g.fillStyle = "#5d625c"; g.font = "600 12px 'Inter Tight', Arial, sans-serif"; g.letterSpacing = "1.5px";
    g.fillText(sec.label.toUpperCase(), 30, y); g.letterSpacing = "0px";
    y += 14;
    let x = 30;
    g.font = "500 15px 'Inter Tight', Arial, sans-serif";
    for (const opt of sec.options) {
      const w = g.measureText(opt).width + 30;
      if (x + w > SW - 30) { x = 30; y += 44; }
      const on = picked.has(sec.label + ":" + opt);
      g.beginPath(); g.roundRect(x, y, w, 34, 17);
      if (on) { g.fillStyle = SAGE; g.fill(); } else { g.fillStyle = "#fbf9f4"; g.fill(); g.strokeStyle = "#cfc8b9"; g.lineWidth = 1.2; g.stroke(); }
      g.fillStyle = on ? IVORY : CHARCOAL; g.textBaseline = "middle";
      g.fillText(opt, x + 15, y + 17.5); g.textBaseline = "alphabetic";
      x += w + 8;
    }
    y += 34 + 30;
  }
  // Call to action
  const by = SH - 110;
  g.beginPath(); g.roundRect(30, by, SW - 60, 56, 28);
  g.fillStyle = ready ? SAGE : "#d9d3c6"; g.fill();
  g.fillStyle = ready ? IVORY : "#8d8a82"; g.font = "600 16px 'Inter Tight', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("See my matches", SW / 2, by + 29);
  g.textAlign = "left"; g.textBaseline = "alphabetic";
  g.fillStyle = "#a8a397"; g.font = "400 12px 'Inter Tight', Arial, sans-serif"; g.textAlign = "center";
  g.fillText("Prototype interface", SW / 2, SH - 26);
  g.textAlign = "left";
  g.restore();
}

function ingredientTexture(it) {
  const st = TAG_STYLE[it.kind];
  return canvasTexture(720, 132, (g) => {
    g.fillStyle = "rgba(255,255,255,0.96)";
    g.beginPath(); g.roundRect(2, 2, 716, 128, 14); g.fill();
    g.strokeStyle = "rgba(47,74,58,0.14)"; g.lineWidth = 2; g.stroke();
    g.fillStyle = CHARCOAL; g.font = "500 42px 'Newsreader', Georgia, serif"; g.textBaseline = "alphabetic";
    g.fillText(it.name, 30, 58);
    g.fillStyle = "#4d504a"; g.font = "400 25px 'Inter Tight', Arial, sans-serif";
    g.fillText(it.note, 30, 104);
    g.font = "600 20px 'Inter Tight', Arial, sans-serif";
    const w = g.measureText(it.tag).width + 30;
    g.fillStyle = st.bg; g.beginPath(); g.roundRect(696 - w, 22, w, 38, 19); g.fill();
    g.fillStyle = st.fg; g.textBaseline = "middle"; g.fillText(it.tag, 696 - w + 15, 42);
  });
}

function backLabelTexture() {
  return canvasTexture(600, 560, (g) => {
    g.fillStyle = "#fbf9f4"; g.fillRect(0, 0, 600, 560);
    g.fillStyle = CHARCOAL; g.font = "600 26px 'Inter Tight', Arial, sans-serif";
    g.fillText("Ingredients", 56, 78);
    g.font = "400 21px 'Inter Tight', Arial, sans-serif"; g.fillStyle = "#4a4d47";
    const text = "Aqua, Sodium Laureth Sulfate (SLES), Cocamidopropyl Betaine, Glycerin, Panthenol, Caffeine, Biotin, Hydrolyzed Keratin, Sodium Chloride, Citric Acid, Parfum (Fragrance), Sodium Benzoate.";
    let x = 56, y = 124;
    for (const word of text.split(" ")) {
      const w = g.measureText(word + " ").width;
      if (x + w > 548) { x = 56; y += 31; }
      g.fillText(word, x, y);
      x += w;
    }
    g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(56, 420, 220, 4); g.fillRect(56, 436, 160, 4);
    g.fillStyle = "#8d8a82"; g.font = "400 16px 'Inter Tight', Arial, sans-serif";
    g.fillText("Demo label. Not a real product.", 56, 500);
  });
}

export function buildStudio(scene, envMap) {
  const S = new THREE.Vector3(...STUDIO);
  const root = new THREE.Group();
  root.position.copy(S);
  scene.add(root);

  // The floor is exactly the background colour (unlit, not tone mapped) so there is no horizon;
  // a shadow-only layer on top keeps soft contact shadows.
  const floorGeo = new THREE.CircleGeometry(70, 64);
  const floor = new THREE.Mesh(floorGeo, new THREE.MeshBasicMaterial({ color: IVORY, toneMapped: false, fog: false }));
  floor.rotation.x = -Math.PI / 2;
  root.add(floor);
  const shade = new THREE.Mesh(floorGeo, new THREE.ShadowMaterial({ color: "#5a4a30", opacity: 0.16, polygonOffset: true, polygonOffsetFactor: -1 }));
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = 0.001;
  shade.receiveShadow = true;
  root.add(shade);

  // ---- Phone ----------------------------------------------------------------------------------
  const phone = new THREE.Group();
  const W = 0.36, H = 0.76, D = 0.026;
  const bodyGeo = new THREE.ExtrudeGeometry(roundRectShape(W, H, 0.058), { depth: D, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 4, curveSegments: 10 });
  bodyGeo.translate(0, 0, -D / 2);
  const body = new THREE.Mesh(bodyGeo, new THREE.MeshStandardMaterial({ color: "#2d302d", roughness: 0.32, metalness: 0.55, envMap, envMapIntensity: 0.9 }));
  body.castShadow = true;
  phone.add(body);
  const screenCanvas = document.createElement("canvas");
  screenCanvas.width = SW * 2; screenCanvas.height = SH * 2;
  const sg = screenCanvas.getContext("2d");
  sg.scale(2, 2);
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  screenTex.anisotropy = 8;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.024, H - 0.024), new THREE.MeshBasicMaterial({ map: screenTex, transparent: true, toneMapped: false }));
  screen.position.z = D / 2 + 0.0065;
  phone.add(screen);
  phone.position.set(...PHONE_AT);
  phone.visible = false;
  root.add(phone);
  let screenKey = "";
  function setScreen(count, ready) {
    const key = count + ":" + ready;
    if (key === screenKey) return;
    screenKey = key;
    drawScreen(sg, new Set(PICK_ORDER.slice(0, count)), ready);
    screenTex.needsUpdate = true;
  }
  setScreen(0, false);

  // ---- Hero bottle and ingredient lines -------------------------------------------------------------
  const k = 5.2; // scale of the hero bottle
  const prof = [[0, 0], [0.033, 0], [0.036, 0.012], [0.036, 0.17], [0.03, 0.2], [0.013, 0.214], [0.013, 0.226], [0, 0.226]];
  const bottle = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: "#dfe6e0", roughness: 0.28, envMap, envMapIntensity: 0.8 });
  const hero = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x * k, y * k)), 64), bodyMat);
  hero.castShadow = true;
  bottle.add(hero);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.019 * k, 0.019 * k, 0.034 * k, 40), new THREE.MeshStandardMaterial({ color: "#2f4a3a", roughness: 0.4, envMap, envMapIntensity: 0.6 }));
  cap.position.y = (0.214 + 0.013) * k;
  cap.castShadow = true;
  bottle.add(cap);
  const R = 0.0368 * k;
  // Front label faces local -x, back label faces local +x.
  const arc = Math.PI * 0.7;
  const labelH = 0.12 * k;
  const frontTex = canvasTexture(400, 400, (g) => {
    g.fillStyle = "#f6f2e9"; g.fillRect(0, 0, 400, 400);
    g.fillStyle = "rgba(47,74,58,.75)"; g.fillRect(130, 120, 140, 26);
    g.fillStyle = "rgba(47,74,58,.3)"; g.fillRect(150, 166, 100, 8); g.fillRect(165, 184, 70, 8);
  }, 1);
  const front = new THREE.Mesh(new THREE.CylinderGeometry(R, R, labelH, 40, 1, true, -Math.PI / 2 - arc / 2, arc), new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.7 }));
  const backL = new THREE.Mesh(new THREE.CylinderGeometry(R, R, labelH, 40, 1, true, Math.PI / 2 - arc / 2, arc), new THREE.MeshStandardMaterial({ map: backLabelTexture(), roughness: 0.7 }));
  front.position.y = backL.position.y = 0.09 * k;
  bottle.add(front, backL);
  bottle.position.set(...BOTTLE_AT);
  bottle.visible = false;
  root.add(bottle);

  const lineGeo = new THREE.PlaneGeometry(0.95, 0.174);
  const lines = INGREDIENTS.map((it) => {
    const m = new THREE.Mesh(lineGeo, new THREE.MeshBasicMaterial({ map: ingredientTexture(it), transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    m.visible = false;
    root.add(m);
    return m;
  });

  // ---- The intelligence engine ------------------------------------------------------------------
  const engine = new THREE.Group();
  engine.position.set(...ENGINE_AT);
  engine.visible = false;
  root.add(engine);
  const sageMat = new THREE.MeshStandardMaterial({ color: SAGE, roughness: 0.35, envMap, envMapIntensity: 0.6 });
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.42, 48, 32), sageMat);
  core.castShadow = true;
  engine.add(core);
  const shell = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.66, 1)), new THREE.LineBasicMaterial({ color: SAGE, transparent: true, opacity: 0.35 }));
  engine.add(shell);
  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.012, 8, 96), new THREE.MeshBasicMaterial({ color: YELLOW }));
  glowRing.rotation.x = Math.PI / 2;
  engine.add(glowRing);

  // The flywheel: a ring with five steps and a dot that travels round it.
  const FLY_R = 1.25;
  const flyRing = new THREE.Mesh(new THREE.TorusGeometry(FLY_R, 0.009, 8, 160), new THREE.MeshStandardMaterial({ color: "#8fa294", roughness: 0.6 }));
  flyRing.rotation.x = Math.PI / 2;
  engine.add(flyRing);
  const beadGeo = new THREE.SphereGeometry(0.045, 20, 14);
  const flySteps = [0, 1, 2, 3, 4].map((i) => {
    const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
    const b = new THREE.Mesh(beadGeo, sageMat);
    b.position.set(Math.cos(a) * FLY_R, 0, Math.sin(a) * FLY_R);
    engine.add(b);
    return b;
  });
  const runner = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), new THREE.MeshBasicMaterial({ color: YELLOW }));
  engine.add(runner);

  // Three streams, each joined to the core.
  const STREAM_R = 3.0;
  const streamAngles = [-Math.PI / 2 - (2 * Math.PI) / 3, -Math.PI / 2, -Math.PI / 2 + (2 * Math.PI) / 3].map((a) => a + Math.PI); // two at the front, one behind
  const nodeGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.07, 48);
  const nodeMats = [IVORY, IVORY, "#efe3bd"].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, envMap, envMapIntensity: 0.5, transparent: true }));
  const tubeMat = new THREE.MeshStandardMaterial({ color: "#6f8a78", roughness: 0.5, transparent: true });
  const flowGeo = new THREE.SphereGeometry(0.03, 10, 8);
  const flowMat = new THREE.MeshBasicMaterial({ color: YELLOW, transparent: true });
  const streams = streamAngles.map((a, i) => {
    const home = new THREE.Vector3(Math.cos(a) * STREAM_R, 0, Math.sin(a) * STREAM_R);
    const node = new THREE.Mesh(nodeGeo, nodeMats[i]);
    node.position.copy(home);
    node.castShadow = true;
    const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.012, 8, 64), sageMat);
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.y = 0.036;
    node.add(ringMesh);
    engine.add(node);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), home.clone().multiplyScalar(0.5).setY(0.55), home.clone());
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.014, 8, false), tubeMat);
    engine.add(tube);
    const flow = new THREE.InstancedMesh(flowGeo, flowMat, 6);
    engine.add(flow);
    return { node, home, curve, tube, flow, ring: ringMesh };
  });

  return {
    root, floor, phone, setScreen, bottle, lines, engine, core, shell, glowRing, flyRing, flySteps, runner, streams, tubeMat, flowMat, nodeMats,
    origin: S, FLY_R,
  };
}
