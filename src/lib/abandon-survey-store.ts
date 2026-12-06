import { access, appendFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { AbandonReasonId, AbandonSurveyPayload } from "@/data/abandon-survey";
import { ABANDON_SURVEY_REASONS } from "@/data/abandon-survey";

function storePath(): string {
  if (process.env.ABANDON_SURVEY_PATH?.trim()) return process.env.ABANDON_SURVEY_PATH.trim();
  if (process.env.HOME?.startsWith("/home/admin")) {
    return "/home/admin/ring-cards-data/abandon-survey.jsonl";
  }
  return path.join(process.cwd(), "data", "abandon-survey.jsonl");
}

export type StoredAbandonSurveyRow = {
  at: string;
  reasonId: string;
  reasonLabel: string;
  note?: string;
  offerId?: string;
  path?: string;
  attribution?: {
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
  };
};

export type AbandonSurveyReasonCount = {
  reasonId: string;
  reasonLabel: string;
  count: number;
};

async function pathExists(file: string): Promise<boolean> {
  try {
    await access(/*turbopackIgnore: true*/ file);
    return true;
  } catch {
    return false;
  }
}

/** Append one optional survey response. No email, address, or payment fields. */
export async function appendAbandonSurvey(payload: AbandonSurveyPayload): Promise<void> {
  const file = storePath();
  await mkdir(/*turbopackIgnore: true*/ path.dirname(file), { recursive: true });
  const row: StoredAbandonSurveyRow = {
    at: new Date().toISOString(),
    reasonId: payload.reasonId,
    reasonLabel: payload.reasonLabel,
    note: payload.note?.slice(0, 280) || undefined,
    offerId: payload.offerId,
    path: payload.path,
    attribution: payload.attribution,
  };
  await appendFile(/*turbopackIgnore: true*/ file, `${JSON.stringify(row)}\n`, "utf8");
}

/** Read all stored abandon-survey rows (append order). Skips corrupt lines. */
export async function readAbandonSurveyRows(): Promise<StoredAbandonSurveyRow[]> {
  const file = storePath();
  if (!(await pathExists(file))) return [];

  const raw = await readFile(/*turbopackIgnore: true*/ file, "utf8");
  const rows: StoredAbandonSurveyRow[] = [];
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const parsed = JSON.parse(trimmed) as Partial<StoredAbandonSurveyRow>;
      if (typeof parsed.reasonId !== "string" || !parsed.reasonId.trim()) continue;
      const reasonId = parsed.reasonId.trim();
      const known = ABANDON_SURVEY_REASONS.find(reason => reason.id === (reasonId as AbandonReasonId));
      rows.push({
        at: typeof parsed.at === "string" ? parsed.at : "",
        reasonId,
        reasonLabel:
          typeof parsed.reasonLabel === "string" && parsed.reasonLabel.trim()
            ? parsed.reasonLabel.trim()
            : (known?.label ?? reasonId),
        note: typeof parsed.note === "string" && parsed.note.trim() ? parsed.note.trim() : undefined,
        offerId: typeof parsed.offerId === "string" && parsed.offerId.trim() ? parsed.offerId.trim() : undefined,
        path: typeof parsed.path === "string" && parsed.path.trim() ? parsed.path.trim() : undefined,
        attribution:
          parsed.attribution && typeof parsed.attribution === "object"
            ? {
                utmSource:
                  typeof parsed.attribution.utmSource === "string"
                    ? parsed.attribution.utmSource
                    : undefined,
                utmMedium:
                  typeof parsed.attribution.utmMedium === "string"
                    ? parsed.attribution.utmMedium
                    : undefined,
                utmCampaign:
                  typeof parsed.attribution.utmCampaign === "string"
                    ? parsed.attribution.utmCampaign
                    : undefined,
              }
            : undefined,
      });
    } catch {
      // Skip corrupt lines; keep the rest of the list usable.
    }
  }
  return rows;
}

/** Counts for every known reason (including zeros), then any unknown ids from the file. */
export function countAbandonSurveyReasons(rows: StoredAbandonSurveyRow[]): AbandonSurveyReasonCount[] {
  const counts = new Map<string, AbandonSurveyReasonCount>();
  for (const reason of ABANDON_SURVEY_REASONS) {
    counts.set(reason.id, { reasonId: reason.id, reasonLabel: reason.label, count: 0 });
  }
  for (const row of rows) {
    const existing = counts.get(row.reasonId);
    if (existing) {
      existing.count += 1;
      continue;
    }
    counts.set(row.reasonId, {
      reasonId: row.reasonId,
      reasonLabel: row.reasonLabel || row.reasonId,
      count: 1,
    });
  }
  return [...counts.values()];
}
