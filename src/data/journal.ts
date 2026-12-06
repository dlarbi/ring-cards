import { DELIVERY_MAX_DAYS } from "./policies";

export type JournalLink = { href: string; label: string };

/** One paragraph: plain text, or text and links in reading order. */
export type JournalParagraph = string | readonly (string | JournalLink)[];

export type JournalBlock = {
  /** Section heading inside the article. */
  heading?: string;
  paragraphs?: readonly JournalParagraph[];
  /** When true, render the size/price/shipping comparison table from catalog data. */
  sizeComparisonTable?: true;
};

export type JournalLead =
  | { kind: "poster"; posterId: string }
  | { kind: "gallery"; galleryId: string };

export type JournalArticle = {
  slug: string;
  title: string;
  h1: string;
  description: string;
  datePublished: string;
  /** Cover on the journal index card. */
  indexPosterId: string;
  /** Photo or artwork under the title. */
  lead: JournalLead;
  blocks: readonly JournalBlock[];
  /** Poster tiles at the end. */
  relatedPosterIds: readonly string[];
  /** Collection links under the tiles. */
  related: readonly JournalLink[];
};

export const JOURNAL_PATH = "/journal";

export const journalArticlePath = (slug: string) => `${JOURNAL_PATH}/${slug}`;

const GALLERY: JournalLink = { href: "/gallery", label: "gallery" };

export const JOURNAL_ARTICLES: readonly JournalArticle[] = [
  {
    slug: "choosing-poster-size-for-your-wall",
    title: "Poster Size Comparison for Your Wall or Gym",
    h1: "Poster size comparison for your wall or gym",
    description:
      "Size comparison for A4 through 30 × 40″: dimensions, unframed and framed prices, and shipping, plus how each size fits a desk, sofa wall, or gym.",
    datePublished: "2026-12-01",
    indexPosterId: "saengsak-jaoruean-1993",
    lead: { kind: "gallery", galleryId: "boxing-1974-wall" },
    blocks: [
      {
        heading: "Sizes in the shop",
        paragraphs: [
          "Ring Cards sells eighteen covers, all original vintage-inspired artwork laid out like Thai fight-magazine covers. Every cover comes in five sizes, from A4 up to 30 × 40″, and you can order any of them framed or unframed.",
          "The easiest way to choose is to stand where people will look at the print from and measure how much wall you have. Then pick the size that still leaves some bare wall on each side.",
        ],
      },
      {
        heading: "Size comparison",
        paragraphs: [
          "Print prices below are the lowest Classic or Premium Matte price for that size. United States shipping is free on A4 unframed; framed prints, 13 × 19″, and larger sizes use the size-based rate (framed and unframed differ).",
        ],
        sizeComparisonTable: true,
      },
      {
        heading: "Desk, shelf, and hallway",
        paragraphs: [
          [
            "A4 is 21 × 29.7 cm and 13 × 19″ is 33 × 48.3 cm, which suits a desk, a shelf, or a narrow hallway where you stand close to the print. The ",
            { href: "/collections/muay-thai-gifts", label: "Muay Thai gifts" },
            " collection opens each cover in 13 × 19″, and you can change the size on any product page, for example on ",
            { href: "/poster/saengsak-jaoruean-1993", label: "Saengsak vs Jaoruean" },
            ". Delivered totals under $50 and under $100 are listed on ",
            { href: "/collections/muay-thai-gifts-by-budget", label: "gifts by budget" },
            ".",
          ],
        ],
      },
      {
        heading: "Sofa wall and training room",
        paragraphs: [
          "A2 is 42 × 59.4 cm and A1 is 59.4 × 84.1 cm. These are the sizes we would hang behind a sofa or along a training-room wall, where the headline lettering needs to carry across the room. Step back about three metres from the wall. If you can still read the small line above the headline comfortably, the size is right for the room.",
          ["You can see framed prints hanging on a wall in the ", GALLERY, "."],
        ],
      },
      {
        heading: "Full gym wall",
        paragraphs: [
          [
            "A1 and 30 × 40″ (76.2 × 101.6 cm) are the two largest sizes we print. The ",
            { href: "/collections/muay-thai-gym-wall-art", label: "gym wall art" },
            " collection opens each cover in A1, and you can switch to 30 × 40″ or add the frame on the product page.",
          ],
          [
            "Checkout takes up to ten of the same print in one order. If you need more than that for a gym, the ",
            { href: "/gym-owners", label: "gym owners" },
            " page has our email address, and we will arrange payment and shipping with you directly.",
          ],
          [
            "For a bag or rack at home, see ",
            {
              href: "/collections/muay-thai-home-gym-posters",
              label: "Muay Thai home gym posters",
            },
            ".",
          ],
        ],
      },
    ],
    relatedPosterIds: ["dual-fighters", "saengsak-jaoruean-1993", "six-four-1993", "boxing-1974"],
    related: [
      { href: "/collections/muay-thai-gym-wall-art", label: "Muay Thai gym wall art" },
      { href: "/collections/muay-thai-gifts", label: "Muay Thai gifts" },
      { href: "/collections/muay-thai-gifts-by-budget", label: "Muay Thai gifts by budget" },
      { href: "/collections/muay-thai-home-gym-posters", label: "Muay Thai home gym posters" },
    ],
  },
  {
    slug: "framed-or-unframed-muay-thai-posters",
    title: "Framed or Unframed Muay Thai Posters",
    h1: "Framed or unframed",
    description:
      "What you get when you order a print in the black wood frame, what you get when you order it rolled in a tube, and how shipping is priced.",
    datePublished: "2026-12-01",
    indexPosterId: "phetsak-jo-1986",
    lead: { kind: "gallery", galleryId: "six-four-1993-wall" },
    blocks: [
      {
        heading: "What we send",
        paragraphs: [
          "Every cover is original vintage-inspired artwork, printed to order. On the product page you choose between two papers: Classic, a heavyweight matte poster stock, and Premium Matte, a museum-weight matte that is heavier and smoother.",
          "An unframed print ships rolled in a tube. A framed print comes in a black wood frame, ready to hang, and ships boxed.",
          ["There are photos of framed prints on a wall in the ", GALLERY, "."],
        ],
      },
      {
        heading: "When to pick each one",
        paragraphs: [
          "Order unframed if you already have a frame, if you want to take the print to a framer near you, or if you are not ready to hang it yet. Order framed if you want to open the box and put the print straight on the wall.",
          [
            "The ",
            { href: "/collections/framed-muay-thai-posters", label: "framed posters" },
            " collection opens each cover as a framed 13 × 19″ on Classic paper. From there you can change the size and the paper on the product page.",
          ],
        ],
      },
      {
        heading: "Shipping",
        paragraphs: [
          [
            `A4 unframed ships free in the United States. Framed prints, 13 × 19″, and larger sizes use the size-based rate (framed and unframed differ). We ship to the United States and Canada, and orders arrive within ${DELIVERY_MAX_DAYS} days of ordering. Our 30-day return policy is on the `,
            { href: "/returns", label: "Returns & Refunds" },
            " page.",
          ],
        ],
      },
      {
        heading: "Which covers suit a frame",
        paragraphs: [
          [
            "Covers with tall, full-length fighters, such as ",
            { href: "/poster/phetsak-jo-1986", label: "Phetsak vs Jo Muangchon" },
            ", look settled in a frame because the standing figures run parallel to its sides.",
          ],
          [
            "A busy cover like ",
            { href: "/poster/six-four-1993", label: "Six Champions, Four Legends" },
            ", with ten fighters stacked in rows, also works unframed on a wide wall where you want nothing around the artwork.",
          ],
        ],
      },
    ],
    relatedPosterIds: ["phetsak-jo-1986", "six-four-1993", "champion-green", "fighter-195"],
    related: [{ href: "/collections/framed-muay-thai-posters", label: "Framed Muay Thai posters" }],
  },
  {
    slug: "thai-fight-magazine-cover-look",
    title: "The Look of Thai Fight-Magazine Covers",
    h1: "What Thai fight-magazine covers look like in these prints",
    description:
      "The lettering, date lines, and blocks of colour that run through the eighteen Ring Cards covers.",
    datePublished: "2026-12-01",
    indexPosterId: "boxing-1974",
    lead: { kind: "poster", posterId: "boxing-1974" },
    blocks: [
      {
        paragraphs: [
          "Our eighteen covers are original vintage-inspired artwork, drawn in the style of the Thai fight weeklies of the 1970s, 1980s, and 1990s. A few things come up again and again across them, and they are worth knowing before you pick one for a wall.",
        ],
      },
      {
        heading: "Issue numbers and date lines",
        paragraphs: [
          [
            "Most of the covers carry an issue number and a date, the way a weekly magazine would. ",
            { href: "/poster/boxing-1974", label: "Rungrit vs Thongnoi" },
            " is laid out as issue 91, dated Thursday 19 September. Rungrit in red trunks and Thongnoi in yellow stand in front of the ropes, with four more fighters placed around them.",
          ],
        ],
      },
      {
        heading: "Colour grounds and portrait grids",
        paragraphs: [
          [
            { href: "/poster/saengsak-jaoruean-1993", label: "Saengsak vs Jaoruean" },
            " sets its two fighters on a pink ground with a golden Buddha between them and five more fighters along the bottom.",
          ],
          [
            { href: "/poster/six-four-1993", label: "Six Champions, Four Legends" },
            " is built as a grid instead, with six belted champions across the top and four Thai fighters holding medals below.",
          ],
        ],
      },
      {
        heading: "Main-event covers",
        paragraphs: [
          [
            "Two of the covers drop the date line and work as posters for a single bout or fighter. ",
            { href: "/poster/dual-fighters", label: "Main Event" },
            " puts two fighters in yellow and purple trunks against blocks of orange, green, and the colours of the Thai flag. ",
            { href: "/poster/champion-green", label: "The Champion" },
            " shows a belted champion in blue trunks on a forest-green field with rainbow arcs behind him.",
          ],
        ],
      },
      {
        heading: "Covers by decade",
        paragraphs: [
          "Four covers carry a year on the artwork. They are styled after the look of Thai fight weeklies from those decades, not printed from period magazines.",
          [
            { href: "/poster/boxing-1974", label: "Rungrit vs Thongnoi" },
            " is styled after the 1970s and is dated 1974. ",
            { href: "/poster/phetsak-jo-1986", label: "Phetsak vs Jo Muangchon" },
            " is styled after the 1980s and is dated 1986.",
          ],
          [
            { href: "/poster/saengsak-jaoruean-1993", label: "Saengsak vs Jaoruean" },
            " and ",
            { href: "/poster/six-four-1993", label: "Six Champions, Four Legends" },
            " are both styled after the 1990s and dated 1993. The other nine covers use an issue number or no year.",
          ],
          [
            "You can see all eighteen covers in the ",
            { href: "/#cards", label: "catalog" },
            ", or start with the smaller sizes in the ",
            { href: "/collections/muay-thai-gifts", label: "gifts collection" },
            ". Covers that suit a coach are on ",
            { href: "/collections/muay-thai-gifts-for-coaches", label: "gifts for coaches" },
            ".",
          ],
        ],
      },
    ],
    relatedPosterIds: ["boxing-1974", "saengsak-jaoruean-1993", "dual-fighters", "champion-green"],
    related: [
      { href: "/collections/muay-thai-gifts", label: "Muay Thai gifts" },
      { href: "/collections/muay-thai-gifts-for-coaches", label: "Muay Thai gifts for coaches" },
    ],
  },
  {
    slug: "muay-thai-poster-buying-checklist",
    title: "Buying Checklist for a Muay Thai Poster Online",
    h1: "What to check before buying a Muay Thai poster online",
    description:
      "A short checklist for size, paper, frame, shipping country, delivery time, and returns before you order a Muay Thai poster print.",
    datePublished: "2026-12-03",
    indexPosterId: "dual-fighters",
    lead: { kind: "gallery", galleryId: "boxing-1974-wrap" },
    blocks: [
      {
        paragraphs: [
          "Ring Cards sells eighteen covers of original vintage-inspired artwork, printed to order. Before you buy any Muay Thai poster online, check six things: size, paper, frame, shipping country, delivery time, and returns. This list is written for what we sell, not for other shops.",
        ],
      },
      {
        heading: "Size",
        paragraphs: [
          [
            "Measure the wall first. Our sizes run from A4 (21 × 29.7 cm) to 30 × 40″ (76.2 × 101.6 cm). A desk or shelf usually wants A4 or 13 × 19″. A sofa wall or training room usually wants A2 or A1. A full gym wall can take A1 or 30 × 40″. The ",
            { href: "/journal/choosing-poster-size-for-your-wall", label: "poster size guide" },
            " walks through each size with room examples.",
          ],
        ],
      },
      {
        heading: "Paper",
        paragraphs: [
          "Every cover is offered on two papers. Classic is a heavyweight matte poster stock. Premium Matte is a museum-weight matte that is heavier and smoother. Both are matte, so glare is low under room lights. You pick the paper on the product page; it is not a separate product.",
        ],
      },
      {
        heading: "Frame",
        paragraphs: [
          [
            "An unframed print ships rolled in a tube. A framed print comes in a black wood frame, ready to hang, and ships boxed. A4 unframed ships free in the US; framed prints and larger sizes use the size-based rate. The ",
            { href: "/journal/framed-or-unframed-muay-thai-posters", label: "framed or unframed guide" },
            " covers when each option makes sense, and the ",
            { href: "/collections/framed-muay-thai-posters", label: "framed posters" },
            " collection opens every cover as a framed 13 × 19″.",
          ],
        ],
      },
      {
        heading: "Shipping country",
        paragraphs: [
          "We ship to the United States and Canada only. If your address is outside those two countries, we cannot take the order. Confirm the country at checkout before you pay.",
        ],
      },
      {
        heading: "Delivery time",
        paragraphs: [
          `Orders arrive within ${DELIVERY_MAX_DAYS} days of ordering. That window covers making the print and transit together. If you need a gift for a fixed date, order at least ${DELIVERY_MAX_DAYS} days ahead.`,
        ],
      },
      {
        heading: "Returns",
        paragraphs: [
          [
            "You can return a print within 30 days of delivery. That covers framed and unframed prints in every size and paper we sell. For a change of mind, you pay return shipping; original shipping is not refunded. Damaged or wrong items are handled under the same window. The full wording is on the ",
            { href: "/returns", label: "Returns & Refunds" },
            " page.",
          ],
          [
            "If you are buying as a gift, the ",
            { href: "/collections/muay-thai-gifts", label: "Muay Thai gifts" },
            " collection opens each cover in 13 × 19″. For a coach or trainer, start with ",
            { href: "/collections/muay-thai-gifts-for-coaches", label: "gifts for coaches" },
            ". For a price cap that includes shipping, use ",
            { href: "/collections/muay-thai-gifts-by-budget", label: "gifts by budget" },
            ". You can change size, paper, and frame on any product page before you add it to the bag.",
          ],
        ],
      },
    ],
    relatedPosterIds: ["dual-fighters", "boxing-1974", "champion-green", "phetsak-jo-1986"],
    related: [
      { href: "/collections/muay-thai-gifts", label: "Muay Thai gifts" },
      { href: "/collections/muay-thai-gifts-for-coaches", label: "Muay Thai gifts for coaches" },
      { href: "/collections/muay-thai-gifts-by-budget", label: "Muay Thai gifts by budget" },
      { href: "/collections/framed-muay-thai-posters", label: "Framed Muay Thai posters" },
      { href: "/journal/choosing-poster-size-for-your-wall", label: "Choosing a poster size" },
      { href: "/journal/framed-or-unframed-muay-thai-posters", label: "Framed or unframed" },
    ],
  },
  {
    slug: "original-thai-fight-magazines-or-new-prints",
    title: "Original Magazines or New Prints",
    h1: "Original magazines or new prints",
    description:
      "Ring Cards sells new prints of original vintage-inspired artwork, not old magazines. How that differs from collecting period covers.",
    datePublished: "2026-12-03",
    indexPosterId: "champ-muay-162",
    lead: { kind: "poster", posterId: "champ-muay-162" },
    blocks: [
      {
        paragraphs: [
          "People looking for Thai fight covers often start with the same question: do I want an old magazine, or a new print for the wall? Ring Cards sells the second. Every cover here is original vintage-inspired artwork, drawn in the look of fight weeklies from the 1970s, 1980s, and 1990s. We print them to order. We do not sell period magazines, cut covers, or used issues.",
        ],
      },
      {
        heading: "What a new print is",
        paragraphs: [
          "A Ring Cards print is a fresh sheet made when you order. You choose the size, the paper, and whether it ships framed or rolled. The artwork is ours: fighters, city or country lines, and date or issue marks laid out like a cover, not a scan of someone else's magazine.",
          [
            "The ",
            { href: "/journal/thai-fight-magazine-cover-look", label: "cover look article" },
            " walks through the lettering, date lines, and colour blocks that run through the eighteen covers.",
          ],
        ],
      },
      {
        heading: "What an original magazine is",
        paragraphs: [
          "An original magazine is a paper issue printed years ago for newsstands. Collectors buy those for the object itself: the paper stock, the fold, the ads, and the wear. Condition, completeness, and provenance matter. Prices move with scarcity, and each copy is unique. That market is separate from wall art. We do not stock those issues, and this page does not tell you where to find them.",
        ],
      },
      {
        heading: "How to choose",
        paragraphs: [
          "Buy a new print when you want a cover-style piece sized for a desk, sofa wall, or gym, with a clear frame or tube option and a return window. Buy an original magazine when you want the period object for a collection, and you are ready to judge condition yourself.",
          [
            "If a new print is what you want, start with the ",
            { href: "/#cards", label: "catalog" },
            " or the smaller sizes in the ",
            { href: "/collections/muay-thai-gifts", label: "gifts collection" },
            ". For a coach gift, see ",
            { href: "/collections/muay-thai-gifts-for-coaches", label: "gifts for coaches" },
            "; for a delivered-price cap, see ",
            { href: "/collections/muay-thai-gifts-by-budget", label: "gifts by budget" },
            ". For hang-ready pieces, open the ",
            { href: "/collections/framed-muay-thai-posters", label: "framed posters" },
            " collection. Size and frame choices are covered in the ",
            { href: "/journal/choosing-poster-size-for-your-wall", label: "size guide" },
            " and the ",
            { href: "/journal/framed-or-unframed-muay-thai-posters", label: "framed or unframed guide" },
            ".",
          ],
        ],
      },
    ],
    relatedPosterIds: ["champ-muay-162", "yod-muay-186", "boxing-1974", "muay-thai-158"],
    related: [
      { href: "/collections/muay-thai-gifts", label: "Muay Thai gifts" },
      { href: "/collections/muay-thai-gifts-for-coaches", label: "Muay Thai gifts for coaches" },
      { href: "/collections/muay-thai-gifts-by-budget", label: "Muay Thai gifts by budget" },
      { href: "/collections/framed-muay-thai-posters", label: "Framed Muay Thai posters" },
      { href: "/journal/thai-fight-magazine-cover-look", label: "The cover look" },
    ],
  },
];

export function journalArticleFor(slug: string): JournalArticle | undefined {
  return JOURNAL_ARTICLES.find(article => article.slug === slug);
}
