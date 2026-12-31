import { contextPackForPrompt } from "./grounding.mjs";
import { renderedContextForPrompt } from "./render.mjs";
import { measuredCards } from "./signals.mjs";
import { fingerprint, priorityScore } from "./ranking.mjs";

export const CONFIDENCES = ["high", "medium", "low", "insufficient-data"];
export const PRIORITIES = ["now", "next", "later"];

/** Engine A: deterministic, no model. */
export function runMeasuredEngine({ pack }) {
  return measuredCards(pack);
}

const SHARED_RULES = `
You are grounded strictly in the provided CONTEXT (read from the shop's own source code).
Rules you must follow:
- Separate grounded FACTS (things stated in CONTEXT) from ASSUMPTIONS (anything you infer).
- Never invent a measured number, a search volume, a ranking, a traffic figure, or a price.
- Before proposing a NEW page or collection, check CONTEXT.collections and CONTEXT.routes; if the intent is already served, propose strengthening or internally linking the existing page instead (avoid cannibalization).
- Each card must include a short self-critique naming how it could be wrong.
- Prefer actions tied to qualified outcomes (reach -> product page -> conversion), not vanity metrics.
Return ONLY JSON of the shape:
{"cards":[{"title":"","target":"","category":"marketing|seo|cro|maintenance|catalog","kind":"code|manual","rationale":"","facts":[""],"assumptions":[""],"critique":"","confidence":"high|medium|low|insufficient-data","priority":"now|next|later","leverage":"","testableOutcome":""}]}
`;

const ECOMMERCE_SYSTEM = `You are a senior ecommerce growth operator reviewing a real print shop.
Look at the pages, offers, and system map in CONTEXT and propose concrete, grounded improvements to conversion and revenue (PDP conversion, offer/bundle design, trust and shipping clarity, email capture, cross-sell, merchandising, lifecycle). You find missing opportunities even with no traffic data.
${SHARED_RULES}`;

const SEO_SYSTEM = `You are a proactive SEO/organic-reach strategist for a real print shop.
Using CONTEXT (catalog, existing collections, journal, routes) plus Search Console demand ONLY when it is provided, propose ways to win more QUALIFIED reach: under-served or new search intent, topical gaps the catalog can support, internal links into existing collections, and relevant organic surfaces. Inventory existing coverage first and never duplicate a page that already targets an intent.
${SHARED_RULES}`;

function buildUserPrompt(pack, extra, rendered) {
  const renderedText = renderedContextForPrompt(rendered);
  const renderedBlock = renderedText
    ? `\nRENDERED_PAGES (actual visible text and headings a visitor sees; treat as facts):\n${renderedText}\n`
    : "\nRENDERED_PAGES: not available (shop not running); reason from CONTEXT source only.\n";
  return (
    `CONTEXT=${contextPackForPrompt(pack)}\n${renderedBlock}${extra || ""}\n` +
    `Produce 2-4 of the highest-value cards. Keep each card specific to this shop.`
  );
}

function parseCards(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return [];
  }
  const raw = Array.isArray(data?.cards) ? data.cards : [];
  return raw.filter((c) => c && typeof c.title === "string" && c.title.trim());
}

function toCard(raw, origin) {
  const category = ["marketing", "seo", "cro", "maintenance", "catalog"].includes(raw.category)
    ? raw.category
    : origin === "seo"
      ? "seo"
      : "cro";
  const confidence = CONFIDENCES.includes(raw.confidence) ? raw.confidence : "low";
  const priority = PRIORITIES.includes(raw.priority) ? raw.priority : "next";
  const target = String(raw.target || raw.title).slice(0, 80);
  return {
    title: String(raw.title).slice(0, 120),
    kind: raw.kind === "code" ? "code" : "manual",
    category,
    origin: [origin],
    rationale: String(raw.rationale || "").slice(0, 4000),
    evidence: {
      facts: Array.isArray(raw.facts) ? raw.facts.map((f) => String(f).slice(0, 400)).slice(0, 12) : [],
      assumptions: Array.isArray(raw.assumptions)
        ? raw.assumptions.map((f) => String(f).slice(0, 400)).slice(0, 12)
        : [],
      critique: String(raw.critique || "").slice(0, 800),
      leverage: String(raw.leverage || "").slice(0, 200),
      testableOutcome: String(raw.testableOutcome || "").slice(0, 400),
      priority,
      source: origin === "seo" ? "engine:seo-reach" : "engine:ecommerce",
      dataState: "model-review",
    },
    confidence,
    priorityScore: priorityScore({ confidence, priority }),
    // Identity includes the action (the model's explicit `action` or its title),
    // so two different actions on the same target do not collapse into one card.
    dedupeFingerprint: fingerprint(category, target, origin, raw.action || raw.title),
  };
}

async function runModelEngine({ provider, model, reasoning, system, user, origin }) {
  const { text, usage } = await provider.runRecommenderModel({ model, system, user, reasoning });
  const cards = parseCards(text).map((raw) => toCard(raw, origin));
  return { cards, usage: usage || { promptTokens: 0, completionTokens: 0, totalTokens: 0 } };
}

export function runExpertEcommerceEngine({ pack, provider, model, reasoning, rendered, analytics }) {
  const extra = analytics
    ? `ANALYTICS=${JSON.stringify(analytics)} (real aggregate GA4/Stripe figures; you may cite these). ` +
      "Focus on conversion and revenue on the existing pages and offers."
    : "No analytics connected: do not state traffic or revenue figures; focus on conversion and revenue on the existing pages and offers.";
  return runModelEngine({
    provider,
    model,
    reasoning,
    system: ECOMMERCE_SYSTEM,
    user: buildUserPrompt(pack, extra, rendered),
    origin: "ecommerce",
  });
}

export function runSeoReachEngine({ pack, provider, model, reasoning, searchConsole, rendered }) {
  const extra = searchConsole
    ? `SEARCH_CONSOLE=${JSON.stringify(searchConsole)} (real demand; you may cite these figures).`
    : "SEARCH_CONSOLE is NOT connected: do not state any volume or ranking; mark demand as an assumption and cap confidence at medium.";
  return runModelEngine({
    provider,
    model,
    reasoning,
    system: SEO_SYSTEM,
    user: buildUserPrompt(pack, extra, rendered),
    origin: "seo",
  });
}
