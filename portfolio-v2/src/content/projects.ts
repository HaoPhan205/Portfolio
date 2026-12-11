/**
 * Noi dung du an. Giai doan sau se doc tu Payload CMS;
 * de o day truoc de trang chay duoc ma chua can database.
 */
export type Locale = "vi" | "en";

export type Project = {
  slug: string;
  year: number;
  featured: boolean;
  client: string;
  tools: string;
  kind: Record<Locale, string>;
  title: Record<Locale, string>;
  summary: Record<Locale, string>;
  role: Record<Locale, string>;
  period: Record<Locale, string>;
  deliverable: Record<Locale, string>;
  tags: Record<Locale, string[]>;
};

export const projects: Project[] = [
  {
    slug: "fam-brands-welcome-home",
    year: 2026,
    featured: true,
    client: "FAM Brands",
    tools: "Premiere Pro, After Effects",
    kind: { vi: "Video thương hiệu", en: "Brand film" },
    title: {
      vi: "FAM Brands — Welcome Home",
      en: "FAM Brands — Welcome Home",
    },
    summary: {
      vi: "Phim ngắn ghi lại ngày công ty chuyển về trụ sở mới. Tôi dựng toàn bộ và xử lý màu.",
      en: "A short film of the day the company moved into its new office. I cut and graded all of it.",
    },
    role: { vi: "Dựng phim, xử lý màu", en: "Edit, colour" },
    period: { vi: "[2 tuần, 12/2026]", en: "[2 weeks, Dec 2026]" },
    deliverable: {
      vi: "[1 bản 2:00 · 2 bản dọc 0:30]",
      en: "[1 × 2:00 · 2 × 0:30 vertical]",
    },
    tags: { vi: ["Dựng phim", "Color"], en: ["Edit", "Colour"] },
  },
  {
    slug: "beyond-the-decade",
    year: 2026,
    featured: false,
    client: "Brothers & Sisters Gala",
    tools: "After Effects, Illustrator",
    kind: { vi: "Motion · LED", en: "Motion · LED" },
    title: { vi: "Beyond the Decade", en: "Beyond the Decade" },
    summary: {
      vi: "Animation cho màn LED sân khấu và bộ thiệp mời của đêm gala.",
      en: "Stage LED animation and the invitation set for the gala night.",
    },
    role: { vi: "Motion, thiết kế", en: "Motion, design" },
    period: { vi: "[11/2026]", en: "[Nov 2026]" },
    deliverable: { vi: "[Animation LED · thiệp mời]", en: "[LED loop · invites]" },
    tags: { vi: ["Motion", "Thiết kế"], en: ["Motion", "Design"] },
  },
  {
    slug: "nha-phoenix-gala",
    year: 2026,
    featured: false,
    client: "Nhà Phoenix",
    tools: "Next.js, After Effects",
    kind: { vi: "Web · Motion", en: "Web · Motion" },
    title: {
      vi: "Nhà Phoenix — Gala tổng kết",
      en: "Phoenix House — Year-end gala",
    },
    summary: {
      vi: "Web check-in với linh vật theo vai trò, chạy trực tiếp trong đêm sự kiện.",
      en: "A check-in site with role-based mascots, running live on the night.",
    },
    role: { vi: "Web, motion", en: "Web, motion" },
    period: { vi: "[12/2026]", en: "[Dec 2026]" },
    deliverable: { vi: "[Web check-in]", en: "[Check-in web app]" },
    tags: { vi: ["Web", "Motion"], en: ["Web", "Motion"] },
  },
];

export const getProject = (slug: string) =>
  projects.find((p) => p.slug === slug);
