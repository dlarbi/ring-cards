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
          "Ring Cards sells thirteen covers, all original vintage-inspired artwork laid out like Thai fight-magazine covers. Every cover comes in five sizes, from A4 up to 30 × 40″, and you can order any of them framed or unframed.",
          "The easiest way to choose is to stand where people will look at the print from and measure how much wall you have. Then pick the size that still leaves some bare wall on each side.",
        ],
      },
      {
        heading: "Size comparison",
        paragraphs: [
          "Print prices below are the lowest Classic or Premium Matte price for that size. Shipping is by size and is the same framed or unframed.",
        ],
        sizeComparisonTable: true,
      },
      {
        heading: "Desk, shelf, and hallway",
        paragraphs: [
          [
            "A4 is 21 × 29.7 cm and A3 is 29.7 × 42 cm, which suits a desk, a shelf, or a narrow hallway where you stand close to the print. The ",
            { href: "/collections/muay-thai-gifts", label: "Muay Thai gifts" },
            " collection opens each cover in A3, and you can change the size on any product page, for example on ",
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
            " collection opens each cover as a framed A3 on Classic paper. From there you can change the size and the paper on the product page.",
          ],
        ],
      },
      {
        heading: "Shipping",
        paragraphs: [
          [
            "Shipping is priced by the size of the print, and the rate is the same framed or unframed. We ship to the United States and Canada, and orders arrive within ten days of ordering. Our 30-day return policy is on the ",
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
      "The lettering, date lines, and blocks of colour that run through the thirteen Ring Cards covers.",
    datePublished: "2026-12-01",
    indexPosterId: "boxing-1974",
    lead: { kind: "poster", posterId: "boxing-1974" },
    blocks: [
      {
        paragraphs: [
          "Our thirteen covers are original vintage-inspired artwork, drawn in the style of the Thai fight weeklies of the 1970s, 1980s, and 1990s. A few things come up again and again across them, and they are worth knowing before you pick one for a wall.",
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
            "You can see all thirteen covers in the ",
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
];

export function journalArticleFor(slug: string): JournalArticle | undefined {
  return JOURNAL_ARTICLES.find(article => article.slug === slug);
}
