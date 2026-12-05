// What a shampoo is marketed for, read from its name and description, and what its ingredient
// list contains. Shared by the catalogue build (scripts/build-catalogue.mjs) and the scan
// matcher, so a scanned bottle is described the same way as a catalogue product.

/** @type {[string, RegExp][]} */
export const TAGS = [
  ["flakes", /dandruff|anti[- ]?flake|flaky|seborrh|ketoconazole|piroctone|zinc pyrithione|selenium sulfide/i],
  ["hairfall", /biotin|hair ?fall|hair[- ]?loss|anti[- ]?hair ?fall|fall[- ]?resist|thinning|anti[- ]?thinning|regrow|breakage|caffeine|strong roots|root strength/i],
  ["oil", /oil[- ]?control|oily|sebum|purif|clarif|detox|deep cleanse|fresh ?cool|refresh|cooling|menthol|anti[- ]?grease|pure ?clean|deep clean|oil[- ]?balanc|scalp[- ]?balanc/i],
  ["moisture", /moist|hydra|nourish|dry hair|for dry|intense care|hyaluron|argan|shea|coconut|avocado|honey|aqua|smooth ?& ?moist|rich/i],
  ["damage", /repair|damage|keratin|bond|reconstruct|strengthen|restor|revital|protein|split end/i],
  ["frizz", /shine|gloss|frizz|smooth|sleek|straight|silky|manageab|soft ?& ?smooth|anti[- ]?humid/i],
  ["volume", /volum|thicken|thick ?& ?full|fullness|body|bounce|densif|lift|goodbye flat|plump/i],
  ["comfort", /dry scalp|sensitive|gentle|sooth|calm|itch|mild|hypoallergenic|dermatolog|atopic|irritat|scalp care|scalp balance|ph[- ]?balanc|tea tree/i],
  ["colour", /colou?r[- ]?(protect|care|treated|radiance|vibran|safe)|for colou?r|colou?red hair|purple shampoo|silver shampoo|anti[- ]?yellow|brass/i],
  ["curly", /curl|wavy|coil|kinky/i],
  ["headwear", /shayla|hijab|tudung|headscarf/i],
  ["daily", /daily|everyday|frequent use|all hair types|normal hair/i],
  ["grey", /grey|gray|anti[- ]?grey|white hair/i],
];

// Anti-dandruff actives mark a product as dandruff care even when its name does not say so.
const ANTI_DANDRUFF = /zinc pyrithione|piroctone olamine|ketoconazole|selenium sulfide|climbazole|coal tar/i;
const FRAGRANCE = /\bfragrance\b|parfum|perfume|\baroma\b|essential oil|limonene|linalool|citronellol|geraniol|hexyl cinnamal|coumarin|eugenol|benzyl salicylate|butylphenyl methylpropional/i;
const FRAGRANCE_FREE_CLAIM = /fragrance[- ]free|unscented|no fragrance|without fragrance/i;

/** Tags for a product, from its marketing text and (optionally) its ingredient list. */
export function tagsFor(text, ingredients = "") {
  const tags = TAGS.filter(([, re]) => re.test(text)).map(([t]) => t);
  if (ANTI_DANDRUFF.test(ingredients) && !tags.includes("flakes")) tags.unshift("flakes");
  return tags;
}

// Marketing copy in place of an INCI list ("Formulated with Biotin, Ginseng…").
const BLURB = /formulated with|enriched with|infused with|key ingredients?|powered by|with the goodness|free from|\bno (?:sls|sles|parabens?|sulfates?|silicones?)\b|\bhelps?\b|\byour hair\b| – (?:main |primary |base|gentle |cleansing |solvent)/i;

/** Whether an ingredient list looks like the full INCI list, not a partial or marketing one. */
export function isFullList(ingredients) {
  if (!ingredients) return false;
  const items = ingredients.split(/[,;，、･・•?\n]|\.\s|\s-\s?/).map((s) => s.trim()).filter(Boolean);
  return items.length >= 8 && /aqua|water|\beau\b/i.test(ingredients) && !BLURB.test(ingredients);
}

/**
 * Whether fragrance is listed: false when the text claims fragrance-free or a full list has none,
 * true when any list names it, null when a partial list cannot tell.
 */
export function hasFragrance(text, ingredients) {
  if (FRAGRANCE_FREE_CLAIM.test(text)) return false;
  if (ingredients && FRAGRANCE.test(ingredients)) return true;
  return isFullList(ingredients) ? false : null;
}
