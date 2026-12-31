import { buildContextPack } from "./grounding.mjs";
import { runExpertEcommerceEngine, runMeasuredEngine, runSeoReachEngine } from "./engines.mjs";
import { reconcile } from "./ranking.mjs";

function startOfTodayIso() {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d.toISOString();
}

/**
 * Run the engines and write cards to the board. Engine A (measured) always
 * runs. The model-backed engines (B ecommerce, C SEO/reach) run only when a
 * provider is supplied, the feature is enabled, and the daily spend budget has
 * room. Nothing here runs on server startup; callers trigger it explicitly.
 */
export async function runRecommendations({
  store,
  provider = null,
  config = {},
  pack = buildContextPack(),
  searchConsole = null,
}) {
  const runId = store.startRun("recommendations");
  const result = {
    measured: 0,
    ecommerce: 0,
    seo: 0,
    modelRan: false,
    skipped: [],
    tokens: 0,
    errors: [],
  };
  try {
    const all = [...runMeasuredEngine({ pack })];
    result.measured = all.length;

    const enabled = config.recommenderEnabled !== false;
    if (!provider) result.skipped.push("model engines: no provider (OPENAI_API_KEY missing or disabled)");
    else if (!enabled) result.skipped.push("model engines: disabled by config");

    if (provider && enabled) {
      const dayStart = startOfTodayIso();
      const runsToday = store.runsSince("recommendations", dayStart);
      const maxRuns = config.maxRunsPerDay ?? Infinity;
      if (runsToday > maxRuns) {
        result.skipped.push(`model engines: daily run cap reached (${maxRuns})`);
      } else {
        const model = config.recommenderModel;
        const reasoning = config.recommenderReasoning;
        for (const [name, run] of [
          ["ecommerce", () => runExpertEcommerceEngine({ pack, provider, model, reasoning })],
          ["seo", () => runSeoReachEngine({ pack, provider, model, reasoning, searchConsole })],
        ]) {
          try {
            const { cards, usage } = await run();
            all.push(...cards);
            result[name] = cards.length;
            result.modelRan = true;
            result.tokens += usage.totalTokens || 0;
            store.logSpend({ engine: name, model, usage });
          } catch (error) {
            result.errors.push(`${name}: ${error.message}`);
          }
        }
      }
    }

    const reconciled = reconcile(all);
    let inserted = 0;
    let updated = 0;
    for (const card of reconciled) {
      const { inserted: wasNew } = store.upsertRecommendation(card);
      if (wasNew) inserted += 1;
      else updated += 1;
    }
    result.inserted = inserted;
    result.updated = updated;
    result.total = reconciled.length;

    const status = result.errors.length ? "partial" : "ok";
    store.finishRun(runId, {
      status,
      note: JSON.stringify({
        measured: result.measured,
        ecommerce: result.ecommerce,
        seo: result.seo,
        inserted,
        updated,
        tokens: result.tokens,
        skipped: result.skipped,
        errors: result.errors,
      }),
    });
    return result;
  } catch (error) {
    store.finishRun(runId, { status: "error", note: error.message });
    throw error;
  }
}
