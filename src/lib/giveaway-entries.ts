import { existsSync } from "node:fs";
import { access, appendFile, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { timingSafeEqual } from "node:crypto";

/** In-app path used by the first giveaway ship; redeploys wipe this tree. */
export function legacyEntriesPath(): string {
  return path.join(process.cwd(), "data", "giveaway-entries.jsonl");
}

/**
 * Durable default outside the Lightsail app swap. Local/dev falls back to
 * `./data/giveaway-entries.jsonl` when `/home/admin` is not present.
 */
export function defaultEntriesPath(): string {
  // Prod Lightsail: keep entries beside (not inside) the swapped app tree.
  if (process.platform === "linux" && existsSync(/*turbopackIgnore: true*/ "/home/admin")) {
    return "/home/admin/ring-cards-data/giveaway-entries.jsonl";
  }
  return legacyEntriesPath();
}

/** Resolved store path: env override, else durable default. */
export function entriesPath(): string {
  const configured = process.env.GIVEAWAY_ENTRIES_PATH?.trim();
  if (configured) return configured;
  return defaultEntriesPath();
}

export type StoredGiveawayEntry = {
  email: string;
  createdAt: string;
};

async function pathExists(file: string): Promise<boolean> {
  try {
    await access(/*turbopackIgnore: true*/ file);
    return true;
  } catch {
    return false;
  }
}

async function isEmptyOrMissing(file: string): Promise<boolean> {
  try {
    const info = await stat(/*turbopackIgnore: true*/ file);
    return info.size === 0;
  } catch {
    return true;
  }
}

/**
 * One-time migrate: if the durable file is missing/empty and the old in-app
 * JSONL still has rows, copy those rows into the durable file.
 */
export async function migrateLegacyEntriesIfNeeded(target = entriesPath()): Promise<void> {
  const legacy = legacyEntriesPath();
  if (path.resolve(/*turbopackIgnore: true*/ target) === path.resolve(/*turbopackIgnore: true*/ legacy)) {
    return;
  }
  if (!(await isEmptyOrMissing(target))) return;
  if (!(await pathExists(legacy))) return;

  const raw = await readFile(/*turbopackIgnore: true*/ legacy, "utf8");
  if (!raw.trim()) return;

  await mkdir(/*turbopackIgnore: true*/ path.dirname(target), { recursive: true });
  await writeFile(/*turbopackIgnore: true*/ target, raw.endsWith("\n") ? raw : `${raw}\n`, "utf8");
}

export async function appendGiveawayEntry(entry: StoredGiveawayEntry): Promise<void> {
  const file = entriesPath();
  await migrateLegacyEntriesIfNeeded(file);
  await mkdir(/*turbopackIgnore: true*/ path.dirname(file), { recursive: true });
  await appendFile(/*turbopackIgnore: true*/ file, `${JSON.stringify(entry)}\n`, "utf8");
}

export async function readGiveawayEntries(): Promise<StoredGiveawayEntry[]> {
  const file = entriesPath();
  await migrateLegacyEntriesIfNeeded(file);
  if (!(await pathExists(file))) return [];

  const raw = await readFile(/*turbopackIgnore: true*/ file, "utf8");
  const entries: StoredGiveawayEntry[] = [];
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const parsed = JSON.parse(trimmed) as Partial<StoredGiveawayEntry>;
      if (typeof parsed.email === "string" && parsed.email.trim()) {
        entries.push({
          email: parsed.email.trim().toLowerCase(),
          createdAt: typeof parsed.createdAt === "string" ? parsed.createdAt : "",
        });
      }
    } catch {
      // Skip corrupt lines; keep the rest of the list usable.
    }
  }
  return entries;
}

/** Constant-time compare for the admin list token. */
export function adminTokenMatches(provided: string | null | undefined): boolean {
  const expected = process.env.GIVEAWAY_ADMIN_TOKEN?.trim() ?? "";
  if (!expected || !provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
