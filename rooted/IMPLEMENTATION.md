# ROOTED implementation status

## Available locally

- The scanner shows its free ingredient result without a lead form. It checks JPG/PNG file signatures and does not save uploaded originals to a public bucket. Images are still sent to the configured vision provider for analysis. The latest scanned shampoo and its label text are kept in this browser so the scan check can reuse them.
- The shampoo advisor has 15 one-question screens, each option drawn as an illustration, with hints and a “Not sure? How to tell” guide. It includes review and editing, local draft recovery, a server-validated matching endpoint, an explicit no-match state, and 402 Watsons Malaysia listings with online source evidence, checked on 5 December 2026. Prices, sizes and formulations are retailer snapshots; they have not been checked against physical bottles or branch stock. The app reads the bundled versioned catalogue, not Supabase.
- The scan check scores a scanned bottle against the same 15 answers. `/api/match` recognises a catalogue product from its brand and name when possible, otherwise reads the label ingredients and marketing text, applies the same hard exclusions and returns a 0–100 fit score with reasons. If the fit is weak it suggests up to three better matches from all 672 listings across Watsons and Guardian. The scanned product stays in browser storage; no account is needed.
- `/pitch` serves the static Three.js pitch film from `public/pitch`. It is separate from the Next.js app and does not affect the advisor. Sound files are optional; the page stays silent until the Epidemic Sound tracks are added.
- Email OTP account UI and authenticated save/list/delete endpoints are present. The server checks each Supabase access token with `auth.getUser`, derives the user ID from it, and filters each operation by that ID. The included migration enables RLS for saved profiles and removes public access to legacy tables. Apply and test the migration before turning on accounts.
- The RM10 path is paused in production. The old Billplz code has not been validated against the provider's callback signature or amount and bill ID mapping. Development confirmation is blocked in production. No customer should be charged until the adapter is replaced and tested in Billplz sandbox.

## Setup

1. Install dependencies with a working npm installation, then run `npm run dev` from this directory. The app is Next.js 16.4.6, React 19.2.8 and Supabase JS 2.112.3.
2. For scanner analysis, set `NVIDIA_API_KEY`, or set `SCANNER_API_BASE`, `SCANNER_API_KEY` and `SCANNER_MODEL` for an OpenAI-compatible provider. Uploaded images are processed by that provider; disclose this in a completed privacy notice before launch.
3. For account saving, configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. The service key must stay server side. Configure Supabase's email template to send `{{ .Token }}` as a one-time code, set allowed redirect URLs, email delivery, and rate limits. The public anon key is not a secret.
4. Back up the database and apply `supabase/migrations/202609230001_advisor_security.sql`, `supabase/migrations/202609230002_shampoo_catalogue.sql` and `supabase/migrations/202612050001_retailer_listings.sql`. Then regenerate and apply `supabase/seed_shampoos.sql`. Existing schema in `src/lib/schema.sql` must already be present. Confirm each role's select, insert, update and delete permissions in a staging Supabase project before production.
5. `APP_URL` and Billplz credentials are intentionally insufficient to turn on production checkout. Payment needs a new, verified provider adapter.

## Consultation question purpose

The consultation is for product guidance, not research. Selected concerns, strand thickness, length, post-wash feel, scalp, oil timing, treatments, heat and texture influence matching to published claims. Curly or coily texture, sweat, head coverings and long hair also shape routine notes. Fragrance preference changes ordering; known fragrance sensitivity and regular listed prices set exclusions. “None” is exclusive wherever shown. The current consultation does not collect optional formulation research responses. Scores compare answers with what a product is marketed for and what its published ingredient list contains; they are not a prediction of how a product will perform.

## Sourced catalogue and database

The catalogues are generated from retailer snapshots in `data-src/`. `node scripts/build-catalogue.mjs` writes:

- `src/data/shampoos.my.json` — 402 Watsons Malaysia listings, used by the advisor and `/catalogue`.
- `src/data/shampoos.all.json` — 672 listings (402 Watsons, 270 Guardian), used for scan alternatives.
- `src/data/catalogue-meta.json` — counts and observation dates small enough for client pages.

The current version is `my-2026-12-05-v3`, observed on 5 December 2026. Tags are inferred from each product's name, retailer description and anti-dandruff actives, so they describe how a product is marketed, not how well it works. Fragrance is inferred from the ingredient list or a fragrance-free claim. Records use the `retailer-listing` status to distinguish them from hand-reviewed formulations. IDs are generated from brand and product name; the build deduplicates sizes of the same formula within a retailer.

To provision a database, back up the target and apply the three migrations above, then `supabase/seed_shampoos.sql` in Supabase's SQL editor or migration workflow. The catalogue migration is independent of legacy product data. It creates product, formulation and retailer-listing tables with public read access only to published records; client writes are denied. The seed contains the Watsons advisor catalogue only. Regenerate it with `node scripts/catalogue-seed.mjs` after every catalogue build and source review; re-running upserts the same IDs. Applying the seed does not switch application reads to Supabase; that requires an explicit repository adapter and integration tests. No hosted database was modified during this task.

Do not mix this generated catalogue with legacy development recommendation fixtures. Never publish a service-role key. Refer to WEBSITE_REVIEW.md for sourcing limitations and IMAGE_PROVENANCE.md for artwork provenance.

## Verification and release gates

- `node --test tests/advisor.test.mjs tests/analyze.test.mjs` (29 tests)
- `node node_modules/typescript/bin/tsc --noEmit`
- `node node_modules/eslint/bin/eslint.js src tests`
- `node node_modules/next/dist/bin/next build`

See WEBSITE_REVIEW.md for the latest checks and remaining release work. Hosted Supabase policies, the generated seed, email delivery, scanner-provider responses, the deployed Worker and payments have not been verified against deployed integrations.

Before a retailer pilot, obtain written permission to use the retailer's listings and agree scope; verify a sample of products against physical bottles and current branch stock; decide a price/formula review cadence; audit automatically inferred tags; add server-side rate limiting to `/api/advisor` and `/api/match` as well as the scanner; approve consent and retention wording; test backups and restoration; and complete a privacy and security review. Site visitors are a convenience sample, not representative of Malaysian consumers. Research participation, marketing and product testing need separate opt-in flows before collecting that data.

The Malaysian Personal Data Protection Commissioner's current guidance and the 2024 amendment need legal review before launch. Technical controls here do not establish legal compliance. Current reference: https://www.pdp.gov.my/ppdpv1/wp-content/uploads/2025/08/GP_DBN_ENG.pdf . Supabase passwordless guidance: https://supabase.com/docs/guides/auth/auth-email-passwordless . Billplz signature guidance: https://support.billplz.com/api .
