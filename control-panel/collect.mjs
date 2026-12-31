#!/usr/bin/env node
/**
 * Headless collector for Windows Task Scheduler. Runs the recommendation pass
 * and writes to the local SQLite board with no browser and no web server open.
 * It only runs when executed directly, never as a side effect of importing a
 * module, so the server never spends on startup.
 *
 * Approved cadence on the unattended path: measured engines run every time
 * (free); the model (expert) engines run weekly or on a substantive shop
 * change, never every scheduled day. A billed model job is never enabled
 * silently: it runs only when --with-experts is passed AND an OpenAI key is set.
 *
 * Usage:
 *   node collect.mjs                 # measured-only (default, zero model spend)
 *   node collect.mjs --with-experts  # allow experts, gated to weekly/on-change
 *   node collect.mjs --no-model      # explicit measured-only (same as default)
 */
import {
  loadLocalEnv,
  baselineWindowDays,
  cursorApiKey,
  expertIntervalDays,
  ga4PropertyId,
  googleServiceAccountJson,
  googleServiceAccountPath,
  maxRunsPerDay,
  maxTokensPerRun,
  minOutcomeSampleSize,
  openaiApiKey,
  recommenderEnabled,
  recommenderModel,
  recommenderReasoning,
  searchConsoleSite,
  shopBaseUrl,
  stripeReadonlyKey,
} from "./lib/config.mjs";
import { getStore } from "./db.mjs";
import { buildConnectors } from "./lib/analytics.mjs";
import { gatherLiveInputs } from "./lib/gather.mjs";
import { computeOutcomes } from "./lib/outcomes.mjs";
import { buildContextPack } from "./lib/grounding.mjs";
import { liveProvider } from "./lib/providers.mjs";
import { acquireCollectLock, releaseCollectLock } from "./lib/lock.mjs";
import { runRecommendations } from "./lib/recommend.mjs";

/** Resolve the connector config block from env (no network, no secrets logged). */
export function connectorConfig() {
  return {
    ga4PropertyId: ga4PropertyId(),
    searchConsoleSite: searchConsoleSite(),
    stripeReadonlyKey: stripeReadonlyKey(),
    googleServiceAccountJson: googleServiceAccountJson(),
    googleServiceAccountPath: googleServiceAccountPath(),
    shopBaseUrl: shopBaseUrl(),
    baselineWindowDays: baselineWindowDays(),
    minOutcomeSampleSize: minOutcomeSampleSize(),
  };
}

/**
 * @param {object} opts
 * @param {boolean} [opts.allowModel] - may the model engines run at all (opt-in).
 * @param {boolean} [opts.enforceCadence] - gate experts to weekly/on-change (unattended).
 */
export async function collect({ allowModel = false, enforceCadence = true } = {}) {
  loadLocalEnv();
  const store = getStore();

  // Concurrency guard: never let two unattended passes run at once. The lease
  // self-expires so a crashed run cannot wedge the scheduler forever.
  const lock = acquireCollectLock(store);
  if (!lock.acquired) {
    return { skippedLock: true, lockHeldSince: lock.heldSince, measured: 0, ecommerce: 0, seo: 0, inserted: 0, updated: 0, tokens: 0, skipped: [`another collection is running (since ${lock.heldSince})`], errors: [] };
  }

  try {
    const key = openaiApiKey();
    const useModel = allowModel && recommenderEnabled() && !!key;
    const provider = useModel
      ? liveProvider({ openaiApiKey: key, cursorApiKey: cursorApiKey() })
      : null;

    const pack = buildContextPack();
    const cfg = connectorConfig();
    const live = await gatherLiveInputs({ cfg, pack });

    const result = await runRecommendations({
      store,
      provider,
      pack,
      config: {
        recommenderEnabled: recommenderEnabled(),
        recommenderModel: recommenderModel(),
        recommenderReasoning: recommenderReasoning(),
        maxRunsPerDay: maxRunsPerDay(),
        maxTokensPerRun: maxTokensPerRun(),
        cadence: { enforce: enforceCadence, intervalDays: expertIntervalDays() },
      },
      measuredExtra: live.measuredExtra,
      rendered: live.rendered,
      analytics: live.analytics,
      searchConsole: live.searchConsole,
    });
    result.connectorErrors = live.errors;

    // Auto before/after outcomes for measurable cards (uses the same connectors).
    try {
      const { connectors } = buildConnectors(cfg, {});
      if (Object.keys(connectors).length) {
        result.outcomes = await computeOutcomes({
          store,
          connectors,
          days: cfg.baselineWindowDays,
          minSample: cfg.minOutcomeSampleSize,
        });
      }
    } catch (e) {
      result.errors.push(`outcomes: ${e.message}`);
    }

    return result;
  } finally {
    releaseCollectLock(store, lock.token);
  }
}

const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  // Default is measured-only. Experts are opt-in and still cadence-gated.
  const allowModel = process.argv.includes("--with-experts") && !process.argv.includes("--no-model");
  collect({ allowModel, enforceCadence: true })
    .then((r) => {
      console.log(
        `[collect] done: measured=${r.measured} ecommerce=${r.ecommerce} seo=${r.seo} ` +
          `inserted=${r.inserted} updated=${r.updated} tokens=${r.tokens}`,
      );
      if (r.skipped.length) console.log(`[collect] skipped: ${r.skipped.join("; ")}`);
      if (r.errors.length) {
        console.error(`[collect] errors: ${r.errors.join("; ")}`);
        process.exitCode = 1;
      }
      process.exit(process.exitCode || 0);
    })
    .catch((error) => {
      console.error(`[collect] failed: ${error.message}`);
      process.exit(1);
    });
}
