export type JournalLink = { href: string; label: string };

export type JournalBlock = {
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
      "How to pick an A4 through 30 × 40″ vintage-inspired Muay Thai poster for a home wall, corner, or gym — with sizes from the Ring Cards catalog.",
    datePublished: "2026-12-01",
    blocks: [
      {
        paragraphs: [
          "Ring Cards prints are original vintage-inspired fight-magazine cover artwork. The catalog runs from A4 to 30 × 40″, unframed or in a black wood frame. The right size depends on how far viewers stand and how much wall you have — not on a real event or venue.",
          {
            lead: "For a desk, shelf, or narrow hallway, A4 and A3 keep the typography readable at arm's length. Browse ",
            links: [{ href: "/collections/muay-thai-gifts", label: "Muay Thai gifts" }],
            tail: " for those sizes, or open any cover — for example ",
          },
        ],
      },
      {
        paragraphs: [
          {
            lead: "",
            links: [{ href: "/poster/saengsak-jaoruean-1993", label: "Saengsak vs Jaoruean" }],
            tail: " — and use the size picker on the product page.",
          },
          "Behind a sofa or along a training-room wall, A2 and A1 let headline type carry without crowding smaller furniture. Step back roughly three metres: if you can read the kicker line, the scale works. The ",
          {
            lead: "",
            links: [{ href: "/gallery", label: "gallery" }],
            tail: " has real photos of framed prints on a wall.",
          },
          {
            lead: "For a full gym wall above bags or along a mirror line, A1 and 30 × 40″ are the catalog's largest formats. The ",
            links: [{ href: "/collections/muay-thai-gym-wall-art", label: "gym wall art collection" }],
            tail: " opens each cover in A1 Classic unframed so you can compare framing on the product page. Gym owners ordering more than ten of one line should see ",
          },
          {
            lead: "",
            links: [{ href: "/gym-owners", label: "gym owners" }],
            tail: " for email ordering.",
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
    h1: "Framed or unframed?",
    description:
      "When to choose a black wood frame or a rolled vintage-inspired Muay Thai poster from Ring Cards — shipping, display, and the same thirteen covers either way.",
    datePublished: "2026-12-01",
    blocks: [
      {
        paragraphs: [
          "Every Ring Cards cover ships as a print on heavyweight matte stock. You choose unframed — rolled in a tube — or framed in black wood, glazed and wired to hang. The artwork is the same vintage-inspired design either way. See a print on a wall and in packaging in the ",
          {
            lead: "",
            links: [{ href: "/gallery", label: "gallery" }],
            tail: ".",
          },
          {
            lead: "Unframed suits flat files, gifts you will frame locally, or tight remodel budgets. Framed arrives boxed and ready to hang, which is what most walls above a home gym need. The ",
            links: [{ href: "/collections/framed-muay-thai-posters", label: "framed poster collection" }],
            tail: " opens each cover in A3 Classic framed; change size and finish on the product page.",
          },
        ],
      },
      {
        paragraphs: [
          "Shipping is rated by print size, not by frame choice — the checkout page shows the exact rate for your country. United States and Canada only; delivered within ten days of ordering with the return policy on ",
          {
            lead: "",
            links: [{ href: "/returns", label: "Returns & Refunds" }],
            tail: ".",
          },
          {
            lead: "Covers with strong vertical fighters — such as ",
            links: [{ href: "/poster/phetsak-jo-1986", label: "Phetsak vs Jo Muangchon" }],
            tail: " — often look finished in a frame because the full-length figures align with the moulding. Busy multi-fighter layouts like ",
          },
          {
            lead: "",
            links: [{ href: "/poster/six-four-1993", label: "Six Champions, Four Legends" }],
            tail: " read well unframed on a wide wall where you want the print edge to edge.",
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
      "Typography, colour, and layout in Ring Cards' thirteen vintage-inspired Muay Thai poster designs — inspired by Thai fight weeklies, not tied to a real issue or venue.",
    datePublished: "2026-12-01",
    blocks: [
      {
        paragraphs: [
          "Thai fight weeklies from the 1970s through the 1990s mixed bold Thai and Latin type, dated kickers, fighter portraits, and saturated blocks of colour. Ring Cards' thirteen covers are original vintage-inspired artwork in that spirit — they are not reproductions of a specific magazine issue and they do not name a stadium or promotion. Real photos of prints on a wall are in the ",
          {
            lead: "",
            links: [{ href: "/gallery", label: "gallery" }],
            tail: ".",
          },
          {
            lead: "Issue-style numbering appears on prints such as ",
            links: [{ href: "/poster/boxing-1974", label: "Rungrit vs Thongnoi" }],
            tail: ", with a Thursday date line and fighters gathered at the ropes. Pairing red and yellow trunks against a flat ground is a classic weekly-cover move.",
          },
        ],
      },
      {
        paragraphs: [
          {
            lead: "Pink fields and ornamental corners show up on ",
            links: [{ href: "/poster/saengsak-jaoruean-1993", label: "Saengsak vs Jaoruean" }],
            tail: ", where garlands and a central figure anchor the layout. Champion grids — six portraits over four smaller fighters — echo special issues like ",
          },
          {
            lead: "",
            links: [{ href: "/poster/six-four-1993", label: "Six Champions, Four Legends" }],
            tail: ".",
          },
          "Graphic main-event posters push colour blocks harder: see the orange, green, and flag tones on ",
          {
            lead: "",
            links: [{ href: "/poster/dual-fighters", label: "Main Event" }],
            tail: ", or the green ground and rainbow arcs behind the belted fighter on ",
          },
          {
            lead: "",
            links: [{ href: "/poster/champion-green", label: "The Champion" }],
            tail: ".",
          },
          {
            lead: "To shop by mood, start on the ",
            links: [{ href: "/", label: "home catalog" }],
            tail: " or the ",
          },
          {
            lead: "",
            links: [{ href: "/collections/muay-thai-gifts", label: "gifts collection" }],
            tail: " for smaller sizes.",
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