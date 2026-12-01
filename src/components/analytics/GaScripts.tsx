import { GoogleAnalytics } from "@next/third-parties/google";
import { gaMeasurementId } from "@/lib/analytics-config";

/**
 * Loads gtag.js only when NEXT_PUBLIC_GA_MEASUREMENT_ID is set.
 * Page views for App Router navigations come from GA4 Enhanced Measurement
 * ("Page changes based on browser history events").
 */
export function GaScripts() {
  const gaId = gaMeasurementId();
  if (!gaId) return null;
  return <GoogleAnalytics gaId={gaId} />;
}
