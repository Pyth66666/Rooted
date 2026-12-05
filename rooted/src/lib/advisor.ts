// Server side: the catalogues and the rankings built on them. Client pages import
// questions.ts, match.ts and catalogue-meta.ts instead, so the catalogue stays off the client.
import all from "../data/shampoos.all.json" with { type: "json" };
import { ADVISOR_VERSION as RULES, type AdvisorAnswers } from "./questions.ts";
import { scoreMatch, ingredientFlags, budgetCeiling, type MatchInput, type MatchResult } from "./match.ts";
import { tagsFor, hasFragrance, isFullList } from "./product-tags.mjs";
import { CATALOGUE_RETAILER } from "./catalogue-meta.ts";

export { parseAdvisorAnswers, EMPTY_ANSWERS, type AdvisorAnswers } from "./questions.ts";
export { formatDay, CATALOGUE_COUNT, CATALOGUE_CHECKED } from "./catalogue-meta.ts";

export type Shampoo = (typeof all.products)[number];
export const ALL_SHAMPOOS: Shampoo[] = all.products;
/** The advisor recommends from one retailer only. */
export const SHAMPOOS: Shampoo[] = ALL_SHAMPOOS.filter((p) => p.listing.retailer === CATALOGUE_RETAILER);
export const CATALOGUE_VERSION = all.version;
export const ADVISOR_VERSION = `${RULES}/${CATALOGUE_VERSION}`;

const asInput = (p: Shampoo): MatchInput => ({ tags: p.tags, ingredients: p.formulation.ingredients, fragrance: p.formulation.fragrance, price: p.listing.regularPrice, complete: p.formulation.ingredientsComplete });

function considerations(p: Shampoo, m: MatchResult) {
  const fragrance = p.formulation.fragrance === true ? "Contains fragrance or fragrant ingredients."
    : p.formulation.fragrance === false ? "No fragrance listed; that does not rule out other sensitivities."
    : "The online ingredient list is incomplete, so fragrance could not be checked.";
  return [...m.conflicts, fragrance, `Price seen on ${p.listing.retailer}'s website; check the shelf price and stock in store.`];
}

function rank(list: Shampoo[], answers: AdvisorAnswers, count: number) {
  const ceiling = budgetCeiling(answers.budget);
  // With a sensitivity or ingredients to avoid, a partial list cannot be checked: leave it out.
  const screening = answers.sensitivity === "fragrance" || answers.avoid.some((x) => x !== "none");
  return list.filter((p) => p.listing.regularPrice < ceiling && (!screening || p.formulation.ingredientsComplete)).map((p) => ({ p, m: scoreMatch(answers, asInput(p)) }))
    .filter(({ m }) => !m.excluded)
    .sort((x, y) => y.m.score - x.m.score || (y.p.meta.reviews ?? 0) - (x.p.meta.reviews ?? 0) || x.p.listing.regularPrice - y.p.listing.regularPrice)
    .slice(0, count)
    .map(({ p, m }) => ({ ...p, price: p.listing.price, score: m.score, verdict: m.verdict, reasons: m.matches, considerations: considerations(p, m) }));
}

/** The advisor: the best fits among the Watsons catalogue. */
export function recommendShampoos(answers: AdvisorAnswers) {
  return rank(SHAMPOOS, answers, 6);
}
export type ShampooPick = ReturnType<typeof recommendShampoos>[number];

/** After a scan: better fits from every retailer. */
export function recommendAlternatives(answers: AdvisorAnswers, notId?: string) {
  return rank(ALL_SHAMPOOS.filter((p) => p.id !== notId), answers, 3);
}

// ---- Scanned bottles ------------------------------------------------------------------------
const words = (s: string) => new Set(s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 1 && !/^\d+(ml|g)?$/.test(w) && !["shampoo", "ml", "the", "and", "for", "with", "hair"].includes(w)));

/** The catalogue product a scanned name most likely is, if one is close enough. */
export function findScanned(brand: string, name: string) {
  const want = words(`${brand} ${name}`);
  if (want.size < 2) return null;
  let best: Shampoo | null = null, bestScore = 0;
  for (const p of ALL_SHAMPOOS) {
    const have = words(`${p.brand} ${p.name}`);
    const shared = [...want].filter((w) => have.has(w)).length;
    const s = shared / Math.max(want.size, have.size);
    if (s > bestScore) { bestScore = s; best = p; }
  }
  return bestScore >= 0.6 ? best : null;
}

export type ScannedProduct = { name: string; brand: string; ingredients: string; notes?: string };

/** Score a scanned bottle: catalogue tags when we recognise it, otherwise read from its label. */
export function scoreScanned(answers: AdvisorAnswers, s: ScannedProduct) {
  const known = findScanned(s.brand, s.name);
  const ingredients = s.ingredients.trim().length > 20 ? s.ingredients : known?.formulation.ingredients ?? "";
  const text = `${s.brand} ${s.name} ${s.notes ?? ""}`;
  const input: MatchInput = {
    tags: [...new Set([...(known?.tags ?? []), ...tagsFor(text, ingredients)])],
    ingredients,
    fragrance: hasFragrance(text, ingredients),
    price: known?.listing.regularPrice ?? null,
    complete: isFullList(ingredients),
  };
  return { match: scoreMatch(answers, input), catalogueMatch: known ? { id: known.id, brand: known.brand, name: known.name, retailer: known.listing.retailer } : null, flags: ingredientFlags(ingredients, input.complete), tags: input.tags };
}

export function routineNotes(answers: AdvisorAnswers): string[] {
  const notes = ["Scores compare your 15 answers with what each shampoo is marketed for and what its ingredient list contains. They are not a test of how a product will work for you."];
  if (["curly", "coily"].includes(answers.texture)) notes.push("For curls, slip and manageability matter as much as the shampoo; a conditioner or leave-in usually does more for definition.");
  if (answers.lifestyle.includes("sweat")) notes.push("You sweat often. Wash when your scalp feels uncomfortable or itchy, not on a fixed schedule.");
  if (answers.lifestyle.includes("headwear")) notes.push("You cover your hair for hours. Let it dry fully before covering, and keep the fabric or helmet lining clean.");
  if (answers.lifestyle.includes("outdoors")) notes.push("Sun and humidity are routine context, not a reason for a stronger shampoo.");
  if (["long", "very_long"].includes(answers.length)) notes.push("For longer hair, shampoo the scalp and let the rinse clean the lengths; condition from mid-length to the ends.");
  if (["daily", "weekly"].includes(answers.heat)) notes.push("With regular heat styling, use the lowest heat that works and a heat protectant; shampoo alone cannot prevent heat damage.");
  if (answers.concerns.includes("hairfall")) notes.push("Shampoo can help the scalp feel clean and hair feel stronger, but sudden or patchy hair loss is worth showing a doctor or pharmacist.");
  if (answers.oilTiming === "same_day" && answers.routine === "weekly") notes.push("Your roots get oily the same day but you wash about weekly. Washing a little more often may feel more comfortable.");
  if (answers.sensitivity === "unsure") notes.push("You were not sure about fragrance sensitivity, so results were not screened for it.");
  if (answers.sensitivity === "fragrance" || answers.avoid.some((x) => x !== "none")) notes.push("Shampoos whose full ingredient list is not published online were left out, because they could not be checked against your sensitivities.");
  return notes;
}
