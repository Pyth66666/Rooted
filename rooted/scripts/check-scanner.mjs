// Optional live check: sends a generated test label to the configured AI provider.
// Run with: node --env-file=.env.local scripts/check-scanner.mjs
import sharp from "sharp";
import { POST } from "../src/app/api/analyze/route.ts";

const image = await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="500"><rect width="1200" height="500" fill="white"/><g font-family="Arial" fill="black"><text x="50" y="100" font-size="52">TEST BRAND - Gentle Shampoo</text><text x="50" y="200" font-size="32">Ingredients: Aqua, Glycerin, Sodium Laureth Sulfate,</text><text x="50" y="250" font-size="32">Cocamidopropyl Betaine, Citric Acid, Sodium Benzoate.</text><text x="50" y="350" font-size="26">Synthetic label for software testing only.</text></g></svg>')).png().toBuffer();
const body = new FormData();
body.append("image", new File([image], "test-label.png", { type: "image/png" }));
const response = process.argv[2]
  ? await fetch(new URL("/api/analyze", process.argv[2]), { method: "POST", body })
  : await POST(new Request("http://localhost/api/analyze", { method: "POST", body }));
const result = await response.json();
console.log(JSON.stringify({ status: response.status, name: result.name, ingredients: result.ingredients?.map(i => i.name), error: result.error }));
if (!response.ok || !result.ingredients?.length) process.exitCode = 1;
