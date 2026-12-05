// The physical world for Act 01: a dusk street, a generic pharmacy with sliding
// glass doors, its interior and the centre aisle. All geometry is procedural.
// Geometries and materials are created once and shared; shelves and products are instanced.
import * as THREE from "/pitch/vendor/three.module.js";
import { BAY, buildWall } from "/pitch/js/wall.js";

export const PALETTE = {
  ivory: "#f6f2e9", sage: "#2f4a3a", yellow: "#f3cf5a",
  beige: "#d8cfbf", charcoal: "#2a2b28", grey: "#8d8f8a",
};

// Seeded random numbers so the shelves look the same on every run.
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// Text on a canvas, for signs. Uses the page fonts, so call after fonts load.
function textTexture({ text, width, height, bg, fg, font, accent, cross }) {
  const scale = 2;
  const c = document.createElement("canvas");
  c.width = width * scale; c.height = height * scale;
  const g = c.getContext("2d");
  g.scale(scale, scale);
  g.fillStyle = bg; g.fillRect(0, 0, width, height);
  if (accent) { g.fillStyle = accent; g.fillRect(0, height - height * 0.09, width, height * 0.09); }
  let x = width / 2;
  if (cross) {
    // A plain plus: the generic pharmacy symbol, not a logo.
    const s = height * 0.46, cy = height / 2;
    g.font = font; const w = g.measureText(text).width;
    const left = width / 2 - (w + s * 1.5) / 2;
    g.fillStyle = cross;
    g.fillRect(left + s * 0.33, cy - s / 2, s * 0.34, s);
    g.fillRect(left, cy - s * 0.17, s, s * 0.34);
    x = left + s * 1.5 + w / 2;
  }
  g.font = font; g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(text, x, height / 2 + 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function tileTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#e7e1d5"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#ddd6c8"; g.fillRect(128, 0, 128, 128); g.fillRect(0, 128, 128, 128);
  g.strokeStyle = "#c9c1b2"; g.lineWidth = 2;
  for (const p of [0, 128, 256]) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 256); g.stroke(); g.beginPath(); g.moveTo(0, p); g.lineTo(256, p); g.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

// Lit windows for the neighbouring buildings.
function windowsTexture(seed) {
  const r = rng(seed);
  const c = document.createElement("canvas");
  c.width = 256; c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#000"; g.fillRect(0, 0, 256, 512);
  for (let y = 24; y < 480; y += 64) for (let x = 20; x < 240; x += 58) {
    const on = r() > 0.45;
    g.fillStyle = on ? `rgba(255,${200 + r() * 30 | 0},${140 + r() * 40 | 0},${0.55 + r() * 0.4})` : "rgba(40,50,70,.5)";
    g.fillRect(x, y, 36, 40);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export const FLOOR_Y = 0.12; // pavement and shop floor height

export function buildWorld(scene, envMap) {
  const box = new THREE.BoxGeometry(1, 1, 1); // shared unit box, scaled per mesh
  const handles = { lights: {}, doors: [], aisha: null, products: [] };

  const mat = {
    asphalt: new THREE.MeshStandardMaterial({ color: "#3a3c3f", roughness: 0.92 }),
    pavement: new THREE.MeshStandardMaterial({ color: "#9e978a", roughness: 0.85 }),
    plaster: new THREE.MeshStandardMaterial({ color: PALETTE.beige, roughness: 0.8 }),
    frame: new THREE.MeshStandardMaterial({ color: "#3b3f3c", roughness: 0.45, metalness: 0.6 }),
    glass: new THREE.MeshStandardMaterial({ color: "#cfe0dc", roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false }),
    wall: new THREE.MeshStandardMaterial({ color: "#efe9de", roughness: 0.9 }),
    ceiling: new THREE.MeshStandardMaterial({ color: "#f3efe6", roughness: 0.95 }),
    shelf: new THREE.MeshStandardMaterial({ color: "#ece7dd", roughness: 0.55, metalness: 0.05 }),
    shelfEdge: new THREE.MeshStandardMaterial({ color: "#c7c1b5", roughness: 0.5 }),
    lamp: new THREE.MeshStandardMaterial({ color: "#fff6e2", emissive: "#fff1d6", emissiveIntensity: 1.6 }),
    building: new THREE.MeshStandardMaterial({ color: "#5d5a57", roughness: 0.9 }),
    wire: new THREE.MeshStandardMaterial({ color: "#6b6b66" }),
  };

  const add = (geo, material, [x, y, z], [sx, sy, sz] = [1, 1, 1], opts = {}) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z); m.scale.set(sx, sy, sz);
    m.castShadow = !!opts.cast; m.receiveShadow = opts.receive !== false;
    scene.add(m);
    return m;
  };
  // A box from its min and max corners.
  const slab = (material, [x0, y0, z0], [x1, y1, z1], opts) =>
    add(box, material, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [x1 - x0, y1 - y0, z1 - z0], opts);

  // ---- Sky and street ---------------------------------------------------------
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(400, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color("#1d2a44") }, mid: { value: new THREE.Color("#6d6378") }, low: { value: new THREE.Color("#d99a6c") } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: "uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying vec3 vP; void main(){ float h = clamp(vP.y, 0.0, 1.0); vec3 c = mix(low, mid, smoothstep(0.0, 0.12, h)); c = mix(c, top, smoothstep(0.12, 0.55, h)); gl_FragColor = vec4(c, 1.0); }",
    }),
  );
  scene.add(sky);
  handles.sky = sky;

  slab(mat.asphalt, [-60, -0.1, 4], [60, 0, 13]);
  slab(mat.pavement, [-60, 0, 0], [60, FLOOR_Y, 4]);
  slab(mat.pavement, [-60, 0, 13], [60, FLOOR_Y, 20]);
  slab(mat.frame, [-60, 0, 3.92], [60, FLOOR_Y + 0.02, 4.02]); // kerb edge
  // Road markings
  const mark = new THREE.MeshStandardMaterial({ color: "#d9d3c4", roughness: 0.8 });
  for (let x = -40; x < 40; x += 5) slab(mark, [x, 0.001, 8.42], [x + 2.4, 0.004, 8.58]);

  // Neighbouring buildings, set back a little, with lit windows.
  for (const [x0, x1, h, seed] of [[-30, -7.2, 11, 3], [7.2, 30, 9, 7], [-26, -2, 14, 11], [2, 28, 12, 17]]) {
    const back = seed > 9;
    const z0 = back ? -40 : -30, z1 = back ? -32 : 0;
    slab(mat.building, [x0, 0, z0], [x1, h, z1]);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 - 1, h - 1.5), new THREE.MeshBasicMaterial({ map: windowsTexture(seed), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    win.position.set((x0 + x1) / 2, h / 2 + 0.6, z1 + 0.02);
    scene.add(win);
  }

  // Street lamps along the far kerb and near pavement.
  const poleGeo = new THREE.CylinderGeometry(0.06, 0.08, 5, 8);
  const headGeo = new THREE.SphereGeometry(0.22, 16, 8);
  for (const [x, z] of [[-9, 3.5], [9, 3.5], [-4, 13.6], [12, 13.6]]) {
    add(poleGeo, mat.frame, [x, 2.5, z], [1, 1, 1], { cast: true });
    add(headGeo, mat.lamp, [x, 5.05, z]);
    if (x === -9) { // one lamp lights the pavement where Aisha walks; the others are just glowing heads
      const l = new THREE.PointLight("#ffd29a", 16, 14, 2);
      l.position.set(x, 4.8, z);
      scene.add(l);
      handles.lights.street = l;
    }
  }

  // ---- Pharmacy facade --------------------------------------------------------
  const W = 7; // half width of the shop
  const D = -28; // back wall z
  const H = 3.6; // ceiling height
  slab(mat.plaster, [-W - 0.2, 0, -0.3], [-5, 6, 0]); // left pier
  slab(mat.plaster, [5, 0, -0.3], [W + 0.2, 6, 0]); // right pier
  slab(mat.plaster, [-W - 0.2, 3.25, -0.3], [W + 0.2, 6, 0]); // top band
  slab(mat.frame, [-W - 0.2, 5.95, -0.35], [W + 0.2, 6.1, 0.05]); // parapet cap

  // Shop sign: generic text and a plain plus.
  const signTex = textTexture({ text: "Pharmacy", width: 900, height: 150, bg: PALETTE.sage, fg: PALETTE.ivory, font: "500 92px 'Inter Tight', Arial, sans-serif", cross: "#f6f2e9" });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1), new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: "#ffffff", emissiveIntensity: 0.55, roughness: 0.6 }));
  sign.position.set(0, 4.45, 0.03);
  scene.add(sign);

  // Canopy over the doors
  slab(mat.frame, [-2.1, 3.22, 0], [2.1, 3.3, 1.2], { cast: true });

  // Storefront glazing: fixed panes either side, mullions, and two sliding doors.
  const glassY0 = FLOOR_Y, glassY1 = 3.25;
  slab(mat.glass, [-5, glassY0, -0.17], [-1.32, glassY1, -0.13], { receive: false });
  slab(mat.glass, [1.32, glassY0, -0.17], [5, glassY1, -0.13], { receive: false });
  for (const x of [-5, -3.2, -1.32, 1.32, 3.2, 5]) slab(mat.frame, [x - 0.05, glassY0, -0.2], [x + 0.05, glassY1, -0.1]);
  slab(mat.frame, [-5, glassY1 - 0.08, -0.2], [5, glassY1, -0.1]);
  slab(mat.frame, [-5, glassY0, -0.2], [5, glassY0 + 0.06, -0.1]);
  slab(mat.frame, [-1.32, 2.6, -0.2], [1.32, 2.68, -0.1]); // door header
  for (const side of [-1, 1]) {
    const door = new THREE.Group();
    const pane = new THREE.Mesh(box, mat.glass);
    pane.scale.set(1.28, 2.46, 0.03);
    door.add(pane);
    for (const [sx, sy, px, py] of [[1.3, 0.05, 0, 1.23], [1.3, 0.05, 0, -1.23], [0.05, 2.5, 0.64, 0], [0.05, 2.5, -0.64, 0]]) {
      const f = new THREE.Mesh(box, mat.frame);
      f.scale.set(sx, sy, 0.05); f.position.set(px, py, 0);
      door.add(f);
    }
    const restX = side * 0.66;
    door.position.set(restX, glassY0 + 1.25, -0.05);
    door.userData = { restX, side };
    scene.add(door);
    handles.doors.push(door);
  }

  // ---- Interior -----------------------------------------------------------------
  const floorTex = tileTexture();
  floorTex.repeat.set(W * 2 / 1.2, -D / 1.2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, -D), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.35, metalness: 0.0 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, FLOOR_Y + 0.002, D / 2);
  floor.receiveShadow = true;
  scene.add(floor);
  slab(mat.wall, [-W - 0.2, 0, D], [-W, H, -0.3]);
  slab(mat.wall, [W, 0, D], [W + 0.2, H, -0.3]);
  slab(mat.wall, [-W, 0, D - 0.2], [W, H, D]);
  slab(mat.ceiling, [-W, H, D], [W, H + 0.1, -0.3], { receive: false });
  slab(mat.building, [-W - 0.2, H + 0.1, D - 0.2], [W + 0.2, 6, -0.3], { receive: false }); // roof void

  // Ceiling light panels (instanced) and a few real lights.
  const panelZ = [];
  for (let z = -2; z > D + 1; z -= 2.6) panelZ.push(z);
  const panels = new THREE.InstancedMesh(box, mat.lamp, panelZ.length * 3);
  const m4 = new THREE.Matrix4();
  let pi = 0;
  for (const z of panelZ) for (const x of [-4.4, 0, 4.4]) {
    m4.compose(new THREE.Vector3(x, H - 0.02, z), new THREE.Quaternion(), new THREE.Vector3(1.4, 0.03, 0.32));
    panels.setMatrixAt(pi++, m4);
  }
  scene.add(panels);

  const interiorKey = [];
  // Point lights are the most expensive thing in the scene on integrated GPUs. main.js keeps only the
  // ones near the camera switched on (three in normal quality, two in low).
  for (const z of [-3.5, -12, -20.5]) {
    const l = new THREE.PointLight("#ffe6c4", 13, 15, 1.5);
    l.position.set(0, H - 0.4, z);
    scene.add(l);
    interiorKey.push(l);
  }
  handles.lights.interior = interiorKey;

  // ---- Shelving -------------------------------------------------------------------
  // Two double-sided gondola runs flank the centre aisle; wall shelving runs along both sides.
  const runs = [
    { x: -1.75, face: 1, z0: -3.4, z1: -25.4 }, // left run, products face +x (the aisle)
    { x: 1.75, face: -1, z0: -3.4, z1: -25.4 },
    { x: -1.75, face: -1, z0: -3.4, z1: -25.4 }, // back sides face the side aisles
    { x: 1.75, face: 1, z0: -3.4, z1: -25.4 },
    { x: -W + 0.35, face: 1, z0: -2.5, z1: -27 }, // wall shelving
    { x: W - 0.35, face: -1, z0: -2.5, z1: -27 },
  ];
  const shelfYs = [0.32, 0.68, 1.04, 1.4, 1.76];
  const boards = [], uprights = [], kicks = [];
  for (const r of runs) {
    const depth = 0.42;
    const cx = r.x + r.face * depth / 2;
    const len = r.z0 - r.z1;
    kicks.push([cx, FLOOR_Y + 0.08, (r.z0 + r.z1) / 2, depth, 0.16, len]);
    for (const y of shelfYs) boards.push([cx, FLOOR_Y + y - 0.02, (r.z0 + r.z1) / 2, depth, 0.03, len]);
    for (let z = r.z0; z >= r.z1 - 0.01; z -= 1.25) uprights.push([cx, FLOOR_Y + 1.0, z, depth, 2.0, 0.04]);
  }
  // Gondola backs (one per run pair) and tops
  for (const x of [-1.75, 1.75]) {
    slab(mat.shelfEdge, [x - 0.03, FLOOR_Y, -25.4], [x + 0.03, FLOOR_Y + 2.05, -3.4]);
    slab(mat.shelf, [x - 0.45, FLOOR_Y + 2.05, -25.4], [x + 0.45, FLOOR_Y + 2.09, -3.4], { cast: true });
  }
  const inst = (list, material) => {
    const mesh = new THREE.InstancedMesh(box, material, list.length);
    list.forEach(([x, y, z, sx, sy, sz], i) => {
      m4.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz));
      mesh.setMatrixAt(i, m4);
    });
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  };
  inst(boards, mat.shelf);
  inst(uprights, mat.shelfEdge);
  inst(kicks, mat.shelfEdge);

  // Products: three shapes, muted colours, deterministic placement. Instances facing
  // the centre aisle come first so low quality can drop the rest by lowering .count.
  const bottleGeo = new THREE.LatheGeometry([
    [0, 0], [0.034, 0], [0.036, 0.01], [0.036, 0.15], [0.03, 0.18], [0.014, 0.195], [0.014, 0.215], [0, 0.215],
  ].map(([x, y]) => new THREE.Vector2(x, y)), 9);
  const jarGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.09, 10, 1);
  jarGeo.translate(0, 0.045, 0);
  const boxGeo = new THREE.BoxGeometry(0.07, 0.13, 0.05);
  boxGeo.translate(0, 0.065, 0);
  const productMat = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.0 });
  handles.productMat = productMat; // dimmed with the shampoo wall in beats 10 and 13
  const colours = ["#e9e4da", "#c9d3cc", "#d8c3b0", "#9fb2a6", "#b9b4c8", "#e4d5b7", "#c46f5a", "#5f7f8e", "#ead9d2", "#7b8a6c", "#f0ede6", "#b4a28c", "#d7dfe4", "#8d6f8a"];
  const rand = rng(42);
  const slots = { bottle: [], jar: [], box: [] };
  const order = [0, 1, 4, 5, 2, 3]; // aisle-facing runs first, then walls, then back sides
  for (const ri of order) {
    const r = runs[ri];
    for (const y of shelfYs) {
      let z = r.z0 - 0.06;
      while (z > r.z1 + 0.06) {
        // The shampoo bay (wall.js) has its own bottles on its three eye-level shelves.
        if (ri === 1 && BAY.shelves.includes(y) && z < BAY.z0 + 0.04 && z > BAY.z1) { z = BAY.z1 - 0.02; continue; }
        // Section by depth: vitamins (boxes, jars), skincare (jars, boxes), hair care (bottles).
        const hair = z < -18.5, skin = z < -11 && !hair;
        const roll = rand();
        const kind = hair ? (roll < 0.86 ? "bottle" : "jar") : skin ? (roll < 0.45 ? "jar" : roll < 0.8 ? "box" : "bottle") : (roll < 0.6 ? "box" : roll < 0.85 ? "jar" : "bottle");
        const w = kind === "bottle" ? 0.08 : kind === "jar" ? 0.1 : 0.075;
        const s = 0.85 + rand() * 0.45;
        const x = r.x + r.face * (0.12 + rand() * 0.05);
        slots[kind].push({ x, y: FLOOR_Y + y, z: z - w / 2, s, c: colours[(rand() * colours.length) | 0], rot: (rand() - 0.5) * 0.3, run: ri });
        z -= w * (kind === "box" ? 1.05 : s) + 0.012 + (rand() < 0.04 ? 0.15 : 0);
      }
    }
  }
  for (const [kind, geo] of [["bottle", bottleGeo], ["jar", jarGeo], ["box", boxGeo]]) {
    const list = slots[kind];
    const mesh = new THREE.InstancedMesh(geo, productMat, list.length);
    const col = new THREE.Color();
    const q = new THREE.Quaternion();
    list.forEach((p, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.rot);
      const sy = kind === "bottle" ? p.s * (0.9 + (i % 5) * 0.08) : p.s;
      m4.compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(p.s, sy, p.s));
      mesh.setMatrixAt(i, m4);
      mesh.setColorAt(i, col.set(p.c));
    });
    // How many instances face the centre aisle (runs 0 and 1).
    mesh.userData.aisle = list.filter((p) => p.run <= 1).length;
    mesh.userData.full = list.length;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    scene.add(mesh);
    handles.products.push(mesh);
  }

  // Hanging category signs over the centre aisle.
  const signGeo = new THREE.PlaneGeometry(2.2, 0.5);
  const wireGeo = new THREE.CylinderGeometry(0.006, 0.006, 1, 4);
  for (const [label, z, accent] of [["Vitamins", -6.6, null], ["Skincare", -13.2, null], ["Hair care", -19.8, PALETTE.yellow]]) {
    const tex = textTexture({ text: label, width: 660, height: 150, bg: PALETTE.ivory, fg: PALETTE.sage, font: "600 64px 'Inter Tight', Arial, sans-serif", accent: accent || "#c9c1b2" });
    const m = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: "#ffffff", emissiveIntensity: 0.25, roughness: 0.7, side: THREE.DoubleSide });
    const s = new THREE.Mesh(signGeo, m);
    s.position.set(0, 2.62, z);
    scene.add(s);
    for (const x of [-0.95, 0.95]) add(wireGeo, mat.wire, [x, 2.62 + 0.25 + (H - 2.87) / 2, z], [1, H - 2.87, 1]);
  }

  // ---- The shampoo wall (Act 02) ----------------------------------------------------------
  handles.wall = buildWall(scene, envMap);

  // ---- Aisha (a stylised figure, persona for illustration) -----------------------------
  handles.aisha = buildFigure();
  scene.add(handles.aisha.group);

  // ---- Light ------------------------------------------------------------------------
  const hemi = new THREE.HemisphereLight("#c3c9d6", "#9a8a74", 1.15);
  scene.add(hemi);
  const dusk = new THREE.DirectionalLight("#ffd2a8", 1.4);
  dusk.position.set(-12, 14, 14);
  dusk.target.position.set(0, 0, -4);
  dusk.castShadow = true;
  const sc = dusk.shadow.camera;
  sc.left = -14; sc.right = 14; sc.top = 16; sc.bottom = -16; sc.near = 1; sc.far = 60;
  dusk.shadow.bias = -0.0004;
  dusk.shadow.normalBias = 0.02;
  scene.add(dusk, dusk.target);
  handles.dusk = dusk;
  handles.hemi = hemi;
  handles.materials = mat;
  return handles;
}

// A stylised woman in baju kurung and tudung. Front faces +z; walk(phase) poses the gait.
function buildFigure() {
  const group = new THREE.Group();
  const dress = new THREE.MeshStandardMaterial({ color: "#7f8f7b", roughness: 0.85 });
  const scarf = new THREE.MeshStandardMaterial({ color: "#b48a80", roughness: 0.9 });
  const skin = new THREE.MeshStandardMaterial({ color: "#c59676", roughness: 0.7 });
  const shoe = new THREE.MeshStandardMaterial({ color: "#2a2a28", roughness: 0.6 });
  const bag = new THREE.MeshStandardMaterial({ color: "#d9c9ad", roughness: 0.8 });

  const body = new THREE.Mesh(new THREE.LatheGeometry([
    [0.0, 0.06], [0.25, 0.06], [0.235, 0.4], [0.2, 0.8], [0.17, 1.0], [0.16, 1.18], [0.19, 1.3], [0.17, 1.36], [0.06, 1.4], [0, 1.4],
  ].map(([x, y]) => new THREE.Vector2(x, y)), 24), dress);
  body.scale.z = 0.72;
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14), skin);
  head.position.set(0, 1.53, 0.012);
  head.scale.set(0.95, 1.12, 1);
  group.add(head);
  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.118, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), scarf);
  hood.position.set(0, 1.55, -0.012);
  hood.rotation.x = -0.35;
  hood.castShadow = true;
  group.add(hood);
  const drape = new THREE.Mesh(new THREE.LatheGeometry([[0.11, 1.5], [0.2, 1.36], [0.23, 1.24], [0.0, 1.22]].map(([x, y]) => new THREE.Vector2(x, y)), 24), scarf);
  drape.scale.z = 0.8;
  drape.castShadow = true;
  group.add(drape);

  const arms = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.2, 1.3, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.5, 4, 10), dress);
    arm.position.y = -0.3;
    arm.castShadow = true;
    pivot.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), skin);
    hand.position.y = -0.6;
    pivot.add(hand);
    group.add(pivot);
    arms.push(pivot);
  }
  // Tote bag on the left shoulder
  const tote = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.26), bag);
  tote.position.set(-0.25, 0.92, -0.02);
  tote.castShadow = true;
  group.add(tote);

  const feet = [];
  for (const side of [-1, 1]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.2), shoe);
    f.position.set(side * 0.09, 0.03, 0.04);
    group.add(f);
    feet.push(f);
  }

  function pose(phase, amount) {
    const s = Math.sin(phase);
    arms[0].rotation.x = s * 0.35 * amount;
    arms[1].rotation.x = -s * 0.35 * amount;
    feet[0].position.z = 0.04 + s * 0.14 * amount;
    feet[1].position.z = 0.04 - s * 0.14 * amount;
    body.rotation.y = s * 0.04 * amount;
    return Math.abs(Math.cos(phase)) * 0.018 * amount; // vertical bob
  }
  return { group, pose };
}
