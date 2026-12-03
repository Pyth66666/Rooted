// ROOTED has no ISR or on-demand revalidation, so no incremental cache (and no R2 bucket) is needed.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({});
