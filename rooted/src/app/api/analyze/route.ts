// knownText: the model sometimes writes "Not visible in photo" instead of leaving a field empty.
import { knownText } from "../../../lib/pending-scan.ts";
import type { ProductResult } from "@/lib/types";

export const maxDuration = 120;

const CATEGORIES = [
  "HYDRATING",
  "CONDITIONING",
  "CLEANSING",
  "BOTANICAL",
  "FRAGRANCE",
  "PRESERVATIVE",
] as const;
type Category = (typeof CATEGORIES)[number];


const PROMPT = `You are a haircare product analyst. Analyze the hair product label in this photo.

1. Read the product name, brand, and category (e.g. Shampoo, Conditioner, Hair Oil, Serum, Mask). Often only the ingredient side of the bottle is photographed: if the name or brand is not printed in the photo, return an empty string for it. Never write a placeholder such as "Not visible" or "Unknown".
2. Write out the ingredient list into ingredientsText, in the order printed, separated by commas. Ingredient print is usually tiny and a little blurry; that is expected, so read it closely and give your best reading of every ingredient rather than leaving the list empty. Small print often confuses similar letters (l/I/1, rn/m, cl/d, O/0), so check each name against real INCI ingredient names. Put [unclear] only in place of a single word you cannot make out at all. Do not add ingredients that are not printed. Leave ingredientsText empty only if no ingredient list is in the photo, and say so in the summary.
3. For each ingredient in ingredientsText (skip [unclear] ones), categorize it and explain what it does for hair in simple, honest language. Never make medical claims. Use hedged language ("may help", "commonly used").
4. Write a short summary of what the product appears designed for, list who it may be best for, and anything worth considering/caution.

Respond in JSON only.`;

const responseSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    name: { type: "string" },
    brand: { type: "string" },
    category: { type: "string" },
    summary: { type: "string" },
    bestFor: { type: "array", items: { type: "string" } },
    consider: { type: "array", items: { type: "string" } },
    ingredientsText: { type: "string" },
    ingredients: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          name: { type: "string" },
          category: { type: "string", enum: [...CATEGORIES] },
          description: { type: "string" },
          detail: { type: "string" },
        },
        required: ["name", "category", "description", "detail"],
      },
    },
  },
  required: [
    "name",
    "brand",
    "category",
    "summary",
    "bestFor",
    "consider",
    "ingredientsText",
    "ingredients",
  ],
};

type Limiter = { limit(options: { key: string }): Promise<{ success: boolean }> };

// Returns false when the visitor is over the scanner limit. Outside Cloudflare
// (tests, plain `next start`) there is no binding, so requests are allowed.
async function withinScanLimit(request: Request): Promise<boolean> {
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const { env } = await getCloudflareContext({ async: true });
    const limiter = (env as unknown as { SCAN_LIMITER?: Limiter }).SCAN_LIMITER;
    if (!limiter) return true;
    const key = request.headers.get("cf-connecting-ip") || "unknown";
    return (await limiter.limit({ key })).success;
  } catch {
    return true;
  }
}

export async function POST(request: Request) {
  if (!(await withinScanLimit(request))) {
    return Response.json(
      { error: "You have scanned several photos in a short time. Please wait a minute and try again." },
      { status: 429 }
    );
  }
  // Any OpenAI-compatible vision endpoint (NVIDIA by default, or a LiteLLM proxy).
  // SCANNER_API_BASE is the base URL ending in /v1; SCANNER_API_KEY and SCANNER_MODEL go with it.
  const apiKey = process.env.SCANNER_API_KEY || process.env.NVIDIA_API_KEY;
  const apiBase = (process.env.SCANNER_API_BASE || "https://integrate.api.nvidia.com/v1").replace(/\/+$/, "");
  const model = process.env.SCANNER_MODEL || process.env.NVIDIA_MODEL || "meta/llama-3.2-90b-vision-instruct";
  if (!apiKey) {
    return Response.json(
      { error: "Photo analysis is temporarily unavailable." },
      { status: 500 }
    );
  }

  let file: File;
  try {
    const formData = await request.formData();
    const f = formData.get("image");
    if (!(f instanceof File)) throw new Error();
    file = f;
  } catch {
    return Response.json({ error: "No image provided." }, { status: 400 });
  }

  if (file.size > 10 * 1024 * 1024) {
    return Response.json({ error: "Image too large (max 10MB)." }, { status: 400 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const png = bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (!((file.type === "image/jpeg" && jpeg) || (file.type === "image/png" && png))) {
    return Response.json({ error: "Choose a valid JPG or PNG photo." }, { status: 400 });
  }
  const content = [
    { type: "text", text: PROMPT + "\nReturn one JSON object matching this schema, without markdown: " + JSON.stringify(responseSchema) },
    { type: "image_url", image_url: { url: `data:${file.type};base64,${bytes.toString("base64")}` } },
  ];

  let data: unknown;
  try {
    let res: Response | undefined;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        res = await fetch(
      `${apiBase}/chat/completions`,
      {
        method: "POST",
        signal: AbortSignal.timeout(50000),
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content }],
          stream: false,
          // Newer GPT-style models behind a proxy accept only the default temperature.
          ...(process.env.SCANNER_API_BASE ? {} : { temperature: 0.2 }),
          max_tokens: 6000,
        }),
      }
    );
        if (![502, 503, 504].includes(res.status) || attempt === 1) break;
        await res.body?.cancel();
      } catch (error) {
        if (attempt === 1 || (error instanceof Error && error.name === "TimeoutError")) throw error;
      }
    }

    if (!res) throw new Error("No response from photo service.");
    if (!res.ok) {
      await res.body?.cancel();
      console.error("Scanner provider error:", res.status);
      return Response.json(
        { error: res.status === 429
          ? "The photo service has reached its request limit. Please try again later."
          : [401, 403].includes(res.status)
            ? "Photo analysis is not configured correctly. Please contact ROOTED."
            : "Photo analysis is temporarily unavailable. Please try again shortly, or explore the free shampoo advisor." },
        { status: 502 }
      );
    }

    data = await res.json();
  } catch (err) {
    console.error("Analyze route error:", err);
    return Response.json({ error: "Could not reach AI service." }, { status: 502 });
  }

  const response = data as { choices?: { finish_reason?: string; message?: { content?: string } }[] } | null;
  const choice = response?.choices?.[0];
  if (choice?.finish_reason !== "stop") {
    return Response.json({ error: "Could not finish reading the label. Please try a clearer photo." }, { status: 422 });
  }
  const reply = choice.message?.content;
  const text = typeof reply === "string" ? reply.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "") : "";

  if (!text) {
    return Response.json(
      { error: "Could not read the label clearly. Try a sharper photo." },
      { status: 422 }
    );
  }

  let parsed: Partial<ProductResult>;
  try {
    parsed = JSON.parse(text);
  } catch {
    return Response.json({ error: "Unexpected AI output." }, { status: 502 });
  }

  // A photo of just the ingredient side has no name, which is fine: the ingredients are what matter.
  if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.ingredients)
    || (!knownText(parsed.name) && parsed.ingredients.length === 0 && !knownText((parsed as { ingredientsText?: unknown }).ingredientsText))) {
    return Response.json(
      { error: "Could not find a product label in the photo." },
      { status: 422 }
    );
  }

  const transcript = (parsed as { ingredientsText?: unknown }).ingredientsText;
  const result: ProductResult = {
    name: knownText(parsed.name).slice(0, 200),
    brand: knownText(parsed.brand).slice(0, 100),
    category: knownText(parsed.category).slice(0, 100),
    summary: String(parsed.summary ?? "").slice(0, 3000),
    bestFor: (Array.isArray(parsed.bestFor) ? parsed.bestFor : []).slice(0, 8).map((s) => String(s).slice(0, 300)),
    consider: (Array.isArray(parsed.consider) ? parsed.consider : []).slice(0, 8).map((s) => String(s).slice(0, 300)),
    ingredients: parsed.ingredients
      .filter((i) => i && typeof i.name === "string")
      .slice(0, 30)
      .map((i) => ({
        name: String(i.name).slice(0, 200),
        category: (CATEGORIES as readonly string[]).includes(i.category)
          ? (i.category as Category)
          : "UNCLASSIFIED",
        description: String(i.description ?? "").slice(0, 800),
        detail: String(i.detail ?? "").slice(0, 2500),
      })),
    // Word-for-word transcription from the label, for manual review/correction.
    ingredientsRaw: (typeof transcript === "string" && transcript.trim()
      ? transcript
      : parsed.ingredients.filter((i) => i && typeof i.name === "string").map((i) => String(i.name)).join(", ")
    ).trim().slice(0, 5000),
  };
  // ponytail: heuristic low-confidence — model gives no numeric OCR confidence;
  // flag when few ingredients or a telling summary. Replace with a real OCR
  // confidence source when the vision pipeline adds one.
  result.lowConfidence =
    (result.ingredients.length > 0 && result.ingredients.length <= 4) ||
    !result.ingredientsRaw ||
    /\[unclear\]/i.test(result.ingredientsRaw) ||
    /could not|cannot read|unable to read|blurr/i.test(result.summary);

  return Response.json(result);
}
