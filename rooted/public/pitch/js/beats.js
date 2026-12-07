// The 13 beats of "Beyond the bottle": timing, presenter cues and, for built beats,
// the camera path and on-screen content. Times are seconds; positions are metres.
// Stage 1 builds beats 1–3; the rest carry notes and timing only.

export const TOTAL_SECONDS = 300;

// The ivory digital space sits behind the pharmacy (see studio.js); st() gives a point in it.
const STUDIO = [0, 0, -120];
function st(x, y, z) { return [STUDIO[0] + x, STUDIO[1] + y, STUDIO[2] + z]; }

// Camera points on a horizontal arc around a centre, from angle a0 to a1 (degrees, x towards z).
function orbit(c, r, a0, a1, camY, lookY, n = 5) {
  const pos = [], look = [];
  for (let i = 0; i < n; i++) {
    const a = ((a0 + (a1 - a0) * (i / (n - 1))) * Math.PI) / 180;
    pos.push([c[0] + Math.cos(a) * r, camY, c[2] + Math.sin(a) * r]);
    look.push([c[0], lookY, c[2]]);
  }
  return { pos, look };
}

// Every beat ever planned. A beat marked cut stays here (its timing still feeds the pure
// functions) but is left out of the film.
const ALL_BEATS = [
  {
    n: 1, act: "The ordinary decision", title: "Let's go buy a shampoo.", seconds: 15, built: true,
    cue: "Meet Aisha. She struggles with hair fall and sensitive scalp,", speaker: "Ming Ming",
    // Across the street at dusk, then a slow dolly towards the entrance.
    camera: {
      duration: 14,
      // Looking a little left of the doors keeps the shop right of centre and the headline clear of its sign.
      pos: [[3.6, 1.75, 17], [2.6, 1.7, 12.5], [1.3, 1.65, 7.6]],
      look: [[-2.4, 2.9, 0], [-2.0, 2.5, 0], [-1.5, 1.9, 0]],
    },
    // Top of frame: Aisha walks along the pavement in the lower third.
    headline: { text: "Let's go buy a shampoo.", delay: 1.2, place: "top" },
    persona: "street", // Aisha's card, low and wide over the road, so it hides neither her nor the shop
    cues: [{ id: "persona", at: 3.0 }], // on its own click, after the headline
  },
  {
    n: 2, act: "The ordinary decision", title: "Meet Aisha.", seconds: 15, built: true, cut: true, // folded into beat 1: Aisha's card now appears on the street
    cue: "Meet Aisha. She's looking for a shampoo that suits her hair concerns, sensitive scalp and budget.",
    // The doors slide open; the camera follows her through them.
    camera: {
      duration: 8,
      pos: [[1.3, 1.65, 7.6], [0.9, 1.62, 4.6], [0.35, 1.6, 2.2], [0.1, 1.6, -0.8]],
      look: [[-1.5, 1.9, 0], [-0.2, 1.6, -3], [0, 1.55, -8], [0, 1.5, -12]],
    },
    persona: true,
  },
  {
    n: 3, act: "The ordinary decision", title: "The aisle.", seconds: 15, built: true, cut: true, // cut for pace: beat 2 cuts straight to the shelf
    cue: "But once she enters the aisle, she faces dozens of choices.",
    // A tracking shot down the centre aisle towards the hair care section.
    camera: {
      duration: 7.5,
      pos: [[0.1, 1.6, -0.8], [0.45, 1.62, -5.2], [0.7, 1.6, -9.4], [0.75, 1.58, -13.4]],
      look: [[0, 1.5, -12], [0, 1.45, -16], [0.3, 1.35, -20], [0.9, 1.2, -21.5]],
    },
  },
  {
    n: 4, act: "The information gap", title: "Too many choices.", seconds: 30, built: true,
    cutIn: true, // arrives through a quick fade from beat 1, now that the doors and aisle walk are gone
    cue: "…but with so many shampoos in the market, how does she know which one actually works?", speaker: "Ming Ming",
    // Straight onto the shampoo wall (the over-the-shoulder opener is cut), a slow lateral move, then a freeze.
    camera: {
      duration: 16,
      pos: [[-0.96, 1.6, -19.8], [-0.96, 1.54, -20.7], [-0.92, 1.5, -21.95]],
      look: [[1.4, 1.27, -21.0], [1.4, 1.26, -21.3], [1.4, 1.25, -21.55]],
    },
    freezeAt: 16.5,
    claimTimes: [1.6, 2.1, 2.6, 3.1], // pop up by themselves, one after another (no clicks)
    headline: { text: "Which one is actually for me?", delay: 17, italic: true, scrim: true },
  },
  {
    n: 5, act: "The information gap", title: "The problem behind the shelf.", seconds: 30, built: true,
    cue: "Although there are so many products in the market and still, 8 out of 10 malaysian women experience hair loss\nYet, 55.6% of commonly marketed hair-loss ingredients had no identified clinical trials.", speaker: "Ming Ming",
    // The camera has stopped where beat 4 froze. The wall loses its colour.
    camera: { duration: 1, still: true, pos: [[-0.92, 1.5, -21.95]], look: [[1.4, 1.25, -21.55]] },
    cues: [{ id: "stats", at: 0 }, { id: "stat-1", at: 0.5 }, { id: "stat-2", at: 1.6 }, { id: "stats-note", at: 1.6 }], // both figures up within ~1 s of the click
  },
  {
    n: 6, act: "The information gap", title: "Trial and error.", seconds: 25, built: true,
    cue: "Like many of us, she relies on attractive packaging, online reviews or claims of being clinically proven.\nHaircare shouldn't be guesswork.", speaker: "Ming Ming",
    // A slow orbit around three bottles that have left the shelf.
    camera: { duration: 24, ...orbit([0.3, 1.47, -21.75], 1.32, 196, 232, 1.52, 1.43) },
    headline: { text: "Choosing shampoo shouldn't be guesswork.", delay: 13.6, scrim: true }, // just after the third bottle fades
  },
  {
    n: 7, act: "The intelligence layer", title: "Discover ROOTED.", seconds: 20, built: true, cut: true, // cut for pace: the trial-and-error scene goes straight to the phone
    cue: "That's where Rooted comes in — personalizing haircare discovery through AI and ingredient intelligence.", speaker: "Ming Ming",
    // Back on the shop floor: the lights return, the ROOTED sign lights up, the camera pushes in,
    // then the page folds away into the ivory digital space.
    camera: {
      duration: 3.2, // quick: straight round to the kiosk screen
      pos: [[-0.51, 1.52, -22.79], [-0.98, 1.56, -21.2], [-0.62, 1.5, -18.5], [-0.02, 1.34, -18.28]],
      look: [[0.3, 1.43, -21.75], [1.2, 1.3, -20.6], [0.95, 1.2, -19.62], [0.95, 1.22, -19.62]],
      after: { at: 4.4, duration: 10, pos: [st(0, 1.6, 4.4), st(0, 1.52, 3.5)], look: [st(0, 1.48, 0), st(0, 1.45, 0)] },
    },
    foldAt: 4.4,
    cues: [{ id: "reveal", at: 5.3 }],
  },
  {
    n: 8, act: "The intelligence layer", title: "Understanding the consumer.", seconds: 25, built: true,
    cutIn: true, // arrives through a quick fade from the trial-and-error scene, now that beat 7 is cut
    cue: "That's where Rooted comes in — personalizing haircare discovery through AI and ingredient intelligence.\nAisha simply enters her hair concerns, lifestyle and budget.", speaker: "Ming Ming",
    camera: {
      // Straight onto the phone screen: no wide shot, only a slight settle.
      duration: 1.2,
      pos: [st(0.09, 1.39, 1.3), st(0.08, 1.38, 1.18)],
      look: [st(-0.06, 1.36, 0), st(-0.06, 1.36, 0)],
    },
    cues: [{ id: "profile-caption", at: 0.9 }], // with the first selection
  },
  {
    n: 9, act: "The intelligence layer", title: "Decoding the ingredients.", seconds: 35, built: true,
    cue: "Rooted analyses ingredients, explains the science…", speaker: "Ming Ming",
    // From the phone into a macro view of a bottle; its ingredient list comes apart line by line.
    camera: {
      duration: 8,
      pos: [st(0.08, 1.38, 1.18), st(0.3, 1.28, -0.3), st(-0.5, 1.1, -0.8), st(-0.62, 1.08, -0.88)],
      look: [st(-0.06, 1.36, 0), st(0.05, 1.0, -3.2), st(0.3, 0.93, -3.15), st(0.38, 0.92, -3.12)],
    },
    cues: [{ id: "ingredient-note", at: 6.5 }],
  },
  {
    n: 10, act: "The better decision", title: "Personalised discovery.", seconds: 25, built: true,
    cue: "…and recommends suitable products.", speaker: "Ming Ming",
    // The ivory clears into the pharmacy; the camera dollies to the wall; all but three bottles dim.
    // The first 1.2 s fill the studio with ivory, so the switch back to the shop is invisible.
    camera: {
      duration: 1.2, pos: [st(-0.62, 1.08, -0.88)], look: [st(0.38, 0.92, -3.12)],
      after: { at: 1.2, duration: 12, pos: [[-1.2, 1.56, -20.2], [-1.15, 1.46, -20.9], [-1.02, 1.4, -21.3]], look: [[1.4, 1.26, -20.9], [1.4, 1.22, -21.25], [1.4, 1.2, -21.3]] },
    },
    cues: [
      // One click: all three picks come up together, a beat apart.
      { id: "picks", at: 8.0 }, { id: "pick-0", at: 8.2 }, { id: "pick-1", at: 8.45 }, { id: "pick-2", at: 8.7 }, { id: "picks-note", at: 8.2 },
      { id: "pick-line-0", at: 8.3 }, { id: "pick-line-1", at: 8.55 }, { id: "pick-line-2", at: 8.8 },
    ],
    headline: { text: "Not more choices. Better-informed choices.", delay: 15.6, place: "top" },
  },
  {
    n: 11, act: "Beyond the bottle", title: "The retailer intelligence.", seconds: 30, built: true,
    cue: "With 33% of our initial respondents reporting hair loss as a concern, we see an opportunity to serve both B2B and B2C markets — empowering consumers, providing actionable insights to retailers, and developing our own science-backed haircare solutions.", speaker: "Ming Ming",
    // A long pull back down the aisle; the pharmacy dissolves into ivory and the dashboard arrives.
    camera: {
      duration: 9,
      pos: [[-1.02, 1.4, -21.3], [-0.75, 1.6, -17.8], [0.0, 1.9, -12.0]],
      look: [[1.4, 1.2, -21.3], [1.1, 1.25, -21.0], [0.6, 1.2, -21.0]],
    },
    cues: [{ id: "dashboard", at: 7.4 }],
  },
  {
    n: 12, act: "Beyond the bottle", title: "One engine. Three revenue streams.", seconds: 25, built: true, cut: true, // replaced by the CIP Spark draft slides that follow beat 11
    cue: "This creates one connected business. B2B licensing for retailers, B2C discovery and premium services, and eventually our own ROOTED product line informed by validated consumer needs.",
    // The dashboard gives way to the engine; the camera rises to reveal the whole system.
    camera: {
      duration: 13,
      pos: [st(1.0, 1.4, -12.0), st(0.6, 2.4, -9.6), st(0, 3.7, -8.0)],
      look: [st(0, 1.2, -14), st(0, 1.0, -14.2), st(0, 0.75, -14.4)],
    },
    cues: [{ id: "engine-label", at: 1.4, until: 13.1 }, { id: "stream-0", at: 3.6, until: 13.1 }, { id: "stream-1", at: 5.2, until: 13.1 }, { id: "stream-2", at: 6.8, until: 13.1 }, { id: "fly-labels", at: 9.0, until: 13.1 }, { id: "engine-caveat", at: 3.6 }],
    headline: { text: "One intelligence layer. Multiple opportunities.", delay: 13.5, place: "top", tone: "dark" },
  },
  {
    n: 13, act: "Building the ecosystem", title: "The ask.", seconds: 40, built: true, cut: true, // replaced by the CIP Spark draft slides that follow beat 11
    cue: "We are seeking RM150,000 to build the technology, strengthen the science, validate the experience and move towards commercialisation. Our vision is to build the intelligence layer connecting consumers, products and retailers. One shelf. Different needs. Thank you.",
    // The streams converge into one; ivory space for the ask; then back to the shelf for the close.
    camera: {
      duration: 6,
      pos: [st(0, 3.7, -8.0), st(0, 5.0, -6.0)],
      look: [st(0, 0.75, -14.4), st(0, 1.2, -14)],
      after: { at: 22, duration: 9, pos: [[-1.1, 1.56, -20.3], [-1.18, 1.48, -21.15]], look: [[1.4, 1.24, -21.0], [1.4, 1.2, -21.3]] },
    },
    cues: [
      { id: "funding", at: 2.6, until: 21.4 }, { id: "fund-alloc", at: 4.2, until: 21.4 }, { id: "fund-miles", at: 11, until: 21.4 },
      { id: "endcard", at: 32.5 },
    ],
    headline: { parts: [{ text: "One shelf.", delay: 27 }, { text: "Different needs.", delay: 29.6 }], scrim: true },
  },
];

export const BEATS = ALL_BEATS.filter((b) => !b.cut);
export const beatByN = (n) => ALL_BEATS.find((b) => b.n === n);

// Aisha's path: where she is at time t (seconds) into a beat. Pure function.
// x, z on the floor plane, plus whether she is walking (for the gait).
export function aishaAt(beat, t) {
  const walk = (from, to, t0, t1) => {
    const u = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
    return { x: from[0] + (to[0] - from[0]) * u, z: from[1] + (to[1] - from[1]) * u, moving: u > 0 && u < 1, dir: Math.atan2(to[0] - from[0], to[1] - from[1]) };
  };
  if (beat === 1) {
    // Along the pavement from the left, then a turn towards the doors.
    if (t < 11.2) return walk([-13, 2.3], [-0.6, 2.1], 0, 11.2);
    const p = walk([-0.6, 2.1], [-0.15, 1.25], 11.2, 12.4);
    return { ...p, dir: p.moving ? p.dir : Math.PI };
  }
  if (beat === 2) {
    if (t < 0.9) return { x: -0.15, z: 1.25, moving: false, dir: Math.PI };
    return walk([-0.15, 1.25], [-0.35, -6.5], 0.9, 5.6);
  }
  if (beat === 3) {
    const p = walk([-0.35, -6.5], [-0.3, -18.6], 0.2, 7.2);
    // She stops and turns towards the hair care shelf on her right.
    return t > 7.4 ? { ...p, moving: false, dir: Math.PI * 0.62 } : p;
  }
  if (beat === 4) {
    // A step towards the shampoo wall, then she stands looking at it.
    const p = walk([-0.3, -18.6], [-0.2, -18.9], 0.3, 1.0);
    return p.moving ? p : { ...p, dir: 2.45 };
  }
  return { x: -0.2, z: -18.9, moving: false, dir: 2.45 };
}

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };

// Claim tag k: 0 hidden, 1 fully out. They appear in beat 4 and stay on the wall afterwards.
export function claimAt(k, beat, t) {
  if (beat < 4) return 0;
  if (beat > 4) return 1;
  return clamp01((t - ALL_BEATS[3].claimTimes[k]) / 0.7);
}

// ---- Which world the camera is in --------------------------------------------------------
// "store" is the pharmacy, "studio" the ivory digital space. Beat 7 folds from one to the other.
export const FOLD_AT = 4.4; // the kiosk push-in ends at 3.2 s and holds briefly on the question screen
export const RETURN_AT = 22; // beat 13 goes back to the shop for the close
export const LEAVE_STUDIO = 1.2; // beat 10 goes back to the shop once the studio is all ivory
export function spaceFor(beat, t, folded) {
  if (beat <= 6 || beat === 11) return "store";
  if (beat === 10) return t >= LEAVE_STUDIO ? "store" : "studio";
  if (beat === 7) return folded ? "studio" : "store";
  if (beat === 13) return t >= RETURN_AT ? "store" : "studio";
  return "studio";
}

const mix = (a, b, u) => a + (b - a) * u;
// Fog distances blend geometrically so "fully ivory" and "clear" are both reachable smoothly.
const gmix = (a, b, u) => a * (b / a) ** u;
function mixHex(a, b, u) {
  const ch = (x, s) => (x >> s) & 255;
  return [16, 8, 0].reduce((acc, sh) => acc | (Math.round(mix(ch(a, sh), ch(b, sh), u)) << sh), 0);
}
const STORE_FOG = [0x4c4a55, 22, 90], DARK_FOG = [0x0d0e10, 0.9, 2.3], IVORY_FOG = [0xf6f2e9, 0.25, 0.9], STUDIO_FOG = [0xf6f2e9, 18, 60];
// u = 0 gives fog a, u = 1 gives fog b.
const fogBetween = (a, b, u) => [mixHex(a[0], b[0], u), gmix(a[1], b[1], u), gmix(a[2], b[2], u)];

// The overall look of the frame: colour, brightness, light levels and fog. Pure function.
export function lookFor(beat, t, space = spaceFor(beat, t, t >= FOLD_AT)) {
  const base = { sat: 1, bright: 1, hemi: 1.15, interior: 1, fog: STORE_FOG, spot: 0 };
  const studio = { sat: 1, bright: 1, hemi: 1.25, interior: 0, fog: STUDIO_FOG, spot: 0 };
  if (beat === 4) {
    // The freeze: the frame dims a touch so the thought line can sit over the shelf.
    const u = smooth((t - ALL_BEATS[3].freezeAt) / 1.2);
    return { ...base, sat: 1 - 0.12 * u, bright: 1 - 0.22 * u };
  }
  if (beat === 5) {
    const u = smooth(t / 4.5);
    return { ...base, sat: 0.88 - 0.74 * u, bright: 0.78, hemi: 1.15 - 0.35 * u, interior: 1 - 0.25 * u };
  }
  if (beat === 6) {
    const u = smooth(t / 3);
    return { sat: 0.14 + 0.46 * u, bright: 0.78 + 0.22 * u, hemi: 0.8 - 0.55 * u, interior: 0.75 - 0.6 * u, fog: fogBetween(STORE_FOG, DARK_FOG, u), spot: 1 };
  }
  if (beat === 7 && space === "store") {
    // The lights come back on.
    const u = smooth(t / 1.0);
    return { sat: 0.6 + 0.4 * u, bright: 1, hemi: 0.25 + 0.9 * u, interior: 0.15 + 0.85 * u, fog: fogBetween(DARK_FOG, STORE_FOG, u), spot: 0 };
  }
  if (beat === 10) {
    if (space === "studio") return { ...studio, fog: fogBetween(STUDIO_FOG, IVORY_FOG, smooth(t / LEAVE_STUDIO)) };
    // The ivory clears into the shop, then the room dims around the three picks.
    const u = smooth((t - LEAVE_STUDIO) / 3.2), d = smooth((t - 4.7) / 2.5);
    return { ...base, hemi: 1.15 - 0.62 * d, interior: 1 - 0.6 * d, fog: fogBetween(IVORY_FOG, STORE_FOG, u) };
  }
  if (beat === 11) {
    // The room comes back up as the camera pulls away, then dissolves into ivory.
    const r = 1 - smooth((t - 0.6) / 2.4);
    const v = smooth((t - 4) / 4.5);
    return { ...base, hemi: 1.15 - 0.62 * r, interior: 1 - 0.6 * r, fog: fogBetween(STORE_FOG, IVORY_FOG, v) };
  }
  if (beat === 12) return { ...studio, fog: fogBetween(IVORY_FOG, STUDIO_FOG, smooth(t / 2.4)) };
  if (beat === 13) {
    if (space === "studio") return { ...studio, fog: fogBetween(STUDIO_FOG, IVORY_FOG, smooth((t - 1.2) / 1.6)) };
    const u = smooth((t - RETURN_AT) / 3.4), d = smooth((t - RETURN_AT - 2.4) / 2.5);
    // The room dims around the three sections, then darkens further under the end card.
    const e = smooth((t - 31.8) / 2.2);
    return { ...base, sat: 1 - 0.35 * e, bright: 1 - 0.4 * e, hemi: 1.15 - 0.62 * d, interior: 1 - 0.6 * d, fog: fogBetween(IVORY_FOG, STORE_FOG, u) };
  }
  if (space === "studio") return studio;
  return base;
}

// ---- The shampoo wall in later beats --------------------------------------------------------
// How far the other bottles dim, and which glows are on.
export function wallAt(beat, t) {
  if (beat === 10) return { dim: smooth((t - 4.7) / 2.5), keep: "picks", picks: smooth((t - 6.8) / 1.4), sections: 0 };
  if (beat === 11) return { dim: 1 - smooth((t - 0.6) / 2.4), keep: "picks", picks: 1 - smooth((t - 0.6) / 2), sections: 0 };
  if (beat === 13 && t >= RETURN_AT) return { dim: 0.85 * smooth((t - RETURN_AT - 2.4) / 2.5), keep: "sections", picks: 0, sections: smooth((t - RETURN_AT - 3.4) / 2) };
  return { dim: 0, keep: "none", picks: 0, sections: 0 };
}
// The ROOTED sign: hidden until beat 7, then backlit for the rest of the film.
export function signAt(beat, t) {
  if (beat < 7) return { visible: false, glow: 0 };
  if (beat > 7) return { visible: true, glow: 1 };
  // It switches on a moment after the room lights, with a short fluorescent flicker.
  const on = clamp01((t - 0.6) / 0.5);
  const flicker = t > 0.6 && t < 1.1 ? (Math.sin(t * 61) > 0.2 ? 1 : 0.25) : 1;
  return { visible: true, glow: on * flicker };
}

// ---- The studio ---------------------------------------------------------------------------
// Aisha's six selections in beat 8 fill in by themselves, quickly; the scene opens on the phone screen.
export const PICK_TIMES = [0.9, 1.35, 1.8, 2.25, 2.7, 3.15];
export const READY_AT = 3.7; // "See my matches" turns green
export function phoneAt(beat, t) {
  if (beat === 8) { // the phone is already in place: the scene opens on its screen
    return { visible: true, rise: 1, count: PICK_TIMES.filter((x) => t >= x).length, ready: t >= READY_AT, t };
  }
  if (beat === 9) return { visible: t < 5, rise: 1, count: PICK_TIMES.length, ready: true, t: t + 25 };
  if (beat === 7) return { visible: false, rise: 0, count: 0, ready: false, t };
  return { visible: false, rise: 0, count: 0, ready: false, t };
}
// The hero bottle turns from its front to its back, then the six lines lift off in turn.
export const LINE_TIMES = [6.6, 6.85, 7.1, 7.35, 7.6, 7.85]; // one click: all six cards cascade in
export function bottleAt(beat, t) {
  if (beat === 10 && t < LEAVE_STUDIO) return { visible: true, turn: 1 };
  if (beat !== 9) return { visible: false, turn: 0 };
  return { visible: true, turn: smooth((t - 2.2) / 3.6) };
}
export function lineAt(k, beat, t) {
  if (beat === 10 && t < LEAVE_STUDIO) return 1;
  if (beat !== 9) return 0;
  return smooth((t - LINE_TIMES[k]) / 1.4);
}
// The engine: parts appear in beat 12; in beat 13 the streams converge into the core.
export function engineAt(beat, t) {
  if (beat === 12) return {
    visible: true, core: smooth(t / 1.4), ring: smooth((t - 1.4) / 1.6),
    streams: [3.6, 5.2, 6.8].map((s) => smooth((t - s) / 1.2)), converge: 0, flow: smooth((t - 4) / 2),
  };
  if (beat === 13 && t < RETURN_AT) return {
    visible: true, core: 1, ring: 1 - smooth((t - 0.4) / 1.6), streams: [1, 1, 1], converge: smooth((t - 0.2) / 2.4), flow: 1 - smooth(t / 1.2),
  };
  return { visible: false, core: 0, ring: 0, streams: [0, 0, 0], converge: 0, flow: 0 };
}

// The three bottles of beat 6. Each lifts off the shelf, is lit in turn, then fades away.
const LIFT = [0.3, 3.0];
// Where they float: a shallow arc across the camera's view, around the orbit centre.
export const FLOAT = { centre: [0.3, 1.3, -21.75], right: [-0.27, 0.96], forward: [0.96, 0.27], spacing: 0.34, scale: 1.25 };
export const SPOT_TIMES = [3.6, 6.6, 9.6]; // when each bottle gets its spotlight
const SPOT_HOLD = 2.4, FADE = 0.9;
export function floaterAt(k, beat, t) {
  if (beat !== 6) return { lift: 0, lit: 0, gone: 0 };
  const lift = smooth((t - LIFT[0] - k * 0.25) / (LIFT[1] - LIFT[0]));
  const s = SPOT_TIMES[k];
  const lit = clamp01((t - s) / 0.5) * (1 - clamp01((t - s - SPOT_HOLD) / 0.4));
  const gone = smooth((t - s - SPOT_HOLD) / FADE);
  return { lift, lit, gone };
}

// Sliding doors: 0 closed, 1 open.
export function doorsAt(beat, t) {
  if (beat === 1) return 0;
  if (beat === 2) return Math.min(1, Math.max(0, (t - 0.2) / 1.2));
  return 1;
}
