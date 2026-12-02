import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  CAREER_TRACKS,
  FRONTPAGE_LAYOUTS,
  getCareerTrackById,
} from "../src/utils/templatesCatalog.js";
import {
  DEFAULT_BLOCK_DATA,
  getRoleImage,
} from "../src/utils/constants.js";
import {
  SECTION_CATEGORIES,
  getSectionEditorMeta,
  getSectionDisplayName,
  buildResponsiveVisibilityClasses,
  getDeviceHiddenSummary,
  buildSectionStyleClasses,
  buildGridColumnsClass,
} from "../src/utils/editorConfig.js";
import { PORTFOLIO_THEMES, PORTFOLIO_FONTS } from "../src/canvas/themes.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_ROOT = path.resolve(__dirname, "..");

test("career tracks catalog covers dev, design, and student paths with valid layouts", () => {
  const trackIds = new Set(CAREER_TRACKS.map((t) => t.id));
  const layoutIds = new Set(FRONTPAGE_LAYOUTS.map((l) => l.id));

  for (const required of [
    "software_developer",
    "fullstack_developer",
    "data_engineer",
    "ai_ml_developer",
    "designer",
    "engineering_student",
    "arts_science_student",
  ]) {
    assert.ok(trackIds.has(required), `Missing career track: ${required}`);
  }

  for (const track of CAREER_TRACKS) {
    assert.ok(track.label && track.summary);
    assert.ok(layoutIds.has(track.frontpageTemplate));
    assert.ok(Array.isArray(track.recommendedSections) && track.recommendedSections.length >= 5);
  }

  assert.equal(getCareerTrackById("unknown").id, CAREER_TRACKS[0].id);
});

test("constants provide block defaults including achievements and role images", () => {
  assert.ok("achievements" in DEFAULT_BLOCK_DATA);
  assert.ok("certifications" in DEFAULT_BLOCK_DATA);
  assert.ok(getRoleImage("AI / Machine Learning Engineer").includes("unsplash.com"));
  assert.ok(getRoleImage("UI/UX Product Designer").includes("unsplash.com"));
  assert.notEqual(
    getRoleImage("Software Engineer"),
    getRoleImage("UI/UX Designer")
  );
});

test("themes and fonts catalogs expose consistent entries", () => {
  assert.ok(PORTFOLIO_THEMES.modern_glass);
  assert.ok(Array.isArray(PORTFOLIO_FONTS) && PORTFOLIO_FONTS.length >= 10);
});

test("frontpage templates catalog exposes >= 20 layouts wired in PortfolioFrontpage and RightSidebar", () => {
  assert.ok(FRONTPAGE_LAYOUTS.length >= 20, `Expected >= 20 layouts, got ${FRONTPAGE_LAYOUTS.length}`);
  const frontpageSrc = fs.readFileSync(
    path.join(FRONTEND_ROOT, "src/components/portfolio/PortfolioFrontpage.jsx"),
    "utf8"
  );
  const sidebarSrc = fs.readFileSync(
    path.join(FRONTEND_ROOT, "src/components/layout/RightSidebar.jsx"),
    "utf8"
  );
  const leftSidebarSrc = fs.readFileSync(
    path.join(FRONTEND_ROOT, "src/components/LeftSidebar.jsx"),
    "utf8"
  );

  for (const layout of FRONTPAGE_LAYOUTS) {
    assert.ok(frontpageSrc.includes(`case '${layout.id}':`), `Missing case in PortfolioFrontpage: ${layout.id}`);
    assert.ok(sidebarSrc.includes(`id: "${layout.id}"`), `Missing template card in RightSidebar: ${layout.id}`);
  }
  assert.ok(/\bImage\b/.test(leftSidebarSrc.split('\n').slice(0, 12).join('\n')), "LeftSidebar must import Image icon from lucide-react");
});

test("App router defines dashboard, parameterized workspace, preview, and OAuth routes", () => {
  const appSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/App.jsx"), "utf8");
  for (const expectedRoute of [
    'path="/dashboard"',
    'path="/workspace"',
    'path="/workspace/:portfolioId"',
    'path="/preview/:username"',
    'path="/github/callback"',
    "isAuthLoading",
  ]) {
    assert.ok(appSrc.includes(expectedRoute), `Missing in App.jsx: ${expectedRoute}`);
  }

  const githubCallbackSrc = fs.readFileSync(
    path.join(FRONTEND_ROOT, "src/components/GithubCallback.jsx"),
    "utf8"
  );
  assert.ok(githubCallbackSrc.includes("API.post('auth/social/'"), "GithubCallback should use shared API client");
  assert.ok(githubCallbackSrc.includes("exchangedCodeRef"), "GithubCallback should guard against StrictMode double exchange");

  const canvasSrc = fs.readFileSync(
    path.join(FRONTEND_ROOT, "src/canvas/CanvasContainer.jsx"),
    "utf8"
  );
  const indexCss = fs.readFileSync(
    path.join(FRONTEND_ROOT, "src/index.css"),
    "utf8"
  );
  assert.ok(canvasSrc.includes("aurabuild-canvas"), "CanvasContainer must isolate preview colors with .aurabuild-canvas");
  assert.ok(indexCss.includes(".aurabuild-canvas.aurabuild-canvas-light"), "index.css must support light canvas isolation");
  assert.equal(Boolean(PORTFOLIO_THEMES.minimal_executive.isLight), true);
  assert.equal(Boolean(PORTFOLIO_THEMES.modern_glass.isLight), false);
});

test("App wires global Toasts listener and removes cross-account cache leakage", () => {
  const appSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/App.jsx"), "utf8");
  assert.ok(appSrc.includes("aurabuild-toast"), "App.jsx must listen for aurabuild-toast events");
  assert.ok(appSrc.includes("<Toasts"), "App.jsx must render <Toasts />");

  const workspaceSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/context/WorkspaceContext.jsx"), "utf8");
  assert.ok(!workspaceSrc.includes("aurabuild_cached_latest"), "WorkspaceContext must not read cross-account _latest cache");
  assert.ok(workspaceSrc.includes("page_id: activePageObj.id"), "Section creation must send page_id");

  const appCtxSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/context/AppContext.jsx"), "utf8");
  const cacheUtilSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/utils/workspaceCache.js"), "utf8");
  assert.ok(appCtxSrc.includes("clearAllWorkspaceCaches"), "logout must invoke clearAllWorkspaceCaches");
  assert.ok(cacheUtilSrc.includes("aurabuild_cached_"), "clearAllWorkspaceCaches must clear legacy and scoped workspace caches");
});

test("AI Copilot errors do not fabricate synced success and ResumePDF supports experience/certifications", () => {
  const rightSidebarSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/components/layout/RightSidebar.jsx"), "utf8");
  assert.ok(rightSidebarSrc.includes("isError: true"), "RightSidebar must flag failed copilot requests as errors");
  assert.ok(rightSidebarSrc.includes("executeReviewAction"), "Review tools must execute real validation/API checks");

  const resumePdfSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/components/ResumePDF.jsx"), "utf8");
  assert.ok(resumePdfSrc.includes("exp.title || exp.role"), "ResumePDF should support experience title/role fields");
  assert.ok(resumePdfSrc.includes("certifications"), "ResumePDF should export certifications");
  assert.ok(resumePdfSrc.includes("achievements"), "ResumePDF should export achievements");
});

test("Admin Console route and real Admin API integrations are wired with staff guard", () => {
  const appSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/App.jsx"), "utf8");
  assert.ok(appSrc.includes('path="/admin"'), "App.jsx must mount /admin route");
  assert.ok(appSrc.includes("AdminProtectedRoute"), "App.jsx must guard /admin with AdminProtectedRoute");
  assert.ok(appSrc.includes("'admin'"), "reservedRoutes must exclude admin from username previews");

  const adminSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/components/admin/AdminDashboardPage.jsx"), "utf8");
  for (const endpoint of [
    "admin/overview/",
    "admin/users/",
    "admin/users/export/",
    "admin/analytics/",
    "admin/ai-usage/",
    "admin/system-health/",
    "admin/audit-logs/",
    "recent_timeline",
    "usage_duration",
    "formatDuration",
  ]) {
    assert.ok(adminSrc.includes(endpoint), `AdminDashboardPage must connect to ${endpoint}`);
  }

  const trackerSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/utils/activityTracker.js"), "utf8");
  assert.ok(trackerSrc.includes("activity/heartbeat/"), "activityTracker must post duration heartbeats");
  const landingSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/components/LandingPage.jsx"), "utf8");
  assert.ok(landingSrc.includes('data.user?.is_staff ? "/admin" : "/dashboard"'), "Staff users must land on /admin after login");
  assert.ok(landingSrc.includes("authInputClass"), "LandingPage auth modal inputs must adapt to light and dark themes");
  const indexCss = fs.readFileSync(path.join(FRONTEND_ROOT, "src/index.css"), "utf8");
  assert.ok(indexCss.includes(".theme-light .bg-\\[\\#0f1118\\]"), "Light mode must remap auth modal card background");
  assert.ok(indexCss.includes(".theme-light .bg-\\[\\#0B0C10\\]"), "Light mode must remap auth modal input background");
});

test("editorConfig utilities handle section categories, metadata, visibility, and styling", () => {
  const allTypes = SECTION_CATEGORIES.flatMap((c) => c.items.map((i) => i.type));
  assert.ok(allTypes.includes("hero") && allTypes.includes("projects_grid") && allTypes.includes("contact"));
  assert.equal(new Set(allTypes).size, allTypes.length, "Category items must not contain duplicates");

  const meta = getSectionEditorMeta({
    section_type: "hero",
    content_data: {
      heading: "Jane",
      _editor: {
        customLabel: "Main Intro",
        hidden: true,
        locked: true,
        responsive: { hideMobile: true, hideTablet: false, hideDesktop: false },
        design: { radius: "3xl", shadow: "lg" },
      },
    },
  });
  assert.equal(meta.hidden, true);
  assert.equal(meta.locked, true);
  assert.equal(getSectionDisplayName({ section_type: "hero", content_data: { _editor: meta } }), "Main Intro");
  assert.deepEqual(getDeviceHiddenSummary(meta.responsive), ["Mobile"]);
  assert.equal(buildResponsiveVisibilityClasses(meta.responsive, false), "");
  assert.ok(buildResponsiveVisibilityClasses(meta.responsive, true).includes("hidden md:block"));
  assert.ok(buildSectionStyleClasses(meta).includes("rounded-3xl"));
  assert.equal(buildGridColumnsClass(3), "grid-cols-1 md:grid-cols-2 lg:grid-cols-3");
});

test("Visual Studio editor upgrades preserve single renderer, Escape cancel, undo sync, and 5 inspector tabs", () => {
  const editableSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/canvas/EditableText.jsx"), "utf8");
  assert.ok(editableSrc.includes("cancelEdit"), "EditableText must define cancelEdit to revert on Escape");
  assert.ok(editableSrc.includes("disabled"), "EditableText must respect locked section disabled prop");

  const workspaceSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/context/WorkspaceContext.jsx"), "utf8");
  assert.ok(workspaceSrc.includes("syncHistoryDeltaToBackend"), "Undo/Redo must sync persisted deltas to backend");
  assert.ok(workspaceSrc.includes("res?.data?.section"), "Duplicate must read serialized section object from response");
  assert.ok(workspaceSrc.includes("themeConfig"), "WorkspaceContext must persist themeConfig settings");

  const topNavSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/components/layout/TopNav.jsx"), "utf8");
  for (const prop of ["canvasViewport", "onZoomIn", "onZoomOut", "onZoomFit", "onToggleFullscreen", "isPublishing"]) {
    assert.ok(topNavSrc.includes(prop), `TopNav missing studio toolbar control: ${prop}`);
  }

  const rightSidebarSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/components/layout/RightSidebar.jsx"), "utf8");
  for (const tab of ['id: "content"', 'id: "design"', 'id: "layout"', 'id: "responsive"', 'id: "ai"']) {
    assert.ok(rightSidebarSrc.includes(tab), `RightSidebar missing contextual inspector tab: ${tab}`);
  }

  const renderPageSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/canvas/RenderPageContent.jsx"), "utf8");
  assert.ok(renderPageSrc.includes("overflow-visible"), "Hero wrapper must allow See Live / Projects dropdowns to extend cleanly");
  assert.ok(renderPageSrc.includes("openMenu === 'live'"), "See Live dropdown must support click/tap toggling");
  assert.ok(!renderPageSrc.includes("columns === 2 ? 1"), "Projects grid must honor 2-column layout selection");
  assert.ok(renderPageSrc.includes("buildInnerMaxWidthClass"), "RenderPageContent must apply Container Max Width to inner containers");
  assert.ok(renderPageSrc.includes("buildSectionPaddingYClass"), "RenderPageContent must apply Vertical Padding controls to inner containers");

  const canvasSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/canvas/CanvasContainer.jsx"), "utf8");
  assert.ok(canvasSrc.includes("data-viewport={canvasViewport}"), "CanvasContainer must stamp data-viewport for responsive framing");
  assert.ok(canvasSrc.includes("isCompactFrame"), "CanvasContainer must adapt portfolio navbar in tablet/mobile viewports");

  const indexCss = fs.readFileSync(path.join(FRONTEND_ROOT, "src/index.css"), "utf8");
  assert.ok(indexCss.includes('.aurabuild-canvas[data-viewport="mobile"]'), "index.css must include simulated mobile viewport stacking rules");

  const dashSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/components/dashboard/DashboardPage.jsx"), "utf8");
  assert.ok(dashSrc.includes("overflow-x-hidden"), "DashboardPage must guard against mobile horizontal overflow");
  assert.ok(!dashSrc.includes('<span className="sm:hidden">New</span>'), "DashboardPage mobile create button should show only + icon");

  const badgeSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/components/ui/Badge.jsx"), "utf8");
  assert.ok(badgeSrc.includes("\\bhidden\\b"), "Badge must not let inline-flex override hidden utility classes");

  const workspaceSrc2 = fs.readFileSync(path.join(FRONTEND_ROOT, "src/context/WorkspaceContext.jsx"), "utf8");
  assert.ok(workspaceSrc2.includes("beforeunload"), "WorkspaceContext must warn before leaving with unsaved changes");
  assert.ok(workspaceSrc2.includes("reloadWorkspace"), "WorkspaceContext must expose reloadWorkspace after snapshot restore");

  const settingsSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/components/workspace/SettingsModal.jsx"), "utf8");
  assert.ok(settingsSrc.includes("versions/"), "SettingsModal must connect to portfolio version history API");
  assert.ok(!settingsSrc.includes("Blue-Violet (#7c00ff)"), "SettingsModal System card must not expose raw hex color code");
  assert.ok(settingsSrc.includes("#9a66cb"), "SettingsModal System card must use uploaded #9a66cb swatch color");

  const appContextSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/context/AppContext.jsx"), "utf8");
  assert.ok(appContextSrc.includes("theme-system"), "AppContext must apply .theme-system class when System theme is active");
  assert.ok(indexCss.includes(".theme-system"), "index.css must style the System (#9a66cb) UI appearance theme");
  assert.ok(indexCss.includes("--color-canvas-bg: #9a66cb"), "index.css must map System canvas background to #9a66cb");
  assert.ok(indexCss.includes(".theme-system .aurabuild-canvas"), "index.css must isolate portfolio preview artwork inside .theme-system");
  assert.ok(indexCss.includes(".theme-system .aurabuild-canvas.aurabuild-canvas-dark.bg-slate-950"), "index.css must lock the outer .aurabuild-canvas element background in System theme");

  assert.ok(dashSrc.includes("duplicate/"), "DashboardPage must connect to portfolio duplicate API");
  assert.ok(dashSrc.includes("Career Onboarding Profile"), "DashboardPage must provide guided career onboarding");

  const adminSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/components/admin/AdminDashboardPage.jsx"), "utf8");
  assert.ok(adminSrc.includes("estimated_cost_usd"), "AdminDashboardPage must render backend estimated AI cost");
});

test("Capacitor dependencies align across root, frontend, and Android native config", () => {
  const rootPkg = JSON.parse(fs.readFileSync(path.join(FRONTEND_ROOT, "..", "package.json"), "utf8"));
  const fePkg = JSON.parse(fs.readFileSync(path.join(FRONTEND_ROOT, "package.json"), "utf8"));
  const gradleVars = fs.readFileSync(path.join(FRONTEND_ROOT, "..", "android/variables.gradle"), "utf8");

  assert.equal(rootPkg.dependencies["@capacitor/core"], fePkg.dependencies["@capacitor/core"]);
  assert.equal(rootPkg.dependencies["@capacitor/android"], fePkg.dependencies["@capacitor/android"]);
  assert.equal(rootPkg.dependencies["@capacitor/cli"], fePkg.devDependencies["@capacitor/cli"]);
  assert.ok(rootPkg.dependencies["@capacitor/core"].startsWith("^8."), "Root @capacitor/core must match Capacitor 8");
  assert.ok(gradleVars.includes("compileSdkVersion = 36"), "Android compileSdkVersion must align with Capacitor 8");
});

test("Workspace cache is isolated per authenticated user and portfolio with no public leakage", async () => {
  const {
    buildWorkspaceCacheScope,
    readScopedWorkspaceCache,
    writeScopedWorkspaceCache,
    purgeOtherAccountWorkspaceCaches,
    clearAllWorkspaceCaches,
  } = await import("../src/utils/workspaceCache.js");

  const mem = new Map();
  const mockStorage = {
    get length() { return mem.size; },
    key(i) { return Array.from(mem.keys())[i] ?? null; },
    getItem(k) { return mem.has(k) ? mem.get(k) : null; },
    setItem(k, v) { mem.set(k, String(v)); },
    removeItem(k) { mem.delete(k); },
  };

  // Unauthenticated or public preview never resolves a private cache scope
  assert.equal(buildWorkspaceCacheScope({ userId: 101, portfolioId: 5, isPublicPreview: true }), null);
  assert.equal(buildWorkspaceCacheScope({ userId: null, email: "", portfolioId: 5, isPublicPreview: false }), null);

  const scopeUserA_p1 = buildWorkspaceCacheScope({ userId: 101, email: "a@example.com", portfolioId: 1 });
  const scopeUserA_p2 = buildWorkspaceCacheScope({ userId: 101, email: "a@example.com", portfolioId: 2 });
  const scopeUserB_p1 = buildWorkspaceCacheScope({ userId: 202, email: "b@example.com", portfolioId: 1 });

  assert.notEqual(scopeUserA_p1, scopeUserA_p2);
  assert.notEqual(scopeUserA_p1, scopeUserB_p1);

  writeScopedWorkspaceCache(scopeUserA_p1, "sections", [{ id: 1, section_type: "hero" }], { stringifyJson: true, storage: mockStorage });
  writeScopedWorkspaceCache(scopeUserA_p2, "sections", [{ id: 2, section_type: "about" }], { stringifyJson: true, storage: mockStorage });

  assert.equal(readScopedWorkspaceCache(scopeUserB_p1, "sections", { parseJson: true, storage: mockStorage }), null);
  assert.equal(readScopedWorkspaceCache(null, "sections", { parseJson: true, storage: mockStorage }), null);
  assert.equal(readScopedWorkspaceCache(scopeUserA_p2, "sections", { parseJson: true, storage: mockStorage })[0].id, 2);

  // Switching to User B removes User A caches and legacy shared keys
  mockStorage.setItem("aurabuild_frontpage_default", "template9");
  purgeOtherAccountWorkspaceCaches({ userId: 202, email: "b@example.com", storage: mockStorage });
  assert.equal(readScopedWorkspaceCache(scopeUserA_p1, "sections", { parseJson: true, storage: mockStorage }), null);
  assert.equal(mockStorage.getItem("aurabuild_frontpage_default"), null);

  clearAllWorkspaceCaches(mockStorage);
  assert.equal(mem.size, 0);

  const frontpageSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/components/portfolio/PortfolioFrontpage.jsx"), "utf8");
  const exportHtmlSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/utils/exportWebsiteHtml.js"), "utf8");
  const workspaceSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/context/WorkspaceContext.jsx"), "utf8");
  assert.ok(!frontpageSrc.includes("aurabuild_frontpage_default"), "Public frontpage must not read shared default template cache");
  assert.ok(!exportHtmlSrc.includes("aurabuild_frontpage_default"), "Export HTML must not read shared default template cache");
  assert.ok(!workspaceSrc.includes("aurabuild_frontpage_default"), "WorkspaceContext must not write shared default template cache");
  assert.ok(!workspaceSrc.includes("return DEFAULT_SHOWCASE_SECTIONS"), "Missing cache must not fabricate showcase sections");
});

test("Safe section classification preserves work experience records and allows explicit manual migration", async () => {
  const {
    sanitizeAndSortSections,
    isAmbiguousExperienceItem,
    convertExperienceItemToProject,
  } = await import("../src/utils/sectionSanitizer.js");

  const input = [
    {
      id: 2,
      section_type: "projects_grid",
      order: 60,
      content_data: {
        projects: [
          { title: "OSS CLI", projectUrl: "https://github.com/org/repo", customNote: "kept" },
        ],
      },
    },
    {
      id: 1,
      section_type: "experience",
      order: 30,
      content_data: {
        items: [
          { title: "Platform Engineer", company: "Infosys", dates: "2023-2025", description: "Built internal system dashboard" },
          { title: "Developer Tools Engineer", company: "Flipkart", dates: "2022-2023", description: "Release app automation" },
          { title: "Campus Mentor App", company: "", dates: "2021", description: "Ambiguous historical record", customField: "preserve-me" },
        ],
      },
    },
  ];

  const sorted = sanitizeAndSortSections(input);
  assert.equal(sorted[0].section_type, "experience");
  const expItems = sorted[0].content_data.items;
  assert.equal(expItems.length, 3, "sanitizeAndSortSections must never delete or move experience entries");
  assert.equal(expItems[0].title, "Platform Engineer");
  assert.equal(expItems[1].title, "Developer Tools Engineer");
  assert.equal(expItems[2].customField, "preserve-me");

  assert.equal(isAmbiguousExperienceItem(expItems[0]), false);
  assert.equal(isAmbiguousExperienceItem(expItems[2]), true);
  assert.equal(isAmbiguousExperienceItem({ ...expItems[2], verifiedType: "experience" }), false);

  const converted = convertExperienceItemToProject(expItems[2]);
  assert.equal(converted.entryType, "project");
  assert.equal(converted.desc, "Ambiguous historical record");

  // Projects GitHub URL normalization preserves custom fields
  const normalizedProj = sorted[1].content_data.projects[0];
  assert.equal(normalizedProj.githubUrl, "https://github.com/org/repo");
  assert.equal(normalizedProj.projectUrl, "");
  assert.equal(normalizedProj.customNote, "kept");
});

test("Auth state machine requires backend confirmation and handles outages safely", async () => {
  const { AUTH_STATES, deriveAuthStateFromMeResult } = await import("../src/utils/authSession.js");

  assert.equal(
    deriveAuthStateFromMeResult({ hasSessionHint: true, responseData: { id: 7, email: "u@example.com" } }),
    AUTH_STATES.AUTHENTICATED
  );
  assert.equal(
    deriveAuthStateFromMeResult({ hasSessionHint: true, error: { response: { status: 401 } } }),
    AUTH_STATES.UNAUTHENTICATED
  );
  assert.equal(
    deriveAuthStateFromMeResult({ hasSessionHint: true, error: { response: { status: 403 } } }),
    AUTH_STATES.UNAUTHENTICATED
  );
  assert.equal(
    deriveAuthStateFromMeResult({ hasSessionHint: true, error: { code: "ERR_NETWORK" } }),
    AUTH_STATES.TEMPORARILY_UNAVAILABLE
  );
  assert.equal(
    deriveAuthStateFromMeResult({ hasSessionHint: true, error: { response: { status: 503 } } }),
    AUTH_STATES.TEMPORARILY_UNAVAILABLE
  );
  assert.equal(
    deriveAuthStateFromMeResult({ hasSessionHint: false, error: { code: "ERR_NETWORK" } }),
    AUTH_STATES.UNAUTHENTICATED
  );

  const appCtxSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/context/AppContext.jsx"), "utf8");
  const appSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/App.jsx"), "utf8");
  const apiSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/api.js"), "utf8");
  assert.ok(appCtxSrc.includes("AUTH_STATES.TEMPORARILY_UNAVAILABLE"), "AppContext must handle offline/unavailable verification distinctly");
  assert.ok(appCtxSrc.includes("aurabuild-auth-expired"), "AppContext must react to token refresh expiration");
  assert.ok(appSrc.includes("SessionUnavailableView"), "Protected routes must render recovery UI when backend auth is unreachable");
  assert.ok(apiSrc.includes("xsrfHeaderName"), "API client must send CSRF header for cookie-backed mutations");

  const workspaceSrc = fs.readFileSync(path.join(FRONTEND_ROOT, "src/context/WorkspaceContext.jsx"), "utf8");
  assert.ok(workspaceSrc.includes("hasConcurrentEdit"), "WorkspaceContext must preserve concurrent edits on newly added sections");
  assert.ok(workspaceSrc.includes("addEventListener('online'"), "WorkspaceContext must recover pending saves when network returns");
});


