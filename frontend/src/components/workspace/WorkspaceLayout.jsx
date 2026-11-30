import { useState, useEffect, useCallback, useRef, lazy, Suspense } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useWorkspace } from "../../context/WorkspaceContext";
import { useAppContext } from "../../context/AppContext";
import { TopNav } from "../layout/TopNav.jsx";
import LeftSidebar from "../LeftSidebar.jsx";
import { EmptyState, Button, ConfirmDialog } from "../ui";

import RightSidebar from "../layout/RightSidebar.jsx";
import CanvasContainer from "../../canvas/CanvasContainer.jsx";
import SettingsModal from "./SettingsModal.jsx";
import HelpModal from "./HelpModal.jsx";
import PreviewModal from "./PreviewModal.jsx";
import ResumeReviewModal from "./ResumeReviewModal.jsx";
import PortfolioFrontpage from "../portfolio/PortfolioFrontpage.jsx";
import PortfolioSkeleton from "../portfolio/PortfolioSkeleton.jsx";
import { ChevronLeft, Layers, Monitor, Sliders, Sparkles, Eye } from "lucide-react";
import SEOUpdater from "../../utils/SEOUpdater";
import { getSectionDisplayName } from "../../utils/editorConfig";

const ThreeBackground = lazy(() => import("../ThreeBackground.jsx"));

export default function WorkspaceLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const workspace = useWorkspace();
  const { logout } = useAppContext();
  const {
    isPublicPreview,
    publicNotFound,
    userData,
    setUserData,
    themeMode,
    currentTheme,
    pages,
    activePage,
    setActivePage,
    sections,
    isSectionsLoading,
    globalBg,
    setGlobalBg,
    globalFont,
    setGlobalFont,
    terminalLogs,
    setTerminalLogs,
    history,
    handleUndo,
    handleRedo,
    handleAddPage,
    handleRenamePage,
    handleDeletePage,
    handleUpdateSectionContent,
    flushPendingSaves,
    handleDropSection,
    handleMoveSection,
    handleToggleSectionHidden,
    handleToggleSectionLocked,
    handleRenameSection,
    handleAddManualSection,
    handleDeleteSection,
    handleDuplicateSection,
    handleResumeParsed,
    resumeReviewData,
    handleApplyResumeData,
    handleCancelResumeData,
    triggerDeployment,
    handleExportZip,
    handleResetWorkspace,
    activeHighlightSection,
    aiSuggestionPreview,
    saveStatus,
    saveError,
    isPublishing,
    lastSavedAt,
    portfolioMeta,
    updatePortfolioSettings,
  } = workspace;

  const wantsResumeImport =
    !isPublicPreview && Boolean(location?.search?.includes("importResume=1"));

  const [activeSectionId, setActiveSectionId] = useState(null);
  const [activeTool, setActiveTool] = useState(wantsResumeImport ? "generator" : "structure");
  const [inspectorTab, setInspectorTab] = useState("content");
  const [canvasViewport, setCanvasViewport] = useState("desktop");
  const [canvasZoom, setCanvasZoom] = useState(1);
  const [isFitZoom, setIsFitZoom] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [isLeftOpen, setIsLeftOpen] = useState(
    () => wantsResumeImport || (typeof window !== "undefined" ? window.innerWidth >= 1024 : true)
  );
  const [isRightOpen, setIsRightOpen] = useState(
    () => wantsResumeImport || (typeof window !== "undefined" ? window.innerWidth >= 1024 : true)
  );
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Desktop resizable side panels
  const [leftWidth, setLeftWidth] = useState(268);
  const [rightWidth, setRightWidth] = useState(348);
  const resizeStateRef = useRef(null);

  // Internal Preview Modal UI State
  const [isInternalPreviewOpen, setIsInternalPreviewOpen] = useState(false);
  const [previewViewport, setPreviewViewport] = useState("desktop");
  const [isLandscape, setIsLandscape] = useState(false);
  const [isFrontpageViewed, setIsFrontpageViewed] = useState(false);

  const workspaceRootRef = useRef(null);

  // Left Sidebar Pin State (default open for desktop 3-panel layout)
  const [isLeftPinned, setIsLeftPinned] = useState(() => {
    try {
      const saved = localStorage.getItem("aurabuild_left_pinned");
      return saved === null ? true : saved === "true";
    } catch {
      return true;
    }
  });

  // Prevent body scrolling when mobile drawers are open
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.innerWidth < 1024 && (isLeftOpen || isRightOpen)) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isLeftOpen, isRightOpen]);

  // Fullscreen sync
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  // Keyboard shortcuts: Ctrl+S, Ctrl+Z, Ctrl+Y / Ctrl+Shift+Z
  useEffect(() => {
    if (isPublicPreview) return;
    const handleKeyDown = (e) => {
      const isMod = e.ctrlKey || e.metaKey;
      if (!isMod) return;
      const key = e.key.toLowerCase();
      if (key === "s") {
        e.preventDefault();
        flushPendingSaves?.();
        return;
      }
      const target = e.target;
      const isTyping =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (isTyping) return;
      if (key === "z" && !e.shiftKey) {
        e.preventDefault();
        handleUndo?.();
      } else if (key === "y" || (key === "z" && e.shiftKey)) {
        e.preventDefault();
        handleRedo?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPublicPreview, flushPendingSaves, handleUndo, handleRedo]);

  // Desktop column resize pointer tracking
  useEffect(() => {
    const onPointerMove = (e) => {
      const active = resizeStateRef.current;
      if (!active) return;
      if (active.side === "left") {
        const next = Math.min(340, Math.max(220, active.startWidth + (e.clientX - active.startX)));
        setLeftWidth(next);
      } else if (active.side === "right") {
        const next = Math.min(440, Math.max(300, active.startWidth - (e.clientX - active.startX)));
        setRightWidth(next);
      }
    };
    const onPointerUp = () => {
      resizeStateRef.current = null;
    };
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  const startResize = (side, e) => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) return;
    resizeStateRef.current = {
      side,
      startX: e.clientX,
      startWidth: side === "left" ? leftWidth : rightWidth,
    };
  };

  const handleTogglePin = useCallback(() => {
    setIsLeftPinned((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("aurabuild_left_pinned", String(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const handleSelectTool = useCallback((tool) => {
    setActiveTool((prev) => (prev === tool ? "structure" : tool || "structure"));
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setIsLeftOpen(false);
      setIsRightOpen(true);
    } else {
      setIsRightOpen(true);
    }
  }, []);

  const handleSelectSection = useCallback(
    (sectionId) => {
      setActiveSectionId(sectionId);
      setActiveTool("structure");
      if (typeof window !== "undefined" && window.innerWidth >= 1024) {
        setIsRightOpen(true);
      }
      setTimeout(() => {
        const blockEl = document.getElementById(`live-node-block-${sectionId}`);
        const scrollWrap = document.getElementById("workspace-scroll-container");
        if (blockEl && scrollWrap) {
          const wrapRect = scrollWrap.getBoundingClientRect();
          const blockRect = blockEl.getBoundingClientRect();
          scrollWrap.scrollTo({
            top: scrollWrap.scrollTop + (blockRect.top - wrapRect.top) - 24,
            behavior: "smooth",
          });
        }
      }, 40);
    },
    []
  );

  const handleRequestDeleteSection = useCallback(
    (sectionId, providedLabel) => {
      const target = sections.find((s) => s.id === sectionId);
      const label = providedLabel || (target ? getSectionDisplayName(target) : "Section");
      setDeleteTarget({ id: sectionId, label });
    },
    [sections]
  );

  const handleConfirmDeleteSection = useCallback(async () => {
    if (!deleteTarget) return;
    const idToDelete = deleteTarget.id;
    setDeleteTarget(null);
    await handleDeleteSection?.(idToDelete);
    setActiveSectionId((prev) => (prev === idToDelete ? null : prev));
  }, [deleteTarget, handleDeleteSection]);

  const handleChangeViewport = useCallback((nextViewport) => {
    setCanvasViewport(nextViewport);
    setIsFitZoom(false);
    setCanvasZoom(1);
  }, []);

  const handleZoomIn = useCallback(() => {
    setIsFitZoom(false);
    setCanvasZoom((prev) => Math.min(1.25, Number((prev + 0.1).toFixed(2))));
  }, []);

  const handleZoomOut = useCallback(() => {
    setIsFitZoom(false);
    setCanvasZoom((prev) => Math.max(0.55, Number((prev - 0.1).toFixed(2))));
  }, []);

  const handleZoomFit = useCallback(() => {
    setIsFitZoom((prev) => {
      const next = !prev;
      if (next) {
        const container = document.getElementById("workspace-scroll-container");
        const availableWidth = container ? container.clientWidth - 48 : 900;
        const targetWidth =
          canvasViewport === "mobile" ? 390 : canvasViewport === "tablet" ? 768 : 1200;
        const computed = Math.min(1, Math.max(0.55, Number((availableWidth / targetWidth).toFixed(2))));
        setCanvasZoom(computed);
      } else {
        setCanvasZoom(1);
      }
      return next;
    });
  }, [canvasViewport]);

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement && workspaceRootRef.current) {
        await workspaceRootRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      /* ignore fullscreen permission errors */
    }
  }, []);

  const handleToggleLeft = useCallback(() => {
    setIsLeftOpen((prev) => {
      const next = !prev;
      if (next && typeof window !== "undefined" && window.innerWidth < 1024) {
        setIsRightOpen(false);
      }
      return next;
    });
  }, []);

  const handleCloseLeft = useCallback(() => setIsLeftOpen(false), []);

  const handleToggleRight = useCallback(() => {
    setIsRightOpen((prev) => {
      const next = !prev;
      if (next && typeof window !== "undefined" && window.innerWidth < 1024) {
        setIsLeftOpen(false);
      }
      return next;
    });
  }, []);

  const handleCloseRight = useCallback(() => setIsRightOpen(false), []);
  const handleOpenRight = useCallback(() => setIsRightOpen(true), []);

  const handleThemeChange = useCallback(
    (newTheme) => {
      setUserData((prev) => ({ ...prev, theme: newTheme }));
      if (!isPublicPreview && updatePortfolioSettings) {
        updatePortfolioSettings({ theme: newTheme }).catch(() => {});
      }
    },
    [setUserData, isPublicPreview, updatePortfolioSettings]
  );

  const handleTemplateChange = useCallback(
    (newTpl) => {
      setUserData((prev) => ({ ...prev, frontpageTemplate: newTpl }));
      if (typeof window !== "undefined") {
        localStorage.setItem(`aurabuild_frontpage_${userData?.name || "default"}`, newTpl);
        localStorage.setItem("aurabuild_frontpage_default", newTpl);
      }
      if (!isPublicPreview && updatePortfolioSettings) {
        updatePortfolioSettings({ frontpageTemplate: newTpl }).catch(() => {});
      }
      const heroSec = sections.find((s) => s.section_type === "hero");
      if (heroSec && handleUpdateSectionContent) {
        handleUpdateSectionContent(heroSec.id, {
          ...heroSec.content_data,
          frontpageTemplate: newTpl,
        });
      }
      setTerminalLogs((prev) => [
        ...prev,
        { type: "info", text: `[FRONTPAGE] Switched landing template to: ${newTpl}` },
      ]);
    },
    [
      setUserData,
      userData?.name,
      isPublicPreview,
      updatePortfolioSettings,
      sections,
      handleUpdateSectionContent,
      setTerminalLogs,
    ]
  );

  const handleRenamePortfolio = useCallback(
    (newTitle) => {
      if (!isPublicPreview && updatePortfolioSettings) {
        updatePortfolioSettings({ title: newTitle }).catch(() => {});
      }
    },
    [isPublicPreview, updatePortfolioSettings]
  );

  const handleOpenHelp = useCallback(() => setIsHelpModalOpen(true), []);
  const handleCloseHelp = useCallback(() => setIsHelpModalOpen(false), []);
  const handleOpenSettings = useCallback(() => setIsSettingsModalOpen(true), []);
  const handleCloseSettings = useCallback(() => setIsSettingsModalOpen(false), []);
  const handleTogglePreview = useCallback(() => setIsInternalPreviewOpen((prev) => !prev), []);
  const handleClosePreview = useCallback(() => setIsInternalPreviewOpen(false), []);

  const isLight = themeMode === "light";
  const isSystem = themeMode === "system";

  // 3. Render Public Preview 404 or Frontpage Override
  if (isPublicPreview) {
    if (isSectionsLoading) {
      return <PortfolioSkeleton themeMode={themeMode} isPreview={true} />;
    }
    if (publicNotFound) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--color-canvas-bg)] text-[var(--text-primary)]">
          <div className="max-w-md w-full">
            <EmptyState
              title="Portfolio Unavailable"
              description="This portfolio is either set to private draft mode or does not exist at this address."
              action={
                <Button variant="primary" size="md" onClick={() => navigate("/")}>
                  Go to AuraBuild
                </Button>
              }
            />
          </div>
        </div>
      );
    }
    if (!isFrontpageViewed && sections && sections.length > 0) {
      return (
        <PortfolioFrontpage
          userData={userData}
          sections={sections}
          themeMode={themeMode}
          onVisualize={() => setIsFrontpageViewed(true)}
        />
      );
    }
  }

  return (
    <div
      ref={workspaceRootRef}
      className={`h-[100dvh] w-full flex flex-col overflow-hidden select-none transition-colors duration-500 font-inter relative ${
        isSystem
          ? "bg-[#9a66cb] text-white"
          : isLight
            ? "bg-slate-50 text-slate-800"
            : "bg-slate-950 text-slate-200"
      }`}
    >
      {(themeMode === "dark" || isSystem) && (
        <div
          className={`fixed inset-0 z-0 pointer-events-none overflow-hidden ${
            isSystem ? "bg-gradient-to-br from-[#9a66cb] via-[#8d57bf] to-[#7a45ad]" : "bg-slate-950"
          }`}
        >
          <Suspense fallback={null}>
            <ThreeBackground theme="dark" />
          </Suspense>
          <div className="absolute top-[-20%] left-[-10%] w-[70%] h-[70%] bg-indigo-900/10 blur-[150px] rounded-full mix-blend-screen" />
          <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-purple-900/10 blur-[150px] rounded-full mix-blend-screen" />
        </div>
      )}

      <SEOUpdater
        pages={pages}
        userData={userData}
        isPublicPreview={isPublicPreview}
        portfolioMeta={portfolioMeta}
      />

      {/* COMPACT STICKY STUDIO TOP TOOLBAR */}
      {!isPublicPreview && (
        <header className="h-13 shrink-0 w-full z-50 relative">
          <TopNav
            theme={themeMode}
            activeTheme={currentTheme}
            onThemeChange={handleThemeChange}
            onDeploy={triggerDeployment}
            onToggleLeft={handleToggleLeft}
            onToggleRight={handleToggleRight}
            isRightOpen={isRightOpen}
            sections={sections}
            onHelpClick={handleOpenHelp}
            isPreviewMode={isInternalPreviewOpen}
            onTogglePreview={handleTogglePreview}
            onUndo={handleUndo}
            canUndo={history.past.length > 0}
            onRedo={handleRedo}
            canRedo={history.future.length > 0}
            saveStatus={saveStatus}
            saveError={saveError}
            isPublishing={isPublishing}
            isPublished={Boolean(portfolioMeta?.is_published)}
            lastSavedAt={lastSavedAt}
            onRetrySave={flushPendingSaves}
            onBackToDashboard={() => navigate("/dashboard")}
            portfolioTitle={portfolioMeta?.title || userData?.name || "My Portfolio"}
            onRenamePortfolio={handleRenamePortfolio}
            pages={pages}
            activePage={activePage}
            onSelectPage={setActivePage}
            onAddPage={handleAddPage}
            canvasViewport={canvasViewport}
            onChangeViewport={handleChangeViewport}
            canvasZoom={canvasZoom}
            isFitZoom={isFitZoom}
            onZoomIn={handleZoomIn}
            onZoomOut={handleZoomOut}
            onZoomFit={handleZoomFit}
            isFullscreen={isFullscreen}
            onToggleFullscreen={handleToggleFullscreen}
          />
        </header>
      )}

      {/* THREE-PANEL VISUAL STUDIO WORKSPACE */}
      <div className="flex-1 flex w-full h-full overflow-hidden relative min-w-0">
        {/* Mobile Backdrop Overlay */}
        {!isPublicPreview && (isLeftOpen || isRightOpen) && (
          <div
            className="fixed inset-0 bg-black/60 z-30 lg:hidden backdrop-blur-xs transition-opacity"
            onClick={() => {
              setIsLeftOpen(false);
              setIsRightOpen(false);
            }}
            aria-hidden="true"
          />
        )}

        {/* LEFT PANEL: SECTION NAVIGATOR & LIBRARY */}
        {!isPublicPreview && (
          <aside
            style={isLeftPinned ? { "--panel-left-w": `${leftWidth}px` } : undefined}
            className={`fixed lg:relative left-0 top-13 lg:top-0 bottom-0 h-[calc(100dvh-3.25rem)] lg:h-full group shrink-0 transition-transform duration-300 w-[280px] max-w-[88vw] lg:max-w-none flex flex-col ${
              isLeftPinned ? "lg:w-[var(--panel-left-w)]" : "lg:w-16 lg:hover:w-72"
            } overflow-hidden z-40 shadow-2xl ${
              isLeftOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
            } ${
              isSystem
                ? "bg-[#7f4bb3]/95 backdrop-blur-2xl border-r border-white/20 text-white"
                : isLight
                  ? "bg-white border-r border-slate-200"
                  : "bg-[#0B0F19]/95 backdrop-blur-2xl border-r border-white/10"
            }`}
          >
            <LeftSidebar
              pages={pages}
              activePage={activePage}
              setActivePage={setActivePage}
              activeTool={activeTool}
              onSelectTool={handleSelectTool}
              onAddPage={handleAddPage}
              onRenamePage={handleRenamePage}
              onDeletePage={handleDeletePage}
              themeMode={themeMode}
              setTerminalLogs={setTerminalLogs}
              onResumeParsed={handleResumeParsed}
              onOpenSettings={handleOpenSettings}
              isPinned={isLeftPinned}
              onTogglePin={handleTogglePin}
              onClose={handleCloseLeft}
              sections={sections}
              activeHighlightSection={activeSectionId || activeHighlightSection}
              onSelectSection={handleSelectSection}
              onAddSection={handleAddManualSection}
              onDuplicateSection={handleDuplicateSection}
              onDeleteSection={handleRequestDeleteSection}
              onDropSection={handleDropSection}
              onToggleSectionHidden={handleToggleSectionHidden}
              onToggleSectionLocked={handleToggleSectionLocked}
              onRenameSection={handleRenameSection}
              onHelpClick={handleOpenHelp}
              onLogout={logout}
            />
          </aside>
        )}

        {/* Left Panel Resize Handle (Desktop) */}
        {!isPublicPreview && isLeftPinned && (
          <div
            onPointerDown={(e) => startResize("left", e)}
            title="Drag to resize Section Navigator"
            className="hidden lg:block w-1 shrink-0 cursor-col-resize hover:bg-indigo-500/60 transition-colors z-30"
          />
        )}

        {/* CENTER PANEL: INTERACTIVE LIVE CANVAS */}
        <main
          onClick={() => !isPublicPreview && setActiveSectionId(null)}
          className={`flex-1 min-w-0 h-full flex flex-col relative z-10 overflow-hidden ${
            isSystem ? "bg-[#9a66cb]/85" : isLight ? "bg-slate-100/70" : "bg-transparent"
          }`}
        >
          {!isPublicPreview && !isRightOpen && (
            <button
              type="button"
              onClick={handleOpenRight}
              title="Open Inspector Panel"
              className={`hidden lg:flex absolute top-1/2 -translate-y-1/2 right-0 z-20 text-white py-2.5 px-2 rounded-l-2xl shadow-2xl items-center gap-1 text-xs font-bold transition-all cursor-pointer hover:pl-3 ${
                isSystem
                  ? "bg-[#6b399e] hover:bg-[#5c2e8c] border border-r-0 border-white/30"
                  : "bg-indigo-600 hover:bg-indigo-500 border border-r-0 border-indigo-400/30"
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Inspector</span>
            </button>
          )}

          <div
            id="workspace-scroll-container"
            className={`flex-1 min-w-0 overflow-y-auto overflow-x-hidden w-full h-full ${
              !isPublicPreview ? "p-2 sm:p-4 lg:p-6 pb-20 lg:pb-8" : "p-0"
            } [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]`}
          >
            <div
              className={`w-full min-w-0 transition-all duration-300 ${
                !isPublicPreview ? "max-w-[1440px] mx-auto" : ""
              }`}
            >
              {activeTool === "templates" ? (
                <div className="w-full rounded-2xl overflow-hidden shadow-2xl border border-indigo-500/30 flex flex-col mb-12">
                  <div
                    className={`p-3 sm:p-4 border-b flex flex-wrap items-center justify-between gap-2 z-20 ${
                      isLight ? "bg-white border-slate-200" : "bg-slate-900/90 backdrop-blur-md border-slate-800"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                      <span className="text-xs font-bold uppercase tracking-wider text-indigo-400 truncate">
                        Live Frontpage Landing Preview
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`text-[11px] font-medium hidden sm:inline ${isLight ? "text-slate-500" : "text-slate-400"}`}>
                        Template:{" "}
                        <strong className="text-indigo-400 capitalize">
                          {userData?.frontpageTemplate || "template1"}
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSelectTool("structure")}
                        className="text-xs px-2.5 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-semibold cursor-pointer"
                      >
                        Back to Canvas
                      </button>
                    </div>
                  </div>
                  <div className="w-full relative min-h-[600px] overflow-hidden">
                    <PortfolioFrontpage
                      userData={userData}
                      sections={sections}
                      themeMode={themeMode}
                      onVisualize={() => handleSelectTool("structure")}
                    />
                  </div>
                </div>
              ) : (
                <CanvasContainer
                  activePage={activePage}
                  sections={sections}
                  activeSectionId={!isPublicPreview ? activeSectionId : null}
                  setActiveSectionId={setActiveSectionId}
                  portfolioTheme={currentTheme}
                  themeMode={themeMode}
                  globalBgImage={globalBg}
                  globalFont={globalFont}
                  onInlineEdit={!isPublicPreview ? handleUpdateSectionContent : undefined}
                  onDropSection={!isPublicPreview ? handleDropSection : undefined}
                  onMoveSection={!isPublicPreview ? handleMoveSection : undefined}
                  onDeleteSection={!isPublicPreview ? handleRequestDeleteSection : undefined}
                  onDuplicateSection={!isPublicPreview ? handleDuplicateSection : undefined}
                  onToggleHidden={!isPublicPreview ? handleToggleSectionHidden : undefined}
                  onToggleLocked={!isPublicPreview ? handleToggleSectionLocked : undefined}
                  onAddSection={!isPublicPreview ? handleAddManualSection : undefined}
                  onUndo={!isPublicPreview ? handleUndo : undefined}
                  onRedo={!isPublicPreview ? handleRedo : undefined}
                  canUndo={history.past.length > 0}
                  canRedo={history.future.length > 0}
                  isPreview={isPublicPreview}
                  isLoading={isSectionsLoading}
                  activeHighlightSection={activeHighlightSection}
                  aiSuggestionPreview={aiSuggestionPreview}
                  canvasViewport={canvasViewport}
                  canvasZoom={canvasZoom}
                />
              )}
            </div>
          </div>

          {/* Mobile Compact Studio Bottom Bar (< lg) */}
          {!isPublicPreview && (
            <nav
              aria-label="Mobile studio panels"
              className={`lg:hidden fixed bottom-0 inset-x-0 z-30 border-t px-2 py-1.5 flex items-center justify-around gap-1 backdrop-blur-xl ${
                isLight
                  ? "bg-white/95 border-slate-200 text-slate-700"
                  : "bg-[#0B0F19]/95 border-slate-800 text-slate-300"
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setIsRightOpen(false);
                  setIsLeftOpen(true);
                }}
                className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold cursor-pointer ${
                  isLeftOpen ? "text-indigo-500" : ""
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>Sections</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsLeftOpen(false);
                  setIsRightOpen(false);
                }}
                className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold cursor-pointer ${
                  !isLeftOpen && !isRightOpen ? "text-indigo-500" : ""
                }`}
              >
                <Monitor className="w-4 h-4" />
                <span>Canvas</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsLeftOpen(false);
                  setActiveTool("structure");
                  setIsRightOpen(true);
                }}
                className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold cursor-pointer ${
                  isRightOpen && activeTool !== "activity_log" ? "text-indigo-500" : ""
                }`}
              >
                <Sliders className="w-4 h-4" />
                <span>Inspector</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsLeftOpen(false);
                  setActiveTool("activity_log");
                  setIsRightOpen(true);
                }}
                className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold cursor-pointer ${
                  isRightOpen && activeTool === "activity_log" ? "text-indigo-500" : ""
                }`}
              >
                <Sparkles className="w-4 h-4" />
                <span>AI</span>
              </button>
              <button
                type="button"
                onClick={handleTogglePreview}
                className="flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                <span>Preview</span>
              </button>
            </nav>
          )}
        </main>

        {/* Right Panel Resize Handle (Desktop) */}
        {!isPublicPreview && isRightOpen && (
          <div
            onPointerDown={(e) => startResize("right", e)}
            title="Drag to resize Properties Inspector"
            className="hidden lg:block w-1 shrink-0 cursor-col-resize hover:bg-indigo-500/60 transition-colors z-30"
          />
        )}

        {/* RIGHT PANEL: CONTEXTUAL PROPERTIES INSPECTOR */}
        {!isPublicPreview && (
          <aside
            style={isRightOpen ? { "--panel-right-w": `${rightWidth}px` } : undefined}
            className={`fixed lg:relative right-0 top-13 lg:top-0 bottom-0 h-[calc(100dvh-3.25rem)] lg:h-full shrink-0 border-l transition-all duration-300 ease-in-out z-40 shadow-2xl overflow-hidden flex flex-col ${
              isRightOpen
                ? "w-[90vw] sm:w-[360px] lg:w-[var(--panel-right-w)] max-w-[440px] translate-x-0 opacity-100"
                : "w-0 border-l-0 translate-x-full lg:translate-x-0 opacity-0 pointer-events-none"
            } ${
              isSystem
                ? "bg-[#7f4bb3]/95 backdrop-blur-2xl border-l border-white/20 text-white"
                : isLight
                  ? "bg-white border-slate-200"
                  : "bg-[#0B0F19]/95 backdrop-blur-2xl border-white/10"
            }`}
          >
            <RightSidebar
              userData={userData}
              activeSectionId={activeSectionId}
              themeMode={themeMode}
              activeTool={activeTool}
              onSelectTool={handleSelectTool}
              terminalLogs={terminalLogs}
              setTerminalLogs={setTerminalLogs}
              activeTheme={currentTheme}
              onThemeChange={handleThemeChange}
              onTemplateChange={handleTemplateChange}
              sections={sections}
              onUpdateSectionContent={handleUpdateSectionContent}
              onUpdateGlobalBg={setGlobalBg}
              activeFont={globalFont}
              onUpdateFont={setGlobalFont}
              onAddSection={handleAddManualSection}
              onDeploy={triggerDeployment}
              onExportZip={handleExportZip}
              onClose={handleCloseRight}
              onRenamePage={handleRenamePage}
              portfolioId={portfolioMeta?.id}
              inspectorTab={inspectorTab}
              onChangeInspectorTab={setInspectorTab}
              canvasViewport={canvasViewport}
              onSetCanvasViewport={handleChangeViewport}
            />
          </aside>
        )}
      </div>

      {/* MODALS */}
      {!isPublicPreview && (
        <PreviewModal
          isOpen={isInternalPreviewOpen}
          onClose={handleClosePreview}
          isLight={isLight}
          previewViewport={previewViewport}
          setPreviewViewport={setPreviewViewport}
          isLandscape={isLandscape}
          setIsLandscape={setIsLandscape}
          currentTheme={currentTheme}
          userData={userData}
          setUserData={setUserData}
          activePage={activePage}
          sections={sections}
          themeMode={themeMode}
          globalBg={globalBg}
          globalFont={globalFont}
          setTerminalLogs={setTerminalLogs}
          portfolioMeta={portfolioMeta}
        />
      )}

      {!isPublicPreview && (
        <HelpModal isOpen={isHelpModalOpen} onClose={handleCloseHelp} isLight={isLight} />
      )}

      {!isPublicPreview && (
        <SettingsModal
          isOpen={isSettingsModalOpen}
          onClose={handleCloseSettings}
          userData={userData}
          setUserData={setUserData}
          themeMode={themeMode}
          onLogout={logout}
          onDeploy={triggerDeployment}
          onExportZip={handleExportZip}
          onResetWorkspace={handleResetWorkspace}
          portfolioMeta={portfolioMeta}
          updatePortfolioSettings={updatePortfolioSettings}
        />
      )}

      {/* Delete Section Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDeleteSection}
        title="Delete Section"
        message={
          deleteTarget
            ? `Are you sure you want to remove "${deleteTarget.label}"? You can use Undo (Ctrl+Z) to restore it.`
            : ""
        }
        confirmLabel="Delete Section"
        cancelLabel="Keep Section"
        tone="danger"
      />

      {/* Resume Extraction Review Modal */}
      <ResumeReviewModal
        isOpen={!!resumeReviewData}
        onClose={handleCancelResumeData}
        resumeData={resumeReviewData}
        onApply={handleApplyResumeData}
        isLight={isLight}
      />
    </div>
  );
}
