import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import {
  createProposal,
  deleteProposal,
  listProposals,
  starterLabels,
  updateProposal,
} from "./db.mjs";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const PUBLIC_DIR = join(ROOT, "public");
const HOST = "127.0.0.1";
const PORT = Number(process.env.CONTROL_PANEL_PORT || 3847);
const DEFAULT_REPO = "https://github.com/dlarbi/ring-cards";
const CURSOR_AGENTS_URL = "https://api.cursor.com/v1/agents";
const OPENAI_MODELS_URL = "https://api.openai.com/v1/models";

loadLocalEnv(join(ROOT, ".env"));

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function loadLocalEnv(path) {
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
    if (key && process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function envValue(name) {
  const value = process.env[name];
  return typeof value === "string" ? value.trim() : "";
}

function shopRepoUrl() {
  return envValue("SHOP_REPO_URL") || DEFAULT_REPO;
}

function json(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > 32_768) {
        reject(new Error("Request body is too large."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function safePublicPath(urlPath) {
  const decoded = decodeURIComponent(urlPath.split("?")[0]);
  const relative = decoded === "/" ? "/index.html" : decoded;
  const resolved = normalize(join(PUBLIC_DIR, relative));
  if (!resolved.startsWith(PUBLIC_DIR)) return null;
  return resolved;
}

async function serveStatic(req, res) {
  const filePath = safePublicPath(req.url || "/");
  if (!filePath) {
    res.writeHead(403).end("Forbidden");
    return;
  }
  try {
    const data = await readFile(filePath);
    res.writeHead(200, {
      "Content-Type": MIME[extname(filePath)] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    res.end(data);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
  }
}

function statusPayload() {
  return {
    cursor: envValue("CURSOR_API_KEY") ? "configured" : "missing",
    openai: envValue("OPENAI_API_KEY") ? "configured" : "missing",
    shopRepoUrl: shopRepoUrl(),
  };
}

async function launchCursorAgent(req, res) {
  const apiKey = envValue("CURSOR_API_KEY");
  if (!apiKey) {
    json(res, 503, {
      error: "CURSOR_API_KEY is missing. Add it to the local env file and restart the control panel.",
    });
    return;
  }

  let promptText =
    "Inspect the Ring Cards shop repository and report what you find. Do not change files, open a pull request, or deploy.";
  try {
    const raw = await readBody(req);
    if (raw.trim()) {
      const parsed = JSON.parse(raw);
      if (typeof parsed?.prompt === "string" && parsed.prompt.trim()) {
        promptText = parsed.prompt.trim();
      }
    }
  } catch {
    json(res, 400, { error: "Request body must be JSON with an optional prompt string." });
    return;
  }

  const repoUrl = shopRepoUrl();
  try {
    const response = await fetch(CURSOR_AGENTS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt: { text: promptText },
        repos: [{ url: repoUrl, startingRef: "main" }],
        autoCreatePR: true,
      }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message =
        payload?.error?.message ||
        payload?.message ||
        `Cursor API returned HTTP ${response.status}.`;
      json(res, response.status === 401 ? 401 : 502, {
        error: message,
      });
      return;
    }
    json(res, 200, {
      ok: true,
      agentId: payload?.agent?.id ?? null,
      agentUrl: payload?.agent?.url ?? null,
      runId: payload?.run?.id ?? null,
      repoUrl,
    });
  } catch (error) {
    json(res, 502, {
      error: error instanceof Error ? error.message : "Cursor API request failed.",
    });
  }
}

async function pingOpenAI(_req, res) {
  const apiKey = envValue("OPENAI_API_KEY");
  if (!apiKey) {
    json(res, 503, {
      error: "OPENAI_API_KEY is missing. Add it to the local env file and restart the control panel.",
    });
    return;
  }

  try {
    const response = await fetch(OPENAI_MODELS_URL, {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message =
        payload?.error?.message ||
        payload?.message ||
        `OpenAI API returned HTTP ${response.status}.`;
      json(res, response.status === 401 ? 401 : 502, { error: message });
      return;
    }
    const modelCount = Array.isArray(payload?.data) ? payload.data.length : 0;
    json(res, 200, { ok: true, modelCount });
  } catch (error) {
    json(res, 502, {
      error: error instanceof Error ? error.message : "OpenAI API request failed.",
    });
  }
}

function proposalIdFromPath(path) {
  const match = path.match(/^\/api\/proposals\/(\d+)$/);
  if (!match) return null;
  return Number(match[1]);
}

async function readJsonBody(req) {
  const raw = await readBody(req);
  if (!raw.trim()) return {};
  return JSON.parse(raw);
}

async function handleProposals(req, res, method, path) {
  if (method === "GET" && path === "/api/proposals") {
    json(res, 200, { proposals: listProposals(), starterLabels: starterLabels() });
    return true;
  }
  if (method === "POST" && path === "/api/proposals") {
    try {
      const body = await readJsonBody(req);
      const result = createProposal(body);
      if (result.error) {
        json(res, 400, { error: result.error });
        return true;
      }
      json(res, 201, { proposal: result.proposal });
    } catch {
      json(res, 400, { error: "Request body must be JSON with a title, description, and labels." });
    }
    return true;
  }

  const id = proposalIdFromPath(path);
  if (id === null) return false;

  if (method === "PATCH" && path === `/api/proposals/${id}`) {
    try {
      const body = await readJsonBody(req);
      const result = updateProposal(id, body);
      if (result.missing) {
        json(res, 404, { error: "Proposal not found." });
        return true;
      }
      if (result.error) {
        json(res, 400, { error: result.error });
        return true;
      }
      json(res, 200, { proposal: result.proposal });
    } catch {
      json(res, 400, { error: "Request body must be JSON with a title, description, and labels." });
    }
    return true;
  }

  if (method === "DELETE" && path === `/api/proposals/${id}`) {
    if (!deleteProposal(id)) {
      json(res, 404, { error: "Proposal not found." });
      return true;
    }
    json(res, 200, { ok: true });
    return true;
  }

  json(res, 405, { error: "Method not allowed." });
  return true;
}

const server = createServer(async (req, res) => {
  const method = req.method || "GET";
  const path = (req.url || "/").split("?")[0];

  if (method === "GET" && path === "/api/status") {
    json(res, 200, statusPayload());
    return;
  }
  if (method === "POST" && path === "/api/cursor/launch") {
    await launchCursorAgent(req, res);
    return;
  }
  if ((method === "GET" || method === "POST") && path === "/api/openai/ping") {
    await pingOpenAI(req, res);
    return;
  }
  if (path === "/api/proposals" || path.startsWith("/api/proposals/")) {
    const handled = await handleProposals(req, res, method, path);
    if (handled) return;
    json(res, 404, { error: "Proposal not found." });
    return;
  }
  if (method === "GET" || method === "HEAD") {
    await serveStatic(req, res);
    return;
  }

  res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("Method not allowed");
});

server.listen(PORT, HOST, () => {
  console.log(`Ring Cards control panel: http://${HOST}:${PORT}`);
  console.log("Local only. API keys stay on this machine.");
});
