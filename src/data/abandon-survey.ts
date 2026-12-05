/** Fixed abandonment reasons shown after leaving checkout (optional). */
export const ABANDON_SURVEY_REASONS = [
  { id: "price", label: "Price felt high" },
  { id: "shipping", label: "Shipping or delivery timing" },
  { id: "deciding", label: "Still deciding" },
  { id: "browsing", label: "Just browsing" },
  { id: "checkout", label: "Checkout felt complicated" },
  { id: "other", label: "Something else" },
] as const;

export type AbandonReasonId = (typeof ABANDON_SURVEY_REASONS)[number]["id"];

export type AbandonSurveyPayload = {
  reasonId: AbandonReasonId;
  reasonLabel: string;
  note?: string;
  offerId?: string;
  path?: string;
  /** Non-sensitive campaign / UTM attribution only */
  attribution?: {
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
  };
};

export type AbandonSurveyResponse =
  | { status: "ready"; message: string }
  | { status: "failed"; message: string };
