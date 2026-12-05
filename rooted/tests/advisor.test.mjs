import assert from "node:assert/strict";
import test from "node:test";
import { ALL_SHAMPOOS, SHAMPOOS, recommendShampoos, recommendAlternatives, findScanned, scoreScanned, routineNotes, ADVISOR_VERSION, CATALOGUE_VERSION } from "../src/lib/advisor.ts";
import { parseAdvisorAnswers, EMPTY_ANSWERS, QUESTIONS, isAnswered, displayAnswer } from "../src/lib/questions.ts";
import { scoreMatch, ingredientFlags, needsFrom, budgetCeiling } from "../src/lib/match.ts";
import { CATALOGUE_COUNT, CATALOGUE_RETAILER, ALL_COUNT, ALL_RETAILERS } from "../src/lib/catalogue-meta.ts";
import { TAGS } from "../src/lib/product-tags.mjs";
import meta from "../src/data/catalogue-meta.json" with { type: "json" };

const base = { texture: "wavy", thickness: "fine", length: "shoulder", afterWash: "soft", scalp: "oily", oilTiming: "unsure", concerns: ["oil"], treatments: ["none"], heat: "rarely", routine: "several", lifestyle: ["none"], avoid: ["none"], fragrance: "either", sensitivity: "none", budget: "any" };
const answer = (patch) => ({ ...base, ...patch });
const ceiling = (budget) => ({ under_25: 25, under_40: 40, under_60: 60, any: Infinity })[budget];

// ---- Answer validation -----------------------------------------------------------------------
test("rejects empty, duplicate, contradictory and unknown answers", () => {
  const bad = [
    { ...base, concerns: [] },
    { ...base, concerns: ["oil", "oil"] },
    { ...base, treatments: ["unsure", "colour"] },
    { ...base, lifestyle: ["none", "outdoors"] },
    { ...base, concerns: ["none", "oil"] },
    { ...base, scalp: "admin" },
    { ...base, budget: "under_100" },
  ];
  for (const value of bad) assert.equal(parseAdvisorAnswers(value), null);
});

test("validated answers drop unexpected identity and privilege fields", () => {
  assert.deepEqual(parseAdvisorAnswers({ ...base, user_id: "someone-else", admin: true }), base);
});

test("draft parsing permits unanswered fields but not corrupt shape", () => {
  assert.deepEqual(parseAdvisorAnswers(EMPTY_ANSWERS, true), EMPTY_ANSWERS);
  assert.equal(parseAdvisorAnswers({ ...EMPTY_ANSWERS, concerns: "oil" }, true), null);
  assert.equal(parseAdvisorAnswers(EMPTY_ANSWERS), null);
  assert.equal(parseAdvisorAnswers(EMPTY_ANSWERS, false), null);
});

test("old drafts missing the newer questions are rejected, not half-filled", () => {
  const old = { ...base };
  for (const key of ["length", "afterWash", "oilTiming", "heat", "avoid"]) delete old[key];
  assert.equal(parseAdvisorAnswers(old), null);
  assert.equal(parseAdvisorAnswers({ ...base, avoid: ["none", "sulfates"] }), null);
});

// ---- The question set ------------------------------------------------------------------------
test("fifteen unique questions cover every answer key", () => {
  assert.equal(QUESTIONS.length, 15);
  assert.equal(new Set(QUESTIONS.map((q) => q.key)).size, QUESTIONS.length);
  assert.deepEqual(QUESTIONS.map((q) => q.key).sort(), Object.keys(EMPTY_ANSWERS).sort());
  for (const q of QUESTIONS) {
    assert.ok(q.section && q.title, q.key);
    assert.ok(q.options.length >= 2, q.key);
    assert.ok(q.help.length >= 2, q.key);
    assert.equal(new Set(q.options.map((o) => o.value)).size, q.options.length, q.key);
    for (const o of q.options) assert.ok(o.label, `${q.key}.${o.value}`);
  }
  const multi = QUESTIONS.filter((q) => q.multi).map((q) => q.key).sort();
  assert.deepEqual(multi, ["avoid", "concerns", "lifestyle", "treatments"]);
  assert.ok(QUESTIONS.find((q) => q.key === "budget").options.some((o) => o.value === "under_60"));
});

test("answers are reported as answered and displayed with their labels", () => {
  const oil = QUESTIONS.find((q) => q.key === "concerns");
  assert.equal(isAnswered(oil, EMPTY_ANSWERS), false);
  assert.equal(isAnswered(oil, answer({ concerns: ["oil", "frizz"] })), true);
  assert.equal(isAnswered(QUESTIONS.find((q) => q.key === "scalp"), EMPTY_ANSWERS), false);
  assert.equal(displayAnswer("concerns", answer({ concerns: ["oil", "frizz"] })), "Oily roots, Frizz");
  assert.equal(displayAnswer("budget", answer({ budget: "under_60" })), "Under RM60");
});

// ---- Matching rules --------------------------------------------------------------------------
test("ingredient lists are checked for sulfates and silicones only when long enough to read", () => {
  assert.deepEqual(ingredientFlags("Aqua, Sodium Laureth Sulfate, Cocamidopropyl Betaine, Glycerin, Sodium Chloride"), { known: true, sulfates: true, silicones: false });
  assert.deepEqual(ingredientFlags("Aqua, Glycerin, Dimethicone, Phenoxyethanol, Citric Acid"), { known: true, sulfates: false, silicones: true });
  assert.deepEqual(ingredientFlags("Aqua, Glycerin, Panthenol, Parfum, Citric Acid"), { known: true, sulfates: false, silicones: false });
  assert.equal(ingredientFlags("Aqua, Parfum").known, false);
  assert.equal(ingredientFlags("").known, false);
});

test("needs carry the weight of concerns, scalp, treatments and lifestyle", () => {
  const needs = needsFrom(answer({ concerns: ["oil"], scalp: "dry", treatments: ["bleach"], texture: "curly", lifestyle: ["headwear"] }));
  assert.equal(needs.get("oil"), 3);
  assert.equal(needs.get("moisture"), 3);
  assert.equal(needs.get("damage"), 2);
  assert.equal(needs.get("curly"), 2);
  assert.equal(needs.get("headwear"), 1);
  assert.equal(budgetCeiling("under_25"), 25);
  assert.equal(budgetCeiling("any"), Infinity);
});

test("a product covering the stated needs scores as a strong match", () => {
  const product = { tags: ["oil"], ingredients: "Aqua, Coco-Glucoside, Glycerin, Sodium Benzoate, Citric Acid, Parfum", fragrance: true, price: 20 };
  const result = scoreMatch(answer({ texture: "straight", thickness: "medium", length: "short", scalp: "balanced", heat: "never", concerns: ["oil"] }), product);
  assert.equal(result.excluded, false);
  assert.equal(result.verdict, "strong");
  assert.ok(result.score >= 75, String(result.score));
  assert.ok(result.matches.some((m) => m.includes("oil")));
  assert.deepEqual(result.conflicts, []);
});

test("avoiding an ingredient excludes a product that lists it", () => {
  const sulfates = scoreMatch(answer({ avoid: ["sulfates"] }), { tags: ["oil"], ingredients: "Aqua, Sodium Laureth Sulfate, Cocamidopropyl Betaine, Glycerin, Sodium Chloride, Parfum", fragrance: true, price: 20 });
  assert.equal(sulfates.excluded, true);
  assert.equal(sulfates.score, 30);
  assert.ok(sulfates.conflicts.some((m) => m.includes("sulfate")));
  const silicones = scoreMatch(answer({ avoid: ["silicones"] }), { tags: ["oil"], ingredients: "Aqua, Glycerin, Dimethicone, Phenoxyethanol, Citric Acid, Parfum", fragrance: true, price: 20 });
  assert.equal(silicones.excluded, true);
  assert.ok(silicones.conflicts.some((m) => m.includes("silicone")));
});

test("known fragrance sensitivity is a hard stop; a scent preference is only a nudge", () => {
  const scented = { tags: ["comfort"], ingredients: "Aqua, Glycerin, Parfum, Limonene, Citric Acid", fragrance: true, price: 20 };
  const sensitive = scoreMatch(answer({ sensitivity: "fragrance" }), scented);
  assert.equal(sensitive.excluded, true);
  assert.ok(sensitive.conflicts.some((m) => m.includes("Fragrance")));
  const preference = scoreMatch(answer({ fragrance: "prefer_free" }), scented);
  assert.equal(preference.excluded, false);
  assert.ok(preference.conflicts.some((m) => m.includes("Scented")));
  const unscented = scoreMatch(answer({ fragrance: "prefer_scented" }), { ...scented, ingredients: "Aqua, Glycerin, Citric Acid, Sodium Benzoate", fragrance: false });
  assert.ok(unscented.score < scoreMatch(answer({ fragrance: "either" }), { ...scented, ingredients: "Aqua, Glycerin, Citric Acid, Sodium Benzoate", fragrance: false }).score);
});

test("budget penalties use the regular price and the same ceiling as the ranking", () => {
  const product = { tags: ["oil"], ingredients: "Aqua, Glycerin, Citric Acid, Sodium Benzoate, Parfum, Panthenol", fragrance: true, price: 25 };
  const near = scoreMatch(answer({ budget: "under_25", concerns: ["none"], scalp: "balanced", oilTiming: "unsure" }), { ...product, price: 24.99 });
  const over = scoreMatch(answer({ budget: "under_25", concerns: ["none"], scalp: "balanced", oilTiming: "unsure" }), product);
  assert.equal(near.score - over.score, 10);
  assert.ok(over.conflicts.some((m) => m.includes("budget")));
  assert.equal(ceiling("under_25"), 25);
});

// ---- Advisor ranking -------------------------------------------------------------------------
test("the advisor recommends only from Watsons, within budget, with six or fewer picks", () => {
  for (const budget of ["under_25", "under_60", "any"]) {
    const picks = recommendShampoos(answer({ budget }));
    assert.ok(picks.length > 0 && picks.length <= 6, budget);
    for (const p of picks) {
      assert.equal(p.listing.retailer, CATALOGUE_RETAILER, p.id);
      assert.ok(p.listing.regularPrice < ceiling(budget), `${p.id} costs ${p.listing.regularPrice} for ${budget}`);
    }
    for (let i = 1; i < picks.length; i++) assert.ok(picks[i - 1].score >= picks[i].score, budget);
  }
});

test("fragrance sensitivity never returns a scented product", () => {
  const picks = recommendShampoos(answer({ concerns: ["comfort"], sensitivity: "fragrance" }));
  assert.ok(picks.length > 0);
  for (const p of picks) assert.equal(p.formulation.fragrance, false, p.id);
});

test("sulfate and silicone avoidance is read from the full ingredient list", () => {
  const picks = recommendShampoos(answer({ concerns: ["moisture"], avoid: ["sulfates", "silicones"] }));
  assert.ok(picks.length > 0);
  for (const p of picks) {
    const flags = ingredientFlags(p.formulation.ingredients);
    assert.equal(flags.known, true, p.id);
    assert.equal(flags.sulfates, false, p.id);
    assert.equal(flags.silicones, false, p.id);
    assert.ok(p.reasons.some((r) => r.includes("sulfate") || r.includes("silicone")), p.id);
  }
});

test("oil concerns favour oil or volume claims and outrank untagged products", () => {
  const picks = recommendShampoos(base);
  assert.equal(picks.length, 6);
  assert.ok(picks[0].tags.includes("oil"), picks[0].id);
  for (const p of picks) assert.ok(p.tags.includes("oil") || p.tags.includes("volume"), p.id);
  assert.ok(picks.every((p) => p.score > 0));
});

test("dandruff, colour, curl and headwear answers reach appropriately tagged products", () => {
  const flakes = recommendShampoos(answer({ thickness: "medium", scalp: "balanced", concerns: ["flakes"] }));
  assert.ok(flakes.length > 0);
  assert.ok(flakes[0].tags.includes("flakes"), flakes[0].id);

  const colour = recommendShampoos(answer({ thickness: "medium", scalp: "balanced", concerns: ["none"], treatments: ["colour"] }));
  assert.ok(colour[0].tags.includes("colour"), colour[0].id);

  const curly = recommendShampoos(answer({ texture: "curly", thickness: "medium", scalp: "balanced", concerns: ["frizz"], lifestyle: ["headwear"], budget: "under_25" }));
  assert.ok(curly.length > 0);
  assert.ok(curly[0].tags.includes("curly"), curly[0].id);
  for (const p of curly) assert.ok(p.listing.regularPrice < 25, p.id);
});

test("routine notes explain context without pretending to change the product score", () => {
  const notes = routineNotes(answer({ texture: "coily", lifestyle: ["sweat", "headwear", "outdoors"], length: "very_long", heat: "daily", concerns: ["hairfall"], oilTiming: "same_day", routine: "weekly", sensitivity: "unsure" }));
  const text = notes.join(" ");
  for (const phrase of ["curls", "sweat", "cover your hair", "longer hair", "regular heat", "hair loss", "oily the same day", "not sure about fragrance"]) assert.ok(text.includes(phrase), phrase);
  assert.ok(notes.every((note) => typeof note === "string" && note.length > 20));
});

// ---- Scan check ------------------------------------------------------------------------------
test("a scanned bottle is recognised from its brand and name", () => {
  const known = ALL_SHAMPOOS.find((p) => p.id === "head-shoulders-plus-72h-oil-control-shampoo-480g");
  assert.ok(known);
  assert.equal(findScanned(known.brand, known.name)?.id, known.id);
  assert.equal(findScanned("Head and Shoulders", "Plus 72H Oil Control")?.id, known.id);
  assert.equal(findScanned("Unrelated", "Mystery Bottle"), null);
});

test("scoring a recognised bottle uses the catalogue formulation and price", () => {
  const known = ALL_SHAMPOOS.find((p) => p.id === "head-shoulders-plus-72h-oil-control-shampoo-480g");
  const result = scoreScanned(base, { name: known.name, brand: known.brand, ingredients: "" });
  assert.equal(result.catalogueMatch?.id, known.id);
  assert.equal(result.catalogueMatch?.retailer, known.listing.retailer);
  assert.ok(result.match.score > 0);
  assert.equal(result.flags.known, true);
});

test("an unrecognised bottle is scored from the label text and ingredients", () => {
  const result = scoreScanned(base, {
    name: "Super Clean Oil Control Shampoo",
    brand: "Unseen",
    ingredients: "Aqua, Sodium Laureth Sulfate, Dimethicone, Parfum, Glycerin, Cocamidopropyl Betaine, Sodium Chloride, Citric Acid, Panthenol, Limonene",
  });
  assert.equal(result.catalogueMatch, null);
  assert.ok(result.tags.includes("oil"));
  assert.deepEqual(result.flags, { known: true, sulfates: true, silicones: true });
});

test("the scan check applies the same hard exclusions as the advisor", () => {
  const label = { name: "Unseen Cleanser", brand: "Unseen", ingredients: "Aqua, Sodium Laureth Sulfate, Glycerin, Parfum, Citric Acid, Sodium Benzoate" };
  assert.equal(scoreScanned(answer({ avoid: ["sulfates"] }), label).match.excluded, true);
  assert.equal(scoreScanned(answer({ sensitivity: "fragrance" }), label).match.excluded, true);
  const clean = { name: "Unseen Gentle Cleanser", brand: "Unseen", ingredients: "Aqua, Coco-Glucoside, Glycerin, Sodium Benzoate, Citric Acid" };
  assert.equal(scoreScanned(answer({ avoid: ["sulfates"], sensitivity: "fragrance" }), clean).match.excluded, false);
});

test("partial ingredient lists are left out when someone has a sensitivity or avoids ingredients", () => {
  const partial = ALL_SHAMPOOS.filter((p) => !p.formulation.ingredientsComplete);
  assert.ok(partial.length > 0, "the catalogue has some partial lists to screen");
  const blurb = ALL_SHAMPOOS.find((p) => p.formulation.ingredients.startsWith("Formulated with"));
  assert.equal(blurb?.formulation.ingredientsComplete, false);
  assert.notEqual(blurb?.formulation.fragrance, false, "a marketing list must not be called fragrance-free");
  for (const a of [answer({ sensitivity: "fragrance" }), answer({ avoid: ["sulfates"] }), answer({ avoid: ["silicones"] })]) {
    for (const p of [...recommendShampoos(a), ...recommendAlternatives(a)]) assert.equal(p.formulation.ingredientsComplete, true, p.id);
  }
});

test("scan suggestions exclude the scanned product and stay within three picks", () => {
  const known = ALL_SHAMPOOS.find((p) => p.id === "head-shoulders-plus-72h-oil-control-shampoo-480g");
  const picks = recommendAlternatives(base, known.id);
  assert.ok(picks.length > 0 && picks.length <= 3);
  for (const p of picks) {
    assert.notEqual(p.id, known.id);
    assert.ok(ALL_SHAMPOOS.some((x) => x.id === p.id));
  }
  for (let i = 1; i < picks.length; i++) assert.ok(picks[i - 1].score >= picks[i].score);
});

// ---- Catalogue integrity ---------------------------------------------------------------------
test("the catalogue metadata matches the two generated catalogues", () => {
  assert.equal(CATALOGUE_COUNT, SHAMPOOS.length);
  assert.equal(ALL_COUNT, ALL_SHAMPOOS.length);
  assert.equal(meta.watsons.count, CATALOGUE_COUNT);
  assert.equal(meta.all.count, ALL_COUNT);
  assert.equal(meta.all.version, CATALOGUE_VERSION);
  assert.equal(meta.watsons.version, CATALOGUE_VERSION.replace(/-all$/, "-watsons"));
  assert.deepEqual(Object.keys(meta.all.retailers).sort(), [...ALL_RETAILERS].sort());
  assert.ok(SHAMPOOS.length >= 300);
  assert.equal(CATALOGUE_RETAILER, "Watsons Malaysia");
  assert.ok(ALL_SHAMPOOS.length > SHAMPOOS.length);
  assert.equal(new Set(SHAMPOOS.map((p) => p.listing.retailer)).size, 1);
  assert.equal(new Set(ALL_SHAMPOOS.map((p) => p.listing.retailer)).size, ALL_RETAILERS.length);
  assert.match(ADVISOR_VERSION, /^rules-4\/my-2026-12-05-v3-all$/);
});

test("every catalogue product has a unique, sourced and complete record", () => {
  const allowed = new Set(TAGS.map(([tag]) => tag));
  assert.equal(new Set(ALL_SHAMPOOS.map((p) => p.id)).size, ALL_SHAMPOOS.length);
  for (const p of ALL_SHAMPOOS) {
    assert.equal(p.market, "MY", p.id);
    assert.match(p.id, /^[a-z0-9][a-z0-9-]*$/, p.id);
    assert.ok(p.brand && p.name && p.claim.length > 10, p.id);
    assert.ok(Array.isArray(p.tags) && p.tags.every((t) => allowed.has(t)), p.id);
    assert.equal(new Set(p.tags).size, p.tags.length, p.id);

    assert.match(p.formulation.sourceUrl, /^https:\/\//, p.id);
    assert.equal(p.formulation.sourceName, p.listing.retailer, p.id);
    assert.ok(p.formulation.ingredients.length > 40, p.id);
    assert.equal(typeof p.formulation.ingredientsComplete, "boolean", p.id);
    // A full list always settles fragrance; a partial one may leave it unknown.
    if (p.formulation.ingredientsComplete) assert.equal(typeof p.formulation.fragrance, "boolean", p.id);
    else assert.ok(p.formulation.fragrance === null || p.formulation.fragrance === true || p.formulation.fragrance === false, p.id);
    assert.equal(p.formulation.status, "retailer-listing", p.id);
    assert.match(p.formulation.reviewedAt, /^\d{4}-\d{2}-\d{2}$/, p.id);

    assert.match(p.listing.url, /^https:\/\//, p.id);
    assert.equal(p.listing.currency, "MYR", p.id);
    assert.ok(p.listing.price > 0, p.id);
    assert.ok(p.listing.regularPrice >= p.listing.price, p.id);
    assert.match(p.listing.observedAt, /^\d{4}-\d{2}-\d{2}$/, p.id);
    assert.equal(p.listing.stock, "unknown", p.id);
    assert.equal(p.listing.affiliate, false, p.id);
  }
});

test("both retailers are represented and the Watsons catalogue is the advisor's source", () => {
  const byRetailer = Object.fromEntries(ALL_RETAILERS.map((r) => [r, ALL_SHAMPOOS.filter((p) => p.listing.retailer === r).length]));
  assert.deepEqual(byRetailer, meta.all.retailers);
  assert.ok(byRetailer["Watsons Malaysia"] >= 300);
  assert.ok(byRetailer["Guardian Malaysia"] >= 200);
  assert.ok(SHAMPOOS.every((p) => p.listing.retailer === CATALOGUE_RETAILER));
});
