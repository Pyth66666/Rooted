// Shows which side of the bottle to photograph: the ingredient panel, not the front.

function Bottle({ side }: { side: "front" | "back" }) {
  return (
    <svg viewBox="0 0 120 200" className="h-40 w-auto" role="img" aria-hidden="true">
      {/* cap and body */}
      <rect x="44" y="6" width="32" height="22" rx="4" className="fill-forest" />
      <path d="M34 34 Q34 28 40 28 H80 Q86 28 86 34 L92 52 V184 Q92 194 82 194 H38 Q28 194 28 184 V52 Z" className="fill-white stroke-sage" strokeWidth="2.5" />
      {side === "front" ? (
        <g className="fill-forest">
          <rect x="42" y="78" width="36" height="9" rx="2" />
          <rect x="48" y="94" width="24" height="5" rx="2" className="fill-sage/60" />
          <circle cx="60" cy="130" r="14" className="fill-cream stroke-sage" strokeWidth="2" />
          <rect x="44" y="160" width="32" height="4" rx="2" className="fill-sage/50" />
        </g>
      ) : (
        <g>
          <rect x="36" y="62" width="48" height="112" rx="4" className="fill-cream stroke-forest" strokeWidth="2.5" />
          <rect x="42" y="70" width="30" height="6" rx="1.5" className="fill-forest" />
          {[84, 92, 100, 108, 116, 124, 132, 140, 148, 156, 164].map((y, i) => (
            <rect key={y} x="42" y={y} width={i % 3 === 2 ? 26 : 36} height="3" rx="1.5" className="fill-charcoal/60" />
          ))}
        </g>
      )}
    </svg>
  );
}

export default function LabelSideExample() {
  return (
    <div className="mx-auto mt-8 grid max-w-md grid-cols-2 gap-4 text-left">
      <figure className="flex flex-col items-center rounded-2xl border border-sage/20 bg-cream/40 p-4 opacity-80">
        <Bottle side="front" />
        <figcaption className="mt-3 flex items-start gap-2 text-sm text-charcoal">
          <svg viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
          <span><strong className="font-semibold">Front</strong> only shows the name. We can’t read ingredients from it.</span>
        </figcaption>
      </figure>
      <figure className="flex flex-col items-center rounded-2xl border-2 border-forest bg-white p-4">
        <Bottle side="back" />
        <figcaption className="mt-3 flex items-start gap-2 text-sm text-charcoal">
          <svg viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 shrink-0 text-forest" aria-hidden="true"><path d="M4 10.5l4 4 8-9" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <span><strong className="font-semibold">Back</strong> with the “Ingredients” list. Photograph this side.</span>
        </figcaption>
      </figure>
    </div>
  );
}
