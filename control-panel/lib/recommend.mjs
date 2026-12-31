import { buildContextPack, contextFingerprint } from "./grounding.mjs";
import { runExpertEcommerceEngine, runMeasuredEngine, runSeoReachEngine } from "./engines.mjs";
import { reconcile } from "./ranking.mjs";

const DAY_MS = 24 * 60 * 60 * 1000;
const META_LAST_MODEL_RUN = "model.lastRunAt";
const META_LAST_FINGERPRINT = "model.lastContextFingerprint";

function startOfTodayIso() {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d.toISOString();
}

/**
 * Decide whether the model (expert) engines are due under the approved cadence:
 * weekly, or whenever the shop context changed since the last model run. Only
 * enforced on the unattended path; a person pressing Refresh bypasses it.
 */
function expertsDue({ store, pack, intervalDays }) {
  const fingerprint = contextFingerprint(pack);
  const lastRun = store.getMeta(META_LAST_MODEL_RUN)?.value;
  const lastFingerprint = store.getMeta(META_LAST_FINGERPRINT)?.value;
  if (!lastRun) return { due: true, reason: "first model run", fingerprint };
  if (lastFingerprint && lastFingerprint !== fingerprint) {
    return { due: true, reason: "shop context changed since last model run", fingerprint };
  }
  const ageDays = (Date.now() - new Date(lastRun).getTime()) / DAY_MS;
  if (ageDays >= intervalDays) {
    return { due: true, reason: `>= ${intervalDays} days since last model run`, fingerprint };
  }
  const waitDays = Math.max(0, intervalDays - ageDays);
  return {
    due: false,
    reason: `experts not due (last run ${ageDays.toFixed(1)}d ago, no shop change; next in ~${waitDays.toFixed(1)}d)`,
    fingerprint,
  };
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
  measuredExtra = [],
  rendered = null,
  analytics = null,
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
    const all = [...runMeasuredEngine({ pack }), ...(Array.isArray(measuredExtra) ? measuredExtra : [])];
    result.measured = all.length;

    const enabled = config.recommenderEnabled !== false;
    if (!provider) result.skipped.push("model engines: no provider (OPENAI_API_KEY missing or disabled)");
    else if (!enabled) result.skipped.push("model engines: disabled by config");

    // Cadence gate: on the unattended path, experts run weekly or on a
    // substantive shop change, not every scheduled day. A person pressing
    // Refresh passes cadence.enforce = false and runs now.
    let cadenceOk = true;
    let cadenceFingerprint = null;
    if (provider && enabled && config.cadence?.enforce) {
      const decision = expertsDue({
        store,
        pack,
        intervalDays: config.cadence.intervalDays ?? 7,
      });
      cadenceOk = decision.due;
      cadenceFingerprint = decision.fingerprint;
      if (!decision.due) result.skipped.push(`model engines: ${decision.reason}`);
    }

    if (provider && enabled && cadenceOk) {
      const dayStart = startOfTodayIso();
      const runsToday = store.runsSince("recommendations", dayStart);
      const maxRuns = config.maxRunsPerDay ?? Infinity;
      if (runsToday > maxRuns) {
        result.skipped.push(`model engines: daily run cap reached (${maxRuns})`);
      } else {
        const model = config.recommenderModel;
        const reasoning = config.recommenderReasoning;
        for (const [name, run] of [
          ["ecommerce", () => runExpertEcommerceEngine({ pack, provider, model, reasoning, rendered, analytics })],
          ["seo", () => runSeoReachEngine({ pack, provider, model, reasoning, searchConsole, rendered })],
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
        if (result.modelRan) {
          store.setMeta(META_LAST_MODEL_RUN, new Date().toISOString());
          store.setMeta(META_LAST_FINGERPRINT, cadenceFingerprint ?? contextFingerprint(pack));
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
