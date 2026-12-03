export type JournalLink = { href: string; label: string };

export type JournalBlock = {
  /** Section heading inside the article. */
  heading?: string;
  paragraphs: readonly (string | { lead: string; links: readonly JournalLink[]; tail?: string })[];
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
  /** Collection or shop links beside the tiles. */
  related: readonly JournalLink[];
};

export const JOURNAL_PATH = "/journal";

export const journalArticlePath = (slug: string) => `${JOURNAL_PATH}/${slug}`;

export const JOURNAL_ARTICLES: readonly JournalArticle[] = [
  {
    slug: "choosing-poster-size-for-your-wall",
    title: "Choosing a Poster Size for Your Wall or Gym",
    h1: "Choosing a poster size for your wall or gym",
    description:
      "How we think about A4 through 30 × 40″ when a print is going above a desk, a sofa, or a full gym wall.",
    datePublished: "2026-12-01",
    indexPosterId: "saengsak-jaoruean-1993",
    lead: { kind: "gallery", galleryId: "boxing-1974-wall" },
    blocks: [
      {
        heading: "Sizes in the shop",
        paragraphs: [
          "Ring Cards publishes thirteen original vintage-inspired fight-magazine covers. On each product page you choose a size from A4 to 30 × 40″, a Classic or Premium Matte paper finish, and framed or unframed.",
          "We make every print to order. Stand where viewers will stand, mark how wide the wall is, and pick the size that leaves a little air on the sides.",
        ],
      },
      {
        heading: "Desk, shelf, and hallway",
        paragraphs: [
          {
            lead: "A4 and A3 are the sizes most people use on a desk, a shelf, or a narrow hall. The ",
            links: [{ href: "/collections/muay-thai-gifts", label: "Muay Thai gifts" }],
            tail: " collection opens those sizes, and you can switch size and finish on any cover, for example ",
          },
          {
            lead: "",
            links: [{ href: "/poster/saengsak-jaoruean-1993", label: "Saengsak vs Jaoruean" }],
            tail: ".",
          },
        ],
      },
      {
        heading: "Sofa wall and training room",
        paragraphs: [
          "A2 and A1 give the headline type room behind a sofa or along a training wall. Step back about three metres; if you can still read the kicker line comfortably, that size will work in the room.",
          {
            lead: "You can see framed prints at that scale in the ",
            links: [{ href: "/gallery", label: "gallery" }],
            tail: ".",
          },
        ],
      },
      {
        heading: "Full gym wall",
        paragraphs: [
          {
            lead: "A1 and 30 × 40″ are the largest sizes on the size picker. The ",
            links: [{ href: "/collections/muay-thai-gym-wall-art", label: "gym wall art" }],
            tail: " collection opens each cover in A1 · Classic · Unframed so you can compare finishes before you order.",
          },
          {
            lead: "If you need more than ten copies of one line, email us through ",
            links: [{ href: "/gym-owners", label: "gym owners" }],
            tail: " and we will sort payment and shipping by email.",
          },
        ],
      },
    ],
    relatedPosterIds: ["dual-fighters"],
    related: [{ href: "/collections/muay-thai-gym-wall-art", label: "Muay Thai gym wall art" }],
  },
  {
    slug: "framed-or-unframed-muay-thai-posters",
    title: "Framed or Unframed Muay Thai Posters",
    h1: "Framed or unframed",
    description:
      "What changes when you choose the black wood frame or a rolled print in a tube, and how shipping is priced.",
    datePublished: "2026-12-01",
    indexPosterId: "phetsak-jo-1986",
    lead: { kind: "gallery", galleryId: "boxing-1974-wrap" },
    blocks: [
      {
        heading: "What we send",
        paragraphs: [
          "You pick Classic or Premium Matte paper on the product page. Unframed prints ship rolled in a tube. Framed prints come in the black wood frame listed on the product page, ready to hang, and ship in a box.",
          {
            lead: "Photos of both finishes are in the ",
            links: [{ href: "/gallery", label: "gallery" }],
            tail: ".",
          },
        ],
      },
      {
        heading: "When to pick each finish",
        paragraphs: [
          "Unframed is easy to store flat, take to a local framer, or keep for a later remodel. Framed is what most people want above a home gym because it arrives wired and ready to put on the wall.",
          {
            lead: "The ",
            links: [{ href: "/collections/framed-muay-thai-posters", label: "framed posters" }],
            tail: " collection opens each cover in A3 · Classic · Framed. You can move to any other size, finish, and frame on the product page.",
          },
        ],
      },
      {
        heading: "Shipping",
        paragraphs: [
          {
            lead: "Checkout adds shipping from the print size; framed and unframed use the same rate for that size. We ship to the United States and Canada. See ",
            links: [{ href: "/returns", label: "Returns & Refunds" }],
            tail: " for delivery timing and returns.",
          },
        ],
      },
      {
        heading: "Covers and frames",
        paragraphs: [
          {
            lead: "Tall vertical fighters, such as ",
            links: [{ href: "/poster/phetsak-jo-1986", label: "Phetsak vs Jo Muangchon" }],
            tail: ", often look good in a frame because the figures line up with the moulding.",
          },
          {
            lead: "Wide grids such as ",
            links: [{ href: "/poster/six-four-1993", label: "Six Champions, Four Legends" }],
            tail: " can read well unframed when you want the sheet edge to edge on a long wall.",
          },
        ],
      },
    ],
    relatedPosterIds: ["champion-green"],
    related: [{ href: "/collections/framed-muay-thai-posters", label: "Framed Muay Thai posters" }],
  },
  {
    slug: "thai-fight-magazine-cover-look",
    title: "The Look of Thai Fight-Magazine Covers",
    h1: "What Thai fight-magazine covers look like in these prints",
    description:
      "The typography, dated kickers, and colour blocks you see across the thirteen Ring Cards covers.",
    datePublished: "2026-12-01",
    indexPosterId: "boxing-1974",
    lead: { kind: "poster", posterId: "boxing-1974" },
    blocks: [
      {
        paragraphs: [
          "Every Ring Cards cover is original vintage-inspired artwork in the spirit of Thai fight weeklies from the 1970s through the 1990s.",
        ],
      },
      {
        heading: "Issue lines and dates",
        paragraphs: [
          {
            lead: "",
            links: [{ href: "/poster/boxing-1974", label: "Rungrit vs Thongnoi" }],
            tail: " carries a Thursday date line and six fighters at the ropes, with red and yellow trunks on a flat ground.",
          },
        ],
      },
      {
        heading: "Colour fields and grids",
        paragraphs: [
          {
            lead: "Pink grounds and corner ornaments show up on ",
            links: [{ href: "/poster/saengsak-jaoruean-1993", label: "Saengsak vs Jaoruean" }],
            tail: ", with garlands and a central figure.",
          },
          {
            lead: "Six portraits over four smaller fighters define ",
            links: [{ href: "/poster/six-four-1993", label: "Six Champions, Four Legends" }],
            tail: ", in the style of a special-issue grid.",
          },
        ],
      },
      {
        heading: "Main-event colour",
        paragraphs: [
          {
            lead: "Orange, green, and flag blocks fill ",
            links: [{ href: "/poster/dual-fighters", label: "Main Event" }],
            tail: ". ",
          },
          {
            lead: "A green field and rainbow arcs sit behind the belted fighter on ",
            links: [{ href: "/poster/champion-green", label: "The Champion" }],
            tail: ".",
          },
          {
            lead: "Browse every cover on the ",
            links: [{ href: "/", label: "home catalog" }],
            tail: ", or start with smaller sizes in the ",
          },
          {
            lead: "",
            links: [{ href: "/collections/muay-thai-gifts", label: "gifts collection" }],
            tail: ".",
          },
        ],
      },
    ],
    relatedPosterIds: ["fighter-195"],
    related: [{ href: "/collections/muay-thai-gifts", label: "Muay Thai gifts" }],
  },
];

export function journalArticleFor(slug: string): JournalArticle | undefined {
  return JOURNAL_ARTICLES.find(article => article.slug === slug);
}