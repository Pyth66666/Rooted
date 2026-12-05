// The scan check: how well a scanned shampoo fits the person's answers, and, when it is not a
// strong fit, the best alternatives from every retailer in the catalogue.
import { parseAdvisorAnswers, scoreScanned, recommendAlternatives, ADVISOR_VERSION } from "@/lib/advisor";

import { knownText } from "@/lib/pending-scan";

// Placeholders such as "Not visible in photo" count as missing.
const text = (v: unknown, max: number) => knownText(v).slice(0, max);

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") || 0) > 20000) return Response.json({ error: "Request too large." }, { status: 413 });
  let body: { answers?: unknown; product?: Record<string, unknown> };
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid request." }, { status: 400 }); }
  const answers = parseAdvisorAnswers(body.answers);
  if (!answers) return Response.json({ error: "Please review your answers." }, { status: 400 });
  const p = body.product ?? {};
  const product = { name: text(p.name, 200), brand: text(p.brand, 100), ingredients: text(p.ingredients, 6000), notes: text(p.notes, 1000) };
  if (!product.name && !product.ingredients) return Response.json({ error: "No scanned product." }, { status: 400 });
  if (!product.name) product.name = "Your shampoo";

  const scanned = scoreScanned(answers, product);
  const alternatives = recommendAlternatives(answers, scanned.catalogueMatch?.id)
    .filter((alt) => alt.score > scanned.match.score);
  return Response.json({ version: ADVISOR_VERSION, product, scanned, alternatives }, { headers: { "Cache-Control": "no-store" } });
}
