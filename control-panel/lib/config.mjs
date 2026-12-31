import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const LIB_DIR = fileURLToPath(new URL(".", import.meta.url));
export const PANEL_ROOT = join(LIB_DIR, "..");

/**
 * Load KEY=VALUE pairs from a local .env file into process.env without
 * overwriting anything already set. Never throws if the file is absent.
 */
export function loadLocalEnv(path = join(PANEL_ROOT, ".env")) {
  if (!existsSync(path)) return;
  const text = readFileSync(path, "utf8");
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
}

export function envValue(name) {
  const v = process.env[name];
  return typeof v === "string" ? v.trim() : "";
}

export function envBool(name, fallback = false) {
  const v = envValue(name).toLowerCase();
  if (!v) return fallback;
  return v === "1" || v === "true" || v === "yes" || v === "on";
}

export function envNum(name, fallback) {
  const v = envValue(name);
  if (!v) return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export const DEFAULT_REPO = "https://github.com/dlarbi/ring-cards";

/**
 * Verified live on 2026-12-31 against GET https://api.openai.com/v1/models
 * (envelope `data[]`) and GET https://api.cursor.com/v1/models (envelope
 * `items[]`, 60 models). Not an invented identifier. Change it only to another
 * id the provider actually lists; the Config page verifies before any spend.
 */
export const DEFAULT_RECOMMENDER_MODEL = "gpt-6.3-astra";
export const DEFAULT_HANDOFF_MODEL = "gpt-6.3-astra";
export const DEFAULT_RECOMMENDER_REASONING = "high";

export function recommenderModel() {
  return envValue("RECOMMENDER_MODEL") || DEFAULT_RECOMMENDER_MODEL;
}
export function recommenderReasoning() {
  return envValue("RECOMMENDER_REASONING") || DEFAULT_RECOMMENDER_REASONING;
}
export function handoffDefaultModel() {
  return envValue("CURSOR_HANDOFF_MODEL") || DEFAULT_HANDOFF_MODEL;
}
export function shopRepoUrl() {
  return envValue("SHOP_REPO_URL") || DEFAULT_REPO;
}

/** Model-backed engines (ecommerce + SEO) are first-class and on by default. */
export function recommenderEnabled() {
  return envBool("RECOMMENDER_ENABLED", true);
}

/**
 * Approved cadence: measured data collects daily; the model (expert) engines
 * run weekly, or sooner when the shop context changes. Days between unattended
 * model runs. User-triggered Refresh ignores this.
 */
export function expertIntervalDays() {
  return envNum("RECOMMENDER_EXPERT_INTERVAL_DAYS", 7);
}

/** Bounded spend controls. All caps are local and configurable. */
export function maxTokensPerRun() {
  return envNum("RECOMMENDER_MAX_TOKENS_PER_RUN", 120_000);
}
export function maxRunsPerDay() {
  return envNum("RECOMMENDER_MAX_RUNS_PER_DAY", 8);
}
/**
 * Optional price per 1M tokens, purely for an on-screen cost estimate. Default
 * 0 means "no dollar figure shown" — we never invent a price.
 */
export function pricePerMillionTokens() {
  return envNum("RECOMMENDER_PRICE_PER_MTOK_USD", 0);
}

export function cursorApiKey() {
  return envValue("CURSOR_API_KEY");
}
export function openaiApiKey() {
  return envValue("OPENAI_API_KEY");
}

/* ---- Read-only analytics connectors (all optional) ---- */
export function ga4PropertyId() {
  return envValue("GA4_PROPERTY_ID");
}
export function searchConsoleSite() {
  return envValue("SEARCH_CONSOLE_SITE");
}
export function stripeReadonlyKey() {
  return envValue("STRIPE_READONLY_KEY");
}
/** Inline service-account JSON or a path to it; shared by GA4 + Search Console. */
export function googleServiceAccountJson() {
  return envValue("GOOGLE_SERVICE_ACCOUNT_JSON");
}
export function googleServiceAccountPath() {
  return envValue("GOOGLE_APPLICATION_CREDENTIALS");
}
/** Base URL for the rendered-pages collector. Unset = rendered layer disabled. */
export function shopBaseUrl() {
  return envValue("SHOP_BASE_URL");
}
/** Matched-baseline window length, in days (current vs prior equal window). */
export function baselineWindowDays() {
  return envNum("BASELINE_WINDOW_DAYS", 28);
}
/** Minimum sessions/clicks/orders before an auto before/after outcome is trusted. */
export function minOutcomeSampleSize() {
  return envNum("OUTCOME_MIN_SAMPLE", 100);
}

/** Resolved SQLite path. Override with CONTROL_PANEL_DB_PATH (used by tests). */
export function dbPath() {
  return envValue("CONTROL_PANEL_DB_PATH") || join(PANEL_ROOT, "data", "proposals.sqlite");
}
