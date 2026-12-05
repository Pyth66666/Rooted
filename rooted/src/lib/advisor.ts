import catalogue from "../data/shampoos.my.json" with { type: "json" };

export const CATALOGUE_VERSION = catalogue.version;
export const ADVISOR_VERSION = `rules-3/${CATALOGUE_VERSION}`;
export const SHAMPOOS = catalogue.products;
export const CATALOGUE_COUNT = SHAMPOOS.length;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// Formatted by hand: Intl output differs between Node and the Workers runtime ("Sep" vs "Sept").
export function formatDay(iso: string) {
  return iso ? `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}` : "";
}
// Products are checked on different days: show "23 Sep – 4 Dec 2026", or one date when they match.
const observed = SHAMPOOS.map((p) => p.listing.observedAt).sort();
const [first, last] = [observed[0] ?? "", observed.at(-1) ?? ""];
export const CATALOGUE_CHECKED = first === last
  ? formatDay(last)
  : first.slice(0, 4) === last.slice(0, 4)
    ? `${formatDay(first).replace(/ \d{4}$/, "")} – ${formatDay(last)}`
    : `${formatDay(first)} – ${formatDay(last)}`;
export type AdvisorAnswers = {
  texture: string; thickness: string; length: string; afterWash: string;
  scalp: string; oilTiming: string; concerns: string[];
  treatments: string[]; heat: string; routine: string; lifestyle: string[];
  avoid: string[]; fragrance: string; sensitivity: string; budget: string;
};
export const EMPTY_ANSWERS: AdvisorAnswers = {
  texture: "", thickness: "", length: "", afterWash: "", scalp: "", oilTiming: "", concerns: [],
  treatments: [], heat: "", routine: "", lifestyle: [], avoid: [], fragrance: "", sensitivity: "", budget: "",
};
const MULTI = ["concerns", "treatments", "lifestyle", "avoid"];
const VALID: Record<keyof AdvisorAnswers, string[]> = {
  texture: ["straight", "wavy", "curly", "coily", "unsure"],
  thickness: ["fine", "medium", "thick", "unsure"],
  length: ["short", "shoulder", "long", "very_long"],
  afterWash: ["tangly", "rough", "soft", "limp", "unsure"],
  scalp: ["oily", "dry", "balanced", "sensitive", "unsure"],
  oilTiming: ["same_day", "next_day", "few_days", "rarely", "unsure"],
  concerns: ["oil", "moisture", "frizz", "damage", "volume", "comfort", "flakes", "none"],
  treatments: ["colour", "bleach", "chemical", "none", "unsure"],
  heat: ["daily", "weekly", "rarely", "never"],
  routine: ["daily", "several", "weekly", "unsure"],
  lifestyle: ["sweat", "outdoors", "headwear", "none"],
  avoid: ["sulfates", "silicones", "none"],
  fragrance: ["prefer_free", "either", "prefer_scented"],
  sensitivity: ["fragrance", "none", "unsure"],
  budget: ["under_25", "under_40", "any"],
};

export function parseAdvisorAnswers(value: unknown, partial = false): AdvisorAnswers | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  const clean: Record<string, unknown> = {};
  for (const key of Object.keys(VALID) as (keyof AdvisorAnswers)[]) {
    const v = input[key];
    if (MULTI.includes(key)) {
      if (!Array.isArray(v) || (!partial && !v.length) || v.length > VALID[key].length || new Set(v).size !== v.length || !v.every((x) => typeof x === "string" && VALID[key].includes(x))) return null;
      if ((v.includes("none") || v.includes("unsure")) && v.length > 1) return null;
      clean[key] = [...v];
    } else {
      if (typeof v !== "string" || !(VALID[key].includes(v) || (partial && v === ""))) return null;
      clean[key] = v;
    }
  }
  return clean as AdvisorAnswers;
}

// Detected from the full ingredient list, so "sulfate-free" is checked rather than taken from a claim.
// Surfactant sulfates only (SLS, SLES, ALS and similar); salts such as sodium or zinc sulfate are not what people avoid.
const SULFATE = /\b(?:sodium|ammonium|tea|mea|magnesium)[- ](?:lauryl|laureth|myreth|coco|cocoyl)[- ]sulfate\b|\bsodium coco-sulfate\b/i;
const SILICONE = /dimethicon|methicone|siloxane|silane\b/i;
export function ingredientFlags(p: { formulation: { ingredients: string; ingredientsComplete: boolean } }) {
  const list = p.formulation.ingredients;
  return { sulfates: SULFATE.test(list), silicones: SILICONE.test(list), complete: p.formulation.ingredientsComplete };
}

const concernNames: Record<string, string> = { oil: "oil control", moisture: "moisture", frizz: "frizz care", damage: "damage care", volume: "volume", comfort: "scalp comfort", flakes: "visible flakes" };

// Match published claims, not clinical efficacy. Sensitivity is an exclusion;
// fragrance preference only changes ordering. Use regular prices for budgets.
export function recommendShampoos(answers: AdvisorAnswers) {
  const ceiling = answers.budget === "under_25" ? 25 : answers.budget === "under_40" ? 40 : Infinity;
  return SHAMPOOS.filter((p) => {
    if (p.listing.regularPrice >= ceiling) return false;
    if (answers.sensitivity === "fragrance" && (!p.formulation.ingredientsComplete || p.formulation.fragrance !== false)) return false;
    if (p.tags.includes("flakes") && !answers.concerns.includes("flakes")) return false;
    const flags = ingredientFlags(p);
    if (answers.avoid.length && !answers.avoid.includes("none") && !flags.complete) return false;
    if (answers.avoid.includes("sulfates") && flags.sulfates) return false;
    if (answers.avoid.includes("silicones") && flags.silicones) return false;
    return true;
  }).map((p) => {
    let rank = 0;
    const reasons: string[] = [];
    function add(tag: string, points: number, reason: string) {
      if (p.tags.includes(tag)) { rank += points; reasons.push(reason); }
    }
    for (const concern of answers.concerns) add(concern, 4, `Your ${concernNames[concern]} priority overlaps with this product’s published claim.`);
    if (answers.scalp === "oily") add("oil", 2, "The listing describes cleansing excess oils, relevant to your oily scalp answer.");
    if (["dry", "sensitive"].includes(answers.scalp)) add("comfort", 2, "The manufacturer describes use for dry or sensitive scalps.");
    if (answers.thickness === "fine") add("volume", 2, "The volume claim may suit your preference for body in fine strands.");
    if (answers.treatments.includes("colour")) add("colour", 3, "The listing specifically describes colour-treated hair.");
    if (answers.treatments.some((x) => ["bleach", "chemical"].includes(x))) add("damage", 2, "Your treatment history makes the published damage-care claim relevant to review.");
    if (answers.routine === "daily") add("daily", 1, "The source describes suitability for daily washing.");
    if (["same_day", "next_day"].includes(answers.oilTiming)) add("oil", 1, "Your scalp gets oily soon after washing, and this listing describes oil control.");
    if (["tangly", "rough"].includes(answers.afterWash)) add("moisture", 2, "Your hair feels dry or rough after washing; this listing describes moisture.");
    if (answers.afterWash === "limp") add("volume", 1, "Your hair feels flat after washing; this listing describes volume.");
    if (["daily", "weekly"].includes(answers.heat)) add("damage", 2, "You use heat tools regularly, and this listing describes damage care.");
    if (answers.avoid.includes("sulfates")) reasons.push("No sulfate cleansers (such as SLS or SLES) appear in the ingredient list.");
    if (answers.avoid.includes("silicones")) reasons.push("No silicones (such as dimethicone) appear in the ingredient list.");
    if (["curly", "coily"].includes(answers.texture)) add("curly", 2, "The listing is marketed for curly or wavy hair, matching your hair shape.");
    if (answers.lifestyle.includes("headwear")) add("headwear", 1, "The listing is designed for hijab wearers, matching your head-covering answer.");
    if (answers.fragrance === "prefer_free" && !p.formulation.fragrance) { rank += 2; reasons.push("The manufacturer’s fragrance-free claim matches your preference."); }
    if (answers.fragrance === "prefer_scented" && p.formulation.fragrance) rank += 1;
    if (answers.sensitivity === "fragrance") reasons.push("No added fragrance is declared in this source snapshot. Recheck the bottle and your own triggers.");
    return { ...p, price: p.listing.price, reasons, rank, considerations: [p.formulation.note,
      ...(p.formulation.fragrance ? ["Contains fragrance or fragrant oils."] : ["Fragrance-free does not rule out other sensitivities."]),
      ...(answers.fragrance === "prefer_free" && p.formulation.fragrance ? ["This differs from your fragrance preference."] : []),
      "Prices are a dated online snapshot; branch stock is unconfirmed."] };
  }).filter((p) => p.rank > 0 || answers.concerns.includes("none")).sort((a, b) => b.rank - a.rank || a.listing.regularPrice - b.listing.regularPrice || a.id.localeCompare(b.id)).slice(0, 5);
}
export type ShampooPick = ReturnType<typeof recommendShampoos>[number];

export function routineNotes(answers: AdvisorAnswers): string[] {
  const notes = ["Ranking uses your priorities, strand thickness, scalp, treatments, washing frequency and preferences, plus hair shape and head coverings where a product is marketed for them."];
  if (["curly", "coily"].includes(answers.texture)) notes.push("For your curl pattern, assess slip and manageability alongside shampoo; this catalogue does not verify curl-specific performance.");
  if (answers.lifestyle.includes("sweat")) notes.push("You selected frequent sweating. Adjust washing to scalp comfort and how much sweat or buildup you notice.");
  if (answers.lifestyle.includes("headwear")) notes.push("You selected head coverings. Let hair dry before covering and keep the fabric or helmet lining clean.");
  if (answers.lifestyle.includes("outdoors")) notes.push("Outdoor time is routine context; it is not evidence that you need a stronger shampoo.");
  if (["long", "very_long"].includes(answers.length)) notes.push("For longer hair, focus shampoo on the scalp and let the rinse clean the lengths; condition from mid-length to ends.");
  if (["daily", "weekly"].includes(answers.heat)) notes.push("With regular heat styling, use the lowest heat that works and a heat protectant; shampoo alone cannot prevent heat damage.");
  if (answers.oilTiming === "same_day" && answers.routine === "weekly") notes.push("Your scalp gets oily the same day but you wash about weekly. Washing a little more often may feel more comfortable.");
  if (answers.sensitivity === "unsure") notes.push("Sensitivity is uncertain. This result has not screened for your individual ingredient triggers.");
  return notes;
}
