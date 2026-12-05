// A label scan that keeps running while the shopper answers the advisor questions.
// The scanner starts it and moves straight to the questions; the scan check reads it from here.
// Client-side navigation keeps this module alive, so the request survives the page change.
import type { ProductResult } from "./types";

export const SCAN_STORAGE = "rooted_scan_product";

// What a label reader writes when a field is not in the photo ("Not visible in photo", "Unknown").
const PLACEHOLDER = /^(?:n\/?a|none|unknown|unclear|not (?:visible|shown|legible|readable|available|provided|found|stated|specified)\b.*|(?:cannot|can't|unable to) (?:read|see|determine)\b.*|unreadable|illegible|-+)$/i;
/** The text, or "" when it is missing or only a placeholder. */
export function knownText(v: unknown) {
  const s = typeof v === "string" ? v.trim() : "";
  return PLACEHOLDER.test(s) ? "" : s;
}
const RESULT_STORAGE = "rooted_scan_result";

export type PendingScan =
  | { status: "reading"; previewUrl: string }
  | { status: "done"; previewUrl: string; product: ProductResult; shampoo: boolean }
  | { status: "failed"; previewUrl: string; error: string };

let state: PendingScan | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const subscribePendingScan = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const getPendingScan = () => state;
// No category on the photographed side: the shopper came to check a shampoo, so assume one.
export const isShampoo = (p: ProductResult) => !p.category || /shampoo/i.test(p.category);

/** What the scan check needs from a label result. */
export function scanForMatch(p: ProductResult) {
  return {
    name: knownText(p.name) || "Your shampoo",
    brand: knownText(p.brand),
    ingredients: p.ingredientsRaw || p.ingredients.map((i) => i.name).join(", "),
    notes: [p.summary, ...p.bestFor].join(" "),
  };
}

export function startScan(request: Promise<ProductResult>, previewUrl: string) {
  const mine: PendingScan = { status: "reading", previewUrl };
  state = mine;
  try { localStorage.removeItem(SCAN_STORAGE); } catch { /* storage unavailable */ }
  emit();
  request.then(
    (product) => {
      if (state !== mine) return; // a newer scan replaced this one
      const shampoo = isShampoo(product);
      try {
        if (shampoo) localStorage.setItem(SCAN_STORAGE, JSON.stringify(scanForMatch(product)));
        sessionStorage.setItem(RESULT_STORAGE, JSON.stringify(product));
      } catch { /* storage unavailable */ }
      state = { status: "done", previewUrl, product, shampoo };
      emit();
    },
    (err) => {
      if (state !== mine) return;
      state = { status: "failed", previewUrl, error: err instanceof Error ? err.message : "Could not read that photo. Try another one." };
      emit();
    },
  );
}

/** The last full scan result, for the ingredient breakdown on the home page. */
export function lastScanResult(): ProductResult | null {
  if (state?.status === "done") return state.product;
  try { return JSON.parse(sessionStorage.getItem(RESULT_STORAGE) || "null"); } catch { return null; }
}
