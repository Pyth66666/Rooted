"use client";

// The shampoo advisor (B2B demo: Watsons Malaysia catalogue) and the scan check (B2C: does the
// shampoo I scanned suit my hair?). Both ask the same 15 questions, one per screen.
// Only client-safe modules are imported here; the catalogue itself stays on the server.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AdvisorAccount from "@/components/AdvisorAccount";
import EditorialImage from "@/components/EditorialImage";
import ShampooCard from "@/components/ShampooCard";
import { OptionArt, HelpArt } from "@/components/AdvisorArt";
import { QUESTIONS, EMPTY_ANSWERS, ADVISOR_VERSION, parseAdvisorAnswers, isAnswered, displayAnswer, type AdvisorAnswers, type Key } from "@/lib/questions";
import type { MatchResult } from "@/lib/match";
import { CATALOGUE_COUNT, CATALOGUE_CHECKED, CATALOGUE_RETAILER, ALL_COUNT, ALL_RETAILERS } from "@/lib/catalogue-meta";
import type { ShampooPick } from "@/lib/advisor";
import { getPendingScan, subscribePendingScan, scanForMatch, knownText, type PendingScan } from "@/lib/pending-scan";
import { isPitchDemo, DEMO_ANSWERS, DEMO_QUESTION, DEMO_SCAN } from "@/lib/pitch-demo";

// Resolves once the background label scan (if any) has finished.
function scanSettled() {
  return new Promise<PendingScan | null>((resolve) => {
    const now = getPendingScan();
    if (now?.status !== "reading") return resolve(now);
    const stop = subscribePendingScan(() => {
      const next = getPendingScan();
      if (next?.status !== "reading") { stop(); resolve(next); }
    });
  });
}

const STORAGE = "rooted_advisor_draft_v4";
const SCAN_STORAGE = "rooted_scan_product";
const noScan = () => null;
type Phase = "intro" | "questions" | "review" | "results";
type ScannedProduct = { name: string; brand: string; ingredients: string; notes?: string };
type ScanResult = {
  product: ScannedProduct;
  scanned: { match: MatchResult; catalogueMatch: { id: string; brand: string; name: string; retailer: string } | null; flags: { known: boolean; sulfates: boolean; silicones: boolean }; tags: string[] };
  alternatives: ShampooPick[];
};

const VERDICT = {
  strong: { title: "A good match for your hair", body: "What this shampoo is marketed for lines up well with your answers." },
  partial: { title: "A partial match", body: "It covers some of what you need, but misses or conflicts with part of it." },
  weak: { title: "Not a strong match", body: "It is aimed at different needs from the ones you described." },
};

export default function ShampooAdvisor() {
  const [answers, setAnswers] = useState<AdvisorAnswers>(EMPTY_ANSWERS);
  const [phase, setPhase] = useState<Phase>("intro");
  const [step, setStep] = useState(0);
  const [picks, setPicks] = useState<ShampooPick[]>([]);
  const [notes, setNotes] = useState<string[]>([]);
  const [scan, setScan] = useState<ScanResult | null>(null);
  const [scanned, setScanned] = useState<ScannedProduct | null>(null);
  const [mode, setMode] = useState<"advisor" | "scan">("advisor");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [scanRequested, setScanRequested] = useState(false);
  // Inside /pitch (?demo=pitch): one question, then straight to the result. Nothing is saved.
  const [demo, setDemo] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  // A label being read in the background: the questions open straight away.
  const pending = useSyncExternalStore(subscribePendingScan, getPendingScan, noScan);
  const notShampoo = mode === "scan" && pending?.status === "done" && !pending.shampoo;

  useEffect(() => {
    if (hydrated && phase !== "intro") heading.current?.focus({ preventScroll: true });
    if (phase === "results") window.scrollTo({ top: 0 }); // the result opens at its top, score first
  }, [phase, step, hydrated]);

  // Restore the draft and, in scan mode, the scanned product.
  useEffect(() => {
    const timer = setTimeout(() => {
      const scanMode = new URLSearchParams(location.search).get("check") === "scan";
      if (isPitchDemo()) {
        setDemo(true);
        setAnswers(DEMO_ANSWERS);
        setStep(QUESTIONS.findIndex((x) => x.key === DEMO_QUESTION));
        setPhase("questions");
        if (scanMode) { setScanned(DEMO_SCAN); setMode("scan"); }
        setHydrated(true);
        return;
      }
      try {
        const raw = localStorage.getItem(STORAGE);
        if (raw) {
          const saved = JSON.parse(raw);
          const clean = parseAdvisorAnswers(saved.answers, true);
          if (clean && saved.version === ADVISOR_VERSION) {
            setAnswers(clean);
            setStep(Number.isInteger(saved.step) && saved.step >= 0 && saved.step < QUESTIONS.length ? saved.step : 0);
            if (!scanMode && saved.phase === "questions") setPhase("questions");
          }
        }
      } catch { /* discard a corrupt or outdated draft */ }
      if (scanMode && getPendingScan()) {
        // Just scanned: skip the intro and start the questions while the label is read.
        setMode("scan");
        setPhase("questions");
        setStep(0);
      } else if (scanMode) {
        setScanRequested(true);
        try {
          const p = JSON.parse(localStorage.getItem(SCAN_STORAGE) || "null");
          // Older saves may hold a placeholder such as "Not visible in photo" as the name.
          if (p && (knownText(p.name) || knownText(p.ingredients))) { setScanned({ name: knownText(p.name) || "Your shampoo", brand: knownText(p.brand), ingredients: knownText(p.ingredients), notes: typeof p.notes === "string" ? p.notes : "" }); setMode("scan"); }
        } catch { /* no scanned product */ }
      }
      setHydrated(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!hydrated || demo) return;
    try { localStorage.setItem(STORAGE, JSON.stringify({ answers, step, phase: phase === "results" ? "review" : phase, version: ADVISOR_VERSION })); } catch { /* storage unavailable */ }
  }, [answers, step, phase, hydrated, demo]);

  const complete = Boolean(parseAdvisorAnswers(answers));
  const q = QUESTIONS[step];

  function select(key: Key, value: string, multi?: boolean) {
    setAnswers((prev) => {
      if (!multi) return { ...prev, [key]: value };
      const current = prev[key] as string[];
      const next = value === "none" || value === "unsure" ? [value]
        : current.includes(value) ? current.filter((v) => v !== value)
        : [...current.filter((v) => v !== "none" && v !== "unsure"), value];
      return { ...prev, [key]: next };
    });
  }
  function go(next: Phase, nextStep = step) { setPhase(next); setStep(nextStep); window.scrollTo({ top: 0 }); }

  async function submit() {
    if (loading) return;
    setLoading(true); setError("");
    try {
      // A background scan may still be reading the label: wait for it here.
      const ps = mode === "scan" ? await scanSettled() : null;
      if (ps?.status === "failed") throw new Error(`${ps.error} Your answers are saved; scan another photo or see advisor matches instead.`);
      const product = ps?.status === "done" ? (ps.shampoo ? scanForMatch(ps.product) : null) : scanned;
      if (mode === "scan" && product) {
        setScanned(product);
        const r = await fetch("/api/match", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answers, product }) });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "Could not check this shampoo.");
        setScan(data);
      } else {
        const r = await fetch("/api/advisor", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(answers) });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "Could not prepare results.");
        setPicks(data.recommendations);
        setNotes(Array.isArray(data.notes) ? data.notes : []);
        if (mode === "scan") setMode("advisor"); // the photo was not a shampoo: show advisor picks
      }
      go("results");
    } catch (e) { setError(e instanceof Error ? e.message : "Please try again."); } finally { setLoading(false); }
  }
  function restart() {
    if (demo) { setAnswers(DEMO_ANSWERS); setPicks([]); setScan(null); go("questions"); return; }
    setAnswers(EMPTY_ANSWERS); setPicks([]); setScan(null); go("intro", 0);
    try { localStorage.removeItem(STORAGE); ["v1", "v2", "v3"].forEach((v) => localStorage.removeItem(`rooted_advisor_draft_${v}`)); } catch { /* no storage */ }
  }

  const btn = "rounded-full bg-forest px-8 py-4 text-sm font-semibold text-ivory transition hover:bg-sage focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest disabled:opacity-40";

  return <div className="min-h-screen bg-ivory"><Navbar /><main className="pb-20 pt-24 sm:pt-28"><div className="mx-auto max-w-5xl px-5 sm:px-8">

    {phase === "intro" && mode === "advisor" && !scanRequested && <div className="grid items-center gap-10 py-10 md:grid-cols-2 md:py-16"><div>
      <p className="text-xs font-semibold uppercase tracking-[.25em] text-earth">Shampoo advisor · {CATALOGUE_RETAILER}</p>
      <h1 ref={heading} tabIndex={-1} className="mt-4 font-serif text-5xl leading-[.95] text-forest outline-none sm:text-7xl">Good hair days start with <em>clarity.</em></h1>
      <p className="mt-7 max-w-lg text-base leading-relaxed text-muted">Answer 15 short questions about your hair, scalp, routine and budget. Every answer has a picture, and a guide if you are not sure. We match you with shampoos sold at {CATALOGUE_RETAILER}.</p>
      <div className="mt-7 flex flex-wrap gap-2 text-xs text-forest"><span className="rounded-full bg-cream px-3 py-2">15 short questions</span><span className="rounded-full bg-cream px-3 py-2">About 3 minutes</span><span className="rounded-full bg-cream px-3 py-2">No account needed</span></div>
      <p className="mt-5 text-sm text-earth">{CATALOGUE_COUNT} shampoos from {CATALOGUE_RETAILER} · prices checked {CATALOGUE_CHECKED}. Stock is not live.</p>
      <button onClick={() => go("questions")} className={`mt-8 ${btn}`}>{answers.texture ? "Continue →" : "Start →"}</button>
      <Link href="/catalogue" className="mt-5 block text-sm text-forest underline underline-offset-4">Browse all {CATALOGUE_COUNT} shampoos ↗</Link>
      {answers.texture && <button onClick={restart} className="mt-4 text-xs text-muted underline">Clear saved answers</button>}
    </div><EditorialImage preload /></div>}

    {phase === "intro" && mode === "scan" && (scanned || pending) && <div className="mx-auto max-w-3xl py-10">
      <p className="text-xs font-semibold uppercase tracking-[.25em] text-earth">Scan check</p>
      <h1 ref={heading} tabIndex={-1} className="mt-4 font-serif text-5xl leading-[.95] text-forest outline-none sm:text-6xl">Does your shampoo <em>suit your hair?</em></h1>
      <div className="mt-8 rounded-2xl border border-sage/20 bg-white/80 p-6"><p className="text-xs uppercase tracking-widest text-earth">You scanned</p>{scanned ? <><p className="mt-2 text-sm text-sage">{scanned.brand}</p><p className="font-serif text-3xl text-forest">{scanned.name}</p><p className="mt-2 text-xs text-muted">{scanned.ingredients ? "Ingredient list read from your photo." : "No ingredient list was read; we will use the product name and our catalogue."}</p></> : pending && <div className="mt-3"><ScanStatus scan={pending} /></div>}</div>
      <p className="mt-6 max-w-xl text-base leading-relaxed text-muted">Answer the same 15 questions as the shampoo advisor. We score how well this bottle fits, and if it is not a good fit, suggest better options from {ALL_COUNT} shampoos across {ALL_RETAILERS.join(" and ")}.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        {complete && <button onClick={() => go("review")} className={btn}>Use my saved answers →</button>}
        <button onClick={() => go("questions", 0)} className={complete ? "rounded-full border border-forest px-8 py-4 text-sm text-forest" : btn}>{complete ? "Answer again" : "Start the 15 questions →"}</button>
      </div>
    </div>}

    {mode === "scan" && pending && (phase === "questions" || phase === "review") && <ScanStatus scan={pending} />}

    {phase === "questions" && <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center justify-between gap-4"><span className="text-xs font-semibold uppercase tracking-[.2em] text-earth">{mode === "scan" ? "Scan check" : "Shampoo advisor"} · {q.section}</span>{!demo && <button onClick={() => go("intro")} className="text-sm text-muted underline underline-offset-4">Cancel</button>}</div>
      <div className="mb-3 h-2 overflow-hidden rounded-full bg-sage/15"><div className="h-full rounded-full bg-sage transition-all" style={{ width: demo ? "100%" : `${((step + 1) / QUESTIONS.length) * 100}%` }} /></div>
      <p className="text-sm text-muted">{demo ? "Question 1 of 1" : `Question ${step + 1} of ${QUESTIONS.length}`}</p>
      <h1 ref={heading} tabIndex={-1} className="mb-2 mt-2 font-serif text-3xl leading-tight text-forest outline-none sm:text-5xl">{q.title}</h1>
      <p className="mb-6 text-sm text-muted">{q.multi ? "Choose all that apply." : "Choose one."}</p>
      <div className="rounded-[1.5rem] border border-sage/15 bg-cream/50 p-4 sm:p-7">
        <fieldset><legend className="sr-only">{q.title}</legend><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{q.options.map((o) => {
          const v = answers[q.key];
          const selected = Array.isArray(v) ? v.includes(o.value) : v === o.value;
          return <button type="button" key={o.value} aria-pressed={selected} onClick={() => select(q.key, o.value, q.multi)} className={`flex min-h-36 flex-col items-center gap-2 rounded-2xl border p-3 text-center transition duration-150 active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest ${selected ? "border-forest bg-white shadow-md ring-2 ring-forest" : "border-sage/20 bg-white/70 hover:border-sage hover:bg-white"}`}>
            <OptionArt q={q.key} v={o.value} />
            <span className="text-sm font-semibold text-charcoal">{o.label}</span>
            {o.hint && <span className="text-xs leading-snug text-muted">{o.hint}</span>}
          </button>;
        })}</div></fieldset>
        <details className="mt-5 rounded-2xl bg-white/80 p-4 text-sm"><summary className="cursor-pointer font-semibold text-forest">Not sure? How to tell</summary>
          <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row sm:items-start"><div className="w-full max-w-xs shrink-0 rounded-xl bg-cream/70 p-2"><HelpArt q={q.key} /></div><ol className="list-decimal space-y-2 pl-5 leading-relaxed text-charcoal">{q.help.map((h) => <li key={h}>{h}</li>)}</ol></div>
        </details>
        <div className="mt-5 flex items-center justify-between border-t border-sage/15 pt-5">
          {demo ? <span /> : <button onClick={() => step === 0 ? go("intro") : go("questions", step - 1)} className="min-h-11 text-sm text-forest underline">Back</button>}
          {demo
            ? <button disabled={!isAnswered(q, answers) || loading} onClick={submit} className="min-h-11 rounded-full bg-forest px-7 text-sm font-semibold text-ivory disabled:opacity-40">{loading ? "Working it out…" : mode === "scan" ? "Check my shampoo" : "See my matches"} →</button>
            : <button disabled={!isAnswered(q, answers)} onClick={() => step === QUESTIONS.length - 1 ? go("review") : go("questions", step + 1)} className="min-h-11 rounded-full bg-forest px-7 text-sm font-semibold text-ivory disabled:opacity-40">{step === QUESTIONS.length - 1 ? "Review answers" : "Next"} →</button>}
        </div>
        {demo && error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
      </div>
    </div>}

    {phase === "review" && <div className="mx-auto max-w-3xl">
      <p className="text-xs font-semibold uppercase tracking-[.2em] text-earth">One last look</p>
      <h1 ref={heading} tabIndex={-1} className="mt-3 font-serif text-5xl text-forest outline-none">Your hair, in your words.</h1>
      <div className="mt-8 grid gap-3 sm:grid-cols-2">{QUESTIONS.map((x, i) => <button key={x.key} onClick={() => go("questions", i)} className="rounded-2xl border border-sage/15 bg-cream/70 p-4 text-left hover:border-forest"><span className="text-xs uppercase tracking-widest text-earth">{i + 1}. {x.section}</span><span className="mt-1 block text-xs text-muted">{x.title}</span><span className="mt-2 block text-sm font-medium text-charcoal">{displayAnswer(x.key, answers) || <em className="text-red-700">Not answered</em>}</span><span className="mt-2 block text-xs text-sage underline">Edit</span></button>)}</div>
      {error && <p role="alert" className="mt-5 text-sm text-red-700">{error}</p>}
      <button disabled={loading || !complete} onClick={submit} className={`mt-7 ${btn}`}>{loading ? (mode === "scan" && pending?.status === "reading" ? "Finishing reading your label…" : "Working it out…") : mode === "scan" && !notShampoo ? "Check my shampoo →" : "See my matches →"}</button>
    </div>}

    {phase === "results" && mode === "advisor" && <div className="mx-auto max-w-4xl">
      <p className="text-xs font-semibold uppercase tracking-[.2em] text-earth">Your ROOTED profile</p>
      <h1 ref={heading} tabIndex={-1} className="mt-3 font-serif text-5xl text-forest outline-none">Your best matches at {CATALOGUE_RETAILER}.</h1>
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted">Your focus: {displayAnswer("concerns", answers)}. Scalp: {displayAnswer("scalp", answers)}. Each score compares your answers with what a shampoo is marketed for and what its ingredient list contains. It is not a prediction of how it will work for you.</p>
      <p className="mt-6 rounded-2xl bg-[#DFE7D9] p-5 text-sm leading-relaxed text-forest">Matched from {CATALOGUE_COUNT} shampoos on {CATALOGUE_RETAILER}&apos;s website, checked {CATALOGUE_CHECKED}. Check the bottle and shelf price before you buy. <Link href="/catalogue" className="underline underline-offset-4">See every product</Link></p>
      <div className="mt-8 grid items-start gap-5 md:grid-cols-2">{picks.map((p, i) => <ShampooCard key={p.id} product={p} index={i} />)}</div>
      {picks.length === 0 && <div className="mt-8 rounded-2xl bg-cream p-7"><h2 className="font-serif text-2xl text-forest">Nothing fits all your filters</h2><p className="mt-2 text-sm text-muted">Your budget, ingredient or fragrance choices rule out every product in this catalogue. Keep any sensitivity restriction; you could widen your budget or ask a pharmacist.</p></div>}
      {notes.length > 0 && <section className="mt-10 rounded-2xl border border-sage/20 bg-white/70 p-6"><h2 className="font-serif text-2xl text-forest">Good to know</h2><ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-charcoal">{notes.map((n) => <li key={n}>{n}</li>)}</ul></section>}
      <Actions onEdit={() => go(demo ? "questions" : "review")} onRestart={restart} />
      <AdvisorAccount answers={answers} />
      <p className="mt-10 text-xs leading-relaxed text-muted">Cosmetic guidance only. Persistent or severe scalp symptoms deserve advice from a qualified healthcare professional. Your answers stay on this device; clear them with Start over, especially on a shared device.</p>
    </div>}

    {phase === "results" && mode === "scan" && scan && <div className="mx-auto max-w-4xl">
      <p className="text-xs font-semibold uppercase tracking-[.2em] text-earth">Scan check result</p>
      <div className="mt-4 grid items-center gap-8 rounded-[1.5rem] border border-sage/20 bg-white/80 p-6 sm:grid-cols-[auto_1fr] sm:p-8">
        <ScoreRing score={scan.scanned.match.score} />
        <div><p className="text-sm text-sage">{scan.product.brand}</p><h1 ref={heading} tabIndex={-1} className="font-serif text-3xl leading-tight text-forest outline-none sm:text-4xl">{scan.product.name}</h1>
          <p className="mt-3 font-serif text-2xl text-charcoal">{VERDICT[scan.scanned.match.verdict].title}</p><p className="mt-1 text-sm text-muted">{VERDICT[scan.scanned.match.verdict].body}</p>
          {scan.scanned.catalogueMatch && <p className="mt-3 text-xs text-muted">Recognised as {scan.scanned.catalogueMatch.brand} {scan.scanned.catalogueMatch.name} ({scan.scanned.catalogueMatch.retailer} listing).</p>}
        </div>
      </div>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <section className="rounded-2xl bg-[#DFE7D9] p-6"><h2 className="font-serif text-2xl text-forest">What fits</h2><ul className="mt-3 list-disc space-y-2 pl-4 text-sm leading-relaxed text-charcoal">{scan.scanned.match.matches.length ? scan.scanned.match.matches.map((m) => <li key={m}>{m}</li>) : <li>Little overlap with what you told us you need.</li>}</ul></section>
        <section className="rounded-2xl bg-cream p-6"><h2 className="font-serif text-2xl text-forest">What doesn&apos;t</h2><ul className="mt-3 list-disc space-y-2 pl-4 text-sm leading-relaxed text-charcoal">{scan.scanned.match.conflicts.length ? scan.scanned.match.conflicts.map((m) => <li key={m}>{m}</li>) : <li>No conflicts with your answers.</li>}</ul></section>
      </div>
      {scan.alternatives.length > 0 && scan.scanned.match.verdict !== "strong" && <>
        <h2 className="mt-12 font-serif text-4xl text-forest">Better matches for you</h2>
        <p className="mt-2 max-w-2xl text-sm text-muted">From {ALL_COUNT} shampoos across {ALL_RETAILERS.join(" and ")}, ranked by the same score.</p>
        <div className="mt-6 grid items-start gap-5 md:grid-cols-3">{scan.alternatives.map((p, i) => <ShampooCard key={p.id} product={p} index={i} showRetailer />)}</div>
      </>}
      {(scan.scanned.match.verdict === "strong" || scan.alternatives.length === 0) && <div className="mt-10 rounded-2xl bg-[#DFE7D9] p-7"><h2 className="font-serif text-3xl text-forest">Your shampoo looks like a good fit</h2><p className="mt-2 text-sm text-muted">{scan.alternatives.length ? "A few options score higher, but the difference is small." : `None of the ${ALL_COUNT} shampoos we track scores higher for your answers.`} Keep using it if your hair and scalp feel good.</p>
        {scan.alternatives.length > 0 && <details className="mt-4"><summary className="cursor-pointer text-sm font-semibold text-forest">See the options that score higher</summary><div className="mt-5 grid items-start gap-5 md:grid-cols-3">{scan.alternatives.map((p, i) => <ShampooCard key={p.id} product={p} index={i} showRetailer />)}</div></details>}
      </div>}
      <Link href="/?view=scan" className="mt-8 inline-block text-sm font-semibold text-forest underline underline-offset-4">See what each ingredient in your bottle does →</Link>
      <Actions onEdit={() => go(demo ? "questions" : "review")} onRestart={restart} />
      <p className="mt-10 text-xs leading-relaxed text-muted">The score compares your answers with what a shampoo is marketed for and its ingredient list (read from your photo, or our catalogue when we recognise the product). It is not a test of how the product performs. Cosmetic guidance only.</p>
    </div>}

    {hydrated && phase === "intro" && scanRequested && !scanned && <div className="mx-auto max-w-2xl py-16 text-center"><h1 className="font-serif text-4xl text-forest">Scan a shampoo first</h1><p className="mt-3 text-sm text-muted">Take a photo of the back label, then come back to check how well it suits your hair.</p><Link href="/" className={`mt-6 inline-block ${btn}`}>Scan a shampoo →</Link></div>}
  </div></main><Footer /></div>;
}

// While the questions are answered: is the label read yet?
function ScanStatus({ scan }: { scan: PendingScan }) {
  const text = scan.status === "reading" ? "Reading your label in the background. Keep answering; your match is ready when you finish."
    : scan.status === "failed" ? `We could not read that photo: ${scan.error} Finish the questions to see advisor matches, or scan another photo.`
    : scan.shampoo ? (scan.product.name ? `Label read: ${[scan.product.brand, scan.product.name].filter(Boolean).join(" ")}.` : "Ingredients read. The product name isn't on this side of the label, so we'll match on the ingredients.")
    : `That photo looks like ${scan.product.category.toLowerCase() || "something other than a shampoo"}, not a shampoo. Finish the questions to see shampoos that suit you.`;
  return <div role="status" className="mx-auto mb-6 flex max-w-3xl items-center gap-3 rounded-2xl border border-sage/20 bg-white/80 p-3 pr-5">
    {/* eslint-disable-next-line @next/next/no-img-element -- a local preview of the user's own photo */}
    {scan.previewUrl && <img src={scan.previewUrl} alt="" className="h-12 w-9 shrink-0 rounded object-cover" />}
    <p className="text-sm text-charcoal">{scan.status === "reading" && <span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-full bg-sage align-middle" />}{scan.status === "done" && scan.shampoo && <span className="mr-1 text-sage">✓</span>}{text}</p>
    {scan.status === "failed" && <Link href="/#scan" className="ml-auto shrink-0 text-sm font-semibold text-forest underline">Scan again</Link>}
  </div>;
}

function Actions({ onEdit, onRestart }: { onEdit: () => void; onRestart: () => void }) {
  return <div className="mt-9 flex flex-wrap gap-3"><button onClick={onEdit} className="rounded-full border border-forest px-6 py-3 text-sm text-forest">Edit answers</button><button onClick={onRestart} className="rounded-full border border-sage/30 px-6 py-3 text-sm text-forest">Start over</button></div>;
}

function ScoreRing({ score }: { score: number }) {
  const r = 52, c = 2 * Math.PI * r;
  const colour = score >= 75 ? "#435A45" : score >= 55 ? "#C9A23F" : "#C8553D";
  return <div className="relative mx-auto h-36 w-36" role="img" aria-label={`Match score ${score} out of 100`}>
    <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90"><circle cx="64" cy="64" r={r} fill="none" stroke="#EEEDE5" strokeWidth="12" /><circle cx="64" cy="64" r={r} fill="none" stroke={colour} strokeWidth="12" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} /></svg>
    <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="font-serif text-4xl text-forest">{score}</span><span className="text-xs text-muted">out of 100</span></div>
  </div>;
}

