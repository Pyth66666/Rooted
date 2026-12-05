# Deploying ROOTED to Cloudflare Workers (free plan)

ROOTED runs as one Cloudflare Worker built with the OpenNext adapter. Supabase stays as the database and email sign-in for saved profiles. No D1 or R2 is needed yet.

## One-time setup

1. Log in to Cloudflare from this folder (opens your browser):

   ```
   npx wrangler login
   ```

2. Add the server secrets. Each command asks for the value; nothing is stored in the repo. `SCANNER_API_BASE` is the provider base URL ending in `/v1` (for example a LiteLLM proxy); leave the three scanner values unset to use NVIDIA with `NVIDIA_API_KEY`.

   ```
   npx wrangler secret put SCANNER_API_BASE
   npx wrangler secret put SCANNER_API_KEY
   npx wrangler secret put SCANNER_MODEL
   npx wrangler secret put SUPABASE_URL
   npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
   ```

3. For email sign-in, put `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local` **before building**. Next.js bakes `NEXT_PUBLIC_*` values into the page at build time, so they cannot be set as Worker secrets. Without them the advisor still works and account saving stays hidden.

4. Apply the Supabase migrations in `supabase/migrations/` and the seed in `supabase/seed_shampoos.sql` (Supabase dashboard → SQL editor). They have not been run against a hosted database yet. Regenerate the seed with `node scripts/catalogue-seed.mjs` after a catalogue rebuild.

## Deploy

```
npm run deploy
```

This builds with OpenNext and uploads the Worker. `npm run preview` runs the same build locally in Cloudflare's runtime.

## Version pins (do not loosen)

- `next` is pinned to exactly **16.4.6**. Next 16.5.0 builds, but every page returns 500 on Workers (`Dynamic require of "/.next/server/functions-config-manifest.json"`) with `@opennextjs/cloudflare` 1.20.19. Upgrade Next only after a newer adapter supports it, and check with `npm run preview` first.
- `eslint-config-next` matches the Next version.

## Limits and protection

| What | Setting | Where |
|---|---|---|
| Scanner rate limit | 5 scans per visitor IP per minute, then HTTP 429 | `ratelimits` in `wrangler.jsonc`, enforced in `src/app/api/analyze/route.ts` |
| Worker size | ~1.2 MiB gzip of the 3 MiB free cap | check with `npx wrangler deploy --dry-run` |
| Free plan requests | 100,000 per day | Cloudflare dashboard → Workers → Metrics |
| AI provider credits | no daily cap in code yet | set a budget or key limit at the provider (LiteLLM supports per-key budgets) |

The per-minute limit stops bursts, not a slow steady drain. A daily per-visitor cap needs storage (KV or D1); add it if scanner usage grows. A Cloudflare WAF rate-limiting rule on `/api/analyze` is a second layer you can add in the dashboard.

## Backups and restore

- **Code:** git. Roll back a bad deploy with `npx wrangler rollback`.
- **Catalogue:** `src/data/shampoos.my.json` is generated from the retailer snapshots in `data-src/` by `node scripts/build-catalogue.mjs`. Do not hand-edit it; rebuild, review the diff, then run `node scripts/catalogue-seed.mjs` for the database seed.
- **Saved profiles (Supabase):** the free plan has no point-in-time restore. Export the `advisor_profiles` table regularly (dashboard or `pg_dump`) until you move to a paid plan.

## Scaling

The Worker scales automatically. The likely bottlenecks are the free request quota (100k/day), AI provider credits on the scanner, and Supabase free-tier limits (database size, auth emails per hour). Watch those three before anything else.
