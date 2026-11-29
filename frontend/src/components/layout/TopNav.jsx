import { useState, useRef, useEffect, memo } from "react";
import {
  Palette,
  ChevronDown,
  Check,
  Menu,
  HelpCircle,
  Eye,
  Undo2,
  Redo2,
  Rocket,
  CheckCircle2,
  AlertCircle,
  SlidersHorizontal,
  ArrowLeft,
  Monitor,
  Tablet,
  Smartphone,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  FileText,
  Plus,
  Pencil,
} from "lucide-react";
import { PORTFOLIO_THEMES } from "../../canvas/themes.js";
import { SaveStatusBadge } from "../ui";

export const TopNav = memo(function TopNav({
  onDeploy,
  theme,
  activeTheme,
  onThemeChange,
  onToggleLeft,
  onToggleRight,
  isRightOpen,
  onHelpClick,
  isPreviewMode,
  onTogglePreview,
  onUndo,
  canUndo,
  onRedo,
  canRedo,
  sections = [],
  saveStatus = "saved",
  saveError = "",
  isPublishing = false,
  isPublished = false,
  lastSavedAt = null,
  onRetrySave,
  onBackToDashboard,
  portfolioTitle = "Untitled Portfolio",
  onRenamePortfolio,
  pages = [],
  activePage = "Home",
  onSelectPage,
  onAddPage,
  canvasViewport = "desktop",
  onChangeViewport,
  canvasZoom = 1,
  isFitZoom = false,
  onZoomIn,
  onZoomOut,
  onZoomFit,
  isFullscreen = false,
  onToggleFullscreen,
}) {
  const isLight = theme === "light";
  const isSystem = theme === "system";
  const [isThemeOpen, setIsThemeOpen] = useState(false);
  const [isChecklistOpen, setIsChecklistOpen] = useState(false);
  const [isPageOpen, setIsPageOpen] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(portfolioTitle);
  const [addingPage, setAddingPage] = useState(false);
  const [newPageName, setNewPageName] = useState("");

  const themeRef = useRef(null);
  const checklistRef = useRef(null);
  const pageRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (themeRef.current && !themeRef.current.contains(event.target)) {
        setIsThemeOpen(false);
      }
      if (checklistRef.current && !checklistRef.current.contains(event.target)) {
        setIsChecklistOpen(false);
      }
      if (pageRef.current && !pageRef.current.contains(event.target)) {
        setIsPageOpen(false);
        setAddingPage(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const currentThemeId = activeTheme || "modern_glass";
  const currentThemeData = PORTFOLIO_THEMES && PORTFOLIO_THEMES[currentThemeId];
  const currentThemeName = (currentThemeData && currentThemeData.name) || "Modern Glass";

  const checks = [
    { label: "Hero Header & Intro", passed: sections.some((s) => s.section_type === "hero") },
    { label: "About Me / Bio", passed: sections.some((s) => s.section_type === "about") },
    { label: "Projects Showcase", passed: sections.some((s) => s.section_type === "projects_grid") },
    { label: "Contact Information", passed: sections.some((s) => s.section_type === "contact") },
  ];
  const passedCount = checks.filter((c) => c.passed).length;
  const totalCount = checks.length;
  const allPassed = passedCount === totalCount;

  const commitTitle = () => {
    const trimmed = (titleDraft || "").trim();
    setEditingTitle(false);
    if (trimmed && trimmed !== portfolioTitle && onRenamePortfolio) {
      onRenamePortfolio(trimmed);
    } else {
      setTitleDraft(portfolioTitle);
    }
  };

  const handleCreatePage = (e) => {
    e.preventDefault();
    const clean = newPageName.trim();
    if (!clean || !onAddPage) return;
    onAddPage(clean);
    setNewPageName("");
    setAddingPage(false);
    setIsPageOpen(false);
  };

  const surfaceCls = isSystem
    ? "bg-[#0e0720]/80 border-[#7c00ff]/30 hover:border-[#7c00ff]/60 text-slate-200"
    : isLight
      ? "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700"
      : "bg-slate-900/70 border-slate-800 hover:bg-slate-800 text-slate-200";

  const popoverCls = isSystem
    ? "bg-[#0d061c] border-[#7c00ff]/40 shadow-[0_4px_30px_rgba(124,0,255,0.3)]"
    : isLight
      ? "bg-white border-slate-200 shadow-xl"
      : "bg-[#0F172A] border-slate-700/80 shadow-xl";

  return (
    <div
      className={`flex items-center justify-between gap-2 px-2.5 sm:px-4 border-b w-full h-full transition-colors ${
        isSystem
          ? "bg-[#0c051a]/95 backdrop-blur-2xl border-[#7c00ff]/30 text-white shadow-[0_4px_25px_rgba(124,0,255,0.18)]"
          : isLight
            ? "bg-white border-slate-200/90 shadow-xs text-slate-900"
            : "bg-[#0B0F19]/95 backdrop-blur-2xl border-slate-800/80 text-slate-100"
      }`}
    >
      {/* 1. LEFT SECTION: Mobile Drawer Toggle, Logo, Back to Dashboard, Portfolio Name, Page Selector */}
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink">
        <button
          type="button"
          onClick={onToggleLeft}
          className={`lg:hidden p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
            isSystem
              ? "text-slate-200 hover:bg-[#7c00ff]/20"
              : isLight
                ? "text-slate-600 hover:bg-slate-100"
                : "text-slate-300 hover:bg-slate-800"
          }`}
          aria-label="Toggle section navigator"
        >
          <Menu className="w-4 h-4" />
        </button>

        <img
          src="/logo.png"
          alt="AuraBuild Logo"
          className="w-6 h-6 sm:w-7 sm:h-7 object-contain shrink-0"
        />

        {onBackToDashboard && (
          <button
            type="button"
            onClick={onBackToDashboard}
            title="Back to Dashboard"
            aria-label="Back to Dashboard"
            className={`inline-flex items-center gap-1 p-1.5 sm:px-2 sm:py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${surfaceCls}`}
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden xl:inline">Dashboard</span>
          </button>
        )}

        {/* Editable Portfolio Title */}
        <div className="hidden md:flex items-center min-w-0 max-w-[170px]">
          {editingTitle ? (
            <input
              type="text"
              autoFocus
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitTitle();
                if (e.key === "Escape") {
                  setTitleDraft(portfolioTitle);
                  setEditingTitle(false);
                }
              }}
              className={`w-full px-2 py-1 text-xs font-semibold rounded-md border outline-none ${
                isLight
                  ? "bg-white border-indigo-500 text-slate-900"
                  : "bg-slate-900 border-indigo-500 text-white"
              }`}
            />
          ) : (
            <button
              type="button"
              onClick={() => {
                setTitleDraft(portfolioTitle);
                if (onRenamePortfolio) setEditingTitle(true);
              }}
              title={onRenamePortfolio ? "Click to rename portfolio" : portfolioTitle}
              className={`group flex items-center gap-1 px-1.5 py-1 rounded-md text-xs font-semibold truncate transition-colors ${
                onRenamePortfolio ? "cursor-pointer hover:bg-slate-500/10" : ""
              }`}
            >
              <span className="truncate">{portfolioTitle || "Untitled Portfolio"}</span>
              {onRenamePortfolio && (
                <Pencil className="w-2.5 h-2.5 opacity-0 group-hover:opacity-60 shrink-0" />
              )}
            </button>
          )}
        </div>

        {/* Page Selector */}
        {pages.length > 0 && (
          <div className="relative shrink-0" ref={pageRef}>
            <button
              type="button"
              onClick={() => setIsPageOpen((v) => !v)}
              className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${surfaceCls}`}
              title="Switch or add portfolio page"
              aria-expanded={isPageOpen}
            >
              <FileText className="w-3 h-3 text-indigo-400 shrink-0" />
              <span className="max-w-[80px] sm:max-w-[110px] truncate">{activePage}</span>
              <ChevronDown className={`w-3 h-3 shrink-0 transition-transform ${isPageOpen ? "rotate-180" : ""}`} />
            </button>

            {isPageOpen && (
              <div className={`absolute top-full left-0 mt-1.5 w-52 rounded-xl border z-50 overflow-hidden ${popoverCls}`}>
                <div className="px-3 py-2 border-b border-slate-700/30 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Portfolio Pages ({pages.length})
                </div>
                <div className="max-h-48 overflow-y-auto p-1 space-y-0.5">
                  {pages.map((p) => {
                    const isSelected = p.name === activePage;
                    return (
                      <button
                        key={p.id || p.name}
                        type="button"
                        onClick={() => {
                          onSelectPage?.(p.name);
                          setIsPageOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs text-left cursor-pointer ${
                          isSelected
                            ? "bg-indigo-600/20 text-indigo-400 font-semibold"
                            : isLight
                              ? "text-slate-700 hover:bg-slate-100"
                              : "text-slate-300 hover:bg-slate-800/70"
                        }`}
                      >
                        <span className="truncate">{p.name}</span>
                        {isSelected && <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
                {onAddPage && (
                  <div className="p-1.5 border-t border-slate-700/30">
                    {addingPage ? (
                      <form onSubmit={handleCreatePage} className="flex items-center gap-1">
                        <input
                          type="text"
                          autoFocus
                          value={newPageName}
                          onChange={(e) => setNewPageName(e.target.value)}
                          placeholder="Page name..."
                          className={`flex-1 min-w-0 px-2 py-1 text-xs rounded-md border outline-none ${
                            isLight
                              ? "bg-white border-slate-300 text-slate-900"
                              : "bg-slate-950 border-slate-700 text-white"
                          }`}
                        />
                        <button
                          type="submit"
                          className="px-2 py-1 rounded-md text-[11px] font-semibold bg-indigo-600 text-white cursor-pointer"
                        >
                          Add
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setAddingPage(true)}
                        className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium text-indigo-400 hover:bg-indigo-500/10 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>New Page</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. CENTER SECTION: Undo/Redo, Save/Autosave Status, Theme Quick Switcher, Quality Checklist */}
      <div className="flex items-center justify-center gap-1.5 sm:gap-2 shrink-0">
        {(onUndo || onRedo) && (
          <div
            className={`hidden sm:flex items-center gap-0.5 p-0.5 rounded-lg border ${
              isSystem
                ? "border-[#7c00ff]/30 bg-[#0e0720]/80"
                : isLight
                  ? "border-slate-200 bg-slate-50"
                  : "border-slate-800 bg-slate-900/60"
            }`}
          >
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
              className={`p-1.5 rounded-md transition-colors ${
                !canUndo
                  ? "opacity-30 cursor-not-allowed text-slate-400"
                  : isLight
                    ? "text-slate-600 hover:text-slate-900 hover:bg-white cursor-pointer"
                    : "text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
              }`}
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title="Redo (Ctrl+Y)"
              aria-label="Redo"
              className={`p-1.5 rounded-md transition-colors ${
                !canRedo
                  ? "opacity-30 cursor-not-allowed text-slate-400"
                  : isLight
                    ? "text-slate-600 hover:text-slate-900 hover:bg-white cursor-pointer"
                    : "text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
              }`}
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="shrink-0">
          <SaveStatusBadge
            status={saveStatus}
            lastSavedAt={lastSavedAt}
            onRetry={onRetrySave}
            errorMessage={saveError}
            isPublishing={isPublishing}
          />
        </div>

        {/* Compact Theme Quick Dropdown */}
        <div className="relative hidden 2xl:block" ref={themeRef}>
          <button
            type="button"
            onClick={() => setIsThemeOpen((v) => !v)}
            className={`flex items-center gap-1.5 border rounded-lg px-2 py-1 text-[11px] font-medium cursor-pointer transition-colors ${surfaceCls}`}
            aria-expanded={isThemeOpen}
            title="Portfolio color theme"
          >
            <Palette className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
            <span className="max-w-[100px] truncate">{currentThemeName.replace(/^\d+\.\s*/, "")}</span>
            <ChevronDown className={`h-3 w-3 shrink-0 transition-transform ${isThemeOpen ? "rotate-180" : ""}`} />
          </button>

          {isThemeOpen && (
            <div className={`absolute top-full left-1/2 -translate-x-1/2 mt-1.5 w-52 rounded-xl border z-50 overflow-hidden ${popoverCls}`}>
              <div className="max-h-60 overflow-y-auto p-1 custom-scrollbar">
                {PORTFOLIO_THEMES &&
                  Object.entries(PORTFOLIO_THEMES).map(([themeKey, themeOption]) => {
                    const isSelected = currentThemeId === themeKey;
                    return (
                      <button
                        key={themeKey}
                        type="button"
                        onClick={() => {
                          onThemeChange?.(themeKey);
                          setIsThemeOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs rounded-lg text-left cursor-pointer ${
                          isSelected
                            ? "bg-indigo-600/20 text-indigo-400 font-semibold"
                            : isLight
                              ? "text-slate-700 hover:bg-slate-100"
                              : "text-slate-300 hover:bg-slate-800/70"
                        }`}
                      >
                        <span className="truncate">{themeOption.name.replace(/^\d+\.\s*/, "")}</span>
                        {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-indigo-400" />}
                      </button>
                    );
                  })}
              </div>
            </div>
          )}
        </div>

        {/* Compact Quality Checklist */}
        <div className="relative hidden xl:block" ref={checklistRef}>
          <button
            type="button"
            onClick={() => setIsChecklistOpen((v) => !v)}
            className={`flex items-center gap-1.5 border rounded-lg px-2 py-1 text-[11px] font-medium cursor-pointer transition-colors ${surfaceCls}`}
            aria-expanded={isChecklistOpen}
            title="Portfolio completeness checklist"
          >
            {allPassed ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
            ) : (
              <AlertCircle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
            )}
            <span className="font-mono text-[10px]">
              {passedCount}/{totalCount}
            </span>
          </button>

          {isChecklistOpen && (
            <div className={`absolute top-full left-1/2 -translate-x-1/2 mt-1.5 w-64 rounded-xl border z-50 overflow-hidden ${popoverCls}`}>
              <div className="px-3 py-2 border-b border-slate-700/30 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Launch Checklist
                </span>
                <span className="text-[11px] font-mono font-bold text-indigo-400">
                  {Math.round((passedCount / totalCount) * 100)}%
                </span>
              </div>
              <div className="p-2 space-y-1">
                {checks.map((check) => (
                  <div key={check.label} className="flex items-center gap-2 p-1.5 rounded-lg text-xs">
                    <div
                      className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                        check.passed ? "bg-emerald-500 text-white" : "border border-slate-600 text-transparent"
                      }`}
                    >
                      {check.passed && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                    </div>
                    <span className={check.passed ? "" : "text-slate-500"}>{check.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 3. RIGHT SECTION: Responsive Viewport Switcher, Zoom, Fullscreen, Preview, Publish, Studio */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        {/* Desktop / Tablet / Mobile Canvas Preview Switcher */}
        {onChangeViewport && (
          <div
            className={`hidden md:flex items-center gap-0.5 p-0.5 rounded-lg border ${
              isSystem
                ? "border-[#7c00ff]/30 bg-[#0e0720]/80"
                : isLight
                  ? "border-slate-200 bg-slate-50"
                  : "border-slate-800 bg-slate-900/60"
            }`}
            role="group"
            aria-label="Canvas device preview"
          >
            {[
              { id: "desktop", label: "Desktop preview", icon: Monitor },
              { id: "tablet", label: "Tablet preview", icon: Tablet },
              { id: "mobile", label: "Mobile preview", icon: Smartphone },
            ].map((item) => {
              const Icon = item.icon;
              const active = canvasViewport === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeViewport(item.id)}
                  title={item.label}
                  aria-label={item.label}
                  aria-pressed={active}
                  className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                    active
                      ? "bg-indigo-600 text-white shadow-xs"
                      : isLight
                        ? "text-slate-600 hover:text-slate-900 hover:bg-white"
                        : "text-slate-400 hover:text-white hover:bg-slate-800"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              );
            })}
          </div>
        )}

        {/* Zoom Controls */}
        {(onZoomOut || onZoomIn || onZoomFit) && (
          <div
            className={`hidden lg:flex items-center gap-0.5 p-0.5 rounded-lg border ${
              isSystem
                ? "border-[#7c00ff]/30 bg-[#0e0720]/80"
                : isLight
                  ? "border-slate-200 bg-slate-50"
                  : "border-slate-800 bg-slate-900/60"
            }`}
          >
            <button
              type="button"
              onClick={onZoomOut}
              title="Zoom out"
              aria-label="Zoom out"
              className={`p-1 rounded-md cursor-pointer ${
                isLight ? "text-slate-600 hover:bg-white" : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onZoomFit}
              title="Fit canvas to screen"
              className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-semibold cursor-pointer ${
                isFitZoom
                  ? "bg-indigo-600/20 text-indigo-400"
                  : isLight
                    ? "text-slate-700 hover:bg-white"
                    : "text-slate-200 hover:bg-slate-800"
              }`}
            >
              {isFitZoom ? "Fit" : `${Math.round(canvasZoom * 100)}%`}
            </button>
            <button
              type="button"
              onClick={onZoomIn}
              title="Zoom in"
              aria-label="Zoom in"
              className={`p-1 rounded-md cursor-pointer ${
                isLight ? "text-slate-600 hover:bg-white" : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Fullscreen Canvas Toggle */}
        {onToggleFullscreen && (
          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? "Exit fullscreen" : "Fullscreen workspace"}
            aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen workspace"}
            className={`hidden xl:inline-flex p-1.5 rounded-lg border transition-colors cursor-pointer ${surfaceCls}`}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        )}

        {/* Preview Modal Button */}
        <button
          type="button"
          onClick={onTogglePreview}
          className={`flex items-center gap-1 px-2 sm:px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            isPreviewMode
              ? "bg-indigo-600 border-indigo-600 text-white"
              : surfaceCls
          }`}
          title="Open Full Portfolio Preview"
          aria-label="Preview portfolio"
        >
          <Eye className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">Preview</span>
        </button>

        {/* Publish / Deploy Button */}
        <button
          type="button"
          onClick={onDeploy}
          disabled={isPublishing}
          className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-white rounded-lg transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0 ${
            isSystem
              ? "bg-gradient-to-r from-[#7c00ff] via-[#9400d3] to-[#7c00ff] hover:brightness-110 shadow-[0_0_20px_rgba(124,0,255,0.5)] border border-[#7c00ff]/50"
              : isPublished
                ? "bg-emerald-600 hover:bg-emerald-500 shadow-xs"
                : "bg-indigo-600 hover:bg-indigo-500 shadow-xs"
          }`}
          title={isPublished ? "Published live — click to manage or republish" : "Publish portfolio live"}
        >
          <Rocket className="h-3.5 w-3.5 shrink-0" />
          <span>{isPublishing ? "Publishing..." : isPublished ? "Published" : "Publish"}</span>
        </button>

        {/* Help Button */}
        <button
          type="button"
          onClick={onHelpClick}
          className={`p-1.5 rounded-lg transition-colors cursor-pointer hidden lg:inline-flex ${
            isLight ? "text-slate-500 hover:text-slate-800 hover:bg-slate-100" : "text-slate-400 hover:text-white hover:bg-slate-800"
          }`}
          title="Editor shortcuts & help"
          aria-label="Help and guidance"
        >
          <HelpCircle className="h-4 w-4" />
        </button>

        {/* Inspector Panel Toggle */}
        <button
          type="button"
          onClick={onToggleRight}
          title={isRightOpen ? "Hide Inspector Panel" : "Show Inspector Panel"}
          className={`px-2 py-1.5 rounded-lg border transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0 ${
            isRightOpen
              ? isLight
                ? "text-indigo-700 bg-indigo-50 border-indigo-200"
                : "text-indigo-300 bg-indigo-500/20 border-indigo-500/35"
              : surfaceCls
          }`}
          aria-label={isRightOpen ? "Collapse inspector panel" : "Expand inspector panel"}
        >
          <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
          <span className="text-xs font-semibold hidden md:inline">Inspector</span>
        </button>
      </div>
    </div>
  );
});
