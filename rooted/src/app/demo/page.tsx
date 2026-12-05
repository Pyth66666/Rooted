import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ProductResult from "@/components/ProductResult";
import { MOCK_PRODUCT } from "@/lib/mock-data";

export const metadata = { title: "Sample product result | ROOTED" };

const sample = {
  ...MOCK_PRODUCT,
  ingredientsRaw: MOCK_PRODUCT.ingredients.map((ingredient) => ingredient.name).join(", "),
};

export default function DemoPage() {
  return (
    <div className="min-h-screen bg-ivory">
      <Navbar />
      <main className="pt-24 sm:pt-28">
        <div className="mx-auto max-w-3xl px-6 lg:px-8">
          <div className="rounded-2xl border border-sage/20 bg-cream px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-[.2em] text-forest">Sample result · presentation demo</p>
            <p className="mt-2 text-sm text-muted">An illustrative product breakdown, preloaded for this demonstration.</p>
          </div>
        </div>
        <ProductResult product={sample} />
        <div className="mx-auto flex max-w-3xl flex-wrap gap-4 px-6 pb-16 lg:px-8">
          <Link href="/shampoo-advisor" className="rounded-full bg-forest px-7 py-3 text-sm text-ivory">Find my shampoo →</Link>
          <Link href="/catalogue" className="rounded-full border border-sage/30 px-7 py-3 text-sm text-forest">Browse the catalogue</Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
