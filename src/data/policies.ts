/**
 * Shop policies as Dean stated them. The returns text is his wording, unchanged;
 * the numbers below are the facts structured data and feeds repeat from it.
 */

/** Returns are accepted within this many days of delivery. */
export const RETURN_WINDOW_DAYS = 30;

export const RETURNS_PATH = "/returns";

/** Each piece is made by hand to order: the most days from the order to handing it to the carrier. */
export const HANDLING_MAX_DAYS = 2;

/** The most days a parcel spends with the carrier. */
export const TRANSIT_MAX_DAYS = 5;

/** Orders arrive within this many days of ordering, making and shipping together (Gelato 4–6 business days plus buffer). */
export const DELIVERY_MAX_DAYS = HANDLING_MAX_DAYS + TRANSIT_MAX_DAYS;

export const RETURNS_TITLE = "Returns & Refunds";

export const RETURNS_TAGLINE = "Collect with confidence.";

export const RETURNS_INTRO =
  "Every Ring Cards print is produced to order, carefully packaged and made to be displayed. We want you to be completely satisfied with your purchase.";

export type ReturnsBlock = string | { list: readonly string[] };

export type ReturnsSection = {
  id: string;
  heading: string;
  blocks: readonly ReturnsBlock[];
};

export const RETURNS_SECTIONS: readonly ReturnsSection[] = [
  {
    id: "returns",
    heading: "30-Day Returns",
    blocks: [
      "If your artwork isn’t quite right for your space, you may return it within 30 days of delivery.",
      "We accept returns on both framed and unframed prints, across all standard sizes and paper finishes.",
      "Returned artwork must be in its original, undamaged condition and securely packaged, preferably using its original packaging.",
      "For change-of-mind returns, customers are responsible for return shipping. Original shipping charges are non-refundable. We do not charge restocking fees.",
    ],
  },
  {
    id: "damaged",
    heading: "Damaged or Incorrect Orders",
    blocks: [
      "Your artwork should arrive in excellent condition.",
      "If your print arrives damaged, has a manufacturing defect, or is not what you ordered, we will arrange a replacement or refund at no additional cost to you.",
      "Please contact us as soon as possible, preferably within seven days of delivery, with:",
      {
        list: [
          "Your order number",
          "Photographs of the affected artwork or frame",
          "Photographs of the packaging, where relevant",
        ],
      },
      "Please retain the packaging until we have resolved the issue. Do not ship damaged artwork back without contacting us first.",
    ],
  },
  {
    id: "exchanges",
    heading: "Exchanges",
    blocks: [
      "Ordered the wrong size or changed your mind about a design?",
      "You may return your original artwork under our 30-day return policy and place a new order for your preferred design, size or finish.",
    ],
  },
  {
    id: "cancellations",
    heading: "Order Cancellations",
    blocks: [
      "Because our artwork is printed and prepared to order, cancellations are available before production begins.",
      "Please contact us promptly if you need to cancel or modify your order. Once production has started, cancellations may no longer be possible, but eligible items remain covered by our standard return policy.",
    ],
  },
  {
    id: "start",
    heading: "How to Start a Return",
    blocks: [
      "Contact us through the website with your order number and reason for returning the item.",
      "We will provide return instructions and the appropriate shipping address.",
      "Please use a tracked shipping service and package your artwork securely to prevent damage during transit.",
    ],
  },
  {
    id: "refunds",
    heading: "Refunds",
    blocks: [
      "Once your return has been received and inspected, eligible refunds will be issued to your original payment method within five business days.",
      "Your payment provider may require additional time to process the refund.",
    ],
  },
  {
    id: "characteristics",
    heading: "Artwork & Print Characteristics",
    blocks: [
      "Our collection celebrates the visual character of vintage Thai fight magazines. Intentional grain, period-inspired textures, photographic imperfections and subtle color variations are part of the artwork’s aesthetic.",
      "Printed colors may vary slightly from those displayed on your screen. These characteristics are not considered manufacturing defects, but eligible artwork may still be returned under our standard 30-day policy.",
    ],
  },
];

export const RETURNS_CLOSING = "Nothing in this policy limits your applicable statutory consumer rights.";

export const RETURNS_SIGN_OFF = {
  name: "Muay Thai Ring Cards",
  line: "Inspired by the Golden Era. Made to be displayed.",
};
