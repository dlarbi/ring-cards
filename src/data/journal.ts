export type JournalLink = { href: string; label: string };

export type JournalBlock = {
  /** Section heading inside the article. */
  heading?: string;
  paragraphs: readonly (string | { lead: string; links: readonly JournalLink[]; tail?: string })[];
};

export type JournalArticle = {
  slug: string;
  title: string;
  h1: string;
  description: string;
  datePublished: string;
  blocks: readonly JournalBlock[];
  /** Product and collection links called out at the end. */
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
      "A4 through 30 × 40″ for a desk, a sofa wall, or a full gym row. Sizes match the Ring Cards catalog.",
    datePublished: "2026-12-01",
    blocks: [
      {
        heading: "What we print",
        paragraphs: [
          "Ring Cards sells thirteen vintage-inspired fight-magazine covers on heavyweight matte stock. Each cover runs A4 to 30 × 40″, unframed or in a black wood frame.",
          "Pick size from viewing distance and free wall width. The art is original layout work, not a poster for a real bout.",
        ],
      },
      {
        heading: "Desk, shelf, and hallway",
        paragraphs: [
          {
            lead: "A4 and A3 stay readable at arm's length. The ",
            links: [{ href: "/collections/muay-thai-gifts", label: "Muay Thai gifts" }],
            tail: " collection lists those sizes. Open any product page and use the size picker, for example ",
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
          "A2 and A1 let the headline type carry behind a sofa or along a training room. Stand about three metres back. If the kicker line reads clearly, the scale works.",
          {
            lead: "Framed examples hang in the ",
            links: [{ href: "/gallery", label: "gallery" }],
            tail: ".",
          },
        ],
      },
      {
        heading: "Full gym wall",
        paragraphs: [
          {
            lead: "A1 and 30 × 40″ are the largest catalog sizes. The ",
            links: [{ href: "/collections/muay-thai-gym-wall-art", label: "gym wall art collection" }],
            tail: " opens every cover in A1 Classic unframed. Change finish and framing on the product page.",
          },
          {
            lead: "Gym owners who need more than ten of one line should email via ",
            links: [{ href: "/gym-owners", label: "gym owners" }],
            tail: ".",
          },
        ],
      },
    ],
    related: [
      { href: "/poster/dual-fighters", label: "Main Event print" },
      { href: "/collections/muay-thai-gym-wall-art", label: "Gym wall art collection" },
    ],
  },
  {
    slug: "framed-or-unframed-muay-thai-posters",
    title: "Framed or Unframed Muay Thai Posters",
    h1: "Framed or unframed",
    description:
      "Rolled tube or black wood frame for the same thirteen covers. Shipping follows print size, not frame choice.",
    datePublished: "2026-12-01",
    blocks: [
      {
        heading: "What leaves the shop",
        paragraphs: [
          "Every cover prints on heavyweight matte stock. Unframed ships rolled in a tube. Framed uses black wood, glaze, and hanging wire, boxed for delivery.",
          {
            lead: "Wall and wrap photos are in the ",
            links: [{ href: "/gallery", label: "gallery" }],
            tail: ".",
          },
        ],
      },
      {
        heading: "When to pick each finish",
        paragraphs: [
          "Unframed suits flat storage, local framing, or a tight budget. Framed arrives ready to hang, which is what most home gym walls need.",
          {
            lead: "The ",
            links: [{ href: "/collections/framed-muay-thai-posters", label: "framed poster collection" }],
            tail: " opens each cover in A3 Classic framed. Other sizes and finishes sit on the product page.",
          },
        ],
      },
      {
        heading: "Shipping",
        paragraphs: [
          {
            lead: "Checkout prices shipping by print size. United States and Canada only. Delivered within ten days of ordering. See ",
            links: [{ href: "/returns", label: "Returns & Refunds" }],
            tail: " for the return window.",
          },
        ],
      },
      {
        heading: "Covers and moulding",
        paragraphs: [
          {
            lead: "Tall vertical fighters, such as ",
            links: [{ href: "/poster/phetsak-jo-1986", label: "Phetsak vs Jo Muangchon" }],
            tail: ", often suit a frame because the figures line up with the moulding.",
          },
          {
            lead: "Busy grids like ",
            links: [{ href: "/poster/six-four-1993", label: "Six Champions, Four Legends" }],
            tail: " can read well unframed on a wide wall where you want the sheet edge to edge.",
          },
        ],
      },
    ],
    related: [
      { href: "/poster/champion-green", label: "The Champion print" },
      { href: "/collections/framed-muay-thai-posters", label: "Framed posters collection" },
    ],
  },
  {
    slug: "thai-fight-magazine-cover-look",
    title: "The Look of Thai Fight-Magazine Covers",
    h1: "What Thai fight-magazine covers look like in these prints",
    description:
      "Thai and Latin type, issue numbers, and colour fields on thirteen Ring Cards covers. Vintage-inspired artwork only.",
    datePublished: "2026-12-01",
    blocks: [
      {
        heading: "What the layouts borrow",
        paragraphs: [
          "Thai fight weeklies from the 1970s through the 1990s used bold type, dated kickers, fighter portraits, and flat colour blocks.",
          "Ring Cards has thirteen covers in that spirit. They are original artwork, not a scan of a real issue, and they do not name a stadium or promotion.",
          {
            lead: "Installed prints appear in the ",
            links: [{ href: "/gallery", label: "gallery" }],
            tail: ".",
          },
        ],
      },
      {
        heading: "Issue numbers and dates",
        paragraphs: [
          {
            lead: "",
            links: [{ href: "/poster/boxing-1974", label: "Rungrit vs Thongnoi" }],
            tail: " carries a Thursday date line and six fighters at the ropes. Red and yellow trunks on a flat ground show up often on weekly covers.",
          },
        ],
      },
      {
        heading: "Colour fields and grids",
        paragraphs: [
          {
            lead: "Pink grounds and corner ornaments appear on ",
            links: [{ href: "/poster/saengsak-jaoruean-1993", label: "Saengsak vs Jaoruean" }],
            tail: ", with garlands and a central figure.",
          },
          {
            lead: "Six portraits over four smaller fighters define ",
            links: [{ href: "/poster/six-four-1993", label: "Six Champions, Four Legends" }],
            tail: ", in the style of a special issue grid.",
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
            tail: " or shop smaller sizes in the ",
          },
          {
            lead: "",
            links: [{ href: "/collections/muay-thai-gifts", label: "gifts collection" }],
            tail: ".",
          },
        ],
      },
    ],
    related: [
      { href: "/poster/fighter-195", label: "Saranyod vs Saransak print" },
      { href: "/collections/muay-thai-gifts", label: "Gifts collection" },
    ],
  },
];

export function journalArticleFor(slug: string): JournalArticle | undefined {
  return JOURNAL_ARTICLES.find(article => article.slug === slug);
}