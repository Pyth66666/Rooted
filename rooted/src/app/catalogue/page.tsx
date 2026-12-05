import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ShampooCard from "@/components/ShampooCard";
import { SHAMPOOS, CATALOGUE_COUNT, CATALOGUE_CHECKED } from "@/lib/advisor";
import { CATALOGUE_RETAILER } from "@/lib/catalogue-meta";

export const metadata = { title: "Shampoo catalogue · Watsons Malaysia | ROOTED", description: `Explore ${CATALOGUE_COUNT} shampoos sold at Watsons Malaysia, with full ingredient lists and dated prices.` };

const FILTERS: [string, string][] = [["hairfall", "Hair fall"], ["flakes", "Dandruff"], ["oil", "Oily roots"], ["moisture", "Dryness"], ["frizz", "Frizz & smooth"], ["damage", "Damage"], ["volume", "Volume"], ["comfort", "Sensitive scalp"], ["colour", "Coloured hair"], ["headwear", "Hijab"], ["curly", "Curly"]];
const PAGE = 48;

export default async function CataloguePage({ searchParams }: { searchParams: Promise<{ concern?: string; all?: string }> }) {
  const { concern = "", all } = await searchParams;
  const active = FILTERS.some(([k]) => k === concern) ? concern : "";
  const list = (active ? SHAMPOOS.filter((p) => p.tags.includes(active)) : SHAMPOOS).toSorted((a, b) => (b.meta.reviews ?? 0) - (a.meta.reviews ?? 0));
  const shown = all ? list : list.slice(0, PAGE);
  const chip = (on: boolean) => `rounded-full border px-4 py-2 text-sm ${on ? "border-forest bg-forest text-ivory" : "border-sage/25 bg-white/70 text-forest hover:border-forest"}`;
  return <div className="min-h-screen bg-ivory"><Navbar /><main className="mx-auto max-w-6xl px-6 pb-20 pt-32">
    <p className="text-xs font-semibold uppercase tracking-[.2em] text-earth">Shampoo catalogue · {CATALOGUE_RETAILER}</p>
    <h1 className="mt-4 max-w-3xl font-serif text-5xl text-forest sm:text-6xl">Real products.<br /><em>Room to look closer.</em></h1>
    <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted">{CATALOGUE_COUNT} shampoos sold at {CATALOGUE_RETAILER}, with ingredient lists and prices as published on its website, checked {CATALOGUE_CHECKED}.</p>
    <div className="my-8 rounded-2xl bg-cream p-5 text-sm leading-relaxed text-charcoal">What each shampoo is “for” is read from its product name and the retailer’s description, so it describes how it is marketed, not how well it works. Formulas and prices change; stock and branch availability are not live.</div>
    <Link href="/shampoo-advisor" className="mb-8 inline-flex rounded-full bg-forest px-7 py-3 text-sm font-semibold text-ivory">Find my match in 15 questions →</Link>
    <nav aria-label="Filter by concern" className="mb-6 flex flex-wrap gap-2"><Link href="/catalogue" className={chip(!active)}>All</Link>{FILTERS.map(([k, label]) => <Link key={k} href={`/catalogue?concern=${k}`} className={chip(active === k)}>{label}</Link>)}</nav>
    <p className="mb-6 text-sm text-muted">Showing {shown.length} of {list.length}{active ? ` marketed for ${FILTERS.find(([k]) => k === active)?.[1].toLowerCase()}` : ""}, most-reviewed first.</p>
    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{shown.map((p) => <ShampooCard key={p.id} product={p} />)}</div>
    {shown.length < list.length && <div className="mt-10 text-center"><Link href={`/catalogue?${active ? `concern=${active}&` : ""}all=1`} className="rounded-full border border-forest px-7 py-3 text-sm text-forest">Show all {list.length}</Link></div>}
  </main><Footer /></div>;
}
