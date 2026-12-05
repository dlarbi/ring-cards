import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import type { AbandonSurveyPayload } from "@/data/abandon-survey";

function storePath(): string {
  if (process.env.ABANDON_SURVEY_PATH?.trim()) return process.env.ABANDON_SURVEY_PATH.trim();
  if (process.env.HOME?.startsWith("/home/admin")) {
    return "/home/admin/ring-cards-data/abandon-survey.jsonl";
  }
  return path.join(process.cwd(), "data", "abandon-survey.jsonl");
}

/** Append one optional survey response. No email, address, or payment fields. */
export async function appendAbandonSurvey(payload: AbandonSurveyPayload): Promise<void> {
  const file = storePath();
  await mkdir(path.dirname(file), { recursive: true });
  const row = {
    at: new Date().toISOString(),
    reasonId: payload.reasonId,
    reasonLabel: payload.reasonLabel,
    note: payload.note?.slice(0, 280) || undefined,
    offerId: payload.offerId,
    path: payload.path,
    attribution: payload.attribution,
  };
  await appendFile(file, `${JSON.stringify(row)}\n`, "utf8");
}
