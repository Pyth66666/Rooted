// Builds the interactive ROOTED pitch: every scene drawn from native PowerPoint shapes (no screenshots),
// a clickable 15-question kiosk demo, and placeholders where finish_interactive.py drops rotatable 3D models.
// pptxgenjs cannot write Morph, animations, slide links or 3D models, so this also writes
// interactive-plan.json, which finish_interactive.py applies through PowerPoint itself.
// Run: node build-interactive.js && python finish_interactive.py
const fs = require("fs");
const path = require("path");
const pptxgen = require("pptxgenjs");
const { applyTheme } = require("./apply_theme.js");

const OUT = path.join(__dirname, "ROOTED-interactive.base.pptx");
const PLAN = path.join(__dirname, "interactive-plan.json");

const THEME = {
  name: "ROOTED",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "22231F", lt1: "FFFFFF", dk2: "2F4A3A", lt2: "F6F2E9",
    accent1: "2F4A3A", accent2: "F3CF5A", accent3: "B8653A", accent4: "8FA68E", accent5: "5D625C", accent6: "D9CBB4",
    hlink: "2F4A3A", folHlink: "5D625C",
  },
};
const X = THEME.colors;
const NIGHT = "1C2B23"; // scene background: the store after dark, as on /pitch
const LINE = "E4DCCB";

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE";
pres.title = "ROOTED — Beyond the bottle";
pres.author = "ROOTED";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
const S = pres.shapes;
const W = 13.333, H = 7.5;

const mark = (color) => ({ text: { text: "ROOTED", options: { x: 11.4, y: 6.95, w: 1.5, h: 0.35, fontSize: 11, bold: true, charSpacing: 4, color, align: "right", margin: 0 } } });
pres.defineSlideMaster({ title: "SCENE", background: { color: NIGHT }, objects: [mark(C.background2)] });
pres.defineSlideMaster({ title: "IVORY", background: { color: X.lt2 }, objects: [mark(C.text2)] });
pres.defineSlideMaster({ title: "KIOSK", background: { color: X.lt2 } }); // the kiosk draws its own header

// ---- plan bookkeeping --------------------------------------------------------------------------------
const plan = [];
let cur, slideNo = 0;
function slide(master, section, o = {}) {
  const s = pres.addSlide({ masterName: master, sectionTitle: section });
  slideNo++;
  cur = { n: slideNo, key: o.key || null, transition: o.transition === undefined ? "morph" : o.transition, advanceAfter: o.advanceAfter || null, models: [], anims: [], links: [] };
  plan.push(cur);
  return s;
}
const anim = (name, effect, trigger = "click", extra = {}) => cur.anims.push({ name, effect, trigger, ...extra });
const link = (names, action) => [].concat(names).forEach((name) => cur.links.push({ name, action }));
const tx = (s, text, o) => s.addText(text, { isTextBox: true, margin: 0, ...o });
const kick = (s, text, x, y, color = C.accent2, name) => tx(s, text.toUpperCase(), { x, y, w: 9, h: 0.35, fontSize: 12, bold: true, charSpacing: 3, color, objectName: name });
// A transparent frame that finish_interactive.py replaces with a 3D model. Same id on two
// neighbouring slides = Morph turns and moves the model between them.
function model(s, id, file, x, y, w, h, rot = [0, 0, 0]) {
  s.addShape(S.RECTANGLE, { x, y, w, h, fill: { color: "FFFFFF", transparency: 100 }, line: { type: "none" }, objectName: `3D ${id}` });
  cur.models.push({ ph: `3D ${id}`, file, name: `!!${id}`, rot });
}
const pill = (s, text, x, y, w, o = {}) => s.addText(text, {
  shape: S.ROUNDED_RECTANGLE, rectRadius: 0.5, x, y, w, h: o.h || 0.5, fontSize: o.fontSize || 15, bold: true, align: "center", valign: "middle", margin: 0,
  color: o.color || C.text2, fill: { color: o.fill || X.lt2 }, line: o.line ? { color: o.line, width: 1 } : { type: "none" }, objectName: o.name,
});

// ===== Act 1: the ordinary decision =====================================================================
pres.addSection({ title: "The ordinary decision" });
{
  const s = slide("SCENE", "The ordinary decision", { transition: "fade" });
  s.addShape(S.OVAL, { x: 7.35, y: 0.75, w: 5.6, h: 5.6, fill: { color: "3A5A47" }, line: { type: "none" }, objectName: "!!Halo" });
  model(s, "Hero bottle", "bottle-rooted.glb", 8.15, 0.85, 4.0, 5.6, [8, -28, 0]);
  tx(s, "ROOTED", { x: 0.8, y: 1.7, w: 5, h: 0.5, fontSize: 20, bold: true, charSpacing: 8, color: C.background1, objectName: "!!Wordmark" });
  tx(s, "Beyond the bottle.", { x: 0.8, y: 2.3, w: 6.2, h: 1.9, fontSize: 58, fontFace: "Cambria", color: C.background1, valign: "top", objectName: "!!Headline" });
  tx(s, "Personalised haircare discovery and ingredient intelligence, right at the shelf.", { x: 0.8, y: 4.4, w: 5.6, h: 1, fontSize: 19, color: C.background2, objectName: "Cover line" });
  anim("!!Hero bottle", "turntable", "after", { dur: 8, repeat: 99 });
  s.addNotes("Imagine walking into a pharmacy because you need a shampoo. Seems simple enough, right? (The bottle is a real 3D model: in edit mode you can drag it to turn it.)");
}
{
  const s = slide("SCENE", "The ordinary decision");
  s.addShape(S.OVAL, { x: 0.9, y: 1.25, w: 4.9, h: 4.9, fill: { color: "3A5A47" }, line: { type: "none" }, objectName: "!!Halo" });
  // Aisha, drawn: head, hijab and shoulders.
  s.addShape(S.ROUNDED_RECTANGLE, { x: 1.95, y: 4.0, w: 2.8, h: 2.15, rectRadius: 0.9, fill: { color: X.accent3 }, line: { type: "none" }, objectName: "Aisha shoulders" });
  s.addShape(S.OVAL, { x: 2.35, y: 1.75, w: 2.0, h: 2.45, fill: { color: X.accent6 }, line: { type: "none" }, objectName: "Aisha hijab" });
  s.addShape(S.OVAL, { x: 2.72, y: 2.2, w: 1.26, h: 1.5, fill: { color: "C99A78" }, line: { type: "none" }, objectName: "Aisha face" });
  s.addShape(S.OVAL, { x: 2.33, y: 3.95, w: 2.05, h: 0.6, fill: { color: X.accent6 }, line: { type: "none" }, objectName: "Aisha drape" });
  model(s, "Hero bottle", "bottle-rooted.glb", 4.55, 3.35, 1.25, 2.85, [0, 20, -12]);
  tx(s, "Let's go buy a shampoo.", { x: 6.6, y: 1.2, w: 6.2, h: 0.8, fontSize: 38, fontFace: "Cambria", color: C.background1, objectName: "!!Headline" });
  s.addShape(S.ROUNDED_RECTANGLE, { x: 6.6, y: 2.45, w: 5.6, h: 3.45, rectRadius: 0.14, fill: { color: X.lt2 }, line: { type: "none" }, objectName: "Persona card" });
  tx(s, "PERSONA FOR ILLUSTRATION", { x: 6.95, y: 2.7, w: 5, h: 0.3, fontSize: 11, bold: true, charSpacing: 2, color: C.accent5, objectName: "Persona kicker" });
  tx(s, "Aisha, 28", { x: 6.95, y: 3.05, w: 5, h: 0.6, fontSize: 30, fontFace: "Cambria", color: C.text2, objectName: "Persona name" });
  const facts = ["Works in Kuala Lumpur", "Experiencing hair fall", "Sensitive scalp", "Budget RM40–60"];
  facts.forEach((f, i) => {
    const y = 3.85 + i * 0.47;
    s.addShape(S.OVAL, { x: 6.98, y: y + 0.1, w: 0.2, h: 0.2, fill: { color: X.accent3 }, line: { type: "none" }, objectName: `Fact dot ${i + 1}` });
    tx(s, f, { x: 7.35, y, w: 4.6, h: 0.4, fontSize: 19, color: C.text1, valign: "middle", objectName: `Fact ${i + 1}` });
  });
  ["Persona card", "Persona kicker", "Persona name"].forEach((n, i) => anim(n, "fly", i ? "with" : "after", { dir: "bottom", dur: 0.6 }));
  facts.forEach((_, i) => { anim(`Fact dot ${i + 1}`, "zoom", "click", { dur: 0.3 }); anim(`Fact ${i + 1}`, "fade", "with", { dur: 0.4 }); });
  s.addNotes("Meet Aisha. She's looking for a shampoo that suits her hair concerns, sensitive scalp and budget. (Click to bring in each fact.)");
}
{
  const s = slide("SCENE", "The ordinary decision");
  model(s, "Shelf", "shelf.glb", 4.45, 0.3, 4.4, 5.25, [4, -22, 0]);
  const claims = [["Anti-hair fall", 0.7, 1.0], ["Clinically proven", 9.4, 0.9], ["Biotin", 1.6, 2.35], ["Keratin", 10.0, 2.3], ["Salon formula", 0.8, 3.7], ["Natural", 10.6, 3.65], ["Strength x10", 9.3, 4.95]];
  claims.forEach(([t, x, y], i) => {
    pill(s, t, x, y, Math.max(1.5, t.length * 0.14 + 0.6), { fill: i % 2 ? X.accent2 : X.lt2, name: `Claim ${i + 1}`, fontSize: 16 });
    anim(`Claim ${i + 1}`, "zoom", i ? "after" : "after", { dur: 0.35, delay: i ? 0.05 : 0.6 });
  });
  tx(s, "Which one is actually for me?", { x: 0.7, y: 5.75, w: 11, h: 0.8, fontSize: 40, italic: true, fontFace: "Cambria", color: C.background1, objectName: "!!Headline" });
  tx(s, "Every bottle promises something.", { x: 0.7, y: 6.55, w: 8, h: 0.45, fontSize: 18, color: C.background2, objectName: "Shelf line" });
  s.addNotes("Once she reaches the aisle, she faces dozens of choices. Every bottle promises something. Anti-hair fall, clinically proven, biotin, keratin. But how does she know which one is actually right for her?");
}

// ===== Act 2: the information gap =======================================================================
pres.addSection({ title: "The information gap" });
{
  const s = slide("SCENE", "The information gap");
  model(s, "Shelf", "shelf.glb", 0.2, 1.35, 3.6, 4.6, [10, 34, 0]);
  kick(s, "The problem behind the shelf", 4.5, 0.9, C.accent2, "Problem kicker");
  const stat = (k, x, fig, cap) => {
    tx(s, fig, { x, y: 1.9, w: 4.2, h: 1.4, fontSize: 80, fontFace: "Cambria", color: C.background1, objectName: `Stat ${k}` });
    tx(s, cap, { x, y: 3.45, w: 3.9, h: 1.3, fontSize: 19, color: C.background2, valign: "top", objectName: `Stat ${k} caption` });
    anim(`Stat ${k}`, "fly", "click", { dir: "bottom", dur: 0.6 });
    anim(`Stat ${k} caption`, "fade", "with", { dur: 0.6, delay: 0.2 });
  };
  stat(1, 4.5, "8 in 10", "Malaysian women experience hair loss.");
  stat(2, 8.7, "55.6%", "Of repeatedly marketed hair-loss ingredients had no clinical trials identified.");
  tx(s, "Figures as presented in the ROOTED CIP Spark deck, slide 2.", { x: 4.5, y: 6.55, w: 7, h: 0.35, fontSize: 11, color: C.background2, objectName: "Source" });
  s.addNotes("This is more than a shopping problem. Consumers face real hair concerns while navigating a market filled with claims that can be difficult to evaluate. (Click for each figure.)");
}
const SIGNALS = [
  ["Packaging", "Looks premium. Says nothing about her scalp.", "bottle-packaging"],
  ["Reviews", "Someone else's hair, someone else's results.", "bottle-reviews"],
  ["Recommendations", "Well meant, but not about her needs.", "bottle-recommended"],
  ["Marketing claims", "Hard to check against the evidence.", "bottle-claims"],
];
{
  const s = slide("SCENE", "The information gap");
  kick(s, "Trial and error", 0.7, 0.55, C.accent2, "Trial kicker");
  tx(s, "What does she go on?", { x: 0.7, y: 0.9, w: 9, h: 0.8, fontSize: 36, fontFace: "Cambria", color: C.background1, objectName: "!!Headline" });
  SIGNALS.forEach(([t, d, file], i) => {
    const x = 0.7 + i * 3.1;
    s.addShape(S.OVAL, { x: x + 0.35, y: 4.85, w: 2.1, h: 0.32, fill: { color: "13201A" }, line: { type: "none" }, objectName: `Shadow ${i + 1}` });
    model(s, `Bottle ${i + 1}`, `${file}.glb`, x + 0.55, 1.95, 1.7, 3.1, [6, -18 + i * 12, 0]);
    s.addShape(S.ROUNDED_RECTANGLE, { x, y: 5.3, w: 2.8, h: 1.45, rectRadius: 0.12, fill: { color: X.lt2 }, line: { type: "none" }, objectName: `Signal card ${i + 1}` });
    tx(s, `${i + 1}  ${t}`, { x: x + 0.2, y: 5.42, w: 2.45, h: 0.42, fontSize: 18, bold: true, color: C.text2, objectName: `Signal title ${i + 1}` });
    tx(s, d, { x: x + 0.2, y: 5.85, w: 2.45, h: 0.8, fontSize: 14, color: C.text1, valign: "top", objectName: `Signal text ${i + 1}` });
    anim(`!!Bottle ${i + 1}`, "arrive", "click", { dur: 1.0 });
    anim(`Shadow ${i + 1}`, "fade", "with", { dur: 0.6 });
    anim(`Signal card ${i + 1}`, "fly", "with", { dir: "bottom", dur: 0.6, delay: 0.3 });
    anim(`Signal title ${i + 1}`, "fly", "with", { dir: "bottom", dur: 0.6, delay: 0.3 });
    anim(`Signal text ${i + 1}`, "fly", "with", { dir: "bottom", dur: 0.6, delay: 0.3 });
  });
  s.addNotes("Consumers often rely on packaging, reviews, recommendations or marketing claims. (Click: each bottle arrives with its signal, one per click.)");
}
{
  const s = slide("SCENE", "The information gap");
  SIGNALS.forEach(([, , file], i) => {
    const x = [0.5, 2.3, 9.45, 11.25][i];
    model(s, `Bottle ${i + 1}`, `${file}.glb`, x, 3.6, 1.55, 2.85, [0, 160 + i * 25, i < 2 ? 8 : -8]);
  });
  tx(s, "Choosing shampoo shouldn't be guesswork.", { x: 1.2, y: 1.5, w: 10.9, h: 1.7, fontSize: 46, fontFace: "Cambria", color: C.background1, align: "center", valign: "middle", objectName: "!!Headline" });
  tx(s, "These signals don't say whether a product suits her hair.", { x: 3.6, y: 3.3, w: 6.1, h: 0.5, fontSize: 18, color: C.background2, align: "center", objectName: "Guess line" });
  s.addNotes("But these signals alone don't tell them whether a product suits their individual needs.");
}

// ===== Act 3: ROOTED at the shelf: the kiosk demo =======================================================
pres.addSection({ title: "ROOTED at the shelf" });
const QUESTIONS = [
  ["Your hair", "Which shape looks most like your natural hair?", [["Straight", "Falls flat from root to tip"], ["Wavy", "Loose S-shaped bends"], ["Curly", "Springy loops or ringlets"], ["Coily", "Tight zig-zags or coils"]]],
  ["Your hair", "How thick is a single strand?", [["Fine", "Hard to feel between fingers"], ["Medium", "You can feel it, but it's smooth"], ["Thick", "Feels like cotton thread"], ["Not sure", "See how to tell"]]],
  ["Your hair", "How long is your hair?", [["Short", "Above the ears or jaw"], ["Shoulder length", "Touches the shoulders"], ["Long", "Below the shoulders"], ["Very long", "Mid-back or longer"]]],
  ["Your hair", "After washing, before conditioner, your hair feels…", [["Dry and tangly", "Knots easily"], ["Rough", "Straw-like at the ends"], ["Soft", "Easy to comb"], ["Flat or limp", "Sticks to the head"]]],
  ["Your scalp", "How does your scalp usually feel?", [["Oily", "Shiny or greasy at the roots"], ["Dry or tight", "Sometimes small dry flakes"], ["Balanced", "Comfortable most days"], ["Sensitive", "Itches or stings easily"]]],
  ["Your scalp", "After washing, when do your roots start to look oily?", [["The same day", ""], ["The next day", ""], ["After 2–3 days", ""], ["Rarely", ""]]],
  ["Your priorities", "What would you most like help with?", [["Hair fall", "More strands than usual"], ["Dandruff", "White or yellow flakes"], ["Oily roots", ""], ["Dryness", ""], ["Frizz", "Puffy in humidity"], ["Damage", "Split ends, breakage"], ["Flat hair", "Wants more lift"], ["Itchy scalp", ""], ["Nothing in particular", ""]], true],
  ["Hair history", "Has your hair been treated in the last six months?", [["Coloured", "Dye or henna"], ["Bleached", "Lightened or highlights"], ["Rebonded or permed", "Chemically straightened or curled"], ["None", ""]], true],
  ["Hair history", "How often do you use heat tools?", [["Most days", ""], ["A few times a week", ""], ["Now and then", ""], ["Never", ""]]],
  ["Your routine", "How often do you wash your hair?", [["Every day", ""], ["A few times a week", ""], ["Once a week or less", ""], ["It varies", ""]]],
  ["Your routine", "What is part of your usual day?", [["I sweat a lot", "Sport, heat, outdoor work"], ["Out in the sun", "More than an hour a day"], ["Hijab or helmet", "Covered for hours"], ["None of these", ""]], true],
  ["Ingredients", "Any ingredients you prefer to avoid?", [["Sulfates", "SLS, SLES: strong foaming cleansers"], ["Silicones", "Dimethicone: coats for shine"], ["No preference", ""]], true],
  ["Ingredients", "Do you react to fragrance?", [["Yes, fragrance bothers me", "Itch, redness or rash"], ["No known reaction", ""], ["Not sure", ""]]],
  ["Ingredients", "Do you like your shampoo scented?", [["Unscented", "No added fragrance"], ["Either is fine", ""], ["I like a scent", ""]]],
  ["Budget", "What would you spend on one bottle?", [["Under RM25", ""], ["Under RM40", ""], ["Under RM60", ""], ["Flexible", ""]]],
];
// Hair strands for question 1, drawn as polylines: amplitude and turns per strand height.
function strand(s, x, y, w, h, amp, turns, name) {
  const pts = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    pts.push({ x: w / 2 + amp * w * Math.sin(t * turns * 2 * Math.PI), y: t * h });
  }
  s.addShape(S.CUSTOM_GEOMETRY, { x, y, w, h, points: pts, line: { color: X.dk2, width: 3 }, fill: { color: "FFFFFF", transparency: 100 }, objectName: name });
}
const STRANDS = [[0, 0], [0.22, 1.2], [0.34, 2.6], [0.3, 6]];
{
  // The kiosk in the aisle; the next slide zooms into its screen (Morph).
  const s = slide("SCENE", "ROOTED at the shelf");
  kick(s, "Discover ROOTED", 0.7, 1.6, C.accent2, "Kiosk kicker");
  tx(s, "The answer stands in the aisle.", { x: 0.7, y: 2.0, w: 6.6, h: 1.6, fontSize: 44, fontFace: "Cambria", color: C.background1, valign: "top", objectName: "!!Headline" });
  tx(s, "Retailers put ROOTED on a screen at the shampoo shelf. Customers answer 15 picture questions and get matches from that store's own range.", { x: 0.7, y: 3.75, w: 6.0, h: 1.3, fontSize: 18, color: C.background2, valign: "top", objectName: "Kiosk line" });
  pill(s, "Click to try it  →", 0.7, 5.35, 2.6, { fill: X.accent2, name: "Try it" });
  s.addShape(S.RECTANGLE, { x: 9.95, y: 6.25, w: 0.7, h: 0.75, fill: { color: "3C4A42" }, line: { type: "none" }, objectName: "!!Kiosk stand" });
  s.addShape(S.ROUNDED_RECTANGLE, { x: 9.0, y: 6.95, w: 2.6, h: 0.18, rectRadius: 0.09, fill: { color: "3C4A42" }, line: { type: "none" }, objectName: "!!Kiosk foot" });
  s.addShape(S.ROUNDED_RECTANGLE, { x: 8.3, y: 0.45, w: 4.0, h: 5.95, rectRadius: 0.12, fill: { color: "2A2D2A" }, line: { type: "none" }, objectName: "!!Kiosk body" });
  s.addShape(S.RECTANGLE, { x: 8.5, y: 0.65, w: 3.6, h: 5.25, fill: { color: X.lt2 }, line: { type: "none" }, objectName: "!!Kiosk screen" });
  tx(s, "ROOTED", { x: 8.65, y: 0.78, w: 1.5, h: 0.2, fontSize: 8, bold: true, charSpacing: 3, color: C.text2, objectName: "!!Kiosk logo" });
  s.addShape(S.RECTANGLE, { x: 8.65, y: 1.08, w: 3.3, h: 0.03, fill: { color: LINE }, line: { type: "none" }, objectName: "!!Progress track" });
  s.addShape(S.RECTANGLE, { x: 8.65, y: 1.08, w: 3.3 / 15, h: 0.03, fill: { color: X.dk2 }, line: { type: "none" }, objectName: "!!Progress fill" });
  tx(s, QUESTIONS[0][1], { x: 8.65, y: 1.3, w: 3.3, h: 0.7, fontSize: 13, fontFace: "Cambria", color: C.text2, valign: "top", objectName: "!!Q title" });
  QUESTIONS[0][2].forEach(([label], i) => {
    const x = 8.65 + (i % 2) * 1.7, y = 2.2 + Math.floor(i / 2) * 1.65;
    s.addShape(S.ROUNDED_RECTANGLE, { x, y, w: 1.6, h: 1.5, rectRadius: 0.08, fill: { color: i === 1 ? "E3EBDF" : "FFFFFF" }, line: { color: i === 1 ? X.dk2 : LINE, width: 1 }, objectName: `!!Tile ${i + 1}` });
    [0, 1, 2].forEach((j) => strand(s, x + 0.35 + j * 0.32, y + 0.15, 0.25, 0.85, STRANDS[i][0], STRANDS[i][1], `!!Strand ${i + 1}.${j + 1}`));
    tx(s, label, { x, y: y + 1.08, w: 1.6, h: 0.3, fontSize: 10, bold: true, color: C.text2, align: "center", objectName: `!!Tile label ${i + 1}` });
  });
  anim("Try it", "fade", "after", { dur: 0.5, delay: 0.4 });
  s.addNotes("This is where ROOTED comes in. We bring personalised discovery and ingredient intelligence directly into the shopping experience: a screen in the aisle, sold to retailers, where the customer answers right there. Click and we step into the screen.");
}
const Q1 = slideNo + 1, RESULT = Q1 + QUESTIONS.length + 1;
QUESTIONS.forEach(([section, title, options, multi], qi) => {
  const k = qi + 1;
  const s = slide("KIOSK", "ROOTED at the shelf", { key: `q${k}` });
  // The kiosk, zoomed until its screen is the slide (matches the shapes on the slide before).
  s.addShape(S.RECTANGLE, { x: 4.45, y: 9.2, w: 4.4, h: 1.5, fill: { color: "3C4A42" }, line: { type: "none" }, objectName: "!!Kiosk stand" });
  s.addShape(S.ROUNDED_RECTANGLE, { x: 2.0, y: 10.4, w: 9.3, h: 0.5, rectRadius: 0.2, fill: { color: "3C4A42" }, line: { type: "none" }, objectName: "!!Kiosk foot" });
  s.addShape(S.ROUNDED_RECTANGLE, { x: -0.75, y: -0.75, w: W + 1.5, h: H + 2.0, rectRadius: 0.1, fill: { color: "2A2D2A" }, line: { type: "none" }, objectName: "!!Kiosk body" });
  s.addShape(S.RECTANGLE, { x: 0, y: 0, w: W, h: H, fill: { color: X.lt2 }, line: { type: "none" }, objectName: "!!Kiosk screen" });
  tx(s, "ROOTED", { x: 0.6, y: 0.38, w: 2, h: 0.35, fontSize: 15, bold: true, charSpacing: 5, color: C.text2, objectName: "!!Kiosk logo" });
  tx(s, "Shampoo advisor · 402 shampoos in this store", { x: 6.7, y: 0.4, w: 6.03, h: 0.3, fontSize: 12, color: C.accent5, align: "right", objectName: "Store line" });
  s.addShape(S.RECTANGLE, { x: 0.6, y: 0.95, w: 12.13, h: 0.08, fill: { color: LINE }, line: { type: "none" }, objectName: "!!Progress track" });
  s.addShape(S.RECTANGLE, { x: 0.6, y: 0.95, w: (12.13 * k) / 15, h: 0.08, fill: { color: X.dk2 }, line: { type: "none" }, objectName: "!!Progress fill" });
  kick(s, `Question ${k} of 15 · ${section}`, 0.6, 1.3, C.accent3, "Q kicker");
  tx(s, title, { x: 0.6, y: 1.68, w: 12.1, h: 0.85, fontSize: 32, fontFace: "Cambria", color: C.text2, valign: "top", objectName: k === 1 ? "!!Q title" : `Q${k} title` });
  if (multi) tx(s, "Choose all that apply", { x: 0.6, y: 2.45, w: 6, h: 0.3, fontSize: 14, italic: true, color: C.accent5, objectName: "Multi note" });
  const n = options.length;
  const grid = n > 5;
  const cols = grid ? 3 : n, gap = 0.25, top = 2.95;
  const tw = (12.13 - (cols - 1) * gap) / cols, th = grid ? 1.0 : 3.25;
  const names = [];
  options.forEach(([label, hint], i) => {
    const x = 0.6 + (i % cols) * (tw + gap), y = top + Math.floor(i / cols) * (th + 0.17);
    const tile = k === 1 ? `!!Tile ${i + 1}` : `Tile ${i + 1}`;
    s.addShape(S.ROUNDED_RECTANGLE, { x, y, w: tw, h: th, rectRadius: 0.1, fill: { color: "FFFFFF" }, line: { color: LINE, width: 1.25 }, objectName: tile });
    names.push(tile);
    if (k === 1) {
      [0, 1, 2].forEach((j) => { const nm = `!!Strand ${i + 1}.${j + 1}`; strand(s, x + tw / 2 - 0.85 + j * 0.6, y + 0.3, 0.5, 1.75, STRANDS[i][0], STRANDS[i][1], nm); names.push(nm); });
    } else if (!grid) {
      s.addText(String.fromCharCode(65 + i), { shape: S.OVAL, x: x + tw / 2 - 0.45, y: y + 0.45, w: 0.9, h: 0.9, fontSize: 24, bold: true, fontFace: "Cambria", color: C.background1, align: "center", valign: "middle", margin: 0, fill: { color: [X.dk2, X.accent4, X.accent3, X.accent5, X.accent6][i % 5] }, line: { type: "none" }, objectName: `Badge ${i + 1}` });
      names.push(`Badge ${i + 1}`);
    }
    const lab = k === 1 ? `!!Tile label ${i + 1}` : `Tile label ${i + 1}`;
    const runs = [{ text: label, options: { fontSize: grid ? 18 : 21, bold: true, color: C.text2, breakLine: !!hint } }];
    if (hint) runs.push({ text: hint, options: { fontSize: grid ? 12 : 14, color: C.accent5 } });
    s.addText(runs, { isTextBox: true, x: x + 0.15, y: grid ? y + 0.1 : y + th - 1.1, w: tw - 0.3, h: grid ? th - 0.2 : 0.95, align: "center", valign: "middle", margin: 0, objectName: lab });
    names.push(lab);
  });
  link(names, "next");
  s.addShape(S.RECTANGLE, { x: 0.6, y: 6.62, w: 12.13, h: 0.015, fill: { color: LINE }, line: { type: "none" }, objectName: "Footer rule" });
  pill(s, "←  Back", 0.6, 6.8, 1.5, { h: 0.45, fontSize: 13, fill: "FFFFFF", line: LINE, name: "Back button" });
  link("Back button", "prev");
  tx(s, "Tap an answer.  Not sure? Tap ⓘ to see how to tell.", { x: 2.4, y: 6.8, w: 7.6, h: 0.45, fontSize: 14, color: C.accent5, align: "center", valign: "middle", objectName: "Help line" });
  pill(s, "Skip to result  →", 10.33, 6.8, 2.4, { h: 0.45, fontSize: 13, fill: X.dk2, color: C.background1, name: "Skip button" });
  link("Skip button", { slide: RESULT });
  s.addNotes(`Live demo, question ${k} of 15. Tap any answer to go on (multi-choice questions also move on after one tap in this demo). Back goes one question back; Skip to result jumps to the match.`);
});
{
  const s = slide("KIOSK", "ROOTED at the shelf", { advanceAfter: 2.4 });
  s.addShape(S.RECTANGLE, { x: 0, y: 0, w: W, h: H, fill: { color: X.lt2 }, line: { type: "none" }, objectName: "!!Kiosk screen" });
  tx(s, "ROOTED", { x: 0.6, y: 0.38, w: 2, h: 0.35, fontSize: 15, bold: true, charSpacing: 5, color: C.text2, objectName: "!!Kiosk logo" });
  s.addShape(S.RECTANGLE, { x: 0.6, y: 0.95, w: 12.13, h: 0.08, fill: { color: LINE }, line: { type: "none" }, objectName: "!!Progress track" });
  s.addShape(S.RECTANGLE, { x: 0.6, y: 0.95, w: 12.13, h: 0.08, fill: { color: X.dk2 }, line: { type: "none" }, objectName: "!!Progress fill" });
  model(s, "Match bottle", "bottle-rooted.glb", 5.9, 1.7, 1.55, 2.9, [0, -30, 0]);
  tx(s, "Matching your answers to 402 shampoos…", { x: 1.5, y: 4.85, w: 10.3, h: 0.7, fontSize: 30, fontFace: "Cambria", color: C.text2, align: "center", objectName: "Matching" });
  [0, 1, 2].forEach((i) => {
    s.addShape(S.OVAL, { x: 6.27 + i * 0.32, y: 5.8, w: 0.18, h: 0.18, fill: { color: X.accent3 }, line: { type: "none" }, objectName: `Dot ${i + 1}` });
    anim(`Dot ${i + 1}`, "fade", "after", { dur: 0.25, delay: 0.1 });
  });
  anim("!!Match bottle", "turntable", "with", { dur: 2.2 });
  s.addNotes("The advisor scores every shampoo in the store's range against the answers. (Moves on by itself.)");
}
{
  const s = slide("KIOSK", "ROOTED at the shelf", { key: "result" });
  s.addShape(S.RECTANGLE, { x: 0, y: 0, w: W, h: H, fill: { color: X.lt2 }, line: { type: "none" }, objectName: "!!Kiosk screen" });
  tx(s, "ROOTED", { x: 0.6, y: 0.38, w: 2, h: 0.35, fontSize: 15, bold: true, charSpacing: 5, color: C.text2, objectName: "!!Kiosk logo" });
  s.addShape(S.RECTANGLE, { x: 0.6, y: 0.95, w: 12.13, h: 0.08, fill: { color: LINE }, line: { type: "none" }, objectName: "!!Progress track" });
  s.addShape(S.RECTANGLE, { x: 0.6, y: 0.95, w: 12.13, h: 0.08, fill: { color: X.dk2 }, line: { type: "none" }, objectName: "!!Progress fill" });
  kick(s, "Your best match in this store", 0.6, 1.3, C.accent3, "Result kicker");
  // Top pick card: score ring that fills, the bottle in 3D, why it fits.
  s.addShape(S.ROUNDED_RECTANGLE, { x: 0.6, y: 1.8, w: 7.6, h: 4.6, rectRadius: 0.1, fill: { color: "FFFFFF" }, line: { color: LINE, width: 1 }, objectName: "Top card" });
  model(s, "Match bottle", "bottle-rooted.glb", 0.95, 2.05, 1.9, 3.6, [6, 25, 0]);
  s.addShape(S.DONUT, { x: 3.2, y: 2.15, w: 1.7, h: 1.7, fill: { color: "ECE6D9" }, line: { type: "none" }, objectName: "Ring track" });
  s.addShape(S.BLOCK_ARC, { x: 3.2, y: 2.15, w: 1.7, h: 1.7, angleRange: [270, 241], arcThicknessRatio: 0.25, fill: { color: X.dk2 }, line: { type: "none" }, objectName: "Ring fill" });
  tx(s, "92", { x: 3.2, y: 2.55, w: 1.7, h: 0.75, fontSize: 36, bold: true, color: C.text2, align: "center", valign: "middle", objectName: "Score" });
  tx(s, "match", { x: 3.2, y: 3.22, w: 1.7, h: 0.3, fontSize: 12, color: C.accent5, align: "center", objectName: "Score unit" });
  tx(s, "Gentle Scalp Shampoo", { x: 5.15, y: 2.2, w: 2.9, h: 0.9, fontSize: 22, fontFace: "Cambria", color: C.text2, valign: "top", objectName: "Pick name" });
  tx(s, "RM45 · 400 ml · aisle 3", { x: 5.15, y: 3.15, w: 2.9, h: 0.35, fontSize: 14, color: C.accent5, objectName: "Pick meta" });
  const why = ["No added fragrance: kinder to a sensitive scalp", "Mild cleansers, fine for frequent washing", "Inside her RM40–60 budget"];
  why.forEach((w, i) => {
    const y = 4.15 + i * 0.6;
    s.addText("✓", { shape: S.OVAL, x: 3.25, y, w: 0.38, h: 0.38, fontSize: 13, bold: true, color: C.background1, align: "center", valign: "middle", margin: 0, fill: { color: X.accent4 }, line: { type: "none" }, objectName: `Why tick ${i + 1}` });
    tx(s, w, { x: 3.8, y: y - 0.04, w: 4.2, h: 0.46, fontSize: 16, color: C.text1, valign: "middle", objectName: `Why ${i + 1}` });
  });
  anim("Ring fill", "wheel", "after", { dur: 1.4, delay: 0.3 });
  anim("Score", "zoom", "with", { dur: 0.6, delay: 0.9 });
  why.forEach((_, i) => { anim(`Why tick ${i + 1}`, "zoom", "after", { dur: 0.3 }); anim(`Why ${i + 1}`, "fade", "with", { dur: 0.4 }); });
  // Runner-up cards slide in on click.
  tx(s, "Also good for you", { x: 8.6, y: 1.8, w: 4.1, h: 0.4, fontSize: 18, bold: true, color: C.text2, objectName: "Also title" });
  [["88", "Scalp-Care Formula", "RM55 · fragrance-free"], ["81", "Daily Mild Wash", "RM29 · under budget"]].forEach(([sc, nm, meta], i) => {
    const y = 2.35 + i * 1.65;
    s.addShape(S.ROUNDED_RECTANGLE, { x: 8.6, y, w: 4.13, h: 1.45, rectRadius: 0.1, fill: { color: "FFFFFF" }, line: { color: LINE, width: 1 }, objectName: `Runner ${i + 1}` });
    s.addText(sc, { shape: S.OVAL, x: 8.85, y: y + 0.3, w: 0.85, h: 0.85, fontSize: 20, bold: true, color: C.text2, align: "center", valign: "middle", margin: 0, fill: { color: "E3EBDF" }, line: { type: "none" }, objectName: `Runner score ${i + 1}` });
    tx(s, nm, { x: 9.9, y: y + 0.3, w: 2.7, h: 0.45, fontSize: 18, fontFace: "Cambria", color: C.text2, objectName: `Runner name ${i + 1}` });
    tx(s, meta, { x: 9.9, y: y + 0.78, w: 2.7, h: 0.35, fontSize: 13, color: C.accent5, objectName: `Runner meta ${i + 1}` });
    ["Runner", "Runner score", "Runner name", "Runner meta"].forEach((p, j) => anim(`${p} ${i + 1}`, "fly", j ? "with" : "click", { dir: "right", dur: 0.6 }));
  });
  pill(s, "↺  Try again", 8.6, 5.85, 1.95, { h: 0.5, fontSize: 14, fill: "FFFFFF", line: LINE, name: "Restart button" });
  link("Restart button", { slide: Q1 });
  tx(s, "Illustrative result for the demo, not a real product.", { x: 0.6, y: 6.6, w: 7.6, h: 0.35, fontSize: 12, color: C.accent5, objectName: "Result note" });
  s.addNotes("Ranked matches from the retailer's own range, each with the reasons it fits. The ring fills to the match score. Click for the runners-up. Try again restarts the demo at question 1; a normal click continues the pitch.");
}
{
  // B2B summary.
  const s = slide("IVORY", "ROOTED at the shelf", { transition: "fade" });
  kick(s, "For retailers · in-store advisor", 0.6, 0.45, C.accent3, "B2B kicker");
  tx(s, "Customers answer 15 questions at the shelf", { x: 0.6, y: 0.8, w: 12, h: 0.9, fontSize: 36, fontFace: "Cambria", color: C.text2, objectName: "B2B title" });
  const groups = [
    ["Your hair", "Shape, thickness, length, feel after washing"],
    ["Your scalp", "Oily, dry or sensitive; how fast roots get oily"],
    ["Your priorities", "Hair fall, dandruff, frizz, damage and more"],
    ["Hair history", "Colour or chemical treatments, heat tools"],
    ["Routine & lifestyle", "Wash frequency, hijab or helmet, sweat, sun"],
    ["Ingredients & budget", "What to avoid, fragrance, spend per bottle"],
  ];
  groups.forEach(([h, d], i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 0.6 + col * 4.1, y = 2.0 + row * 2.0;
    s.addShape(S.ROUNDED_RECTANGLE, { x, y, w: 3.85, h: 1.75, rectRadius: 0.1, fill: { color: "FFFFFF" }, line: { type: "none" }, objectName: `Group ${i + 1}` });
    s.addText(String(i + 1), { shape: S.OVAL, x: x + 0.25, y: y + 0.25, w: 0.5, h: 0.5, fontSize: 16, bold: true, color: C.background1, align: "center", valign: "middle", margin: 0, fill: { color: X.dk2 }, line: { type: "none" }, objectName: `Group ${i + 1} number` });
    tx(s, h, { x: x + 0.95, y: y + 0.27, w: 2.7, h: 0.45, fontSize: 19, bold: true, color: C.text2, objectName: `Group ${i + 1} title` });
    tx(s, d, { x: x + 0.25, y: y + 0.9, w: 3.35, h: 0.7, fontSize: 15, color: C.text1, valign: "top", objectName: `Group ${i + 1} text` });
    ["Group", "Group", "Group", "Group"].forEach((_, j) => anim([`Group ${i + 1}`, `Group ${i + 1} number`, `Group ${i + 1} title`, `Group ${i + 1} text`][j], "fly", j ? "with" : (i ? "after" : "click"), { dir: "bottom", dur: 0.45 }));
  });
  s.addShape(S.ROUNDED_RECTANGLE, { x: 0.6, y: 6.05, w: 12.13, h: 0.7, rectRadius: 0.1, fill: { color: X.dk2 }, line: { type: "none" }, objectName: "Picture note" });
  tx(s, "Every question has a picture and a “Not sure? How to tell” guide. Matches come from the retailer's own range: 402 Watsons shampoos in this demo.", { x: 0.9, y: 6.1, w: 11.6, h: 0.6, fontSize: 15, color: C.background1, valign: "middle", objectName: "Picture note text" });
  s.addNotes("For retailers, ROOTED runs on a screen in the aisle. Customers answer 15 short questions with pictures, and get ranked matches from that retailer's own range. For this demo the range is 402 shampoos listed on Watsons Malaysia. (Click once: the six groups come in.)");
}
{
  // B2C scan check, with the phone drawn.
  const s = slide("IVORY", "ROOTED at the shelf");
  kick(s, "For shoppers · scan check", 0.6, 0.45, C.accent3, "B2C kicker");
  tx(s, "Does the shampoo you use suit your hair?", { x: 0.6, y: 0.8, w: 12, h: 0.9, fontSize: 36, fontFace: "Cambria", color: C.text2, objectName: "B2C title" });
  s.addShape(S.ROUNDED_RECTANGLE, { x: 0.8, y: 1.95, w: 2.75, h: 5.1, rectRadius: 0.3, fill: { color: "22231F" }, line: { type: "none" }, objectName: "Phone body" });
  s.addShape(S.ROUNDED_RECTANGLE, { x: 0.93, y: 2.1, w: 2.49, h: 4.8, rectRadius: 0.22, fill: { color: "FFFFFF" }, line: { type: "none" }, objectName: "Phone screen" });
  tx(s, "YOUR SHAMPOO", { x: 1.1, y: 2.35, w: 2.1, h: 0.25, fontSize: 9, bold: true, charSpacing: 2, color: C.accent5, align: "center", objectName: "Phone kicker" });
  s.addShape(S.DONUT, { x: 1.45, y: 2.8, w: 1.45, h: 1.45, fill: { color: "ECE6D9" }, line: { type: "none" }, objectName: "Phone ring track" });
  s.addShape(S.BLOCK_ARC, { x: 1.45, y: 2.8, w: 1.45, h: 1.45, angleRange: [270, 119], arcThicknessRatio: 0.25, fill: { color: X.accent2 }, line: { type: "none" }, objectName: "Phone ring fill" });
  tx(s, "58", { x: 1.45, y: 3.2, w: 1.45, h: 0.65, fontSize: 28, bold: true, color: C.text2, align: "center", valign: "middle", objectName: "Phone score" });
  tx(s, "Partial match", { x: 1.1, y: 4.4, w: 2.1, h: 0.35, fontSize: 15, bold: true, color: C.text2, align: "center", objectName: "Phone verdict" });
  tx(s, "Fits: oily roots\nMisses: sensitive scalp (fragrance listed)", { x: 1.1, y: 4.8, w: 2.1, h: 0.9, fontSize: 11, color: C.text1, align: "center", valign: "top", objectName: "Phone detail" });
  pill(s, "See better matches", 1.2, 5.95, 1.95, { h: 0.42, fontSize: 11, fill: X.dk2, color: C.background1, name: "Phone button" });
  const steps = [
    ["Scan your bottle", "A photo of the ingredient side is enough; ROOTED reads the list."],
    ["Answer the same 15 questions", "The label is read in the background while she answers."],
    ["Get a match score", "0–100, with what fits and what doesn't for her hair."],
    ["See better matches", "If it's a weak fit: the best options from 672 shampoos at Watsons and Guardian."],
  ];
  steps.forEach(([h, d], i) => {
    const y = 2.0 + i * 1.18;
    s.addText(String(i + 1), { shape: S.OVAL, x: 4.3, y, w: 0.55, h: 0.55, fontSize: 17, bold: true, color: C.background1, align: "center", valign: "middle", margin: 0, fill: { color: X.dk2 }, line: { type: "none" }, objectName: `Step ${i + 1} number` });
    tx(s, h, { x: 5.1, y: y - 0.02, w: 7.4, h: 0.42, fontSize: 20, bold: true, color: C.text2, objectName: `Step ${i + 1} title` });
    tx(s, d, { x: 5.1, y: y + 0.42, w: 7.4, h: 0.55, fontSize: 16, color: C.text1, valign: "top", objectName: `Step ${i + 1} text` });
    [`Step ${i + 1} number`, `Step ${i + 1} title`, `Step ${i + 1} text`].forEach((nm, j) => anim(nm, j ? "fade" : "zoom", j ? "with" : "click", { dur: 0.4 }));
    if (i === 2) anim("Phone ring fill", "wheel", "with", { dur: 1.2 });
  });
  tx(s, "Illustrative example. The score reflects how product claims and ingredients fit the answers, not how well a product works.", { x: 4.3, y: 6.75, w: 8.4, h: 0.4, fontSize: 11, color: C.accent5, objectName: "B2C note" });
  s.addNotes("For shoppers, the app works the other way round. Scan the shampoo you already use, answer the same 15 questions, and get a score for how well it fits your hair. If it doesn't fit, ROOTED suggests better matches from 672 shampoos across Watsons and Guardian. (Four clicks, one per step; the ring fills on step 3.)");
}
{
  const s = slide("SCENE", "ROOTED at the shelf", { transition: "fade" });
  model(s, "Label bottle", "bottle-rooted.glb", 0.9, 0.9, 3.0, 5.7, [4, 155, 0]);
  kick(s, "Decoding the ingredients", 4.6, 0.75, C.accent2, "Ingredients kicker");
  tx(s, "What each ingredient does, and how strong the evidence is.", { x: 4.6, y: 1.1, w: 8.2, h: 1.0, fontSize: 28, fontFace: "Cambria", color: C.background1, valign: "top", objectName: "Ingredients title" });
  const rows = [
    ["Sodium Laureth Sulfate", "Cleanser: lifts oil and dirt", 0.9, "Well established"],
    ["Caffeine", "Marketed for hair fall", 0.35, "Limited evidence"],
    ["Biotin", "Marketed for strength", 0.2, "Limited evidence"],
    ["Parfum (fragrance)", "Scent: worth noting for a sensitive scalp", 0.9, "Known irritant for some"],
  ];
  rows.forEach(([nm, what, ev, tag], i) => {
    const y = 2.45 + i * 1.0;
    s.addShape(S.ROUNDED_RECTANGLE, { x: 4.6, y, w: 8.1, h: 0.85, rectRadius: 0.08, fill: { color: "263A2F" }, line: { type: "none" }, objectName: `Row ${i + 1}` });
    tx(s, nm, { x: 4.85, y: y + 0.08, w: 3.4, h: 0.38, fontSize: 17, bold: true, color: C.background1, objectName: `Row ${i + 1} name` });
    tx(s, what, { x: 4.85, y: y + 0.45, w: 3.9, h: 0.32, fontSize: 13, color: C.background2, objectName: `Row ${i + 1} what` });
    s.addShape(S.ROUNDED_RECTANGLE, { x: 8.9, y: y + 0.2, w: 2.0, h: 0.16, rectRadius: 0.08, fill: { color: "3E5246" }, line: { type: "none" }, objectName: `Row ${i + 1} track` });
    s.addShape(S.ROUNDED_RECTANGLE, { x: 8.9, y: y + 0.2, w: 2.0 * ev, h: 0.16, rectRadius: 0.08, fill: { color: i === 3 ? X.accent3 : X.accent2 }, line: { type: "none" }, objectName: `Row ${i + 1} bar` });
    tx(s, tag, { x: 8.9, y: y + 0.45, w: 3.6, h: 0.3, fontSize: 12, color: C.background2, objectName: `Row ${i + 1} tag` });
    [`Row ${i + 1}`, `Row ${i + 1} name`, `Row ${i + 1} what`, `Row ${i + 1} track`, `Row ${i + 1} tag`].forEach((nm, j) => anim(nm, "fly", j ? "with" : "click", { dir: "right", dur: 0.5 }));
    anim(`Row ${i + 1} bar`, "wipe", "after", { dir: "left", dur: 0.6 });
  });
  tx(s, "Simplified demo content, not medical advice.", { x: 4.6, y: 6.55, w: 6, h: 0.35, fontSize: 12, color: C.background2, objectName: "Ingredients note" });
  anim("!!Label bottle", "swing", "after", { dur: 3, repeat: 99 });
  s.addNotes("ROOTED makes ingredient information easier to understand. We explain ingredient functions and communicate the available evidence without confusing marketing claims with scientific conclusions. (Click for each ingredient; its evidence bar fills.)");
}
{
  const s = slide("IVORY", "ROOTED at the shelf", { transition: "fade" });
  kick(s, "Her shortlist", 0.6, 0.45, C.accent3, "Picks kicker");
  tx(s, "Not more choices. Better-informed choices.", { x: 0.6, y: 0.8, w: 12, h: 0.9, fontSize: 36, fontFace: "Cambria", color: C.text2, objectName: "Picks title" });
  const picks = [["RM42", "Gentle", "Mild cleansing, no added fragrance: easier on a sensitive scalp.", "bottle-rooted.glb"], ["RM55", "Scalp-focused", "Scalp-care formula, inside her RM40–60 budget.", "bottle-recommended.glb"], ["RM29", "Budget-friendly", "Gentle basics for less, if she wants to spend under budget.", "bottle-reviews.glb"]];
  picks.forEach(([p, t, d, file], i) => {
    const x = 0.6 + i * 4.15;
    s.addShape(S.ROUNDED_RECTANGLE, { x, y: 1.95, w: 3.9, h: 4.85, rectRadius: 0.12, fill: { color: "FFFFFF" }, line: { type: "none" }, objectName: `Pick ${i + 1}` });
    model(s, `Pick bottle ${i + 1}`, file, x + 1.15, 2.1, 1.6, 2.75, [4, -20 + i * 20, 0]);
    tx(s, p, { x: x + 0.3, y: 5.0, w: 1.6, h: 0.4, fontSize: 18, bold: true, color: C.accent3, objectName: `Pick ${i + 1} price` });
    tx(s, t, { x: x + 0.3, y: 5.4, w: 3.3, h: 0.5, fontSize: 22, fontFace: "Cambria", color: C.text2, objectName: `Pick ${i + 1} title` });
    tx(s, d, { x: x + 0.3, y: 5.9, w: 3.3, h: 0.8, fontSize: 14, color: C.text1, valign: "top", objectName: `Pick ${i + 1} text` });
    anim(`Pick ${i + 1}`, "fly", "click", { dir: "bottom", dur: 0.55 });
    anim(`!!Pick bottle ${i + 1}`, "arrive", "with", { dur: 0.9, delay: 0.15 });
    [`Pick ${i + 1} price`, `Pick ${i + 1} title`, `Pick ${i + 1} text`].forEach((nm) => anim(nm, "fly", "with", { dir: "bottom", dur: 0.55 }));
  });
  tx(s, "Illustrative picks, not real products.", { x: 0.6, y: 6.9, w: 6, h: 0.3, fontSize: 11, color: C.accent5, objectName: "Picks note" });
  s.addNotes("Instead of facing an overwhelming shelf, Aisha gets a more focused shortlist based on her profile, budget and ingredient information. (Click for each pick.)");
}

// ===== Act 4: beyond the bottle =========================================================================
pres.addSection({ title: "Beyond the bottle" });
{
  const s = slide("IVORY", "Beyond the bottle", { transition: "fade" });
  kick(s, "ROOTED for retailers · concept view", 0.6, 0.45, C.accent3, "Dash kicker");
  tx(s, "Know what your customers are looking for", { x: 0.6, y: 0.8, w: 12, h: 0.9, fontSize: 36, fontFace: "Cambria", color: C.text2, objectName: "Dash title" });
  // Bars drawn as shapes so each one grows on its own.
  tx(s, "Top consumer concerns (% of submissions)", { x: 0.6, y: 1.95, w: 6.2, h: 0.4, fontSize: 15, bold: true, color: C.text2, objectName: "Chart title" });
  [["Hair fall", 33], ["Curly hair", 20], ["Dryness", 13], ["Other", 34]].forEach(([lab, v], i) => {
    const y = 2.55 + i * 0.75;
    tx(s, lab, { x: 0.6, y, w: 1.5, h: 0.5, fontSize: 15, color: C.text1, valign: "middle", objectName: `Bar ${i + 1} label` });
    s.addShape(S.RECTANGLE, { x: 2.15, y: y + 0.08, w: (4.0 * v) / 34, h: 0.34, fill: { color: i === 3 ? X.accent6 : X.dk2 }, line: { type: "none" }, objectName: `Bar ${i + 1}` });
    tx(s, `${v}%`, { x: 2.25 + (4.0 * v) / 34, y, w: 0.8, h: 0.5, fontSize: 15, bold: true, color: C.text2, valign: "middle", objectName: `Bar ${i + 1} value` });
    anim(`Bar ${i + 1}`, "wipe", i ? "after" : "after", { dir: "left", dur: 0.6, delay: i ? 0 : 0.3 });
    anim(`Bar ${i + 1} value`, "fade", "after", { dur: 0.25 });
  });
  s.addShape(S.ROUNDED_RECTANGLE, { x: 0.6, y: 5.65, w: 6.2, h: 1.05, rectRadius: 0.1, fill: { color: "FFFFFF" }, line: { type: "none" }, objectName: "Insight" });
  tx(s, "4 in 5", { x: 0.85, y: 5.75, w: 1.8, h: 0.85, fontSize: 34, fontFace: "Cambria", color: C.text2, valign: "middle", objectName: "Insight figure" });
  tx(s, "hair-fall respondents picked RM40–60 or ‘I don't mind’.", { x: 2.6, y: 5.75, w: 4.0, h: 0.85, fontSize: 15, color: C.text1, valign: "middle", objectName: "Insight text" });
  tx(s, "What retailers gain", { x: 7.6, y: 1.95, w: 5, h: 0.45, fontSize: 20, bold: true, color: C.text2, objectName: "Gain title" });
  ["Understand consumer concerns", "Understand shopping preferences", "Improve product discovery", "Access aggregate consumer insights"].forEach((g, i) => {
    const y = 2.6 + i * 0.85;
    s.addShape(S.OVAL, { x: 7.6, y: y + 0.08, w: 0.3, h: 0.3, fill: { color: X.accent2 }, line: { type: "none" }, objectName: `Gain ${i + 1} dot` });
    tx(s, g, { x: 8.1, y, w: 4.6, h: 0.45, fontSize: 18, color: C.text1, valign: "middle", objectName: `Gain ${i + 1}` });
    anim(`Gain ${i + 1} dot`, "zoom", "click", { dur: 0.3 });
    anim(`Gain ${i + 1}`, "fly", "with", { dir: "right", dur: 0.5 });
  });
  tx(s, "Early-access prototype, n = 15 submissions. Early signal, not proof.", { x: 7.6, y: 6.3, w: 5.2, h: 0.4, fontSize: 12, color: C.accent5, objectName: "Dash note" });
  s.addNotes("But the value doesn't stop with consumers. Retailers can gain a better understanding of what their customers are looking for. Our early-access prototype has received 15 submissions so far. These are early signals, not proof of market demand. (Bars grow by themselves; click for each gain.)");
}
{
  const s = slide("IVORY", "Beyond the bottle", { transition: "fade" });
  kick(s, "One engine", 0.6, 0.45, C.accent3, "Engine kicker");
  tx(s, "Three revenue streams", { x: 0.6, y: 0.8, w: 12, h: 0.9, fontSize: 36, fontFace: "Cambria", color: C.text2, objectName: "Engine title" });
  s.addShape(S.OVAL, { x: 1.0, y: 2.35, w: 3.6, h: 3.6, fill: { color: X.dk2 }, line: { type: "none" }, objectName: "Engine core" });
  s.addShape(S.OVAL, { x: 0.75, y: 2.1, w: 4.1, h: 4.1, fill: { color: "FFFFFF", transparency: 100 }, line: { color: X.accent4, width: 2, dashType: "dash" }, objectName: "Engine orbit" });
  tx(s, "ROOTED\nintelligence", { x: 1.0, y: 3.45, w: 3.6, h: 1.4, fontSize: 24, fontFace: "Cambria", color: C.background1, align: "center", valign: "middle", objectName: "Engine label" });
  anim("Engine orbit", "spin", "after", { dur: 12, repeat: 99 });
  const streams = [
    ["01", "B2B licensing", "SaaS / API licensing · co-branded retail experiences · aggregated consumer insights", "Proposed"],
    ["02", "B2C", "Free discovery experience · premium subscription · affiliate revenue", "Proposed"],
    ["03", "Future ROOTED products", "ROOTED-branded haircare, informed by validated consumer needs and further research", "Future ambition"],
  ];
  streams.forEach(([k, t, d, tag], i) => {
    const y = 1.95 + i * 1.55;
    const y2 = y + 0.65;
    s.addShape(S.LINE, { x: 4.6, y: Math.min(4.15, y2), w: 1.0, h: Math.max(0.01, Math.abs(y2 - 4.15)), line: { color: X.accent4, width: 2 }, flipV: y2 < 4.15, objectName: `Link ${k}` });
    s.addShape(S.ROUNDED_RECTANGLE, { x: 5.6, y, w: 7.1, h: 1.35, rectRadius: 0.1, fill: { color: "FFFFFF" }, line: { type: "none" }, objectName: `Stream ${k}` });
    tx(s, `STREAM ${k}`, { x: 5.85, y: y + 0.15, w: 2, h: 0.3, fontSize: 10, bold: true, charSpacing: 2, color: C.accent5, objectName: `Stream ${k} kicker` });
    tx(s, tag, { x: 10.3, y: y + 0.15, w: 2.2, h: 0.3, fontSize: 10, bold: true, color: C.accent3, align: "right", objectName: `Stream ${k} tag` });
    tx(s, t, { x: 5.85, y: y + 0.42, w: 6.6, h: 0.4, fontSize: 19, bold: true, color: C.text2, objectName: `Stream ${k} title` });
    tx(s, d, { x: 5.85, y: y + 0.82, w: 6.6, h: 0.45, fontSize: 14, color: C.text1, valign: "top", objectName: `Stream ${k} text` });
    anim(`Link ${k}`, "wipe", "click", { dir: "left", dur: 0.4 });
    [`Stream ${k}`, `Stream ${k} kicker`, `Stream ${k} tag`, `Stream ${k} title`, `Stream ${k} text`].forEach((nm) => anim(nm, "fly", "with", { dir: "right", dur: 0.55, delay: 0.25 }));
  });
  tx(s, "Proposed business model. Not yet commercially validated.", { x: 5.6, y: 6.65, w: 7, h: 0.35, fontSize: 11, color: C.accent5, objectName: "Engine note" });
  s.addNotes("This creates one connected business. B2B licensing for retailers, B2C discovery and premium services, and eventually our own ROOTED product line informed by validated consumer needs. (Click for each stream.)");
}

// ===== Act 5: the ask ===================================================================================
pres.addSection({ title: "The ask" });
{
  const s = slide("IVORY", "The ask", { transition: "fade" });
  kick(s, "Funding request", 0.6, 0.45, C.accent3, "Ask kicker");
  tx(s, "RM150,000", { x: 0.6, y: 0.8, w: 8, h: 1.0, fontSize: 54, fontFace: "Cambria", color: C.text2, objectName: "Ask title" });
  s.addChart(pres.charts.DOUGHNUT, [{ name: "Allocation", labels: ["Technology", "Science", "Validation", "Commercialisation"], values: [40, 30, 17, 13] }], {
    x: 0.5, y: 2.0, w: 5.0, h: 4.6, holeSize: 58, chartColors: [X.accent1, X.accent4, X.accent2, X.accent3],
    showPercent: true, showValue: false, showLabel: false, dataLabelColor: X.dk1, dataLabelFontSize: 12, dataLabelFontFace: "+mn-lt",
    showLegend: true, legendPos: "b", legendFontSize: 13, legendFontFace: "+mn-lt", legendColor: X.dk1,
    showTitle: true, title: "Funding allocation", titleFontSize: 14, titleColor: X.dk2, titleFontFace: "+mn-lt", objectName: "Allocation chart",
  });
  anim("Allocation chart", "wheel", "after", { dur: 1.2, delay: 0.3 });
  tx(s, "Proposed milestones", { x: 6.2, y: 2.0, w: 6, h: 0.45, fontSize: 20, bold: true, color: C.text2, objectName: "Miles title" });
  s.addShape(S.RECTANGLE, { x: 6.55, y: 2.75, w: 0.04, h: 3.55, fill: { color: X.accent6 }, line: { type: "none" }, objectName: "Timeline" });
  const miles = [["M1–3", "Functional MVP", "1 retail partner"], ["M4–6", "Retail pilot live", "50–100 users · 20–50 SKUs"], ["M7–12", "Product–market fit", "200–300 users · 1 validated formulation"], ["M12–18", "Commercial ready", "2 retail partners · first product line"]];
  miles.forEach(([m, t, d], i) => {
    const y = 2.6 + i * 0.95;
    s.addShape(S.OVAL, { x: 6.42, y: y + 0.27, w: 0.3, h: 0.3, fill: { color: X.accent3 }, line: { type: "none" }, objectName: `Mile ${i + 1} dot` });
    s.addShape(S.ROUNDED_RECTANGLE, { x: 6.95, y, w: 5.75, h: 0.82, rectRadius: 0.08, fill: { color: "FFFFFF" }, line: { type: "none" }, objectName: `Mile ${i + 1}` });
    tx(s, m, { x: 7.15, y, w: 1.1, h: 0.82, fontSize: 16, bold: true, color: C.accent3, valign: "middle", objectName: `Mile ${i + 1} when` });
    tx(s, t, { x: 8.3, y, w: 2.2, h: 0.82, fontSize: 16, bold: true, color: C.text2, valign: "middle", objectName: `Mile ${i + 1} what` });
    tx(s, d, { x: 10.5, y, w: 2.1, h: 0.82, fontSize: 13, color: C.text1, valign: "middle", objectName: `Mile ${i + 1} detail` });
    anim(`Mile ${i + 1} dot`, "zoom", "click", { dur: 0.3 });
    [`Mile ${i + 1}`, `Mile ${i + 1} when`, `Mile ${i + 1} what`, `Mile ${i + 1} detail`].forEach((nm) => anim(nm, "fly", "with", { dir: "right", dur: 0.5 }));
  });
  tx(s, "Proposed milestones and targets, not achieved results.", { x: 6.2, y: 6.5, w: 6.5, h: 0.35, fontSize: 11, color: C.accent5, objectName: "Ask note" });
  s.addNotes("We are seeking RM150,000 to build the technology, strengthen the science, validate the experience and move towards commercialisation. (Click for each milestone.)");
}
{
  const s = slide("SCENE", "The ask", { transition: "fade" });
  model(s, "Close shelf", "shelf.glb", 4.55, 0.35, 4.25, 4.4, [6, 0, 0]);
  tx(s, "One shelf. Different needs.", { x: 0.7, y: 4.85, w: 11.9, h: 1.0, fontSize: 52, fontFace: "Cambria", color: C.background1, align: "center", valign: "middle", objectName: "Close title" });
  tx(s, "From ingredient confusion to informed choices.", { x: 0.7, y: 5.85, w: 11.9, h: 0.5, fontSize: 20, color: C.background2, align: "center", objectName: "Close line" });
  tx(s, "ROOTED  ·  Founders: Adief · Ming Ming", { x: 0.7, y: 6.5, w: 11.9, h: 0.4, fontSize: 14, bold: true, charSpacing: 2, color: C.background1, align: "center", objectName: "Founders" });
  anim("!!Close shelf", "turntable", "after", { dur: 10, repeat: 99 });
  s.addNotes("Our vision is to build the intelligence layer connecting consumers, products and retailers. One shelf. Different needs. Thank you.");
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  fs.writeFileSync(PLAN, JSON.stringify({ slides: plan }, null, 1));
  console.log("wrote", OUT, "and", PLAN, `(${plan.length} slides, kiosk Q1 = slide ${Q1}, result = slide ${RESULT})`);
})();
