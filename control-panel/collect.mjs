#!/usr/bin/env node
/**
 * Headless collector for Windows Task Scheduler. Runs the full recommendation
 * pass and writes to the local SQLite board with no browser and no web server
 * open. Safe to schedule daily. It only runs when executed directly, never as
 * a side effect of importing a module, so the server never spends on startup.
 *
 * Usage:
 *   node collect.mjs            # measured + model engines (if OPENAI key set)
 *   node collect.mjs --no-model # measured engines only, zero model spend
 */
import {
  loadLocalEnv,
  cursorApiKey,
  maxRunsPerDay,
  maxTokensPerRun,
  openaiApiKey,
  recommenderEnabled,
  recommenderModel,
  recommenderReasoning,
} from "./lib/config.mjs";
import { getStore } from "./db.mjs";
import { liveProvider } from "./lib/providers.mjs";
import { runRecommendations } from "./lib/recommend.mjs";

export async function collect({ allowModel = true } = {}) {
  loadLocalEnv();
  const store = getStore();
  const key = openaiApiKey();
  const useModel = allowModel && recommenderEnabled() && !!key;
  const provider = useModel
    ? liveProvider({ openaiApiKey: key, cursorApiKey: cursorApiKey() })
    : null;
  const result = await runRecommendations({
    store,
    provider,
    config: {
      recommenderEnabled: recommenderEnabled(),
      recommenderModel: recommenderModel(),
      recommenderReasoning: recommenderReasoning(),
      maxRunsPerDay: maxRunsPerDay(),
      maxTokensPerRun: maxTokensPerRun(),
    },
  });
  return result;
}

const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const allowModel = !process.argv.includes("--no-model");
  collect({ allowModel })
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
