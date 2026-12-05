// How well one shampoo fits one person's answers, as a 0–100 score with reasons.
// Used by the advisor to rank the catalogue and by the scan check for a bottle someone owns.
// The score compares answers with what a product is marketed for and what its ingredient list
// contains. It is not a test of how the product performs.

import type { AdvisorAnswers } from "./questions";

export type MatchInput = {
  tags: string[];
  ingredients: string;
  /** true, false, or null when there is no ingredient list to check */
  fragrance: boolean | null;
  /** Regular price in RM, or null when unknown (a scanned bottle). */
  price: number | null;
  /** false when the list is partial or marketing copy, so absences in it prove nothing. */
  complete?: boolean;
};

export type MatchResult = {
  score: number;
  verdict: "strong" | "partial" | "weak";
  matches: string[];
  conflicts: string[];
  /** A hard mismatch: an ingredient the person avoids, or fragrance with a known sensitivity. */
  excluded: boolean;
};

const SULFATE = /\b(?:sodium|ammonium|tea|mea|magnesium)[- ](?:lauryl|laureth|myreth|coco|cocoyl)[- ]sulfate\b|\bsodium coco-sulfate\b/i;
const SILICONE = /dimethicon|methicone|siloxane|silane\b/i;
// Any list can prove an ingredient is present; only a complete list can prove it is absent.
export function ingredientFlags(ingredients: string, complete = true) {
  const listed = ingredients.trim().length > 20;
  return { known: complete && listed, sulfates: listed && SULFATE.test(ingredients), silicones: listed && SILICONE.test(ingredients) };
}

const NEED_NAMES: Record<string, string> = {
  hairfall: "hair fall", flakes: "dandruff", oil: "oil control", moisture: "moisture", frizz: "frizz and smoothness",
  damage: "damage repair", volume: "volume", comfort: "scalp comfort", colour: "colour-treated hair", curly: "curly hair",
  headwear: "hijab and head-covering wear", daily: "frequent washing",
};

/** What this person needs, as tag → weight, from all 15 answers. */
export function needsFrom(a: AdvisorAnswers) {
  const needs = new Map<string, number>();
  const add = (tag: string, w: number) => needs.set(tag, (needs.get(tag) ?? 0) + w);
  for (const c of a.concerns) if (c !== "none") add(c, 3);
  if (a.scalp === "oily") add("oil", 2);
  if (a.scalp === "dry") { add("comfort", 1); add("moisture", 1); }
  if (a.scalp === "sensitive") add("comfort", 2);
  if (a.oilTiming === "same_day") add("oil", 2);
  if (a.oilTiming === "next_day") add("oil", 1);
  if (a.afterWash === "tangly") add("moisture", 2);
  if (a.afterWash === "rough") { add("moisture", 1); add("damage", 1); }
  if (a.afterWash === "limp") add("volume", 2);
  if (a.thickness === "fine") add("volume", 1);
  if (a.thickness === "thick") add("moisture", 1);
  if (["long", "very_long"].includes(a.length)) add("damage", 1);
  if (a.treatments.includes("colour")) { add("colour", 2); add("damage", 1); }
  if (a.treatments.includes("bleach")) { add("damage", 2); add("moisture", 1); }
  if (a.treatments.includes("chemical")) { add("damage", 2); add("frizz", 1); }
  if (a.heat === "daily") add("damage", 2);
  if (a.heat === "weekly") add("damage", 1);
  if (a.texture === "wavy") add("frizz", 1);
  if (["curly", "coily"].includes(a.texture)) { add("curly", 2); add("moisture", 1); }
  if (a.routine === "daily") add("daily", 1);
  if (a.lifestyle.includes("sweat")) add("oil", 1);
  if (a.lifestyle.includes("headwear")) add("headwear", 1);
  return needs;
}

export function budgetCeiling(budget: string) {
  return budget === "under_25" ? 25 : budget === "under_40" ? 40 : budget === "under_60" ? 60 : Infinity;
}

export function scoreMatch(a: AdvisorAnswers, p: MatchInput): MatchResult {
  const needs = needsFrom(a);
  const matches: string[] = [];
  const conflicts: string[] = [];
  let excluded = false;

  // Fit: the share of this person's weighted needs that the product is marketed for.
  const total = [...needs.values()].reduce((s, w) => s + w, 0);
  const covered = [...needs].filter(([tag]) => p.tags.includes(tag));
  const fit = total ? covered.reduce((s, [, w]) => s + w, 0) / total : 0.7;
  for (const [tag] of covered.sort((x, y) => y[1] - x[1])) matches.push(`Marketed for ${NEED_NAMES[tag] ?? tag}, which your answers point to.`);
  const missed = [...needs].filter(([tag, w]) => w >= 3 && !p.tags.includes(tag)).map(([tag]) => NEED_NAMES[tag] ?? tag);
  if (missed.length) conflicts.push(`Not marketed for ${missed.length > 1 ? `${missed.slice(0, -1).join(", ")} or ${missed.at(-1)}` : missed[0]}, which your answers rank highly.`);

  let score = 35 + 55 * fit;

  // Products aimed at a problem this person does not have.
  const wants = (t: string) => needs.has(t);
  if (p.tags.includes("flakes") && !wants("flakes") && a.scalp !== "oily") { score -= 8; conflicts.push("An anti-dandruff formula, but you did not mention dandruff."); }
  if (p.tags.includes("oil") && !wants("oil") && ["dry", "sensitive"].includes(a.scalp)) { score -= 10; conflicts.push("Made for oily scalps; yours is dry or sensitive, so it may feel stripping."); }
  if (p.tags.includes("volume") && !wants("volume") && a.thickness === "thick") { score -= 4; conflicts.push("A volumising formula, which thick hair rarely needs."); }
  // A formula built around a different problem is a less focused fit.
  const offTarget = ["hairfall", "colour", "curly", "volume"].filter((t) => p.tags.includes(t) && !wants(t));
  score -= 3 * offTarget.length;

  // Ingredient preferences, checked against the full list.
  const flags = ingredientFlags(p.ingredients, p.complete !== false);
  const avoids = a.avoid.filter((x) => x !== "none");
  if (avoids.length && !flags.known) conflicts.push("No full ingredient list to check against the ingredients you avoid.");
  if (a.avoid.includes("sulfates")) {
    if (flags.sulfates) { excluded = true; conflicts.push("Contains sulfate cleansers (such as SLS or SLES), which you prefer to avoid."); }
    else if (flags.known) { score += 3; matches.push("No sulfate cleansers in the ingredient list."); }
  }
  if (a.avoid.includes("silicones")) {
    if (flags.silicones) { excluded = true; conflicts.push("Contains silicones (such as dimethicone), which you prefer to avoid."); }
    else if (flags.known) { score += 3; matches.push("No silicones in the ingredient list."); }
  }

  // Fragrance: a known sensitivity is a hard stop; a preference only nudges the score.
  if (a.sensitivity === "fragrance") {
    if (p.fragrance) { excluded = true; conflicts.push("Fragrance is listed, and you react to fragrance."); }
    else if (p.fragrance === false) { score += 4; matches.push("No fragrance listed, which suits your fragrance sensitivity."); }
    else conflicts.push("We could not confirm whether it contains fragrance.");
  }
  if (a.fragrance === "prefer_free") {
    if (p.fragrance) { score -= 6; if (a.sensitivity !== "fragrance") conflicts.push("Scented, and you prefer unscented."); }
    else if (p.fragrance === false) score += 4;
  }
  if (a.fragrance === "prefer_scented" && p.fragrance === false) score -= 3;

  // Budget, when the price is known.
  const ceiling = budgetCeiling(a.budget);
  if (p.price != null && p.price >= ceiling) { score -= 10; conflicts.push(`Above your budget: about RM${p.price.toFixed(2)} regular price.`); }

  if (excluded) score = Math.min(score, 30);
  const final = Math.max(0, Math.min(100, Math.round(score)));
  return { score: final, verdict: final >= 75 ? "strong" : final >= 55 ? "partial" : "weak", matches, conflicts, excluded };
}
