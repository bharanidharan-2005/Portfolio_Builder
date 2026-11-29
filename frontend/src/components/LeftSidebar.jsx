import { useRef, useState, useEffect, memo } from "react";
import {
  FileText, CheckCircle2, Loader2, Settings, Pin, PinOff, Plus, Trash2,
  FileUp, Target, TrendingUp, Image, Search, LayoutTemplate,
  FileCode, X, Eye, EyeOff, Lock, Unlock, Copy, GripVertical, Layers,
  ChevronDown, ChevronRight, HelpCircle, LogOut, MessageSquare, Pencil, Check,
} from "lucide-react";
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { uploadAndParseResume } from "../utils/aiUtils";
import {
  SECTION_CATEGORIES,
  getSectionDisplayName,
  getSectionEditorMeta,
} from "../utils/editorConfig";
import { notify } from "../toast";

const AI_TOOLS_LIST = [
  { id: "activity_log", icon: MessageSquare, name: "AI Copilot Chat" },
  { id: "matcher", icon: Target, name: "Role Matcher" },
  { id: "impact", icon: TrendingUp, name: "Impact Quantifier" },
  { id: "image", icon: Image, name: "Image Studio" },
  { id: "seo_pitch", icon: Search, name: "SEO & Pitch" },
  { id: "templates", icon: LayoutTemplate, name: "Templates (22)" },
  { id: "export", icon: FileCode, name: "Code Export" },
];

function SortableNavigatorItem({
  section,
  isSelected,
  isLight,
  isSystem,
  isCollapsedRail,
  onSelect,
  onRename,
  onToggleHidden,
  onToggleLocked,
  onDuplicate,
  onDelete,
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: section.id,
  });
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");

  const meta = getSectionEditorMeta(section);
  const displayName = getSectionDisplayName(section);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const commitRename = () => {
    const clean = (draft || "").trim();
    setEditing(false);
    if (onRename) {
      onRename(section.id, clean);
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group/nav flex items-center gap-1.5 px-1.5 py-1.5 rounded-xl border text-xs transition-all ${
        isDragging ? "opacity-60 z-20 scale-[1.01]" : ""
      } ${
        isSelected
          ? isSystem
            ? "bg-[#7c00ff]/25 border-[#7c00ff]/60 text-white"
            : isLight
              ? "bg-indigo-50 border-indigo-300 text-indigo-900"
              : "bg-indigo-600/20 border-indigo-500/50 text-white"
          : isLight
            ? "bg-white/60 border-transparent hover:border-slate-200 hover:bg-slate-50 text-slate-700"
            : "bg-slate-900/30 border-transparent hover:border-slate-800 hover:bg-slate-800/60 text-slate-300"
      } ${meta.hidden ? "opacity-55" : ""}`}
    >
      {/* Drag Handle */}
      <button
        type="button"
        {...attributes}
        {...listeners}
        title="Drag to reorder section"
        aria-label={`Reorder ${displayName}`}
        className={`p-1 rounded cursor-grab active:cursor-grabbing shrink-0 ${
          isLight ? "text-slate-400 hover:text-slate-600" : "text-slate-500 hover:text-slate-300"
        }`}
      >
        <GripVertical className="w-3.5 h-3.5" />
      </button>

      {/* Main click area to select & scroll */}
      {!isCollapsedRail && (
        <div className="flex-1 min-w-0 flex items-center gap-1.5">
          {editing ? (
            <input
              type="text"
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commitRename}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitRename();
                if (e.key === "Escape") setEditing(false);
              }}
              className={`w-full px-1.5 py-0.5 text-[11px] font-medium rounded border outline-none ${
                isLight
                  ? "bg-white border-indigo-500 text-slate-900"
                  : "bg-slate-950 border-indigo-500 text-white"
              }`}
            />
          ) : (
            <button
              type="button"
              onClick={() => onSelect?.(section.id)}
              onDoubleClick={() => {
                setDraft(meta.customLabel || displayName);
                setEditing(true);
              }}
              title={`${displayName} (click to select, double-click to rename)`}
              className="flex-1 min-w-0 text-left truncate font-medium text-[11px] cursor-pointer"
            >
              {displayName}
            </button>
          )}
        </div>
      )}

      {/* Quick Action Icons */}
      {!isCollapsedRail && !editing && (
        <div className="flex items-center gap-0.5 shrink-0 opacity-80 group-hover/nav:opacity-100">
          <button
            type="button"
            onClick={() => {
              setDraft(meta.customLabel || displayName);
              setEditing(true);
            }}
            title="Rename section"
            aria-label={`Rename ${displayName}`}
            className={`hidden group-hover/nav:inline-flex p-1 rounded cursor-pointer ${
              isLight ? "text-slate-500 hover:bg-slate-200" : "text-slate-400 hover:bg-slate-700"
            }`}
          >
            <Pencil className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={() => onToggleHidden?.(section.id)}
            title={meta.hidden ? "Show section" : "Hide section"}
            aria-label={meta.hidden ? `Show ${displayName}` : `Hide ${displayName}`}
            className={`p-1 rounded cursor-pointer ${
              meta.hidden
                ? "text-amber-500 bg-amber-500/10"
                : isLight
                  ? "text-slate-500 hover:bg-slate-200"
                  : "text-slate-400 hover:bg-slate-700"
            }`}
          >
            {meta.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
          </button>

          <button
            type="button"
            onClick={() => onToggleLocked?.(section.id)}
            title={meta.locked ? "Unlock section" : "Lock section"}
            aria-label={meta.locked ? `Unlock ${displayName}` : `Lock ${displayName}`}
            className={`p-1 rounded cursor-pointer ${
              meta.locked
                ? "text-amber-500 bg-amber-500/10"
                : isLight
                  ? "text-slate-500 hover:bg-slate-200"
                  : "text-slate-400 hover:bg-slate-700"
            }`}
          >
            {meta.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
          </button>

          <button
            type="button"
            onClick={() => onDuplicate?.(section.id)}
            title="Duplicate section"
            aria-label={`Duplicate ${displayName}`}
            className={`hidden group-hover/nav:inline-flex p-1 rounded cursor-pointer ${
              isLight ? "text-slate-500 hover:bg-slate-200" : "text-slate-400 hover:bg-slate-700"
            }`}
          >
            <Copy className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={() => onDelete?.(section.id)}
            title="Delete section"
            aria-label={`Delete ${displayName}`}
            className="p-1 rounded text-rose-400 hover:bg-rose-500/15 cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
}

function LeftSidebar({
  pages = [],
  activePage,
  setActivePage,
  onSelectTool,
  activeTool,
  onAddPage,
  onRenamePage,
  onDeletePage,
  themeMode,
  setTerminalLogs,
  onResumeParsed,
  onOpenSettings,
  isPinned = true,
  onTogglePin,
  onClose,
  sections = [],
  activeHighlightSection,
  onSelectSection,
  onAddSection,
  onDuplicateSection,
  onDeleteSection,
  onDropSection,
  onToggleSectionHidden,
  onToggleSectionLocked,
  onRenameSection,
  onHelpClick,
  onLogout,
}) {
  const isLight = themeMode === "light";
  const isSystem = themeMode === "system";

  const fileInputRef = useRef(null);
  const [uploadedFileName, setUploadedFileName] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [showPagesSection, setShowPagesSection] = useState(false);
  const [addingPage, setAddingPage] = useState(false);
  const [newPageDraft, setNewPageDraft] = useState("");
  const [editingPageId, setEditingPageId] = useState(null);
  const [editingPageName, setEditingPageName] = useState("");

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  useEffect(() => {
    if (!onClose) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (over && active.id !== over.id && onDropSection) {
      onDropSection(active.id, over.id);
    }
  };

  const handleFileChange = async (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    const lower = file.name.toLowerCase();
    if (![".pdf", ".docx", ".doc", ".txt", ".md"].some((ext) => lower.endsWith(ext))) {
      const msg = "Unsupported file type. Upload a PDF, DOCX, TXT, or MD resume.";
      notify(msg, "error");
      setTerminalLogs?.((prev) => [...prev, { type: "error", text: `[ERROR] ${msg}` }]);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      const msg = "Resume file exceeds the 5 MB size limit.";
      notify(msg, "error");
      setTerminalLogs?.((prev) => [...prev, { type: "error", text: `[ERROR] ${msg}` }]);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setUploadedFileName(file.name);
    setIsUploading(true);
    setTerminalLogs?.((prev) => [
      ...prev,
      { type: "system", text: `[SYSTEM] Uploading ${file.name}...` },
      { type: "system", text: "[SYSTEM] AI is extracting resume sections..." },
    ]);

    try {
      const data = await uploadAndParseResume(file, activePage, { previewOnly: true });
      setTerminalLogs?.((prev) => [
        ...prev,
        { type: "success", text: `[SUCCESS] AI parsed ${data.wordCount || "resume"} successfully.` },
      ]);
      if (onResumeParsed && data) onResumeParsed(data);
    } catch (error) {
      const errorMsg =
        error.error || error.message || "Unable to parse resume. Please try another PDF or DOCX file.";
      notify(errorMsg, "error");
      setTerminalLogs?.((prev) => [...prev, { type: "error", text: `[ERROR] ${errorMsg}` }]);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const textMuted = isSystem ? "text-purple-300/70" : isLight ? "text-slate-500" : "text-slate-400";
  const borderCls = isSystem ? "border-[#7c00ff]/25" : isLight ? "border-slate-200" : "border-slate-800";

  return (
    <div className="h-full w-full flex flex-col justify-between py-2.5 px-2 bg-transparent select-none overflow-y-auto custom-scrollbar overflow-x-hidden">
      <div className="space-y-3">
        {/* Mobile Header */}
        <div className={`flex lg:hidden items-center justify-between pb-2.5 border-b ${borderCls}`}>
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-500" />
            <span className={`text-xs font-bold ${isLight ? "text-slate-900" : "text-white"}`}>
              Sections & Library
            </span>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-rose-500/15 text-rose-400 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Close
            </button>
          )}
        </div>

        {/* Desktop Navigator Header */}
        <div className={`hidden lg:flex items-center justify-between pb-2 border-b px-1 ${borderCls}`}>
          <div className="flex items-center gap-1.5 min-w-0">
            <Layers className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            <span
              className={`text-[10px] font-bold uppercase tracking-wider truncate ${
                isLight ? "text-slate-700" : "text-slate-300"
              } ${!isPinned ? "lg:hidden lg:group-hover:inline" : ""}`}
            >
              Section Navigator
            </span>
          </div>
          {onTogglePin && (
            <button
              type="button"
              onClick={onTogglePin}
              title={isPinned ? "Collapse sidebar on hover" : "Pin navigator open"}
              className={`p-1 rounded-lg cursor-pointer ${
                isPinned
                  ? "text-indigo-400 bg-indigo-500/15"
                  : isLight
                    ? "text-slate-400 hover:text-slate-700"
                    : "text-slate-400 hover:text-slate-200"
              }`}
              aria-label={isPinned ? "Unpin navigator" : "Pin navigator"}
            >
              {isPinned ? <Pin className="w-3.5 h-3.5" /> : <PinOff className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>

        {/* SECTION NAVIGATOR + LIBRARY TOGGLE */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${textMuted}`}>
              {activePage} ({sections.length})
            </span>
            {onAddSection && (
              <button
                type="button"
                onClick={() => setShowLibrary((v) => !v)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  showLibrary
                    ? "bg-indigo-600 text-white"
                    : isLight
                      ? "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                      : "bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30"
                }`}
              >
                <Plus className="w-3 h-3" />
                <span>{showLibrary ? "Close Library" : "Add Section"}</span>
              </button>
            )}
          </div>

          {/* CATEGORIZED SECTION LIBRARY DRAWER */}
          {showLibrary && onAddSection && (
            <div
              className={`p-2 rounded-xl border space-y-2.5 ${
                isLight ? "bg-slate-50 border-slate-200" : "bg-slate-900/70 border-slate-800"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                  Section Library
                </span>
                <span className={`text-[10px] ${textMuted}`}>Click to insert</span>
              </div>
              {SECTION_CATEGORIES.map((category) => (
                <div key={category.id} className="space-y-1">
                  <p className={`text-[10px] font-semibold uppercase tracking-wide ${textMuted}`}>
                    {category.label}
                  </p>
                  <div className="space-y-1">
                    {category.items.map((item) => (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => {
                          onAddSection(item.type);
                          setShowLibrary(false);
                        }}
                        className={`w-full flex items-start justify-between gap-2 p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                          isLight
                            ? "bg-white border-slate-200 hover:border-indigo-400"
                            : "bg-slate-950/60 border-slate-800 hover:border-indigo-500/60"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className={`text-[11px] font-semibold ${isLight ? "text-slate-900" : "text-slate-100"}`}>
                            {item.label}
                          </div>
                          <div className={`text-[10px] leading-tight mt-0.5 ${textMuted}`}>
                            {item.description}
                          </div>
                        </div>
                        <Plus className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* SORTABLE SECTION TREE */}
          {sections.length === 0 ? (
            <div
              className={`p-3 rounded-xl border text-center space-y-2 ${
                isLight ? "bg-slate-50 border-slate-200 text-slate-600" : "bg-slate-900/40 border-slate-800 text-slate-400"
              }`}
            >
              <p className="text-[11px]">No sections on this page yet.</p>
              {onAddSection && (
                <button
                  type="button"
                  onClick={() => setShowLibrary(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-semibold cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Add First Section
                </button>
              )}
            </div>
          ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
                <div className="space-y-1">
                  {sections.map((section) => (
                    <SortableNavigatorItem
                      key={section.id}
                      section={section}
                      isSelected={activeHighlightSection === section.id}
                      isLight={isLight}
                      isSystem={isSystem}
                      isCollapsedRail={false}
                      onSelect={(id) => {
                        onSelectSection?.(id);
                        if (onClose && window.innerWidth < 1024) onClose();
                      }}
                      onRename={onRenameSection}
                      onToggleHidden={onToggleSectionHidden}
                      onToggleLocked={onToggleSectionLocked}
                      onDuplicate={onDuplicateSection}
                      onDelete={onDeleteSection}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </div>

        {/* COLLAPSIBLE PAGES MANAGEMENT */}
        <div className={`pt-2 border-t ${borderCls}`}>
          <button
            type="button"
            onClick={() => setShowPagesSection((v) => !v)}
            className={`w-full flex items-center justify-between px-1 py-1 text-[10px] font-bold uppercase tracking-wider cursor-pointer ${textMuted}`}
          >
            <span>Pages ({pages.length})</span>
            {showPagesSection ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>

          {showPagesSection && (
            <div className="mt-1.5 space-y-1">
              {pages.map((p) => {
                const isSelected = activePage === p.name;
                const isEditing = editingPageId === p.id;
                return (
                  <div
                    key={p.id || p.name}
                    className={`group/page flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg text-xs border ${
                      isSelected
                        ? isLight
                          ? "bg-indigo-50 border-indigo-200 text-indigo-700 font-semibold"
                          : "bg-indigo-600/20 border-indigo-500/40 text-indigo-300 font-semibold"
                        : "border-transparent hover:bg-slate-500/10"
                    }`}
                  >
                    {isEditing ? (
                      <form
                        className="flex-1 flex items-center gap-1"
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (editingPageName.trim() && onRenamePage) {
                            onRenamePage(p.id, editingPageName.trim());
                          }
                          setEditingPageId(null);
                        }}
                      >
                        <input
                          type="text"
                          autoFocus
                          value={editingPageName}
                          onChange={(e) => setEditingPageName(e.target.value)}
                          className={`flex-1 min-w-0 px-1.5 py-0.5 text-[11px] rounded border outline-none ${
                            isLight ? "bg-white border-indigo-400 text-slate-900" : "bg-slate-950 border-indigo-500 text-white"
                          }`}
                        />
                        <button type="submit" className="text-emerald-500 cursor-pointer">
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setActivePage?.(p.name)}
                          className="flex-1 flex items-center gap-1.5 text-left truncate cursor-pointer text-[11px]"
                        >
                          <FileText className="w-3 h-3 shrink-0" />
                          <span className="truncate">{p.name}</span>
                        </button>
                        <div className="flex items-center gap-0.5 opacity-0 group-hover/page:opacity-100">
                          {onRenamePage && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPageId(p.id);
                                setEditingPageName(p.name);
                              }}
                              title="Rename page"
                              className="p-0.5 rounded hover:bg-slate-500/20 cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                          )}
                          {onDeletePage && pages.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onDeletePage(p.id)}
                              title="Delete page"
                              className="p-0.5 rounded text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}

              {onAddPage && (
                addingPage ? (
                  <form
                    className="flex items-center gap-1 pt-1"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (newPageDraft.trim()) {
                        onAddPage(newPageDraft.trim());
                      }
                      setNewPageDraft("");
                      setAddingPage(false);
                    }}
                  >
                    <input
                      type="text"
                      autoFocus
                      value={newPageDraft}
                      onChange={(e) => setNewPageDraft(e.target.value)}
                      placeholder="New page name..."
                      className={`flex-1 min-w-0 px-2 py-1 text-[11px] rounded-md border outline-none ${
                        isLight ? "bg-white border-slate-300 text-slate-900" : "bg-slate-950 border-slate-700 text-white"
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
                    className="w-full flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium text-indigo-400 hover:bg-indigo-500/10 rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Page</span>
                  </button>
                )
              )}
            </div>
          )}
        </div>

        {/* RESUME UPLOAD */}
        <div className={`pt-2 border-t ${borderCls}`}>
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            accept=".pdf,.doc,.docx,.txt,.md"
            onChange={handleFileChange}
          />
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-xl border text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
              isLight
                ? "bg-slate-50 border-slate-200 text-slate-700 hover:border-indigo-400"
                : "bg-slate-900/60 border-slate-800 text-slate-200 hover:border-indigo-500/50"
            }`}
          >
            {isUploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-500 shrink-0" />
            ) : uploadedFileName ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            ) : (
              <FileUp className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
            )}
            <span className="truncate">
              {isUploading ? "Parsing Resume..." : uploadedFileName ? uploadedFileName : "Import Resume (PDF/DOCX)"}
            </span>
          </button>
        </div>

        {/* QUICK STUDIO SHORTCUTS */}
        {onSelectTool && (
          <div className={`pt-2 border-t space-y-1 ${borderCls}`}>
            <div className={`text-[10px] uppercase font-bold tracking-wider px-1 ${textMuted}`}>
              Studio Tools
            </div>
            <div className="grid grid-cols-2 gap-1">
              {AI_TOOLS_LIST.map((tool) => {
                const IconComponent = tool.icon;
                const selected = activeTool === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => {
                      onSelectTool(tool.id);
                      if (onClose && window.innerWidth < 1024) onClose();
                    }}
                    className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-[10px] font-medium text-left transition-colors cursor-pointer ${
                      selected
                        ? "bg-indigo-600 text-white border-indigo-500"
                        : isLight
                          ? "bg-white border-slate-200 text-slate-700 hover:border-indigo-300"
                          : "bg-slate-900/50 border-slate-800 text-slate-300 hover:border-indigo-500/40"
                    }`}
                    title={tool.name}
                  >
                    <IconComponent className="w-3 h-3 shrink-0" />
                    <span className="truncate">{tool.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* FOOTER BAR */}
      <div className={`mt-4 pt-2.5 border-t flex items-center justify-between gap-2 ${borderCls}`}>
        <div className="flex items-center gap-1.5">
          {onHelpClick && (
            <button
              type="button"
              onClick={onHelpClick}
              title="Shortcuts & Help"
              className={`p-1.5 rounded-lg border cursor-pointer ${
                isLight ? "border-slate-200 text-slate-600 hover:bg-slate-100" : "border-slate-800 text-slate-400 hover:bg-slate-800"
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </button>
          )}
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              title="Workspace Settings"
              className={`p-1.5 rounded-lg border cursor-pointer ${
                isLight ? "border-slate-200 text-slate-600 hover:bg-slate-100" : "border-slate-800 text-slate-400 hover:bg-slate-800"
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            title="Sign Out"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-rose-400 hover:bg-rose-500/10 cursor-pointer"
          >
            <LogOut className="w-3 h-3" />
            <span>Sign out</span>
          </button>
        )}
      </div>
    </div>
  );
}

export default memo(LeftSidebar);
