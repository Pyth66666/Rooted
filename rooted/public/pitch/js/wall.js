// Act 02: the shampoo wall in the hair care bay. Thirty unbranded bottles with price
// tags, four yellow claim tags, and four bottles that can leave the shelf (beat 6).
// Bottles are instanced by shape; the four floaters are separate meshes so they can fade.
import * as THREE from "/pitch/vendor/three.module.js";

const FLOOR_Y = 0.12;
// The bay sits on the aisle face of the right-hand gondola (products face -x).
export const BAY = { z0: -20.0, z1: -22.6, front: 1.33, shelves: [1.4, 1.04, 0.68] }; // shelves top to bottom
const SLOTS = 10;
const PITCH = (BAY.z0 - BAY.z1) / SLOTS; // 0.26 m per product, two facings each

// Lathe profiles, base at y = 0. r is the body radius, depth squashes front-to-back.
const SHAPES = {
  round: { pts: [[0, 0], [0.033, 0], [0.036, 0.012], [0.036, 0.17], [0.03, 0.2], [0.013, 0.214], [0.013, 0.226], [0, 0.226]], top: 0.214, r: 0.036, depth: 1, label: [0.03, 0.14], cap: "flip" },
  oval: { pts: [[0, 0], [0.042, 0], [0.047, 0.014], [0.047, 0.16], [0.04, 0.188], [0.016, 0.198], [0.016, 0.21], [0, 0.21]], top: 0.198, r: 0.047, depth: 0.55, label: [0.03, 0.135], cap: "flip" },
  slim: { pts: [[0, 0], [0.026, 0], [0.029, 0.01], [0.029, 0.22], [0.023, 0.24], [0.011, 0.25], [0.011, 0.262], [0, 0.262]], top: 0.25, r: 0.029, depth: 1, label: [0.04, 0.17], cap: "screw" },
  squat: { pts: [[0, 0], [0.04, 0], [0.045, 0.012], [0.045, 0.118], [0.037, 0.138], [0.02, 0.146], [0.02, 0.154], [0, 0.154]], top: 0.146, r: 0.045, depth: 0.82, label: [0.025, 0.09], cap: "disc" },
  tottle: { pts: [[0, 0.036], [0.036, 0.036], [0.039, 0.05], [0.04, 0.17], [0.034, 0.204], [0.018, 0.218], [0, 0.221]], top: 0.221, r: 0.04, depth: 0.62, label: [0.06, 0.12], cap: "tottle" },
  pump: { pts: [[0, 0], [0.037, 0], [0.04, 0.012], [0.04, 0.172], [0.032, 0.192], [0.016, 0.198], [0, 0.198]], top: 0.192, r: 0.04, depth: 1, label: [0.03, 0.13], cap: "pump" },
};
const SHAPE_ORDER = ["round", "oval", "slim", "squat", "tottle", "pump"];

const BOTTLE_COLOURS = ["#e8e1d3", "#cdd6cf", "#b8c4bc", "#d9c4b4", "#c7b7c9", "#a9b8c2", "#e6d9b8", "#8fa294", "#cfa99a", "#f1ece2", "#9aa7ae", "#d6cfc0", "#b59f8a", "#7d8f86", "#e3cfc6", "#5f6f78"];
const CAP_COLOURS = ["#f3f0ea", "#2f3330", "#c8bfae", "#8c8f8a", "#d9d4ca", "#6e7f74"];
const LABEL_COLOURS = ["#f6f2e9", "#2f4a3a", "#b8664f", "#3e4a52", "#e9dcc0", "#6b7a63", "#efe6ee", "#43403b"];

// Thirty prices between RM19 and RM69. RM29, RM42 and RM55 are on the shelf for the later matching beat.
const PRICES = [24, 39, 19, 37, 33, 46, 22, 62, 55, 27, 44, 21, 58, 31, 42, 49, 26, 69, 35, 23, 52, 28, 41, 34, 65, 29, 47, 32, 59, 38];

// The four claims (beat 4) and the four shortcuts (beat 6), by product index (shelf * 10 + slot).
export const CLAIMS = [
  { text: "Anti hair fall!", product: 16 },
  { text: "Clinically proven*", product: 3 },
  { text: "Biotin boost", product: 27 },
  { text: "With keratin", product: 11 },
];
// Beat 10: three illustrative picks for Aisha's profile. Not real products.
export const PICKS = [
  { product: 14, price: 42, title: "Gentle", why: "Mild cleansing, no added fragrance: easier on a sensitive scalp." },
  { product: 8, price: 55, title: "Scalp-focused", why: "Scalp-care formula, inside her RM40–60 budget." },
  { product: 25, price: 29, title: "Budget-friendly", why: "Gentle basics for less, if she wants to spend under budget." },
];
export const SHORTCUTS = [
  { text: "Nice packaging", product: 12 },
  { text: "Good reviews", product: 5 },
  { text: "A friend swore by it", product: 18 },
  { text: "Clinically proven", product: 3 },
];

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function canvasTexture(w, h, draw, scale = 2) {
  const c = document.createElement("canvas");
  c.width = w * scale; c.height = h * scale;
  const g = c.getContext("2d");
  g.scale(scale, scale);
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Abstract packaging: a heavier band and a few thin lines. No words, no marks.
function labelTexture() {
  return canvasTexture(256, 256, (g) => {
    g.fillStyle = "#fff"; g.fillRect(0, 0, 256, 256);
    g.fillStyle = "rgba(0,0,0,.42)"; g.fillRect(88, 70, 80, 16);
    g.fillStyle = "rgba(0,0,0,.2)";
    g.fillRect(98, 100, 60, 5); g.fillRect(104, 112, 48, 5);
    g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(0, 200, 256, 24);
    g.fillStyle = "rgba(255,255,255,.6)"; g.fillRect(118, 150, 20, 20);
  }, 1);
}

function priceStripTexture(prices) {
  const W = 2600, H = 52;
  return canvasTexture(W, H, (g) => {
    g.fillStyle = "#e9e5dc"; g.fillRect(0, 0, W, H);
    prices.forEach((p, i) => {
      const x = (i + 0.5) * (W / prices.length);
      g.fillStyle = "#fbfaf6"; g.fillRect(x - 62, 5, 124, H - 10);
      g.fillStyle = "#2a2b28"; g.textBaseline = "alphabetic";
      g.font = "500 14px 'Inter Tight', Arial, sans-serif"; g.textAlign = "right";
      g.fillText("RM", x - 18, 36);
      g.font = "600 30px 'Inter Tight', Arial, sans-serif"; g.textAlign = "left";
      g.fillText(String(p), x - 15, 38);
      g.fillStyle = "rgba(42,43,40,.35)"; g.fillRect(x + 26, 14, 24, 3); g.fillRect(x + 26, 22, 18, 3); // tiny unit-price lines
    });
  });
}

function claimTexture(text) {
  return canvasTexture(440, 200, (g) => {
    g.fillStyle = "#f3cf5a";
    g.beginPath(); g.roundRect(4, 4, 432, 192, 18); g.fill();
    g.strokeStyle = "rgba(42,43,40,.25)"; g.lineWidth = 3; g.stroke();
    g.fillStyle = "#22231f"; g.textAlign = "center"; g.textBaseline = "middle";
    let size = 64;
    g.font = `700 ${size}px 'Inter Tight', Arial, sans-serif`;
    while (g.measureText(text).width > 392) { size -= 2; g.font = `700 ${size}px 'Inter Tight', Arial, sans-serif`; }
    g.fillText(text, 220, 104);
  });
}

function capGeometries() {
  const lathe = (pts, seg = 18) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
  const flip = lathe([[0, 0], [0.019, 0], [0.019, 0.026], [0.016, 0.034], [0, 0.034]]);
  const screw = lathe([[0, 0], [0.015, 0], [0.015, 0.04], [0.012, 0.044], [0, 0.044]]);
  const disc = lathe([[0, 0], [0.034, 0], [0.034, 0.018], [0.03, 0.024], [0, 0.024]], 24);
  const tottle = lathe([[0, 0], [0.036, 0], [0.039, 0.006], [0.039, 0.036], [0, 0.036]], 24);
  const pumpStem = lathe([[0, 0], [0.021, 0], [0.021, 0.018], [0.006, 0.02], [0.006, 0.05], [0, 0.05]], 14);
  const pumpHead = new THREE.BoxGeometry(0.024, 0.016, 0.07);
  pumpHead.translate(0, 0.058, 0.018); // nozzle points along the shelf
  return { flip, screw, disc, tottle, pumpStem, pumpHead };
}

export function buildWall(scene, envMap) {
  const rand = rng(7);
  const bodyGeo = Object.fromEntries(SHAPE_ORDER.map((k) => [k, new THREE.LatheGeometry(SHAPES[k].pts.map(([x, y]) => new THREE.Vector2(x, y)), 28)]));
  const caps = capGeometries();
  // A curved label: an open cylinder arc of unit radius and height, centred on the bottle's front (-x).
  const ARC = Math.PI * 0.62;
  const labelGeo = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true, -Math.PI / 2 - ARC / 2, ARC);

  // Standard, not physical: clearcoat cost ~4 ms a frame on an integrated GPU; the studio reflection does the work.
  const bottleMat = new THREE.MeshStandardMaterial({ roughness: 0.3, envMap, envMapIntensity: 0.7 });
  const capMat = new THREE.MeshStandardMaterial({ roughness: 0.42, envMap, envMapIntensity: 0.45 });
  const labelMat = new THREE.MeshStandardMaterial({ map: labelTexture(), roughness: 0.72, envMap, envMapIntensity: 0.25, polygonOffset: true, polygonOffsetFactor: -1 });

  for (const pk of PICKS) if (PRICES[pk.product] !== pk.price) throw new Error("pick price mismatch");

  // ---- Products: 3 shelves x 10 slots, two facings each ----------------------------------
  const products = [];
  for (let s = 0; s < 3; s++) {
    for (let i = 0; i < SLOTS; i++) {
      const n = s * SLOTS + i;
      const shape = SHAPE_ORDER[(n * 7 + s * 3 + (rand() * 2 | 0)) % SHAPE_ORDER.length];
      products.push({
        n, shelf: s, slot: i, shape,
        price: PRICES[n],
        // Slot 0 is at the left of the frame (the far end of the bay, most negative z).
        z: BAY.z1 + PITCH * (i + 0.5),
        y: FLOOR_Y + BAY.shelves[s],
        scale: 0.94 + rand() * 0.16,
        colour: BOTTLE_COLOURS[(rand() * BOTTLE_COLOURS.length) | 0],
        capColour: CAP_COLOURS[(rand() * CAP_COLOURS.length) | 0],
        labelColour: LABEL_COLOURS[(rand() * LABEL_COLOURS.length) | 0],
      });
    }
  }

  // Facings: one instance per bottle, grouped by shape and cap type.
  const facings = [];
  for (const p of products) {
    const sh = SHAPES[p.shape];
    const gap = sh.r * 2 * (sh.depth < 0.7 ? 1.05 : 1.12);
    for (const f of [-0.5, 0.5]) facings.push({ p, z: p.z + f * gap, x: BAY.front + 0.075 + rand() * 0.008, rot: (rand() - 0.5) * 0.08 });
  }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  const up = new THREE.Vector3(0, 1, 0);
  const instanced = (geo, material, list, place) => {
    const mesh = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
    mesh.count = list.length;
    list.forEach((item, i) => { place(item, i, mesh); });
    mesh.castShadow = false; mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };
  // Where each facing's instances live, so beat 6 can lift a product off the shelf.
  const slotsByProduct = products.map(() => []);
  const bottleMatrix = (fc, out) => {
    const sh = SHAPES[fc.p.shape];
    q.setFromAxisAngle(up, fc.rot);
    // depth squashes along x (front to back); the bottle faces the aisle (-x)
    return out.compose(v.set(fc.x, fc.p.y, fc.z), q, sc.set(fc.p.scale * sh.depth, fc.p.scale, fc.p.scale));
  };

  const meshes = [];
  for (const shape of SHAPE_ORDER) {
    const list = facings.filter((f) => f.p.shape === shape);
    const sh = SHAPES[shape];
    const body = instanced(bodyGeo[shape], bottleMat, list, (fc, i, mesh) => {
      mesh.setMatrixAt(i, bottleMatrix(fc, m4));
      mesh.setColorAt(i, col.set(fc.p.colour));
      slotsByProduct[fc.p.n].push({ mesh, i });
    });
    const label = instanced(labelGeo, labelMat, list, (fc, i, mesh) => {
      const [y0, y1] = sh.label;
      const local = new THREE.Matrix4().compose(v.set(0, (y0 + y1) / 2, 0), new THREE.Quaternion(), sc.set(sh.r + 0.0008, y1 - y0, sh.r + 0.0008));
      mesh.setMatrixAt(i, bottleMatrix(fc, m4).multiply(local));
      mesh.setColorAt(i, col.set(fc.p.labelColour));
      slotsByProduct[fc.p.n].push({ mesh, i });
    });
    meshes.push(body, label);
  }
  // Caps: offset to each shape's neck.
  const capList = { flip: [], screw: [], disc: [], tottle: [], pumpStem: [], pumpHead: [] };
  for (const fc of facings) {
    const c = SHAPES[fc.p.shape].cap;
    if (c === "pump") { capList.pumpStem.push(fc); capList.pumpHead.push(fc); } else capList[c].push(fc);
  }
  for (const [kind, list] of Object.entries(capList)) {
    const mesh = instanced(caps[kind], capMat, list, (fc, i, m) => {
      const sh = SHAPES[fc.p.shape];
      const y = kind === "tottle" ? 0 : sh.top - 0.004;
      const local = new THREE.Matrix4().compose(v.set(0, y, 0), new THREE.Quaternion(), sc.set(1 / sh.depth, 1, 1)); // caps stay round
      m.setMatrixAt(i, bottleMatrix(fc, m4).multiply(local));
      m.setColorAt(i, col.set(fc.p.capColour));
      slotsByProduct[fc.p.n].push({ mesh: m, i });
    });
    meshes.push(mesh);
  }
  for (const m of meshes) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }

  // ---- Price strips on the shelf edges, and a warm light line under each shelf above ----
  const len = BAY.z0 - BAY.z1;
  const stripGeo = new THREE.PlaneGeometry(len, 0.05);
  for (let s = 0; s < 3; s++) {
    const tex = priceStripTexture(products.filter((p) => p.shelf === s).map((p) => p.price));
    const strip = new THREE.Mesh(stripGeo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissiveMap: tex, emissive: "#ffffff", emissiveIntensity: 0.18 }));
    strip.rotation.y = -Math.PI / 2; // faces the aisle; +u runs towards +z
    strip.position.set(BAY.front - 0.004, FLOOR_Y + BAY.shelves[s] - 0.02, (BAY.z0 + BAY.z1) / 2);
    scene.add(strip);
  }
  const ledMat = new THREE.MeshStandardMaterial({ color: "#fff4dc", emissive: "#ffe9c2", emissiveIntensity: 1.4 });
  const ledGeo = new THREE.BoxGeometry(0.012, 0.008, len);
  for (const y of [1.76, 1.4, 1.04]) {
    const led = new THREE.Mesh(ledGeo, ledMat);
    led.position.set(BAY.front + 0.02, FLOOR_Y + y - 0.042, (BAY.z0 + BAY.z1) / 2);
    scene.add(led);
  }
  // A soft wash on the bay so the bottles read as lit merchandise.
  const wash = new THREE.PointLight("#ffe7c8", 2.2, 3.2, 1.6);
  wash.position.set(BAY.front - 0.55, FLOOR_Y + 1.95, (BAY.z0 + BAY.z1) / 2);
  scene.add(wash);

  // ---- Claim tags: wobblers on the shelf edge in front of their product ------------------
  const claimGeo = new THREE.PlaneGeometry(0.25, 0.114);
  const claims = CLAIMS.map((c, k) => {
    const p = products[c.product];
    const mat = new THREE.MeshBasicMaterial({ map: claimTexture(c.text), transparent: true, opacity: 0, depthWrite: false });
    const pivot = new THREE.Group(); // hinge at the top edge
    pivot.position.set(BAY.front - 0.05, p.y + 0.118, p.z);
    pivot.rotation.y = -Math.PI / 2 + (k % 2 ? 0.12 : -0.12);
    const hinge = new THREE.Group(); // swings about the shelf-edge line
    const tag = new THREE.Mesh(claimGeo, mat);
    tag.position.y = -0.057;
    tag.renderOrder = 2;
    hinge.add(tag);
    pivot.add(hinge);
    scene.add(pivot);
    return { pivot, hinge, tag, mat, product: p };
  });

  // ---- Floaters: copies of four products that can leave the shelf --------------------------
  const floaters = SHORTCUTS.map((s) => {
    const p = products[s.product];
    const sh = SHAPES[p.shape];
    const group = new THREE.Group();
    // Own materials so each can fade; no fog, because the dark around them is fog.
    const own = (base, colour) => { const m = base.clone(); m.color = new THREE.Color(colour); m.transparent = true; m.fog = false; m.userData.env = base.envMapIntensity; return m; };
    const mats = [own(bottleMat, p.colour), own(capMat, p.capColour), own(labelMat, p.labelColour)];
    const inner = new THREE.Group(); // squash for oval bottles without squashing the cap
    inner.scale.set(sh.depth, 1, 1);
    inner.add(new THREE.Mesh(bodyGeo[p.shape], mats[0]));
    const [y0, y1] = sh.label;
    const lab = new THREE.Mesh(labelGeo, mats[2]);
    lab.position.y = (y0 + y1) / 2; lab.scale.set(sh.r + 0.0008, y1 - y0, sh.r + 0.0008);
    inner.add(lab);
    group.add(inner);
    const capY = sh.cap === "tottle" ? 0 : sh.top - 0.004;
    for (const kind of sh.cap === "pump" ? ["pumpStem", "pumpHead"] : [sh.cap]) {
      const c = new THREE.Mesh(caps[kind], mats[1]);
      c.position.y = capY;
      group.add(c);
    }
    group.visible = false;
    scene.add(group);
    return { group, mats, product: p, text: s.text, height: sh.top * p.scale };
  });

  // Hide or show a product's facings on the shelf (for the floaters).
  const hidden = new Set();
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const saved = new Map();
  function setOnShelf(n, on) {
    if (on === !hidden.has(n)) return;
    for (const { mesh, i } of slotsByProduct[n]) {
      const key = mesh.uuid + ":" + i;
      if (!on) { const m = new THREE.Matrix4(); mesh.getMatrixAt(i, m); saved.set(key, m); mesh.setMatrixAt(i, zero); }
      else mesh.setMatrixAt(i, saved.get(key));
      mesh.instanceMatrix.needsUpdate = true;
    }
    on ? hidden.delete(n) : hidden.add(n);
  }

  // One spotlight for the trial-and-error sequence; shown only in beat 6.
  const spot = new THREE.SpotLight("#fff0d8", 0, 5, 0.3, 0.75, 1.2);
  spot.visible = false;
  scene.add(spot, spot.target);

  // ---- Dimming (beats 10 and 13): every product but the kept ones loses its colour ----------
  const baseColours = slotsByProduct.map((list) => list.map(({ mesh, i }) => {
    const c = new THREE.Color();
    if (mesh.instanceColor) mesh.getColorAt(i, c);
    return c;
  }));
  let dimState = "";
  function setDim(amount, keep) {
    const key = amount.toFixed(3) + "|" + [...keep].join(",");
    if (key === dimState) return;
    dimState = key;
    const touched = new Set();
    slotsByProduct.forEach((list, n) => {
      const f = keep.has(n) ? 1 + 0.08 * amount : 1 - 0.8 * amount;
      list.forEach(({ mesh, i }, j) => {
        if (!mesh.instanceColor) return;
        mesh.setColorAt(i, col.copy(baseColours[n][j]).multiplyScalar(f));
        touched.add(mesh);
      });
    });
    for (const m of touched) m.instanceColor.needsUpdate = true;
  }

  // ---- Warm glows on the gondola back: one behind each pick, and three wide section glows ----
  const glowTex = canvasTexture(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.45, "rgba(255,255,255,.45)"); r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  }, 1);
  const makeGlow = (z, y, w, h) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: glowTex, color: "#ffd9a0", transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    m.rotation.y = -Math.PI / 2;
    m.position.set(1.715, y, z);
    m.visible = false;
    scene.add(m);
    return m;
  };
  const pickGlows = PICKS.map((pk) => { const p = products[pk.product]; return makeGlow(p.z, p.y + 0.13, 0.7, 0.56); });
  // Three sections for the close ("one shelf, different needs"): two slots wide, all three shelves tall.
  const sectionSlots = [[0, 1], [4, 5], [8, 9]];
  const sectionGlows = sectionSlots.map(([a]) => makeGlow(BAY.z1 + PITCH * (a + 1), FLOOR_Y + 1.18, 0.62, 1.4));

  // ---- The in-store ROOTED sign (beat 7): a backlit floor totem beside the bay ---------------
  const signTex = canvasTexture(620, 1550, (g) => {
    g.fillStyle = "#f6f2e9"; g.fillRect(0, 0, 620, 1550);
    g.fillStyle = "#2f4a3a"; g.fillRect(0, 0, 620, 150);
    g.fillStyle = "#f6f2e9"; g.font = "600 46px 'Inter Tight', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.letterSpacing = "14px"; g.fillText("ROOTED", 317, 78); g.letterSpacing = "0px";
    // The in-store kiosk: the advisor's first question, answered right here on the screen.
    g.textAlign = "left"; g.textBaseline = "alphabetic";
    g.fillStyle = "#5d625c"; g.font = "600 26px 'Inter Tight', Arial, sans-serif";
    g.letterSpacing = "4px"; g.fillText("QUESTION 1 OF 15", 48, 232); g.letterSpacing = "0px";
    g.fillStyle = "#dcd6c8"; g.fillRect(48, 254, 524, 8);
    g.fillStyle = "#2f4a3a"; g.fillRect(48, 254, 35, 8);
    g.fillStyle = "#2f4a3a"; g.font = "400 62px 'Newsreader', Georgia, serif";
    ["Which shape looks", "most like your", "natural hair?"].forEach((l, i) => g.fillText(l, 48, 350 + i * 68));
    // Four answer tiles, each with a drawn strand so the choice is clear without words.
    const opts = [["Straight", 0], ["Wavy", 1], ["Curly", 2], ["Coily", 3]];
    opts.forEach(([label, k], i) => {
      const x = 48 + (i % 2) * 272, y = 560 + Math.floor(i / 2) * 300, w = 252, h = 280;
      g.fillStyle = i === 1 ? "#2f4a3a" : "#ffffff"; g.fillRect(x, y, w, h);
      g.strokeStyle = i === 1 ? "#f6f2e9" : "#2f4a3a"; g.lineWidth = 7; g.lineCap = "round";
      for (const dx of [-34, 0, 34]) {
        g.beginPath();
        for (let v = 0; v <= 1.0001; v += 0.02) {
          const amp = [0, 16, 22, 16][k], freq = [0, 2, 4, 9][k];
          const px = x + w / 2 + dx + amp * Math.sin(v * freq * Math.PI);
          const py = y + 34 + v * 150;
          v === 0 ? g.moveTo(px, py) : g.lineTo(px, py);
        }
        g.stroke();
      }
      g.fillStyle = i === 1 ? "#f6f2e9" : "#22231f"; g.font = "500 38px 'Inter Tight', Arial, sans-serif";
      g.fillText(label, x + 26, y + h - 40);
    });
    g.fillStyle = "#2f4a3a"; g.fillRect(48, 1190, 524, 96);
    g.fillStyle = "#f6f2e9"; g.font = "600 36px 'Inter Tight', Arial, sans-serif"; g.textAlign = "center";
    g.fillText("Next  →", 310, 1251);
    g.fillStyle = "#5d625c"; g.font = "400 28px 'Inter Tight', Arial, sans-serif";
    g.fillText("Not sure? Tap ⓘ to see how to tell.", 310, 1352);
    g.fillText("15 questions · about 2 minutes", 310, 1400);
    g.fillStyle = "#f3cf5a"; g.fillRect(0, 1470, 620, 80);
  }, 1);
  const sign = new THREE.Group();
  const panelMat = new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: "#ffffff", emissiveIntensity: 0, roughness: 0.5 });
  const frameMat = new THREE.MeshStandardMaterial({ color: "#2b2d2a", roughness: 0.4, metalness: 0.5 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 1.5), panelMat);
  face.position.set(0, 0.95, 0.026);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.64, 1.56, 0.05), frameMat);
  back.position.y = 0.95;
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.34), frameMat);
  base.position.y = 0.02;
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.04), frameMat);
  stem.position.y = 0.1;
  sign.add(face, back, base, stem);
  sign.position.set(0.95, FLOOR_Y, -19.62);
  sign.rotation.y = -0.62; // faces back up the aisle, towards the camera
  sign.visible = false;
  for (const m of [back, base, stem]) m.castShadow = true;
  scene.add(sign);

  return { products, claims, floaters, setOnShelf, spot, wash, bottleMaterials: [bottleMat, capMat, labelMat], setDim, pickGlows, sectionGlows, sectionSlots, sign, signMat: panelMat };
}
