// Builds ROOTED-pitch.pptx: native, editable slides over frames and clips captured from /pitch.
// Run: node build-deck.js   (after capture.mjs has filled ./assets)
const path = require("path");
const pptxgen = require("pptxgenjs");
const { applyTheme } = require("./apply_theme.js");

const A = (f) => path.join(__dirname, "assets", f);
const B64 = (f) => "data:image/jpeg;base64," + require("fs").readFileSync(A(f)).toString("base64");
const OUT = path.join(__dirname, "ROOTED-pitch.pptx");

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
const HEX = THEME.colors;

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in
pres.title = "ROOTED — Beyond the bottle";
pres.author = "ROOTED";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
const W = 13.333, H = 7.5;

// Layouts: a full-bleed photo frame (dark), and an ivory content frame with a title placeholder.
pres.defineSlideMaster({
  title: "PHOTO", background: { color: HEX.dk1 },
  objects: [{ text: { text: "ROOTED", options: { x: 11.4, y: 6.95, w: 1.5, h: 0.35, fontSize: 11, bold: true, charSpacing: 4, color: C.background1, align: "right", margin: 0 } } }],
});
pres.defineSlideMaster({
  title: "IVORY", background: { color: HEX.lt2 },
  objects: [{ text: { text: "ROOTED", options: { x: 11.4, y: 6.95, w: 1.5, h: 0.35, fontSize: 11, bold: true, charSpacing: 4, color: C.text2, align: "right", margin: 0 } } }],
  placeholders: undefined,
});
pres.defineSlideMaster({
  title: "IVORY_TITLE", background: { color: HEX.lt2 },
  objects: [
    { text: { text: "ROOTED", options: { x: 11.4, y: 6.95, w: 1.5, h: 0.35, fontSize: 11, bold: true, charSpacing: 4, color: C.text2, align: "right", margin: 0 } } },
    { placeholder: { options: { name: "kicker", type: "body", x: 0.6, y: 0.45, w: 8, h: 0.35, fontSize: 12, bold: true, charSpacing: 3, color: C.accent3, margin: 0 }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.8, w: 12, h: 0.9, fontSize: 38, fontFace: "Cambria", color: C.text2, margin: 0, valign: "top", align: "left" }, text: "" } },
  ],
});

const tx = (slide, text, o) => slide.addText(text, { isTextBox: true, margin: 0, ...o });
const photo = (slide, file, o = {}) => slide.addImage({ path: A(file), x: 0, y: 0, w: W, h: H, objectName: o.name || "Scene", ...o });
// A translucent panel for text on top of a photo.
const scrim = (slide, x, y, w, h, t = 35, color = HEX.dk1) =>
  slide.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color, transparency: t }, line: { type: "none" }, objectName: "Scrim" });
const kicker = (slide, text, x, y, color = C.accent2) => tx(slide, text.toUpperCase(), { x, y, w: 8, h: 0.35, fontSize: 12, bold: true, charSpacing: 3, color });

// ===== Act 1: the ordinary decision ====================================================
pres.addSection({ title: "The ordinary decision" });
{
  const s = pres.addSlide({ masterName: "PHOTO", sectionTitle: "The ordinary decision" });
  photo(s, "cover.jpg");
  scrim(s, 0, 0, 6.4, H, 22);
  tx(s, "ROOTED", { x: 0.7, y: 1.6, w: 5, h: 0.5, fontSize: 20, bold: true, charSpacing: 8, color: C.background1 });
  tx(s, "Beyond the bottle.", { x: 0.7, y: 2.25, w: 5.6, h: 1.9, fontSize: 54, fontFace: "Cambria", color: C.background1, valign: "top" });
  tx(s, "Personalised haircare discovery and ingredient intelligence, right at the shelf.", { x: 0.7, y: 4.3, w: 5, h: 1, fontSize: 18, color: C.background2 });
  s.addNotes("Imagine walking into a pharmacy because you need a shampoo. Seems simple enough, right?");
}
{
  const s = pres.addSlide({ masterName: "PHOTO", sectionTitle: "The ordinary decision" });
  s.addMedia({ type: "video", path: A("arrive.mp4"), cover: B64("arrive-poster.jpg"), x: 0, y: 0, w: W, h: H, objectName: "Arrival clip" });
  scrim(s, 0, 0, W, 1.35, 40);
  tx(s, "Let's go buy a shampoo.", { x: 0.7, y: 0.35, w: 10, h: 0.75, fontSize: 36, fontFace: "Cambria", color: C.background1 });
  // Persona card, as on the web pitch.
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 9.55, y: 4.15, w: 3.2, h: 2.55, rectRadius: 0.12, fill: { color: HEX.lt2, transparency: 6 }, line: { type: "none" }, objectName: "Persona card" });
  tx(s, "PERSONA FOR ILLUSTRATION", { x: 9.8, y: 4.35, w: 2.8, h: 0.3, fontSize: 10, bold: true, charSpacing: 2, color: C.accent5 });
  tx(s, "Aisha, 28", { x: 9.8, y: 4.65, w: 2.8, h: 0.5, fontSize: 24, fontFace: "Cambria", color: C.text2 });
  tx(s, [
    { text: "Works in Kuala Lumpur", options: { bullet: true, breakLine: true } },
    { text: "Experiencing hair fall", options: { bullet: true, breakLine: true } },
    { text: "Sensitive scalp", options: { bullet: true, breakLine: true } },
    { text: "Budget RM40–60", options: { bullet: true } },
  ], { x: 9.8, y: 5.2, w: 2.8, h: 1.35, fontSize: 14, color: C.text1, paraSpaceAfter: 2, valign: "top" });
  s.addNotes("Meet Aisha. She's looking for a shampoo that suits her hair concerns, sensitive scalp and budget. (The clip plays on its own when the slide opens.)");
}
{
  const s = pres.addSlide({ masterName: "PHOTO", sectionTitle: "The ordinary decision" });
  photo(s, "shelf.jpg");
  scrim(s, 0, 5.35, W, 2.15, 18);
  tx(s, "Which one is actually for me?", { x: 0.7, y: 5.6, w: 11, h: 0.85, fontSize: 40, italic: true, fontFace: "Cambria", color: C.background1 });
  tx(s, "Every bottle promises something: anti-hair fall, clinically proven, biotin, keratin.", { x: 0.7, y: 6.45, w: 10, h: 0.45, fontSize: 16, color: C.background2 });
  s.addNotes("Once she reaches the aisle, she faces dozens of choices. Every bottle promises something. Anti-hair fall, clinically proven, biotin, keratin. But how does she know which one is actually right for her?");
}

// ===== Act 2: the information gap ======================================================
pres.addSection({ title: "The information gap" });
{
  const s = pres.addSlide({ masterName: "PHOTO", sectionTitle: "The information gap" });
  photo(s, "problem.jpg");
  scrim(s, 0, 0, W, H, 30);
  kicker(s, "The problem behind the shelf", 0.7, 0.7);
  const stat = (x, fig, cap) => {
    tx(s, fig, { x, y: 2.0, w: 5.6, h: 1.4, fontSize: 80, fontFace: "Cambria", color: C.background1 });
    tx(s, cap, { x, y: 3.5, w: 5.2, h: 1.0, fontSize: 18, color: C.background2, valign: "top" });
  };
  stat(0.7, "8 in 10", "Malaysian women experience hair loss.");
  stat(6.9, "55.6%", "Of repeatedly marketed hair-loss ingredients had no clinical trials identified.");
  tx(s, "Figures as presented in the ROOTED CIP Spark deck, slide 2.", { x: 0.7, y: 6.6, w: 8, h: 0.35, fontSize: 11, color: C.background2 });
  s.addNotes("This is more than a shopping problem. Consumers face real hair concerns while navigating a market filled with claims that can be difficult to evaluate.");
}
// Trial and error: one bottle per click.
const SIGNALS = [
  ["Packaging", "Looks premium. Says nothing about her scalp."],
  ["Reviews", "Someone else's hair, someone else's results."],
  ["Recommendations", "Well meant, but not about her needs."],
  ["Marketing claims", "Hard to check against the evidence."],
];
for (let k = 0; k <= 5; k++) {
  const s = pres.addSlide({ masterName: "PHOTO", sectionTitle: "The information gap" });
  photo(s, k === 5 ? "bottles-end.jpg" : `bottles-${k}.jpg`);
  s._rootedFade = true;
  if (k === 0) {
    kicker(s, "Trial and error", 0.7, 5.45);
    tx(s, "What does she go on?", { x: 0.7, y: 5.8, w: 9, h: 0.8, fontSize: 36, fontFace: "Cambria", color: C.background1 });
    s.addNotes("Consumers often rely on packaging, reviews, recommendations or marketing claims. (Click to bring each one forward.)");
  } else if (k <= 4) {
    const [t, d] = SIGNALS[k - 1];
    // Text sits under the bottles so it never crosses one.
    kicker(s, `Signal ${k} of 4`, 0.7, 5.25);
    tx(s, t, { x: 0.7, y: 5.6, w: 9, h: 0.8, fontSize: 36, fontFace: "Cambria", color: C.background1 });
    tx(s, d, { x: 0.7, y: 6.4, w: 9, h: 0.5, fontSize: 18, color: C.background2 });
    s.addNotes(`${t}. ${d}`);
  } else {
    tx(s, "Choosing shampoo shouldn't be guesswork.", { x: 0.7, y: 3.2, w: 11.9, h: 1.0, fontSize: 44, fontFace: "Cambria", color: C.background1, align: "center" });
    s.addNotes("But these signals alone don't tell them whether a product suits their individual needs.");
  }
}

// ===== Act 3: ROOTED at the shelf ======================================================
pres.addSection({ title: "ROOTED at the shelf" });
{
  const s = pres.addSlide({ masterName: "PHOTO", sectionTitle: "ROOTED at the shelf" });
  s.addMedia({ type: "video", path: A("kiosk.mp4"), cover: B64("kiosk-poster.jpg"), x: 0, y: 0, w: W, h: H, objectName: "Kiosk clip" });
  scrim(s, 0, 0, 6.2, 1.9, 35);
  kicker(s, "Discover ROOTED", 0.7, 0.5);
  tx(s, "The answer stands in the aisle.", { x: 0.7, y: 0.85, w: 5.4, h: 0.8, fontSize: 30, fontFace: "Cambria", color: C.background1 });
  s.addNotes("This is where ROOTED comes in. We bring personalised discovery and ingredient intelligence directly into the shopping experience: a screen in the aisle, where the customer answers right there.");
}
{
  // B2B: the in-store advisor.
  const s = pres.addSlide({ masterName: "IVORY_TITLE", sectionTitle: "ROOTED at the shelf" });
  s.addText("For retailers · in-store advisor", { placeholder: "kicker" });
  s.addText("Customers answer 15 questions at the shelf", { placeholder: "title" });
  s.addImage({ path: A("kiosk-crop.jpg"), x: 0.6, y: 1.95, w: 4.6, h: 4.84, objectName: "Kiosk screen" });
  const groups = [
    ["Your hair", "Shape, thickness, length, feel after washing"],
    ["Your scalp", "Oily, dry or sensitive; how fast roots get oily"],
    ["Your priorities", "Hair fall, dandruff, frizz, damage and more"],
    ["Hair history", "Colour or chemical treatments, heat tools"],
    ["Routine & lifestyle", "Wash frequency, hijab or helmet, sweat, swimming"],
    ["Ingredients & budget", "What to avoid, fragrance, spend per bottle"],
  ];
  groups.forEach(([h, d], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 5.6 + col * 3.6, y = 2.0 + row * 1.25;
    s.addShape(pres.shapes.OVAL, { x, y: y + 0.05, w: 0.42, h: 0.42, fill: { color: C.accent1 }, line: { type: "none" }, objectName: `Group ${i + 1} marker` });
    tx(s, String(i + 1), { x, y: y + 0.05, w: 0.42, h: 0.42, fontSize: 14, bold: true, color: C.background1, align: "center", valign: "middle" });
    tx(s, h, { x: x + 0.6, y, w: 2.9, h: 0.4, fontSize: 17, bold: true, color: C.text2 });
    tx(s, d, { x: x + 0.6, y: y + 0.4, w: 2.9, h: 0.7, fontSize: 14, color: C.text1, valign: "top" });
  });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 5.6, y: 5.85, w: 6.9, h: 0.95, rectRadius: 0.1, fill: { color: C.background1 }, line: { color: HEX.accent6, width: 1 }, objectName: "Picture note" });
  tx(s, "Every question has a picture and a “Not sure? How to tell” guide, so nobody gets stuck. Matches come from the retailer's own range: 402 Watsons shampoos in this demo.", { x: 5.85, y: 5.95, w: 6.45, h: 0.75, fontSize: 14, color: C.text1, valign: "middle" });
  s.addNotes("For retailers, ROOTED runs on a screen in the aisle. Customers answer 15 short questions with pictures, and get ranked matches from that retailer's own range. For this demo the range is 402 shampoos listed on Watsons Malaysia.");
}
{
  // B2C: scan check.
  const s = pres.addSlide({ masterName: "IVORY_TITLE", sectionTitle: "ROOTED at the shelf" });
  s.addText("For shoppers · scan check", { placeholder: "kicker" });
  s.addText("Does the shampoo you use suit your hair?", { placeholder: "title" });
  s.addImage({ path: A("profile-crop.jpg"), x: 0.6, y: 1.95, w: 3.6, h: 4.85, objectName: "Phone profile" });
  const steps = [
    ["Scan your bottle", "Photo of the label; ROOTED reads the brand and ingredients."],
    ["Answer the same 15 questions", "The same pictured questions as the in-store advisor."],
    ["Get a match score", "0–100, with what fits and what doesn't for your hair."],
    ["See better matches", "If it's a weak fit: the best options from 672 shampoos at Watsons and Guardian."],
  ];
  steps.forEach(([h, d], i) => {
    const y = 2.0 + i * 1.12;
    s.addShape(pres.shapes.OVAL, { x: 4.6, y, w: 0.5, h: 0.5, fill: { color: C.accent1 }, line: { type: "none" }, objectName: `Step ${i + 1} marker` });
    tx(s, String(i + 1), { x: 4.6, y, w: 0.5, h: 0.5, fontSize: 16, bold: true, color: C.background1, align: "center", valign: "middle" });
    tx(s, h, { x: 5.3, y: y - 0.02, w: 4.2, h: 0.4, fontSize: 18, bold: true, color: C.text2 });
    tx(s, d, { x: 5.3, y: y + 0.4, w: 4.2, h: 0.62, fontSize: 14, color: C.text1, valign: "top" });
  });
  // Example score card.
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 9.85, y: 2.0, w: 2.9, h: 4.3, rectRadius: 0.14, fill: { color: C.background1 }, line: { color: HEX.accent6, width: 1 }, objectName: "Score card" });
  tx(s, "EXAMPLE RESULT", { x: 10.1, y: 2.2, w: 2.4, h: 0.3, fontSize: 10, bold: true, charSpacing: 2, color: C.accent5 });
  s.addShape(pres.shapes.DONUT, { x: 10.5, y: 2.65, w: 1.6, h: 1.6, fill: { color: C.accent2 }, line: { type: "none" }, objectName: "Score ring" });
  tx(s, "58", { x: 10.5, y: 3.05, w: 1.6, h: 0.8, fontSize: 32, bold: true, color: C.text2, align: "center", valign: "middle" });
  tx(s, "Partial match", { x: 10.1, y: 4.4, w: 2.4, h: 0.4, fontSize: 16, bold: true, color: C.text2, align: "center" });
  tx(s, "Fits: oily roots\nMisses: sensitive scalp (fragrance listed)", { x: 10.1, y: 4.85, w: 2.4, h: 1.3, fontSize: 13, color: C.text1, align: "center", valign: "top" });
  tx(s, "Illustrative example. The score reflects how product claims and ingredients fit the answers, not how well a product works.", { x: 4.6, y: 6.55, w: 8, h: 0.4, fontSize: 11, color: C.accent5 });
  s.addNotes("For shoppers, the app works the other way round. Scan the shampoo you already use, answer the same 15 questions, and get a score for how well it fits your hair. If it doesn't fit, ROOTED suggests better matches from a bigger range: 672 shampoos across Watsons and Guardian.");
}
{
  const s = pres.addSlide({ masterName: "PHOTO", sectionTitle: "ROOTED at the shelf" });
  photo(s, "ingredients.jpg");
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.7, y: 4.6, w: 5.6, h: 2.2, rectRadius: 0.12, fill: { color: HEX.dk2 }, line: { type: "none" }, objectName: "Caption" });
  kicker(s, "Decoding the ingredients", 1.0, 4.85);
  tx(s, "What each ingredient does, and how strong the evidence is.", { x: 1.0, y: 5.25, w: 5.0, h: 0.8, fontSize: 20, fontFace: "Cambria", color: C.background1, valign: "top" });
  tx(s, "Simplified demo content, not medical advice.", { x: 1.0, y: 6.2, w: 5.0, h: 0.35, fontSize: 12, color: C.background2 });
  s.addNotes("ROOTED makes ingredient information easier to understand. We explain ingredient functions and communicate the available evidence without confusing marketing claims with scientific conclusions.");
}
{
  const s = pres.addSlide({ masterName: "PHOTO", sectionTitle: "ROOTED at the shelf" });
  photo(s, "picks.jpg");
  scrim(s, 0, 0, W, 1.35, 35);
  tx(s, "Not more choices. Better-informed choices.", { x: 0.7, y: 0.35, w: 12, h: 0.75, fontSize: 34, fontFace: "Cambria", color: C.background1 });
  const picks = [["RM42", "Gentle", "Mild cleansing, no added fragrance: easier on a sensitive scalp."], ["RM55", "Scalp-focused", "Scalp-care formula, inside her RM40–60 budget."], ["RM29", "Budget-friendly", "Gentle basics for less, if she wants to spend under budget."]];
  picks.forEach(([p, t, d], i) => {
    const x = 0.7 + i * 4.1;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 5.0, w: 3.8, h: 1.85, rectRadius: 0.12, fill: { color: HEX.lt2, transparency: 4 }, line: { type: "none" }, objectName: `Pick ${i + 1}` });
    tx(s, p, { x: x + 0.25, y: 5.15, w: 1.4, h: 0.4, fontSize: 18, bold: true, color: C.accent3 });
    tx(s, t, { x: x + 0.25, y: 5.55, w: 3.3, h: 0.45, fontSize: 20, fontFace: "Cambria", color: C.text2 });
    tx(s, d, { x: x + 0.25, y: 6.0, w: 3.3, h: 0.75, fontSize: 13, color: C.text1, valign: "top" });
  });
  tx(s, "Illustrative picks, not real products.", { x: 0.7, y: 6.95, w: 6, h: 0.3, fontSize: 11, color: C.background1 });
  s.addNotes("Instead of facing an overwhelming shelf, Aisha gets a more focused shortlist based on her profile, budget and ingredient information.");
}

// ===== Act 4: beyond the bottle ========================================================
pres.addSection({ title: "Beyond the bottle" });
{
  const s = pres.addSlide({ masterName: "IVORY_TITLE", sectionTitle: "Beyond the bottle" });
  s.addText("ROOTED for retailers · concept view", { placeholder: "kicker" });
  s.addText("Know what your customers are looking for", { placeholder: "title" });
  s.addChart(pres.charts.BAR, [{ name: "Share of submissions", labels: ["Hair fall", "Curly hair", "Dryness", "Other"], values: [33, 20, 13, 34] }], {
    x: 0.6, y: 2.0, w: 6.2, h: 3.6, barDir: "bar", showTitle: true, title: "Top consumer concerns (%)", titleFontSize: 14, titleColor: HEX.dk2, titleFontFace: "+mn-lt",
    chartColors: [HEX.accent1], showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 12, dataLabelColor: HEX.dk1, dataLabelFontFace: "+mn-lt",
    catAxisLabelColor: HEX.dk1, catAxisLabelFontSize: 13, catAxisLabelFontFace: "+mn-lt", catAxisOrientation: "maxMin",
    valAxisHidden: true, valGridLine: { style: "none" }, catGridLine: { style: "none" }, showLegend: false, valAxisMaxVal: 40,
  });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y: 5.75, w: 6.2, h: 1.05, rectRadius: 0.1, fill: { color: C.background1 }, line: { type: "none" }, objectName: "Insight" });
  tx(s, "4 in 5", { x: 0.85, y: 5.85, w: 1.8, h: 0.85, fontSize: 34, fontFace: "Cambria", color: C.text2, valign: "middle" });
  tx(s, "hair-fall respondents picked RM40–60 or ‘I don't mind’.", { x: 2.6, y: 5.85, w: 4.0, h: 0.85, fontSize: 15, color: C.text1, valign: "middle" });
  tx(s, "What retailers gain", { x: 7.6, y: 2.05, w: 5, h: 0.45, fontSize: 20, bold: true, color: C.text2 });
  ["Understand consumer concerns", "Understand shopping preferences", "Improve product discovery", "Access aggregate consumer insights"].forEach((g, i) => {
    const y = 2.7 + i * 0.85;
    s.addShape(pres.shapes.OVAL, { x: 7.6, y: y + 0.08, w: 0.3, h: 0.3, fill: { color: C.accent2 }, line: { type: "none" }, objectName: `Gain ${i + 1} marker` });
    tx(s, g, { x: 8.1, y, w: 4.6, h: 0.45, fontSize: 17, color: C.text1, valign: "middle" });
  });
  tx(s, "Early-access prototype, n = 15 submissions. Early signal, not proof.", { x: 7.6, y: 6.35, w: 5.2, h: 0.4, fontSize: 12, color: C.accent5 });
  s.addNotes("But the value doesn't stop with consumers. Retailers can gain a better understanding of what their customers are looking for. Our early-access prototype has received 15 submissions so far. These are early signals, not proof of market demand.");
}
{
  const s = pres.addSlide({ masterName: "IVORY", sectionTitle: "Beyond the bottle" });
  s.addImage({ path: A("engine-crop.jpg"), x: 0, y: 0, w: 6.4, h: H, objectName: "Engine" });
  kicker(s, "One engine", 6.9, 0.6, C.accent3);
  tx(s, "Three revenue streams", { x: 6.9, y: 0.95, w: 6, h: 0.8, fontSize: 36, fontFace: "Cambria", color: C.text2 });
  const streams = [
    ["01", "B2B licensing", "SaaS / API licensing · co-branded retail experiences · aggregated consumer insights", "Proposed"],
    ["02", "B2C", "Free discovery experience · premium subscription · affiliate revenue", "Proposed"],
    ["03", "Future ROOTED products", "ROOTED-branded haircare, informed by validated consumer needs and further research", "Future ambition"],
  ];
  streams.forEach(([k, t, d, tag], i) => {
    const y = 2.0 + i * 1.5;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 6.9, y, w: 5.8, h: 1.3, rectRadius: 0.1, fill: { color: C.background1 }, line: { type: "none" }, objectName: `Stream ${k}` });
    tx(s, `STREAM ${k}`, { x: 7.15, y: y + 0.15, w: 2, h: 0.3, fontSize: 10, bold: true, charSpacing: 2, color: C.accent5 });
    tx(s, tag, { x: 10.4, y: y + 0.15, w: 2.1, h: 0.3, fontSize: 10, bold: true, color: C.accent3, align: "right" });
    tx(s, t, { x: 7.15, y: y + 0.42, w: 5.3, h: 0.4, fontSize: 18, bold: true, color: C.text2 });
    tx(s, d, { x: 7.15, y: y + 0.8, w: 5.3, h: 0.45, fontSize: 13, color: C.text1, valign: "top" });
  });
  tx(s, "Proposed business model. Not yet commercially validated.", { x: 6.9, y: 6.55, w: 5.8, h: 0.35, fontSize: 11, color: C.accent5 });
  s.addNotes("This creates one connected business. B2B licensing for retailers, B2C discovery and premium services, and eventually our own ROOTED product line informed by validated consumer needs.");
}

// ===== Act 5: the ask ==================================================================
pres.addSection({ title: "The ask" });
{
  const s = pres.addSlide({ masterName: "IVORY_TITLE", sectionTitle: "The ask" });
  s.addText("Funding request", { placeholder: "kicker" });
  s.addText("RM150,000", { placeholder: "title", fontSize: 54 });
  s.addChart(pres.charts.DOUGHNUT, [{ name: "Allocation", labels: ["Technology", "Science", "Validation", "Commercialisation"], values: [40, 30, 17, 13] }], {
    x: 0.5, y: 2.1, w: 5.0, h: 4.5, holeSize: 58, chartColors: [HEX.accent1, HEX.accent4, HEX.accent2, HEX.accent3],
    showPercent: true, showValue: false, showLabel: false, dataLabelColor: HEX.dk1, dataLabelFontSize: 12, dataLabelFontFace: "+mn-lt",
    showLegend: true, legendPos: "b", legendFontSize: 13, legendFontFace: "+mn-lt", legendColor: HEX.dk1,
    showTitle: true, title: "Funding allocation", titleFontSize: 14, titleColor: HEX.dk2, titleFontFace: "+mn-lt",
  });
  tx(s, "Proposed milestones", { x: 6.2, y: 2.1, w: 6, h: 0.45, fontSize: 20, bold: true, color: C.text2 });
  const miles = [["M1–3", "Functional MVP", "1 retail partner"], ["M4–6", "Retail pilot live", "50–100 users · 20–50 SKUs"], ["M7–12", "Product–market fit", "200–300 users · 1 validated formulation"], ["M12–18", "Commercial ready", "2 retail partners · first product line"]];
  miles.forEach(([m, t, d], i) => {
    const y = 2.75 + i * 0.92;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 6.2, y, w: 6.5, h: 0.8, rectRadius: 0.08, fill: { color: C.background1 }, line: { type: "none" }, objectName: `Milestone ${i + 1}` });
    tx(s, m, { x: 6.4, y, w: 1.2, h: 0.8, fontSize: 16, bold: true, color: C.accent3, valign: "middle" });
    tx(s, t, { x: 7.7, y, w: 2.4, h: 0.8, fontSize: 16, bold: true, color: C.text2, valign: "middle" });
    tx(s, d, { x: 10.1, y, w: 2.5, h: 0.8, fontSize: 13, color: C.text1, valign: "middle" });
  });
  tx(s, "Proposed milestones and targets, not achieved results.", { x: 6.2, y: 6.5, w: 6.5, h: 0.35, fontSize: 11, color: C.accent5 });
  s.addNotes("We are seeking RM150,000 to build the technology, strengthen the science, validate the experience and move towards commercialisation.");
}
{
  const s = pres.addSlide({ masterName: "PHOTO", sectionTitle: "The ask" });
  photo(s, "close.jpg");
  scrim(s, 0, 0, W, H, 38);
  tx(s, "One shelf.\nDifferent needs.", { x: 0.7, y: 1.9, w: 11.9, h: 2.4, fontSize: 60, fontFace: "Cambria", color: C.background1, align: "center", valign: "middle" });
  tx(s, "From ingredient confusion to informed choices.", { x: 0.7, y: 4.45, w: 11.9, h: 0.5, fontSize: 20, color: C.background2, align: "center" });
  tx(s, "ROOTED  ·  Founders: Adief · Ming Ming", { x: 0.7, y: 5.6, w: 11.9, h: 0.4, fontSize: 14, bold: true, charSpacing: 2, color: C.background1, align: "center" });
  s.addNotes("Our vision is to build the intelligence layer connecting consumers, products and retailers. One shelf. Different needs. Thank you.");
}

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})();
