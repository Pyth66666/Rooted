"use client";

import { useState, useEffect } from "react";
import { track } from "@/lib/analytics";
import type { ProductResult } from "@/lib/types";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import CuriositySection from "@/components/CuriositySection";
import ProductScanner from "@/components/ProductScanner";
import ProductResultView from "@/components/ProductResult";
import { CATALOGUE_COUNT, CATALOGUE_RETAILER } from "@/lib/catalogue-meta";
import { getPendingScan, lastScanResult } from "@/lib/pending-scan";
import HowItWorks from "@/components/HowItWorks";
import About from "@/components/About";
import Footer from "@/components/Footer";
import StickyMobileCTA from "@/components/StickyMobileCTA";
import Link from "next/link";
import { isPitchDemo } from "@/lib/pitch-demo";

export default function Home() {
  const [result, setResult] = useState<ProductResult | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  // Inside /pitch (?demo=pitch): only the scanner, with its sample photo.
  const [demo, setDemo] = useState(false);
  useEffect(() => { const t = setTimeout(() => setDemo(isPitchDemo()), 0); return () => clearTimeout(t); }, []);

  useEffect(() => {
    track("page_view");
    // ?view=scan: the ingredient breakdown of the label read during the scan check.
    if (new URLSearchParams(location.search).get("view") !== "scan") return;
    const product = lastScanResult();
    if (!product) return;
    const timer = setTimeout(() => {
      setResult(product);
      setPreviewUrl(getPendingScan()?.previewUrl ?? "");
      track("analysis_viewed");
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const reset = () => {
    setResult(null);
    setPreviewUrl("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (demo) return <div className="min-h-screen bg-ivory"><Navbar /><ProductScanner /></div>;

  return (
    <div className="min-h-screen bg-ivory">
      <Navbar />

      {!result && (
        <>
          <Hero />
          <CuriositySection />
          <section className="bg-[#DFE7D9] py-20" id="advisor"><div className="mx-auto grid max-w-6xl items-center gap-10 px-6 md:grid-cols-2"><div><p className="text-xs font-semibold uppercase tracking-[.25em] text-earth">The shampoo advisor</p><h2 className="mt-4 font-serif text-5xl leading-none text-forest">Too many shampoos. <em>Not enough clarity.</em></h2><p className="mt-6 max-w-lg text-base leading-relaxed text-charcoal/75">Explore how your hair, scalp, lifestyle and budget can guide a shampoo choice. Free, with no account required.</p><p className="mt-4 text-sm text-earth">{CATALOGUE_COUNT} shampoos from {CATALOGUE_RETAILER}, with full ingredient lists and dated prices.</p><Link href="/shampoo-advisor" className="mt-8 inline-flex rounded-full bg-forest px-8 py-4 text-sm font-semibold text-ivory hover:bg-sage">Find My Shampoo →</Link></div><div className="rounded-[2rem] border border-forest/15 bg-ivory/70 p-8"><p className="font-serif text-4xl leading-tight text-forest">Every suggestion shows its source.</p><p className="mt-5 text-sm leading-relaxed text-muted">From everyday care to fragrance-free options. Understand why a shampoo appears, compare its ingredients, then check the retailer’s latest offer.</p><Link href="/catalogue" className="mt-6 inline-block text-sm font-semibold text-forest underline underline-offset-4">Browse all {CATALOGUE_COUNT} shampoos ↗</Link></div></div></section>
          <ProductScanner />
        </>
      )}

      {result && (
        <div className="pt-20">
          <div className="bg-ivory py-8 text-center">
            <button
              onClick={reset}
              className="inline-flex items-center gap-2 text-sm text-muted underline underline-offset-4 decoration-muted/30 transition-colors hover:text-charcoal"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
              </svg>
              Scan another product
            </button>
          </div>

          {previewUrl && (
            <div className="bg-cream py-8 text-center">
              <div className="mx-auto h-40 w-28 overflow-hidden rounded-sm border border-sage/10">
                <img
                  src={previewUrl}
                  alt="Your scanned product"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          )}

          <div id="result"><ProductResultView key={result.name} product={result} /></div>
          <div className="bg-[#DFE7D9] py-12 text-center"><p className="text-xs font-semibold uppercase tracking-[.25em] text-earth">Scan check</p><h2 className="mt-3 font-serif text-4xl text-forest">Does it suit your hair?</h2><p className="mx-auto mt-3 max-w-xl px-6 text-sm text-muted">Answer 15 quick questions and get a match score for this shampoo. If it isn&apos;t a good fit, we&apos;ll suggest better ones.</p><div className="mt-6 flex flex-wrap justify-center gap-3"><Link href="/shampoo-advisor?check=scan" className="inline-flex rounded-full bg-forest px-7 py-3 text-sm font-semibold text-ivory hover:bg-sage">Check my match →</Link><Link href="/shampoo-advisor" className="inline-flex rounded-full border border-forest px-7 py-3 text-sm text-forest">Or browse the shampoo advisor</Link></div></div>
        </div>
      )}

      <HowItWorks />
      <About />
      <Footer />
      <StickyMobileCTA />
    </div>
  );
}
