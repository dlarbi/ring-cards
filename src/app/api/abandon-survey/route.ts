import {
  ABANDON_SURVEY_REASONS,
  type AbandonReasonId,
  type AbandonSurveyPayload,
  type AbandonSurveyResponse,
} from "@/data/abandon-survey";
import { appendAbandonSurvey } from "@/lib/abandon-survey-store";

const REASON_IDS = new Set(ABANDON_SURVEY_REASONS.map(reason => reason.id));

export async function POST(request: Request) {
  let body: Partial<AbandonSurveyPayload>;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { status: "failed", message: "Send the survey as JSON." } satisfies AbandonSurveyResponse,
      { status: 400 },
    );
  }

  const reasonId = body.reasonId;
  if (!reasonId || !REASON_IDS.has(reasonId as AbandonReasonId)) {
    return Response.json(
      { status: "failed", message: "Pick a reason." } satisfies AbandonSurveyResponse,
      { status: 400 },
    );
  }

  const reason = ABANDON_SURVEY_REASONS.find(entry => entry.id === reasonId)!;
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 280) : undefined;
  const offerId = typeof body.offerId === "string" ? body.offerId.slice(0, 80) : undefined;
  const pathValue = typeof body.path === "string" ? body.path.slice(0, 160) : undefined;
  const attribution =
    body.attribution && typeof body.attribution === "object"
      ? {
          utmSource:
            typeof body.attribution.utmSource === "string"
              ? body.attribution.utmSource.slice(0, 80)
              : undefined,
          utmMedium:
            typeof body.attribution.utmMedium === "string"
              ? body.attribution.utmMedium.slice(0, 80)
              : undefined,
          utmCampaign:
            typeof body.attribution.utmCampaign === "string"
              ? body.attribution.utmCampaign.slice(0, 80)
              : undefined,
        }
      : undefined;

  try {
    await appendAbandonSurvey({
      reasonId: reason.id,
      reasonLabel: reason.label,
      note,
      offerId,
      path: pathValue,
      attribution,
    });
  } catch {
    return Response.json(
      { status: "failed", message: "Could not save the survey." } satisfies AbandonSurveyResponse,
      { status: 500 },
    );
  }

  return Response.json({
    status: "ready",
    message: "Thanks for the note.",
  } satisfies AbandonSurveyResponse);
}
