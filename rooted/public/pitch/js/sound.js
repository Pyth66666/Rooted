// Sound for "Beyond the bottle": two music beds, one room tone, and one-shot effects.
// Every file is optional. Drop licensed Epidemic Sound tracks into /pitch/audio/ under the
// names below and they play; a missing file is simply silent.
//
// Like the picture, every sound is decided by (beat, t): beds by which beat is on screen,
// one-shots by the beat-time they land on. t is beat-time (already scaled by PACE).

import { PICK_TIMES, LINE_TIMES, FOLD_AT, RETURN_AT, SPOT_TIMES, beatByN } from "/pitch/js/beats.js";

const DIR = "/pitch/audio/";

// Looping beds and how loud each sits under the voice (0..1), per beat number.
const BEDS = {
  "music-problem": { file: "music-problem.mp3", level: (n) => (n <= 6 ? 0.32 : 0) },
  "music-solution": { file: "music-solution.mp3", level: (n) => (n >= 7 ? 0.3 : 0) },
  "store-room": { file: "store-room.mp3", level: (n, t) => (n <= 5 ? 0.22 : 0) + (n === 13 && t >= RETURN_AT ? 0.14 : 0) },
};

// One-shots: [beat, beat-time, sound, volume].
const freeze = beatByN(4).freezeAt;
const CUES = [
  [2, 0.2, "door", 0.7],
  ...beatByN(4).claimTimes.map((t) => [4, t, "tick", 0.35]),
  [4, freeze, "freeze", 0.65],
  [5, 2.2, "reveal", 0.45],
  [5, 9, "reveal", 0.45],
  ...SPOT_TIMES.map((t) => [6, t, "spot", 0.5]),
  [7, 2.2, "sign", 0.55],
  [7, FOLD_AT, "page", 0.7],
  ...PICK_TIMES.map((t) => [8, t, "tap", 0.45]),
  [8, 10.2, "chime", 0.5],
  ...LINE_TIMES.map((t) => [9, t, "tick", 0.35]),
  [10, 1.2, "whoosh", 0.55],
  [10, 8.2, "chime", 0.45], [10, 8.45, "chime", 0.45], [10, 8.7, "chime", 0.45],
  [11, 4, "whoosh", 0.5],
  [12, 3.6, "reveal", 0.4], [12, 5.2, "reveal", 0.4], [12, 6.8, "reveal", 0.4],
  [13, 2.6, "reveal", 0.45],
  [13, RETURN_AT, "whoosh", 0.55],
  [13, 27, "hit", 0.6],
  [13, 32.5, "chime", 0.5],
];
const SFX = ["door", "tick", "freeze", "reveal", "spot", "sign", "page", "tap", "chime", "whoosh", "hit"];

export function createSound() {
  let on = new URLSearchParams(location.search).get("sound") !== "off";
  let ready = false;
  const beds = {}, shots = {};
  let lastBeat = -1, lastT = 0;

  // Only files that exist are used, so the page never errors on a missing sound.
  async function exists(file) {
    try { return (await fetch(DIR + file, { method: "HEAD" })).ok; } catch { return false; }
  }

  async function load() {
    await Promise.all([
      ...Object.entries(BEDS).map(async ([id, b]) => {
        if (!(await exists(b.file))) return;
        const a = new Audio(DIR + b.file);
        a.loop = true; a.volume = 0; a.preload = "auto";
        beds[id] = { a, level: b.level, vol: 0 };
      }),
      ...SFX.map(async (id) => {
        const file = id + ".mp3";
        if (!(await exists(file))) return;
        shots[id] = new Audio(DIR + file);
        shots[id].preload = "auto";
      }),
    ]);
    ready = true;
  }
  const loading = load();

  function play(id, volume) {
    const src = shots[id];
    if (!on || !src) return;
    const a = src.cloneNode(); // lets the same sound overlap itself
    a.volume = Math.min(1, volume);
    a.play().catch(() => {});
  }

  return {
    loading,
    get on() { return on; },
    get files() { return [...Object.keys(beds), ...Object.keys(shots)]; },
    // Called from the presenter's first key press or click, so the browser allows playback.
    start() { loading.then(() => Object.values(beds).forEach((b) => b.a.play().catch(() => {}))); },
    toggle() {
      on = !on;
      Object.values(beds).forEach((b) => (on ? b.a.play().catch(() => {}) : b.a.pause()));
      return on;
    },
    // Every frame: bring beds towards their level and fire the one-shots crossed since last frame.
    update(n, t, dt, started) {
      if (!ready) return;
      const k = 1 - Math.exp(-dt / 0.6);
      for (const b of Object.values(beds)) {
        const target = on && started ? b.level(n, t) : 0;
        b.vol += (target - b.vol) * k;
        b.a.volume = Math.max(0, Math.min(1, b.vol));
      }
      if (!started) return;
      // A new beat starts its cue clock at zero; a cue exactly at 0 still fires.
      const from = n === lastBeat ? lastT : -1e-6;
      for (const [beat, at, id, vol] of CUES) if (beat === n && at > from && at <= t) play(id, vol);
      lastBeat = n; lastT = t;
    },
  };
}
