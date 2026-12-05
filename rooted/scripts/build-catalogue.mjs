// Builds ROOTED's two shampoo catalogues from retailer snapshots in data-src/.
//
//   src/data/shampoos.my.json   Watsons Malaysia only. Used by the shampoo advisor (B2B demo).
//   src/data/shampoos.all.json  Every retailer. Used to suggest alternatives after a scan (B2C).
//   src/data/catalogue-meta.json Counts and dates, small enough for client pages to import.
//
// Run: node scripts/build-catalogue.mjs
// The snapshots are the retailers' own online listings (name, price, ingredient list). Tags are
// inferred from each product's name and the retailer's overview text, so they describe what a
// product is marketed for, not how well it works.

import { readFileSync, writeFileSync } from "node:fs";

const read = (f) => JSON.parse(readFileSync(new URL(`../data-src/${f}`, import.meta.url), "utf8"));
const OBSERVED = { watsons: "2026-12-05", guardian: "2026-12-05" };
const VERSION = "my-2026-12-05-v3";

// ---- Which listings count as one shampoo -----------------------------------------------------
const NOT_SHAMPOO = /dry shampoo|conditioner|hair colou?r|colou?r cream|bubble hair colou?r|treatment mask|hair mask|serum|tonic|body wash|shower|cleansing bar/i;
const BUNDLE = /\bbundle\b|\bset\b|\bcombo\b|\btwin\b|\bduo\b|\btrio\b|\s[x×]\s?\d|\d\s?[x×]\b|\d+\s?pcs|\s\+\s|value pack|\b2 ?in ?1 pack/i;
const CHILD = /\bbaby\b|\bkids?\b|\bchildren\b|\bchild\b|\btoddler|\bjunior\b|\bbebe\b/i;
const IS_SHAMPOO = /shampoo|hair wash|hair bath|scalp cleanser|scalp wash/i;

// ---- What a product is marketed for: shared with the scan matcher -----------------------------
import { TAGS, tagsFor, hasFragrance, isFullList } from "../src/lib/product-tags.mjs";

const clean = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const titleBrand = (b) => clean(b).toLowerCase().replace(/(^|[\s&'.-])([a-z])/g, (m, p, c) => p + c.toUpperCase());
const slug = (s) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
const sizeOf = (name) => { const m = name.match(/(\d+(?:\.\d+)?)\s?(ml|g|l)\b/i); return m ? `${m[1]} ${m[2].toLowerCase() === "l" ? "L" : m[2].toLowerCase()}` : ""; };
const mlOf = (size) => { const m = size.match(/([\d.]+) (ml|g|L)/); return m ? Number(m[1]) * (m[2] === "L" ? 1000 : 1) : 0; };
// The same formula in another size or a refill counts once.
const familyKey = (brand, name) => slug(`${brand} ${name}`.replace(/\(?\b\d+(?:\.\d+)?\s?(ml|g|l)\b\)?/gi, "").replace(/refill( pack)?|pouch|bottle|travel size|mini/gi, "")).split("-").filter((w) => w && w !== "shampoo").sort().join("-");

// Brand names are written many ways; one spelling per brand.
const BRAND_FIX = { "h&s / head&shoulders": "Head & Shoulders", "head&shoulders": "Head & Shoulders", "head & shoulder": "Head & Shoulders", "l'oreal paris elseve": "L'Oréal Paris Elseve", "l'oreal paris": "L'Oréal Paris", "l'oreal": "L'Oréal Paris", "loreal": "L'Oréal Paris", "tresemme": "TRESemmé", "clear men": "Clear Men", "ug hair care": "UG Hair Care", "jmella": "Jmella" };
const letters = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
// Drop a leading brand name from the product name, however it is spelt there.
function stripBrand(name, ...brands) {
  const words = name.split(" ");
  for (let k = Math.min(4, words.length - 1); k >= 1; k--) {
    const head = letters(words.slice(0, k).join(" "));
    if (head.length >= 2 && brands.some((b) => { const l = letters(b); return l === head || l.startsWith(head) && head.length >= 4 || head === "hs" || head === "headshoulder" || head === "headshoulders"; })) return words.slice(k).join(" ");
  }
  return name;
}
function claimFor(tags, overview) {
  const first = clean(overview).split(/(?<=[.!])\s/)[0];
  if (first && first.length > 30 && first.length < 240) return first;
  const names = { flakes: "dandruff", hairfall: "hair fall", oil: "oil control", moisture: "moisture", damage: "damage repair", frizz: "smoothness", volume: "volume", comfort: "scalp comfort", colour: "colour-treated hair", curly: "curly hair", headwear: "hijab wearers", daily: "everyday use", grey: "grey hair" };
  return tags.length ? `Marketed for ${tags.slice(0, 3).map((t) => names[t]).join(", ")}.` : "General cleansing shampoo.";
}

function record({ retailer, code, brand, name, url, price, regular, ingredients, overview, halal, rating, reviews, cats }) {
  const rawBrand = clean(brand);
  brand = BRAND_FIX[rawBrand.toLowerCase()] ?? titleBrand(rawBrand);
  name = stripBrand(clean(name), rawBrand, brand).replace(/^[-–: ]+/, "");
  const size = sizeOf(name);
  const text = `${name} ${clean(overview).slice(0, 260)} ${cats.join(" ")}`;
  const tags = tagsFor(text, ingredients);
  const fragrance = hasFragrance(text, ingredients);
  const id = slug(`${brand} ${name}`);
  const day = OBSERVED[retailer === "Watsons Malaysia" ? "watsons" : "guardian"];
  return {
    id, brand, name, size, market: "MY", tags, claim: claimFor(tags, overview),
    formulation: {
      id: `${id}-${day.replaceAll("-", "")}`, ingredients, ingredientsComplete: isFullList(ingredients), fragrance,
      sourceUrl: url, sourceName: retailer, reviewedAt: day, status: "retailer-listing",
      note: `Ingredient list as published on ${retailer}'s website; compare with the bottle before use.`,
    },
    listing: { id: code, retailer, url, price, regularPrice: Math.max(price, regular || 0), currency: "MYR", observedAt: day, stock: "unknown", affiliate: false },
    meta: { halal: halal ?? null, rating: rating ?? null, reviews: reviews ?? 0 },
  };
}

function keep(p) {
  const n = `${p.brand} ${p.name}`;
  return IS_SHAMPOO.test(n) && !NOT_SHAMPOO.test(n) && !BUNDLE.test(n) && !CHILD.test(n) && p.formulation.ingredients.length > 40 && p.listing.price > 0;
}

// One listing per formula: prefer the everyday size (200–700 ml), then the larger bottle.
function dedupe(list) {
  const groups = new Map();
  for (const p of list) {
    const k = `${p.listing.retailer}|${familyKey(p.brand, p.name)}`;
    groups.set(k, [...(groups.get(k) ?? []), p]);
  }
  return [...groups.values()].map((g) => g.sort((a, b) => {
    const score = (p) => { const ml = mlOf(p.size); return (ml >= 200 && ml <= 700 ? 1000 : 0) + Math.min(ml, 999); };
    return score(b) - score(a);
  })[0]);
}

// ---- Watsons ---------------------------------------------------------------------------------
const curated = new Map(read("curated-2026-12-04.json").products.map((p) => [p.listing.id, p]));
const watsons = dedupe(read("watsons-raw.json").map((p) => record({
  retailer: "Watsons Malaysia", code: p.code, brand: p.brand, name: p.name,
  url: `https://www.watsons.com.my${p.url}`, price: p.price, regular: Math.max(p.strike ?? 0, p.old?.value ?? 0),
  ingredients: clean(p.ing), overview: "", halal: p.halal, rating: p.rating, reviews: p.reviews, cats: p.cats,
})).filter(keep)).map((p) => {
  // Keep the hand-reviewed tags and claims from the earlier curated catalogue where they exist.
  const c = curated.get(p.listing.id);
  return c ? { ...p, tags: [...new Set([...c.tags, ...p.tags])], claim: c.claim } : p;
});

// ---- Guardian --------------------------------------------------------------------------------
const guardian = dedupe(read("guardian-raw.json").map((p) => record({
  retailer: "Guardian Malaysia", code: `G_${p.sku}`, brand: p.brand || p.name.split(" ")[0], name: p.name,
  url: `https://guardian.com.my/${p.url}`, price: p.price, regular: p.regular,
  ingredients: clean(p.ing), overview: p.overview, rating: null, reviews: 0, cats: p.cats,
})).filter(keep));

// Ids must be unique across both retailers.
const seen = new Set();
const all = [...watsons, ...guardian].map((p) => {
  let id = p.id, n = 2;
  while (seen.has(id)) id = `${p.id}-${n++}`;
  seen.add(id);
  return { ...p, id };
});
const onlyWatsons = all.filter((p) => p.listing.retailer === "Watsons Malaysia");

const write = (f, data) => writeFileSync(new URL(`../src/data/${f}`, import.meta.url), JSON.stringify(data) + "\n");
write("shampoos.my.json", { version: `${VERSION}-watsons`, products: onlyWatsons });
write("shampoos.all.json", { version: `${VERSION}-all`, products: all });
const byRetailer = (list) => Object.fromEntries([...new Set(list.map((p) => p.listing.retailer))].map((r) => [r, list.filter((p) => p.listing.retailer === r).length]));
write("catalogue-meta.json", {
  watsons: { version: `${VERSION}-watsons`, count: onlyWatsons.length, checked: OBSERVED.watsons },
  all: { version: `${VERSION}-all`, count: all.length, checked: OBSERVED.guardian, retailers: byRetailer(all) },
});

const tagCount = (list) => Object.fromEntries(TAGS.map(([t]) => [t, list.filter((p) => p.tags.includes(t)).length]));
console.log(`Watsons: ${onlyWatsons.length} shampoos · All retailers: ${all.length}`, byRetailer(all));
console.log("Tags (Watsons):", tagCount(onlyWatsons));
console.log("Untagged (Watsons):", onlyWatsons.filter((p) => !p.tags.length).length);
