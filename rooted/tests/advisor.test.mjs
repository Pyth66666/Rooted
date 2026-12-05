import assert from "node:assert/strict";
import test from "node:test";
import { parseAdvisorAnswers, recommendShampoos, SHAMPOOS, EMPTY_ANSWERS, routineNotes, ingredientFlags } from "../src/lib/advisor.ts";

const base = { texture: "wavy", thickness: "fine", length: "shoulder", afterWash: "soft", scalp: "oily", oilTiming: "unsure", concerns: ["oil"], treatments: ["none"], heat: "rarely", routine: "several", lifestyle: ["none"], avoid: ["none"], fragrance: "either", sensitivity: "none", budget: "any" };
test("rejects empty, duplicate, contradictory and unknown answers", () => {
  for (const value of [{...base, concerns: []}, {...base, concerns: ["oil","oil"]}, {...base, treatments: ["unsure","colour"]}, {...base, scalp: "admin"}, {...base, lifestyle: ["none","outdoors"]}]) assert.equal(parseAdvisorAnswers(value), null);
});
test("validated answers drop unexpected identity and privilege fields", () => {
  assert.deepEqual(parseAdvisorAnswers({...base, user_id: "someone-else", admin: true}), base);
});
test("draft parsing permits unanswered fields but not corrupt shape", () => {
  assert.deepEqual(parseAdvisorAnswers(EMPTY_ANSWERS, true), EMPTY_ANSWERS);
  assert.equal(parseAdvisorAnswers({...EMPTY_ANSWERS, concerns: "oil"}, true), null);
  assert.equal(parseAdvisorAnswers(EMPTY_ANSWERS), null);
});
test("known fragrance sensitivity excludes parfum and fragrant essential oils", () => {
  const result = recommendShampoos({...base, concerns: ["comfort"], sensitivity: "fragrance"});
  assert.deepEqual(result.map(p => p.id), ["qv-gentle"]);
  assert.ok(result.every(p => !p.formulation.fragrance && p.formulation.ingredientsComplete));
  assert.equal(SHAMPOOS.find(p => p.id === "sukin-natural-balance").formulation.fragrance, true);
});
test("no match is not padded with products violating sensitivity or budget", () => {
  assert.deepEqual(recommendShampoos({...base, sensitivity: "fragrance", budget: "under_40"}), []);
});
test("budget uses regular listed price, not the temporary discount", () => {
  const result = recommendShampoos({...base, concerns: ["moisture"], budget: "under_25"});
  assert.ok(result.length > 0);
  assert.ok(result.every(p => p.listing.regularPrice < 25));
  assert.ok(!result.some(p => p.id.startsWith("ever")));
});
test("oil priority and fine strands favour a sourced matching claim", () => {
  assert.equal(recommendShampoos(base)[0].id, "everstrong-thickening");
});
test("colour history affects ranking even without a stated concern", () => {
  const answer = {...base, thickness: "medium", scalp: "balanced", concerns: ["none"], treatments: ["colour"]};
  const top = recommendShampoos(answer)[0];
  assert.ok(top.tags.includes("colour"), top.id);
});
test("dandruff products require a flake answer, not irritation alone", () => {
  assert.ok(!recommendShampoos({...base, scalp: "sensitive"}).some(p => p.tags.includes("flakes")));
  assert.ok(recommendShampoos({...base, concerns: ["flakes"], scalp: "balanced", thickness: "medium"})[0].tags.includes("flakes"));
});
test("routine context does not silently change ranking", () => {
  // Sweat and outdoor time only shape routine notes; no product is ranked on them.
  const busy = {...base, lifestyle: ["sweat", "outdoors"]};
  assert.deepEqual(recommendShampoos(busy).map(p=>p.id), recommendShampoos(base).map(p=>p.id));
  const next = {...base, texture: "coily", lifestyle: ["headwear"]};
  assert.ok(routineNotes(next).some(note=>note.includes("coverings")));
});
test("catalogue has unique Malaysian products and complete traceable snapshots", () => {
  assert.ok(SHAMPOOS.length >= 20);
  assert.equal(new Set(SHAMPOOS.map(p=>p.id)).size, SHAMPOOS.length);
  for (const p of SHAMPOOS) {
    assert.equal(p.market, "MY");
    assert.ok(p.formulation.ingredients.length > 100);
    assert.ok(p.formulation.sourceUrl.startsWith("https://"));
    assert.ok(p.listing.url.startsWith("https://"));
    assert.ok(p.listing.regularPrice >= p.listing.price);
    assert.equal(p.listing.stock, "unknown");
    assert.match(p.listing.observedAt, /^2026-(09-23|12-04)$/, p.id);
  }
});


test("do not pad an oil-control result with irrelevant dry-hair products", () => {
  const result = recommendShampoos({...base, budget: "under_40"});
  assert.equal(result[0].id, "everstrong-thickening");
  // Only oil-control or (for fine strands) volume claims may appear; never moisture-only products.
  assert.ok(result.every(p => p.tags.includes("oil") || p.tags.includes("volume")), result.map(p => p.id).join());
});

test("curly hair and head coverings favour products marketed for them", () => {
  const answer = { ...base, texture: "curly", thickness: "medium", scalp: "balanced", concerns: ["frizz"], lifestyle: ["headwear"], budget: "under_25" };
  const result = recommendShampoos(answer);
  assert.equal(result[0].id, "safi-curly-anti-frizz");
  assert.ok(result[0].reasons.some((r) => r.includes("curly")));
  assert.ok(result.every((p) => p.listing.regularPrice < 25));
});
test("results show at most five picks", () => {
  const answer = { ...base, thickness: "medium", scalp: "balanced", concerns: ["none"] };
  assert.ok(recommendShampoos(answer).length <= 5);
});
test("every catalogue product has a sourced, complete record", () => {
  for (const p of SHAMPOOS) {
    assert.match(p.formulation.sourceUrl, /^https:\/\//, p.id);
    assert.match(p.listing.url, /^https:\/\//, p.id);
    assert.ok(p.listing.price > 0 && p.listing.regularPrice >= p.listing.price, p.id);
    assert.match(p.listing.observedAt, /^\d{4}-\d{2}-\d{2}$/, p.id);
    assert.equal(typeof p.formulation.fragrance, "boolean", p.id);
    assert.ok(p.formulation.ingredients.length > 40, p.id);
  }
  assert.equal(new Set(SHAMPOOS.map((p) => p.id)).size, SHAMPOOS.length);
});

test("sulfate and silicone avoidance is read from the full ingredient list", () => {
  assert.deepEqual(ingredientFlags(SHAMPOOS.find(p => p.id === "dove-intense-repair")), { sulfates: true, silicones: true, complete: true });
  assert.equal(ingredientFlags(SHAMPOOS.find(p => p.id === "suu-balm-anti-dandruff")).sulfates, false);
  assert.equal(ingredientFlags(SHAMPOOS.find(p => p.id === "qv-gentle")).sulfates, true, "TEA-lauryl sulfate counts");
  const answer = { ...base, concerns: ["moisture"], avoid: ["sulfates", "silicones"] };
  const result = recommendShampoos(answer);
  assert.ok(result.every(p => { const f = ingredientFlags(p); return !f.sulfates && !f.silicones && f.complete; }), result.map(p => p.id).join());
  assert.ok(result.every(p => p.reasons.some(r => r.includes("sulfate"))));
});
test("new questions shape ranking and notes", () => {
  const dry = recommendShampoos({ ...base, thickness: "medium", scalp: "balanced", concerns: ["none"], afterWash: "tangly" });
  assert.ok(dry[0].tags.includes("moisture"), dry[0].id);
  const heat = recommendShampoos({ ...base, thickness: "medium", scalp: "balanced", concerns: ["none"], heat: "daily" });
  assert.ok(heat[0].tags.includes("damage"), heat[0].id);
  assert.ok(routineNotes({ ...base, length: "very_long", heat: "daily" }).length >= 3);
});
test("old 10-question drafts are rejected, not silently half-filled", () => {
  const { length, afterWash, oilTiming, heat, avoid, ...old } = base;
  assert.equal(parseAdvisorAnswers(old), null);
  assert.equal(parseAdvisorAnswers({ ...base, avoid: ["none", "sulfates"] }), null);
});
