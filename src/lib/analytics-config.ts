const MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ?? "";

/** True when a real GA4 Measurement ID is configured (G-…). */
export function hasGaMeasurementId(): boolean {
  return /^G-[A-Z0-9]+$/i.test(MEASUREMENT_ID);
}

export function gaMeasurementId(): string | null {
  return hasGaMeasurementId() ? MEASUREMENT_ID : null;
}
