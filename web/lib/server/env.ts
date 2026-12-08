import "server-only";
// Secrets live in Cloudflare (`wrangler secret put …`) and in .dev.vars for local work. Never in the browser.
type Name = "BYL_TOKEN" | "BYL_PROJECT_ID" | "BYL_WEBHOOK_SECRET" | "BYL_TEST_MODE" | "SUPABASE_URL" | "SUPABASE_SERVICE_ROLE_KEY" | "SITE_URL"
  | "POCKET_CLIENT_ID" | "POCKET_CLIENT_SECRET" | "POCKET_TERMINAL_ID" | "POCKET_ENV"; // POCKET_ENV=staging for the test hosts

export const env = (name: Name) => process.env[name] || "";

export const paymentsReady = () =>
  !!(env("BYL_TOKEN") && env("BYL_PROJECT_ID") && env("SUPABASE_URL") && env("SUPABASE_SERVICE_ROLE_KEY"));

/** BYL project still in Test mode: every payment is capped at 100₮, so we charge 100₮ and keep the real total in the database.
 *  Remove BYL_TEST_MODE from wrangler.jsonc when the project switches to Live. */
export const bylTestMode = () => env("BYL_TEST_MODE") === "1";
