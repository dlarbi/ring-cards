const state = {
  status: null,
  cards: [],
  starterLabels: ["copy", "catalog", "shipping"],
  cursorModels: [],
  handoffDefault: "gpt-6.3-astra",
  newLabels: [],
  filters: { category: "", origin: "", status: "active" },
};

const el = (id) => document.getElementById(id);

function api(path, options) {
  return fetch(path, { cache: "no-store", ...options }).then(async (res) => {
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  });
}

function text(tag, cls, content) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (content != null) node.textContent = content;
  return node;
}

/* ---------------- Status + config ---------------- */

async function loadStatus() {
  const { ok, data } = await api("/api/status");
  if (!ok) return;
  state.status = data;
  state.handoffDefault = data.handoff?.defaultModel || state.handoffDefault;
  renderStatus();
  renderSources();
}

function renderStatus() {
  const s = state.status;
  const grid = el("status-grid");
  grid.replaceChildren();
  const cell = (k, v) => {
    const c = text("div", "status-cell");
    c.append(text("span", "k", k), text("span", "v", v));
    grid.append(c);
  };
  cell("Cursor key", s.keys.cursor);
  cell("OpenAI key", s.keys.openai);
  cell("Recommender model", `${s.recommender.model} (${s.recommender.reasoning})`);
  cell("Model engines", s.recommender.enabled ? "on" : "off");
  const spend = s.spendToday;
  const usd = spend.estimatedUsd != null ? ` ~$${spend.estimatedUsd}` : "";
  cell("Spend today", `${spend.tokens.toLocaleString()} tok / ${spend.runs} runs${usd}`);
  cell(
    "Last run",
    s.lastRun ? `${s.lastRun.status} ${s.lastRun.finishedAt ? new Date(s.lastRun.finishedAt).toLocaleString() : ""}` : "never",
  );

  const allow = el("allow-model");
  const note = el("refresh-note");
  if (s.keys.openai !== "configured") {
    note.textContent = "OpenAI key missing: Refresh runs the free measured engine only (no cost).";
    note.classList.remove("cost-warn");
    if (allow) {
      allow.checked = false;
      allow.disabled = true;
    }
  } else {
    if (allow) allow.disabled = false;
    if (allow && allow.checked) {
      note.textContent =
        `Heads up: pressing Refresh with "run model engines now" on makes a billed call to ${s.recommender.model} ` +
        `(${s.recommender.reasoning} reasoning) using your OpenAI key. Cap: ${spend.maxRunsPerDay} runs/day, ${spend.maxTokensPerRun.toLocaleString()} tokens/run. ` +
        `Uncheck it to run the free measured engine only.`;
      note.classList.add("cost-warn");
    } else {
      note.textContent = "Measured engine only (free). Tick \u201crun model engines now\u201d to include the billed experts.";
      note.classList.remove("cost-warn");
    }
  }

  const cad = s.cadence;
  const cadEl = el("cadence-note");
  if (cad) {
    const last = cad.lastModelRunAt ? new Date(cad.lastModelRunAt).toLocaleString() : "never";
    cadEl.textContent =
      `Unattended schedule: measured data ${cad.measured}; experts run every ${cad.expertIntervalDays} days ` +
      `or when the shop changes, not every day. Experts are off unless you enable them (scripts\\setup-scheduler.ps1 -WithExperts). ` +
      `Last expert run: ${last}.`;
  }
  el("config-note").textContent = `Shop repo: ${s.shopRepoUrl}`;
}

const TESTABLE_CONNECTORS = new Set(["ga4", "search-console", "stripe"]);

function renderSources() {
  const list = el("sources-list");
  list.replaceChildren();
  const addRow = (label, stateVal, detail, src) => {
    const row = text("div", "source");
    const left = text("div");
    left.append(text("strong", null, label));
    if (detail) left.append(text("div", "muted small", detail));
    row.append(left);
    const right = text("div", "source-right");
    right.append(text("div", `state state-${stateVal}`, stateVal));
    // A real connection test button for configured connectors.
    if (src && TESTABLE_CONNECTORS.has(src.id) && stateVal !== "needs-access") {
      const btn = text("button", "link-btn", "Test connection");
      btn.addEventListener("click", () => testConnector(src.id, btn));
      right.append(btn);
    }
    row.append(right);
    list.append(row);
  };
  addRow("Cursor API key", state.status.keys.cursor === "configured" ? "configured" : "missing");
  addRow("OpenAI API key", state.status.keys.openai === "configured" ? "configured" : "missing");
  for (const src of state.status.sources || []) addRow(src.label, src.state, src.detail, src);
  renderDataFlow();
}

function renderDataFlow() {
  const dl = el("dataflow-list");
  if (!dl) return;
  dl.replaceChildren();
  const flow = state.status?.dataFlow;
  if (!flow) return;
  const add = (term, desc) => {
    dl.append(text("dt", null, term));
    dl.append(text("dd", null, desc));
  };
  add("Stays local", flow.local);
  add("Sent to OpenAI (model engines)", flow.toOpenAI);
  add("Sent to Cursor (Start in Cursor)", flow.toCursor);
}

async function testConnector(id, btn) {
  const original = btn.textContent;
  btn.disabled = true;
  btn.textContent = "Testing...";
  const { ok, data } = await api(`/api/connectors/${id}/test`, { method: "POST" });
  btn.disabled = false;
  btn.textContent = original;
  if (ok && data.sources) {
    state.status.sources = data.sources;
    renderSources();
  } else if (data?.test) {
    alert(`${id}: ${data.test.detail}`);
  }
}

async function loadModels() {
  const { ok, data } = await api("/api/models/cursor");
  let models = [];
  if (ok && Array.isArray(data.models)) models = data.models;
  // Always offer the verified default even when the catalog is not cached yet.
  if (!models.some((m) => m.id === state.handoffDefault)) {
    models = [{ id: state.handoffDefault, displayName: state.handoffDefault }, ...models];
  }
  state.cursorModels = models;
  el("models-note").textContent =
    ok && data.cachedAt
      ? `Cursor catalog ${data.source === "live" ? "refreshed" : "cached"} ${new Date(data.cachedAt).toLocaleString()} (${data.models.length} models)`
      : "Cursor catalog not fetched yet; using the verified default. Click refresh with keys set.";
}

/* ---------------- Board ---------------- */

// Categories the engines can emit, including the connector-backed ones
// (analytics, revenue). The filter also merges in any category actually present
// on the board, so a new category can never silently become unfilterable.
const BASE_CATEGORIES = ["marketing", "seo", "cro", "catalog", "analytics", "revenue", "maintenance"];

function renderCategoryFilter() {
  const sel = el("filter-category");
  if (!sel) return;
  const seen = new Set((state.cards || []).map((c) => c.category).filter(Boolean));
  const ordered = [...BASE_CATEGORIES, ...[...seen].filter((c) => !BASE_CATEGORIES.includes(c)).sort()];
  const current = state.filters.category;
  sel.replaceChildren();
  const all = document.createElement("option");
  all.value = "";
  all.textContent = "all";
  sel.append(all);
  for (const cat of ordered) {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    sel.append(opt);
  }
  // Preserve the user's selection even if it is a category not currently on the board.
  if (current && !ordered.includes(current)) {
    const opt = document.createElement("option");
    opt.value = current;
    opt.textContent = current;
    sel.append(opt);
  }
  sel.value = current;
}

async function loadCards() {
  const { ok, data } = await api("/api/recommendations");
  if (!ok) return;
  state.cards = Array.isArray(data.cards) ? data.cards : [];
  if (Array.isArray(data.starterLabels) && data.starterLabels.length) state.starterLabels = data.starterLabels;
  renderCategoryFilter();
  renderCards();
  renderNewFormLabels();
}

function cardPassesFilter(card) {
  const f = state.filters;
  if (f.category && card.category !== f.category) return false;
  if (f.origin && !(card.origin || []).includes(f.origin)) return false;
  if (f.status === "active") {
    if (["dismissed", "snoozed", "done"].includes(card.status)) return false;
  } else if (f.status && card.status !== f.status) {
    return false;
  }
  return true;
}

function renderCards() {
  const listEl = el("card-list");
  listEl.replaceChildren();
  const visible = state.cards
    .filter(cardPassesFilter)
    .sort((a, b) => (b.priorityScore ?? 0) - (a.priorityScore ?? 0));
  el("empty-state").hidden = visible.length > 0;
  for (const card of visible) listEl.append(renderCard(card));
}

function renderCard(card) {
  const origin0 = (card.origin || [])[0] || "manual";
  const article = text("article", `card origin-${origin0}`);
  article.dataset.id = String(card.id);

  const header = text("div", "card-header");
  const score = text("div", "score", String(card.priorityScore ?? 0));
  score.title = "Priority score";
  const titleWrap = text("div", "card-titlewrap");
  titleWrap.append(text("h3", "card-title", card.title));
  const badges = text("div", "badges");
  if (card.category) badges.append(text("span", "badge", card.category));
  for (const o of card.origin || []) badges.append(text("span", `badge badge-origin-${o}`, o));
  if (card.kind) badges.append(text("span", `badge kind-${card.kind}`, card.kind));
  if (card.confidence) badges.append(text("span", `badge conf-${card.confidence}`, card.confidence));
  if (card.status && card.status !== "pending") badges.append(text("span", "badge badge-status", card.status));
  titleWrap.append(badges);
  header.append(score, titleWrap);
  article.append(header);

  if (card.rationale || card.description) {
    article.append(text("p", "card-rationale", card.rationale || card.description));
  }

  // Auto before/after outcome, shown when the collector has computed one.
  const banner = renderOutcomeBanner(card);
  if (banner) article.append(banner);

  // Start in Cursor is the prominent primary action, always visible.
  article.append(renderHandoff(card));

  // Primary quick actions stay visible; the rest fold away.
  article.append(renderPrimaryActions(card));

  const ev = card.evidence;
  if (ev && (ev.facts?.length || ev.assumptions?.length || ev.critique || ev.testableOutcome)) {
    const details = document.createElement("details");
    details.className = "fold evidence-fold";
    details.append(text("summary", null, "Evidence and critique"));
    const box = text("div", "evidence");
    if (ev.facts?.length) {
      box.append(text("h4", null, "Grounded facts"));
      const ul = document.createElement("ul");
      for (const f of ev.facts) ul.append(text("li", null, f));
      box.append(ul);
    }
    if (ev.assumptions?.length) {
      box.append(text("h4", null, "Assumptions (verify)"));
      const ul = document.createElement("ul");
      for (const a of ev.assumptions) ul.append(text("li", "assume", a));
      box.append(ul);
    }
    if (ev.critique) {
      box.append(text("h4", null, "Self-critique"));
      box.append(text("div", null, ev.critique));
    }
    if (ev.testableOutcome) {
      box.append(text("h4", null, "Testable outcome"));
      box.append(text("div", null, ev.testableOutcome));
    }
    if (ev.dataState) box.append(text("div", "muted small", `data: ${ev.dataState}`));
    details.append(box);
    article.append(details);
  }

  // Cross-linked sibling actions on the same target (not merged).
  const related = renderRelated(card);
  if (related) article.append(related);

  // Secondary controls (snooze, dismiss, outcome, delete) fold away too.
  article.append(renderSecondaryActions(card));
  return article;
}

function renderHandoff(card) {
  const wrap = text("div", "handoff");
  const select = document.createElement("select");
  select.className = "handoff-model";
  select.setAttribute("aria-label", "Cursor model for handoff");
  const chosen = card.agent?.model || state.handoffDefault;
  const seen = new Set();
  for (const m of state.cursorModels) {
    if (seen.has(m.id)) continue;
    seen.add(m.id);
    const opt = document.createElement("option");
    opt.value = m.id;
    opt.textContent = m.displayName || m.id;
    if (m.id === chosen) opt.selected = true;
    select.append(opt);
  }
  wrap.append(select);

  const launch = text("button", "primary launch-btn", "Start in Cursor");
  // Agent lifecycle: ACTIVE = a turn is running; IDLE = finished/awaiting
  // follow-up; ARCHIVED = terminal. Block relaunch unless terminal/failed.
  const agentStatus = String(card.agent?.status || "");
  const blocked = card.agent?.id && !["ARCHIVED", "launch-failed", "failed"].includes(agentStatus);
  if (agentStatus === "ACTIVE" || agentStatus === "launching") {
    launch.disabled = true;
    launch.textContent = "Running in Cursor";
  } else if (blocked) {
    launch.disabled = true;
    launch.textContent = "Handed off";
  }
  launch.addEventListener("click", () => handoff(card.id, select.value, launch));
  wrap.append(launch);

  if (card.agent?.id) {
    const status = text("span", "agent-status");
    const runPart = card.agent.runStatus ? ` (run ${card.agent.runStatus})` : "";
    status.append(`agent: ${card.agent.status || "launched"}${runPart}${card.agent.model ? " \u00b7 " + card.agent.model : ""} `);
    if (card.agent.url) {
      const a = document.createElement("a");
      a.href = card.agent.url;
      a.target = "_blank";
      a.rel = "noreferrer";
      a.textContent = "open agent";
      status.append(a);
    }
    if (card.agent.prUrl) {
      const pr = document.createElement("a");
      pr.href = card.agent.prUrl;
      pr.target = "_blank";
      pr.rel = "noreferrer";
      pr.textContent = "view PR";
      status.append(" \u00b7 ", pr);
    }
    const refresh = text("button", "link-btn", "Refresh status");
    refresh.addEventListener("click", () => refreshAgent(card.id));
    status.append(" ");
    wrap.append(status, refresh);
  }
  return wrap;
}

function renderOutcomeBanner(card) {
  const o = card.outcome;
  if (!o || o === "pending") return null;
  const wrap = text("div", `outcome-banner outcome-${o}`);
  wrap.append(text("span", "outcome-verdict", `Outcome: ${o}`));
  if (card.outcomeNote) wrap.append(text("div", "muted small", card.outcomeNote));
  return wrap;
}

function renderRelated(card) {
  const related = card.evidence?.related;
  if (!Array.isArray(related) || !related.length) return null;
  const byFp = new Map((state.cards || []).map((c) => [c.dedupeFingerprint, c]));
  const titles = related.map((fp) => byFp.get(fp)?.title).filter(Boolean);
  if (!titles.length) return null;
  const wrap = text("div", "related muted small");
  wrap.append(text("span", null, `Related action${titles.length > 1 ? "s" : ""} on the same target: `));
  wrap.append(text("span", null, titles.join("; ")));
  return wrap;
}

function mkBtn(label, cls, fn) {
  const b = text("button", cls, label);
  b.addEventListener("click", fn);
  return b;
}

function renderPrimaryActions(card) {
  const actions = text("div", "card-actions primary-actions");
  actions.append(mkBtn("Accept", "ok", () => setStatus(card.id, "accepted")));
  actions.append(mkBtn("Done", null, () => setStatus(card.id, "done")));
  return actions;
}

function renderSecondaryActions(card) {
  const details = document.createElement("details");
  details.className = "fold more-fold";
  details.append(text("summary", null, "More"));
  const actions = text("div", "card-actions secondary-actions");

  actions.append(mkBtn("Snooze 14d", null, () => {
    const until = new Date(Date.now() + 14 * 864e5).toISOString();
    setStatus(card.id, "snoozed", { snoozeUntil: until });
  }));
  actions.append(
    mkBtn("Dismiss", "danger", () => {
      const reason = window.prompt("Dismiss reason (optional):", "") ?? "";
      setStatus(card.id, "dismissed", { dismissReason: reason });
    }),
  );

  const outcomeLabel = text("label", "inline-outcome");
  outcomeLabel.append(text("span", "muted small", "Outcome (auto when measurable; override here)"));
  const outcome = document.createElement("select");
  outcome.setAttribute("aria-label", "Outcome");
  for (const o of ["pending", "worked", "no-change", "worse", "inconclusive"]) {
    const opt = document.createElement("option");
    opt.value = o;
    opt.textContent = o;
    if (o === card.outcome) opt.selected = true;
    outcome.append(opt);
  }
  outcome.addEventListener("change", () => setOutcome(card.id, outcome.value));
  outcomeLabel.append(outcome);
  actions.append(outcomeLabel);

  // Manual proposals (no fingerprint) can be deleted; engine cards cannot.
  if (!card.dedupeFingerprint) {
    actions.append(
      mkBtn("Delete", "danger", async () => {
        if (!window.confirm("Delete this proposal?")) return;
        await api(`/api/proposals/${card.id}`, { method: "DELETE" });
        await loadCards();
      }),
    );
  }
  details.append(actions);
  return details;
}

/* ---------------- Actions ---------------- */

async function refreshRecommendations() {
  const btn = el("refresh-btn");
  const resultEl = el("refresh-result");
  btn.disabled = true;
  resultEl.hidden = false;
  resultEl.textContent = "Running engines...";
  const allowModel = el("allow-model").checked;
  const { ok, data } = await api("/api/recommendations/refresh", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ allowModel }),
  });
  btn.disabled = false;
  if (!ok) {
    resultEl.textContent = data.error || "Refresh failed.";
    return;
  }
  const r = data.result;
  const parts = [`measured ${r.measured}`, `ecommerce ${r.ecommerce}`, `seo ${r.seo}`, `${r.tokens} tokens`];
  if (r.skipped?.length) parts.push(`skipped: ${r.skipped.join(", ")}`);
  if (r.errors?.length) parts.push(`errors: ${r.errors.join(", ")}`);
  resultEl.textContent = parts.join(" · ");
  await Promise.all([loadCards(), loadStatus()]);
}

async function setStatus(id, status, extra = {}) {
  await api(`/api/recommendations/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status, ...extra }),
  });
  await loadCards();
}

async function setOutcome(id, outcome) {
  await api(`/api/recommendations/${id}/outcome`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ outcome }),
  });
  await loadCards();
}

async function handoff(id, model, btn) {
  btn.disabled = true;
  const { ok, status, data } = await api(`/api/recommendations/${id}/handoff`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model }),
  });
  if (!ok) {
    btn.disabled = false;
    if (status === 409) window.alert("This card already has a running agent. Refresh its status first.");
    else window.alert(data.error || "Handoff failed.");
  }
  await loadCards();
}

async function refreshAgent(id) {
  await api(`/api/recommendations/${id}/agent`);
  await loadCards();
}

async function refreshCursorModels() {
  el("models-note").textContent = "Refreshing Cursor catalog...";
  const { ok, data } = await api("/api/models/cursor?refresh=1");
  if (!ok) {
    el("models-note").textContent = data.error || "Could not refresh Cursor models.";
    return;
  }
  await loadModels();
  renderCards();
}

async function verifyOpenAIModels() {
  el("models-note").textContent = "Verifying OpenAI models...";
  const { ok, data } = await api("/api/models/openai?refresh=1");
  if (!ok) {
    el("models-note").textContent = data.error || "Could not verify OpenAI models.";
    return;
  }
  const has = data.models.some((m) => m.id === state.status.recommender.model);
  el("models-note").textContent = has
    ? `OpenAI lists ${state.status.recommender.model} (verified, ${data.models.length} models).`
    : `Warning: ${state.status.recommender.model} is NOT in the OpenAI list. Fix the model before any run.`;
}

/* ---------------- New proposal form ---------------- */

function uniqueLabels(labels) {
  const seen = new Set();
  const out = [];
  for (const item of labels) {
    const label = String(item || "").trim().replace(/\s+/g, " ");
    if (!label) continue;
    const key = label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(label.slice(0, 40));
  }
  return out;
}

function renderNewFormLabels() {
  const starters = el("new-starters");
  starters.replaceChildren();
  for (const label of state.starterLabels) {
    const on = state.newLabels.some((i) => i.toLowerCase() === label);
    const b = text("button", "chip" + (on ? " is-on" : ""), label);
    b.type = "button";
    b.addEventListener("click", () => {
      const key = label.toLowerCase();
      state.newLabels = on
        ? state.newLabels.filter((i) => i.toLowerCase() !== key)
        : uniqueLabels([...state.newLabels, label]);
      renderNewFormLabels();
    });
    starters.append(b);
  }
  const sel = el("new-labels");
  sel.replaceChildren();
  for (const label of state.newLabels) {
    const li = text("li", "chip");
    li.append(document.createTextNode(label));
    const x = text("button", null, "x");
    x.type = "button";
    x.setAttribute("aria-label", "Remove " + label);
    x.addEventListener("click", () => {
      state.newLabels = state.newLabels.filter((i) => i !== label);
      renderNewFormLabels();
    });
    li.append(x);
    sel.append(li);
  }
}

function wireNewForm() {
  el("new-label-add").addEventListener("click", () => {
    state.newLabels = uniqueLabels([...state.newLabels, el("new-label-input").value]);
    el("new-label-input").value = "";
    renderNewFormLabels();
  });
  el("new-label-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      el("new-label-add").click();
    }
  });
  el("new-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = el("new-error");
    errEl.hidden = true;
    const payload = {
      title: el("new-title").value,
      description: el("new-description").value,
      labels: state.newLabels,
    };
    const { ok, data } = await api("/api/proposals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!ok) {
      errEl.hidden = false;
      errEl.textContent = data.error || "Could not save this proposal.";
      return;
    }
    el("new-form").reset();
    state.newLabels = [];
    await loadCards();
    el("new-title").focus();
  });
}

/* ---------------- Wiring ---------------- */

function wireControls() {
  el("refresh-btn").addEventListener("click", refreshRecommendations);
  el("allow-model").addEventListener("change", () => {
    if (state.status) renderStatus();
  });
  el("refresh-cursor-models").addEventListener("click", refreshCursorModels);
  el("refresh-openai-models").addEventListener("click", verifyOpenAIModels);
  for (const [key, id] of [
    ["category", "filter-category"],
    ["origin", "filter-origin"],
    ["status", "filter-status"],
  ]) {
    el(id).addEventListener("change", () => {
      state.filters[key] = el(id).value;
      renderCards();
    });
  }
}

async function init() {
  wireControls();
  wireNewForm();
  await loadStatus();
  await loadModels();
  await loadCards();
}

init().catch(() => {
  el("empty-state").hidden = false;
  el("empty-state").textContent = "Could not load the board.";
});
