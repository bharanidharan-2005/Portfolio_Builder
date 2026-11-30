import { SECTION_LABELS } from "./constants.js";

export const SECTION_CATEGORIES = [
  {
    id: "core",
    label: "Core Essentials",
    items: [
      { type: "hero", label: "Hero", desc: "Name, headline, intro & CTAs" },
      { type: "about", label: "About Me", desc: "Biography & portrait photo" },
      { type: "skills", label: "Skills", desc: "Skill bars & proficiency" },
      { type: "contact", label: "Contact", desc: "Social links & inquiry form" },
    ],
  },
  {
    id: "credentials",
    label: "Work & Credentials",
    items: [
      { type: "projects_grid", label: "Projects", desc: "Case studies, links & stacks" },
      { type: "experience", label: "Experience", desc: "Roles, companies & timeline" },
      { type: "education", label: "Education", desc: "Degrees, schools & coursework" },
      { type: "certifications", label: "Certifications", desc: "Licenses & verified badges" },
      { type: "achievements", label: "Achievements", desc: "Honors, awards & hackathons" },
    ],
  },
  {
    id: "proof",
    label: "Services & Proof",
    items: [
      { type: "services", label: "Services", desc: "Capabilities & offerings grid" },
      { type: "testimonials", label: "Testimonials", desc: "Client & peer endorsements" },
      { type: "stats", label: "Key Metrics", desc: "Quantitative highlights" },
      { type: "blog", label: "Publications", desc: "Articles & research links" },
    ],
  },
];

export const GRID_CAPABLE_SECTIONS = new Set([
  "projects_grid",
  "services",
  "testimonials",
  "stats",
  "blog",
  "articles",
]);

export const DEFAULT_EDITOR_META = {
  customLabel: "",
  hidden: false,
  locked: false,
  design: {
    fontScale: "base", // sm | base | lg
    headingWeight: "black", // bold | extrabold | black
    textTone: "default", // default | high_contrast
    bgStyle: "default", // default | subtle | elevated | accent_tint
    borderStyle: "default", // default | none | subtle | accent
    radius: "default", // default | none | lg | 2xl | 3xl
    shadow: "default", // default | none | sm | lg
    accentOverride: "",
  },
  layout: {
    alignment: "default", // default | left | center
    maxWidth: "standard", // narrow | standard | wide | full
    paddingY: "normal", // compact | normal | spacious
    marginY: "none", // none | sm | md | lg
    columns: 2, // 1 | 2 | 3
  },
  responsive: {
    hideDesktop: false,
    hideTablet: false,
    hideMobile: false,
    mobileAlign: "inherit", // inherit | left | center
    mobileColumns: "1", // 1 | 2
  },
};

export function getSectionEditorMeta(section) {
  const raw = section?.content_data?._editor;
  const safe = raw && typeof raw === "object" ? raw : {};
  return {
    customLabel: typeof safe.customLabel === "string" ? safe.customLabel : "",
    hidden: Boolean(safe.hidden),
    locked: Boolean(safe.locked),
    design: { ...DEFAULT_EDITOR_META.design, ...(safe.design && typeof safe.design === "object" ? safe.design : {}) },
    layout: { ...DEFAULT_EDITOR_META.layout, ...(safe.layout && typeof safe.layout === "object" ? safe.layout : {}) },
    responsive: {
      ...DEFAULT_EDITOR_META.responsive,
      ...(safe.responsive && typeof safe.responsive === "object" ? safe.responsive : {}),
    },
  };
}

export function getSectionDisplayName(section) {
  const custom = section?.content_data?._editor?.customLabel?.trim();
  if (custom) return custom;
  const st = (section?.section_type || "").toLowerCase().trim();
  return SECTION_LABELS[st] || (st ? st.replace(/_/g, " ") : "Section");
}

export function buildResponsiveVisibilityClasses(responsive, isPreview = false) {
  if (!responsive) return "";
  const { hideDesktop, hideTablet, hideMobile } = responsive;
  if (!hideDesktop && !hideTablet && !hideMobile) return "";
  if (!isPreview) {
    // In editor mode keep visible with a visual indicator; actual responsive hiding applies in live preview
    return "";
  }
  if (hideMobile && hideTablet && hideDesktop) return "hidden";
  const classes = [];
  if (hideMobile) classes.push("hidden md:block");
  else classes.push("block");
  if (hideTablet) classes.push("md:hidden lg:block");
  else if (hideMobile) classes.push("md:block");
  if (hideDesktop) classes.push("lg:hidden");
  else if (hideTablet) classes.push("lg:block");
  return classes.join(" ");
}

export function getDeviceHiddenSummary(responsive) {
  if (!responsive) return [];
  const hiddenOn = [];
  if (responsive.hideDesktop) hiddenOn.push("Desktop");
  if (responsive.hideTablet) hiddenOn.push("Tablet");
  if (responsive.hideMobile) hiddenOn.push("Mobile");
  return hiddenOn;
}

const FONT_SCALE_CLASSES = {
  sm: "text-sm",
  base: "",
  lg: "text-lg",
};

const INNER_MAX_WIDTH_CLASSES = {
  narrow: "max-w-3xl mx-auto",
  standard: "max-w-6xl mx-auto",
  wide: "max-w-7xl mx-auto",
  full: "max-w-none w-full",
};

const PADDING_Y_CLASSES = {
  compact: "py-2 sm:py-3",
  normal: "",
  spacious: "py-10 sm:py-14",
};

const SECTION_PADDING_Y_CLASSES = {
  compact: "py-3 sm:py-5",
  spacious: "py-14 sm:py-20 md:py-28",
};

const MARGIN_Y_CLASSES = {
  none: "",
  sm: "my-2 sm:my-4",
  md: "my-6 sm:my-8",
  lg: "my-10 sm:my-16",
};

const GLOBAL_SPACING_CLASSES = {
  compact: "py-1",
  normal: "",
  relaxed: "py-4 sm:py-6",
};

const ALIGN_CLASSES = {
  default: "",
  left: "text-left",
  center: "text-center",
};

const MOBILE_ALIGN_CLASSES = {
  inherit: "",
  left: "max-md:!text-left",
  center: "max-md:!text-center",
};

const BG_STYLE_CLASSES = {
  default: "",
  subtle: "bg-white/[0.03] px-3 sm:px-5",
  elevated: "bg-slate-900/50 backdrop-blur-xl px-3 sm:px-6",
  accent_tint: "bg-indigo-500/[0.07] px-3 sm:px-5",
};

const BORDER_STYLE_CLASSES = {
  default: "",
  none: "border-transparent",
  subtle: "border border-white/10",
  accent: "border border-indigo-500/35",
};

const RADIUS_CLASSES = {
  default: "",
  none: "rounded-none",
  lg: "rounded-xl",
  "2xl": "rounded-2xl",
  "3xl": "rounded-3xl",
};

const SHADOW_CLASSES = {
  default: "",
  none: "shadow-none",
  sm: "shadow-md",
  lg: "shadow-2xl",
};

export function buildSectionStyleClasses(meta, globalSpacing = "normal") {
  const design = meta?.design || {};
  const layout = meta?.layout || {};
  const responsive = meta?.responsive || {};

  return [
    FONT_SCALE_CLASSES[design.fontScale] || "",
    INNER_MAX_WIDTH_CLASSES[layout.maxWidth] || "w-full",
    PADDING_Y_CLASSES[layout.paddingY] || GLOBAL_SPACING_CLASSES[globalSpacing] || "",
    MARGIN_Y_CLASSES[layout.marginY] || "",
    ALIGN_CLASSES[layout.alignment] || "",
    MOBILE_ALIGN_CLASSES[responsive.mobileAlign] || "",
    BG_STYLE_CLASSES[design.bgStyle] || "",
    BORDER_STYLE_CLASSES[design.borderStyle] || "",
    RADIUS_CLASSES[design.radius] || "",
    SHADOW_CLASSES[design.shadow] || "",
  ]
    .filter(Boolean)
    .join(" ");
}

export function buildInnerMaxWidthClass(maxWidth, fallback = "max-w-5xl mx-auto") {
  return INNER_MAX_WIDTH_CLASSES[maxWidth] || fallback;
}

export function buildSectionPaddingYClass(paddingY, fallback = "py-8 sm:py-12 md:py-16") {
  return SECTION_PADDING_Y_CLASSES[paddingY] || fallback;
}

export function buildHeadingWeightClass(headingWeight) {
  if (headingWeight === "bold") return "font-bold";
  if (headingWeight === "extrabold") return "font-extrabold";
  return "font-black";
}

export function buildButtonShapeClass(buttonStyle) {
  if (buttonStyle === "pill") return "!rounded-full";
  if (buttonStyle === "sharp") return "!rounded-none";
  return "";
}

export function buildGridColumnsClass(columns, mobileColumns = "1", fallbackClass = "grid-cols-1 md:grid-cols-2 lg:grid-cols-3") {
  const col = Number(columns);
  if (![1, 2, 3].includes(col)) return fallbackClass;
  const mobileCls = String(mobileColumns) === "2" ? "grid-cols-2" : "grid-cols-1";
  if (col === 1) return `${mobileCls} md:grid-cols-1`;
  if (col === 2) return `${mobileCls} md:grid-cols-2`;
  return `${mobileCls} md:grid-cols-2 lg:grid-cols-3`;
}

export function supportsGridLayout(sectionType) {
  return GRID_CAPABLE_SECTIONS.has((sectionType || "").toLowerCase().trim());
}

