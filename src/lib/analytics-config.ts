const MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ?? "";
const CLARITY_ID = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID?.trim() ?? "";

/** True when a real GA4 Measurement ID is configured (G-…). */
export function hasGaMeasurementId(): boolean {
  return /^G-[A-Z0-9]+$/i.test(MEASUREMENT_ID);
}

export function gaMeasurementId(): string | null {
  return hasGaMeasurementId() ? MEASUREMENT_ID : null;
}

/** True when a Microsoft Clarity project id is configured. */
export function hasClarityProjectId(): boolean {
  return /^[a-z0-9]+$/i.test(CLARITY_ID);
}

export function clarityProjectId(): string | null {
  return hasClarityProjectId() ? CLARITY_ID : null;
}
