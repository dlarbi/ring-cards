import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { emailProblem } from "@/data/checkout";
import type { GiveawayEntryRequest, GiveawayEntryResponse } from "@/data/giveaway";

const fail = (message: string, status = 400) =>
  Response.json({ status: "failed", message } satisfies GiveawayEntryResponse, { status });

/**
 * Where entries are appended as JSON lines. Override with GIVEAWAY_ENTRIES_PATH
 * on the server (absolute path preferred). Never commit the entries file.
 */
function entriesPath(): string {
  const configured = process.env.GIVEAWAY_ENTRIES_PATH?.trim();
  if (configured) return configured;
  return path.join(process.cwd(), "data", "giveaway-entries.jsonl");
}

type StoredEntry = {
  email: string;
  createdAt: string;
};

async function appendEntry(entry: StoredEntry): Promise<void> {
  const file = entriesPath();
  await mkdir(path.dirname(file), { recursive: true });
  await appendFile(file, `${JSON.stringify(entry)}\n`, "utf8");
}

/** Optional outbound ping (Zapier, email bridge, etc.). Failures do not reject the entry. */
async function notify(entry: StoredEntry): Promise<void> {
  const webhook = process.env.GIVEAWAY_NOTIFY_WEBHOOK?.trim();
  if (!webhook) return;
  try {
    await fetch(webhook, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ source: "ring-cards-giveaway", ...entry }),
    });
  } catch {
    // Entry is already on disk; notification is best-effort.
  }
}

/**
 * Records a giveaway email. Validates server-side, appends one JSON line, and
 * optionally POSTs to GIVEAWAY_NOTIFY_WEBHOOK when that env var is set.
 */
export async function POST(request: Request) {
  let body: Partial<GiveawayEntryRequest>;
  try {
    body = await request.json();
  } catch {
    return fail("Send the entry as JSON.");
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const problem = emailProblem(email);
  if (problem) return fail(problem);

  const entry: StoredEntry = {
    email,
    createdAt: new Date().toISOString(),
  };

  try {
    await appendEntry(entry);
  } catch {
    return fail("Could not save your entry. Try again in a moment.", 503);
  }

  await notify(entry);

  return Response.json({
    status: "ready",
    message: "You are entered. We will email the winner.",
  } satisfies GiveawayEntryResponse);
}
