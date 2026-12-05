import { formatDay } from "@/lib/catalogue-meta";
import type { Shampoo, ShampooPick } from "@/lib/advisor";

const VERDICT = { strong: "Strong match", partial: "Partial match", weak: "Weak match" } as const;

export function ScoreBadge({ score, verdict }: { score: number; verdict: keyof typeof VERDICT }) {
  const tone = verdict === "strong" ? "bg-forest text-ivory" : verdict === "partial" ? "bg-[#F2E3B3] text-charcoal" : "bg-[#F3D5CC] text-charcoal";
  return <span className={`inline-flex items-baseline gap-1 rounded-full px-3 py-1 text-xs font-semibold ${tone}`}><span className="text-base">{score}</span>/100 · {VERDICT[verdict]}</span>;
}

export default function ShampooCard({ product: p, index, showRetailer }: { product: Shampoo | ShampooPick; index?: number; showRetailer?: boolean }) {
  const matched = "reasons" in p;
  return <article className="flex flex-col rounded-[1.5rem] border border-sage/20 bg-white/80 p-6 sm:p-7">
    <div className="mb-5 flex items-start justify-between gap-3">
      <p className="text-xs font-semibold uppercase tracking-[.16em] text-earth">{matched ? index === 0 ? "Best match" : `Match ${(index ?? 0) + 1}` : p.listing.retailer}</p>
      {p.size && <span className="rounded-full bg-cream px-3 py-1 text-xs text-forest">{p.size}</span>}
    </div>
    {matched && <div className="mb-4"><ScoreBadge score={p.score} verdict={p.verdict} /></div>}
    <p className="text-sm font-medium text-sage">{p.brand}</p>
    <h2 className="mt-2 font-serif text-2xl leading-tight text-forest sm:text-3xl">{p.name}</h2>
    {(showRetailer || !matched) && matched && <p className="mt-2 text-xs font-semibold text-earth">Sold at {p.listing.retailer}</p>}
    <p className="mt-4 text-sm leading-relaxed text-muted">{p.claim}</p>
    <div className="my-5 border-y border-sage/15 py-4"><p className="font-serif text-3xl text-forest">RM{p.listing.price.toFixed(2)}<span className="ml-2 font-sans text-xs text-muted">online price</span></p><p className="mt-1 text-xs text-muted">Regular price RM{p.listing.regularPrice.toFixed(2)} · checked {formatDay(p.listing.observedAt)}</p></div>
    {matched && <><h3 className="text-sm font-semibold text-forest">Why it matches</h3><ul className="mt-2 list-disc space-y-2 pl-4 text-sm leading-relaxed text-charcoal">{p.reasons.length ? p.reasons.map((r) => <li key={r}>{r}</li>) : <li>Fits your filters, with little overlap with your priorities.</li>}</ul><p className="mt-4 text-xs leading-relaxed text-muted">{p.considerations.join(" ")}</p></>}
    <details className="mt-5 border-t border-sage/15 pt-4 text-xs leading-relaxed text-muted"><summary className="cursor-pointer font-semibold text-forest">Ingredients & source</summary><p className="mt-3">{p.formulation.fragrance === true ? "Fragrance or fragrant ingredients are listed." : p.formulation.fragrance === false ? "No fragrance listed." : "Fragrance could not be checked."} {p.formulation.ingredientsComplete ? "Ingredient list as published online; not checked against a physical bottle." : "Only a partial or marketing ingredient list is published online; check the bottle for the full list."}</p><p className="mt-3">{p.formulation.ingredients}</p><a className="mt-3 inline-block text-forest underline underline-offset-4" href={p.formulation.sourceUrl} target="_blank" rel="noopener noreferrer">Source: {p.formulation.sourceName} ↗</a><p className="mt-2">Checked {formatDay(p.formulation.reviewedAt)}</p></details>
    <a href={p.listing.url} target="_blank" rel="noopener noreferrer" className="mt-6 block rounded-full bg-forest px-5 py-3 text-center text-sm font-semibold text-ivory hover:bg-sage">View at {p.listing.retailer} ↗</a>
    <p className="mt-3 text-center text-xs leading-relaxed text-muted">Not an affiliate link.</p>
  </article>;
}
