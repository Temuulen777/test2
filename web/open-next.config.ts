import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Pages are built ahead of time and served from Cloudflare's edge (Ulaanbaatar included).
// Add an R2 incremental cache here later if pages start to revalidate.
export default defineCloudflareConfig({});
