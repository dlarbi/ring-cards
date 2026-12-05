import Script from "next/script";
import { clarityProjectId } from "@/lib/analytics-config";

/**
 * Loads Microsoft Clarity when NEXT_PUBLIC_CLARITY_PROJECT_ID is set.
 * Masks email, address, and payment fields so session replay stays non-sensitive.
 */
export function ClarityScripts() {
  const projectId = clarityProjectId();
  if (!projectId) return null;

  return (
    <Script id="microsoft-clarity" strategy="afterInteractive">{`
(function(c,l,a,r,i,t,y){
  c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
  t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
  y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
})(window, document, "clarity", "script", ${JSON.stringify(projectId)});
window.clarity("set", "traffic_type", "commercial");
window.clarity("consent");
document.addEventListener("DOMContentLoaded", function () {
  var selectors = [
    'input[type="email"]',
    'input[autocomplete="email"]',
    'input[autocomplete="name"]',
    'input[autocomplete="address-line1"]',
    'input[autocomplete="address-line2"]',
    'input[autocomplete="address-level1"]',
    'input[autocomplete="address-level2"]',
    'input[autocomplete="postal-code"]',
    '[data-clarity-mask]',
    '.StripeElement',
    '#payment-element',
    '[class*="PaymentElement"]'
  ];
  selectors.forEach(function (sel) {
    document.querySelectorAll(sel).forEach(function (node) {
      node.setAttribute("data-clarity-mask", "true");
    });
  });
});
`}</Script>
  );
}
