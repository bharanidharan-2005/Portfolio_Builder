import { CheckCircle2, Palette, Sparkles, Upload, X } from "lucide-react";
import { PORTFOLIO_FONTS, PORTFOLIO_THEMES } from "../../../canvas/themes";
import { FRONTPAGE_LAYOUTS } from "../../../utils/templatesCatalog";
import { getSectionEditorMeta } from "../../../utils/editorConfig";
import { notify } from "../../../toast";

const PRESET_ACCENTS = ["#7c00ff", "#3b82f6", "#06b6d4", "#10b981", "#ec4899", "#f59e0b"];

export default function SectionDesignInspector({
  section,
  isLight,
  activeTheme,
  onThemeChange,
  activeFont,
  onUpdateFont,
  globalBg,
  onUpdateGlobalBg,
  frontpageTemplate,
  onTemplateChange,
  customFontSize,
  setCustomFontSize,
  customAccentColor,
  setCustomAccentColor,
  buttonStyle,
  setButtonStyle,
  sectionSpacing,
  setSectionSpacing,
  onUpdateSectionEditorMeta,
  onUpdateSectionContent,
}) {
  const meta = section ? getSectionEditorMeta(section) : null;
  const design = meta?.design || {};
  const locked = Boolean(meta?.locked);

  const labelCls = `block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${
    isLight ? "text-slate-600" : "text-slate-400"
  }`;

  const chipBtn = (active) =>
    `px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
      active
        ? "bg-indigo-600 border-indigo-500 text-white"
        : isLight
          ? "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
          : "bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-800"
    } ${locked && section ? "opacity-50" : ""}`;

  const selectCls = `w-full px-3 py-2 rounded-xl border text-xs outline-none focus:border-indigo-500 ${
    isLight
      ? "bg-white border-slate-300 text-slate-900"
      : "bg-slate-900/60 border-slate-700/80 text-slate-100"
  }`;

  const handleSectionDesign = (patch) => {
    if (!section || !onUpdateSectionEditorMeta) return;
    onUpdateSectionEditorMeta(section.id, "design", patch);
  };

  const handleSectionBgUpload = (e) => {
    if (!section || locked) return;
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      notify("Image exceeds 2 MB limit.", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => onUpdateSectionContent(section.id, "backgroundImage", ev.target.result);
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6">
      {/* PER-SECTION DESIGN CONTROLS */}
      {section && (
        <div className="space-y-4 pb-5 border-b border-[var(--border-subtle)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5" /> Section Styling
            </span>
            {section.content_data?._editor?.design && (
              <button
                type="button"
                disabled={locked}
                onClick={() =>
                  handleSectionDesign({
                    fontScale: "base",
                    headingWeight: "black",
                    bgStyle: "default",
                    borderStyle: "default",
                    radius: "default",
                    shadow: "default",
                    accentOverride: "",
                  })
                }
                className="text-[10px] font-semibold text-slate-400 hover:text-indigo-400 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          <div>
            <label className={labelCls}>Text Scale</label>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: "sm", label: "Compact" },
                { id: "base", label: "Standard" },
                { id: "lg", label: "Large" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={locked}
                  onClick={() => handleSectionDesign({ fontScale: opt.id })}
                  className={chipBtn(design.fontScale === opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={labelCls}>Heading Weight</label>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: "bold", label: "Bold" },
                { id: "extrabold", label: "ExtraBold" },
                { id: "black", label: "Black" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={locked}
                  onClick={() => handleSectionDesign({ headingWeight: opt.id })}
                  className={chipBtn((design.headingWeight || "black") === opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={labelCls}>Surface Background</label>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: "default", label: "Transparent" },
                { id: "subtle", label: "Soft Card" },
                { id: "elevated", label: "Elevated Glass" },
                { id: "accent_tint", label: "Accent Tint" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={locked}
                  onClick={() => handleSectionDesign({ bgStyle: opt.id })}
                  className={chipBtn((design.bgStyle || "default") === opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className={labelCls}>Border</label>
              <select
                disabled={locked}
                value={design.borderStyle || "default"}
                onChange={(e) => handleSectionDesign({ borderStyle: e.target.value })}
                className={selectCls}
              >
                <option value="default">Default</option>
                <option value="none">None</option>
                <option value="subtle">Subtle</option>
                <option value="accent">Accent</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Radius</label>
              <select
                disabled={locked}
                value={design.radius || "default"}
                onChange={(e) => handleSectionDesign({ radius: e.target.value })}
                className={selectCls}
              >
                <option value="default">Auto</option>
                <option value="none">Sharp</option>
                <option value="lg">Rounded</option>
                <option value="2xl">2XL</option>
                <option value="3xl">3XL</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Shadow</label>
              <select
                disabled={locked}
                value={design.shadow || "default"}
                onChange={(e) => handleSectionDesign({ shadow: e.target.value })}
                className={selectCls}
              >
                <option value="default">Auto</option>
                <option value="none">Flat</option>
                <option value="sm">Soft</option>
                <option value="lg">Deep</option>
              </select>
            </div>
          </div>

          <div>
            <label className={labelCls}>Section Accent Color</label>
            <div className="flex flex-wrap items-center gap-2">
              {PRESET_ACCENTS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  disabled={locked}
                  onClick={() => handleSectionDesign({ accentOverride: hex })}
                  className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                    design.accentOverride === hex ? "border-white scale-110 shadow-md" : "border-transparent hover:scale-105"
                  }`}
                  style={{ backgroundColor: hex }}
                  title={`Use ${hex}`}
                />
              ))}
              {design.accentOverride && (
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => handleSectionDesign({ accentOverride: "" })}
                  className="text-[11px] text-slate-400 hover:text-indigo-400 cursor-pointer"
                >
                  Inherit
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-400 hover:underline cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>{section.content_data?.backgroundImage ? "Change Section Bg" : "Set Section Bg Image"}</span>
              <input type="file" accept="image/*" disabled={locked} className="sr-only" onChange={handleSectionBgUpload} />
            </label>
            {section.content_data?.backgroundImage && (
              <button
                type="button"
                disabled={locked}
                onClick={() => onUpdateSectionContent(section.id, "backgroundImage", "")}
                className="inline-flex items-center gap-1 text-[11px] text-rose-400 hover:underline cursor-pointer"
              >
                <X className="w-3 h-3" /> Clear
              </button>
            )}
          </div>
        </div>
      )}

      {/* GLOBAL PORTFOLIO DESIGN TOKENS */}
      <div className="space-y-4">
        <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" /> Global Portfolio Theme
        </span>

        <div>
          <label className={labelCls}>Typography Family</label>
          <select
            value={activeFont || "font-inter"}
            onChange={(e) => onUpdateFont && onUpdateFont(e.target.value)}
            className={selectCls}
          >
            {PORTFOLIO_FONTS.map((font) => (
              <option key={font.id} value={font.id}>
                {font.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>Global Scale</label>
            <div className="grid grid-cols-4 gap-1">
              {["sm", "base", "lg", "xl"].map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setCustomFontSize && setCustomFontSize(sz)}
                  className={chipBtn(customFontSize === sz)}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={labelCls}>Button Style</label>
            <div className="grid grid-cols-3 gap-1">
              {[
                { id: "rounded", label: "Soft" },
                { id: "pill", label: "Pill" },
                { id: "sharp", label: "Sharp" },
              ].map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setButtonStyle && setButtonStyle(b.id)}
                  className={chipBtn((buttonStyle || "rounded") === b.id)}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className={labelCls}>Global Section Rhythm</label>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: "compact", label: "Compact" },
              { id: "normal", label: "Balanced" },
              { id: "relaxed", label: "Spacious" },
            ].map((sp) => (
              <button
                key={sp.id}
                type="button"
                onClick={() => setSectionSpacing && setSectionSpacing(sp.id)}
                className={chipBtn((sectionSpacing || "normal") === sp.id)}
              >
                {sp.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className={labelCls}>Global Accent Override</label>
          <div className="flex flex-wrap items-center gap-2">
            {PRESET_ACCENTS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setCustomAccentColor && setCustomAccentColor(hex)}
                className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                  customAccentColor === hex ? "border-white scale-110 shadow-md" : "border-transparent hover:scale-105"
                }`}
                style={{ backgroundColor: hex }}
                title={`Set global accent ${hex}`}
              />
            ))}
            {customAccentColor && (
              <button
                type="button"
                onClick={() => setCustomAccentColor && setCustomAccentColor(null)}
                className="text-[11px] text-slate-400 hover:text-indigo-400 cursor-pointer"
              >
                Theme Default
              </button>
            )}
          </div>
        </div>

        <div>
          <label className={labelCls}>Brand Color Palettes</label>
          <div className="grid grid-cols-1 gap-1.5 max-h-56 overflow-y-auto custom-scrollbar pr-1">
            {Object.entries(PORTFOLIO_THEMES).map(([themeKey, t]) => {
              const selected = activeTheme === themeKey;
              return (
                <button
                  key={themeKey}
                  type="button"
                  onClick={() => onThemeChange && onThemeChange(themeKey)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                    selected
                      ? "bg-indigo-600/15 border-indigo-500 text-indigo-400"
                      : isLight
                        ? "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                        : "bg-slate-900/50 border-slate-800 text-slate-300 hover:bg-slate-800"
                  }`}
                >
                  <span>{t.name}</span>
                  {selected && <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {onTemplateChange && (
          <div>
            <label className={labelCls}>Frontpage Cover Layout ({FRONTPAGE_LAYOUTS.length})</label>
            <select
              value={frontpageTemplate || "template1"}
              onChange={(e) => onTemplateChange(e.target.value)}
              className={selectCls}
            >
              {FRONTPAGE_LAYOUTS.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.name} ({tpl.tag})
                </option>
              ))}
            </select>
          </div>
        )}

        {globalBg && onUpdateGlobalBg && (
          <div className="flex items-center justify-between p-2.5 rounded-xl border border-[var(--border-subtle)] text-xs">
            <span className="truncate text-[var(--text-muted)]">Custom Backdrop Active</span>
            <button
              type="button"
              onClick={() => onUpdateGlobalBg(null)}
              className="text-rose-400 font-semibold hover:underline cursor-pointer"
            >
              Remove
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

