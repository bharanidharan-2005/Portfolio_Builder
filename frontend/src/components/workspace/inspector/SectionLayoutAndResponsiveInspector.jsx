import { AlignCenter, AlignLeft, Eye, EyeOff, LayoutGrid, Monitor, Smartphone, Tablet } from "lucide-react";
import { getSectionEditorMeta, supportsGridLayout } from "../../../utils/editorConfig";

export function SectionLayoutInspector({ section, isLight, onUpdateSectionEditorMeta }) {
  if (!section) {
    return (
      <p className="text-xs text-[var(--text-muted)]">
        Select a section on the canvas or in the Section Navigator to adjust its alignment, width, spacing, and columns.
      </p>
    );
  }

  const meta = getSectionEditorMeta(section);
  const layout = meta.layout || {};
  const locked = meta.locked;
  const gridCapable = supportsGridLayout(section.section_type);

  const labelCls = `block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${
    isLight ? "text-slate-600" : "text-slate-400"
  }`;

  const chipBtn = (active) =>
    `px-2.5 py-2 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
      active
        ? "bg-indigo-600 border-indigo-500 text-white"
        : isLight
          ? "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
          : "bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-800"
    } ${locked ? "opacity-50" : ""}`;

  const updateLayout = (patch) => {
    if (onUpdateSectionEditorMeta) onUpdateSectionEditorMeta(section.id, "layout", patch);
  };

  return (
    <div className="space-y-5">
      <div>
        <label className={labelCls}>Text Alignment</label>
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { id: "default", label: "Auto" },
            { id: "left", label: "Left", icon: AlignLeft },
            { id: "center", label: "Center", icon: AlignCenter },
          ].map((opt) => {
            const Icon = opt.icon;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={locked}
                onClick={() => updateLayout({ alignment: opt.id })}
                className={chipBtn((layout.alignment || "default") === opt.id)}
              >
                {Icon && <Icon className="w-3.5 h-3.5" />}
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className={labelCls}>Container Max Width</label>
        <div className="grid grid-cols-2 gap-1.5">
          {[
            { id: "narrow", label: "Narrow (768px)" },
            { id: "standard", label: "Standard (1152px)" },
            { id: "wide", label: "Wide (1280px)" },
            { id: "full", label: "Full Width" },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              disabled={locked}
              onClick={() => updateLayout({ maxWidth: opt.id })}
              className={chipBtn((layout.maxWidth || "standard") === opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className={labelCls}>Vertical Padding</label>
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { id: "compact", label: "Compact" },
            { id: "normal", label: "Normal" },
            { id: "spacious", label: "Spacious" },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              disabled={locked}
              onClick={() => updateLayout({ paddingY: opt.id })}
              className={chipBtn((layout.paddingY || "normal") === opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className={labelCls}>Vertical Margin</label>
        <div className="grid grid-cols-4 gap-1.5">
          {[
            { id: "none", label: "None" },
            { id: "sm", label: "SM" },
            { id: "md", label: "MD" },
            { id: "lg", label: "LG" },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              disabled={locked}
              onClick={() => updateLayout({ marginY: opt.id })}
              className={chipBtn((layout.marginY || "none") === opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {gridCapable && (
        <div>
          <label className={labelCls}>
            <LayoutGrid className="w-3 h-3 inline mr-1" /> Grid Columns
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {[1, 2, 3].map((cols) => (
              <button
                key={cols}
                type="button"
                disabled={locked}
                onClick={() => updateLayout({ columns: cols })}
                className={chipBtn(Number(layout.columns || 2) === cols)}
              >
                {cols} {cols === 1 ? "Col" : "Cols"}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function SectionResponsiveInspector({
  section,
  isLight,
  canvasViewport,
  onSetCanvasViewport,
  onUpdateSectionEditorMeta,
  onToggleHidden,
}) {
  if (!section) {
    return (
      <p className="text-xs text-[var(--text-muted)]">
        Select a section on the canvas to configure desktop, tablet, and mobile visibility and layout behavior.
      </p>
    );
  }

  const meta = getSectionEditorMeta(section);
  const resp = meta.responsive || {};
  const locked = meta.locked;
  const gridCapable = supportsGridLayout(section.section_type);

  const labelCls = `block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${
    isLight ? "text-slate-600" : "text-slate-400"
  }`;

  const updateResponsive = (patch) => {
    if (onUpdateSectionEditorMeta) onUpdateSectionEditorMeta(section.id, "responsive", patch);
  };

  return (
    <div className="space-y-5">
      {onSetCanvasViewport && (
        <div>
          <label className={labelCls}>Preview Viewport Under Test</label>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { id: "desktop", label: "Desktop", icon: Monitor },
              { id: "tablet", label: "Tablet", icon: Tablet },
              { id: "mobile", label: "Mobile", icon: Smartphone },
            ].map((dev) => {
              const Icon = dev.icon;
              const active = canvasViewport === dev.id;
              return (
                <button
                  key={dev.id}
                  type="button"
                  onClick={() => onSetCanvasViewport(dev.id)}
                  className={`px-2 py-2 rounded-lg text-[11px] font-semibold border flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                    active
                      ? "bg-indigo-600 border-indigo-500 text-white"
                      : isLight
                        ? "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                        : "bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-800"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{dev.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <label className={labelCls}>Master Section Visibility</label>
        <button
          type="button"
          disabled={locked}
          onClick={() => onToggleHidden && onToggleHidden(section.id)}
          className={`w-full px-3 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between cursor-pointer ${
            meta.hidden
              ? "border-amber-500/40 bg-amber-500/10 text-amber-400"
              : isLight
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
          }`}
        >
          <span className="flex items-center gap-2">
            {meta.hidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {meta.hidden ? "Hidden on Published Site" : "Visible on Published Site"}
          </span>
          <span className="underline text-[11px]">{meta.hidden ? "Show" : "Hide"}</span>
        </button>
      </div>

      <div className="space-y-2">
        <label className={labelCls}>Device-Specific Visibility (Live Site)</label>
        {[
          { key: "hideDesktop", label: "Show on Desktop (>= 1024px)", icon: Monitor },
          { key: "hideTablet", label: "Show on Tablet (768px - 1023px)", icon: Tablet },
          { key: "hideMobile", label: "Show on Mobile (< 768px)", icon: Smartphone },
        ].map((item) => {
          const Icon = item.icon;
          const visible = !resp[item.key];
          return (
            <button
              key={item.key}
              type="button"
              disabled={locked}
              onClick={() => updateResponsive({ [item.key]: visible })}
              className={`w-full px-3 py-2 rounded-xl border text-xs font-medium flex items-center justify-between cursor-pointer transition-colors ${
                isLight ? "bg-white border-slate-200 text-slate-800" : "bg-slate-900/50 border-slate-800 text-slate-200"
              }`}
            >
              <span className="flex items-center gap-2">
                <Icon className="w-3.5 h-3.5 text-indigo-400" />
                {item.label}
              </span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${visible ? "bg-emerald-500/15 text-emerald-400" : "bg-rose-500/15 text-rose-400"}`}>
                {visible ? "Visible" : "Hidden"}
              </span>
            </button>
          );
        })}
      </div>

      <div>
        <label className={labelCls}>Mobile Text Alignment</label>
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { id: "inherit", label: "Inherit" },
            { id: "left", label: "Left" },
            { id: "center", label: "Center" },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              disabled={locked}
              onClick={() => updateResponsive({ mobileAlign: opt.id })}
              className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                (resp.mobileAlign || "inherit") === opt.id
                  ? "bg-indigo-600 border-indigo-500 text-white"
                  : isLight
                    ? "bg-white border-slate-200 text-slate-700"
                    : "bg-slate-900/60 border-slate-800 text-slate-300"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {gridCapable && (
        <div>
          <label className={labelCls}>Mobile Grid Columns</label>
          <div className="grid grid-cols-2 gap-1.5">
            {["1", "2"].map((col) => (
              <button
                key={col}
                type="button"
                disabled={locked}
                onClick={() => updateResponsive({ mobileColumns: col })}
                className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                  String(resp.mobileColumns || "1") === col
                    ? "bg-indigo-600 border-indigo-500 text-white"
                    : isLight
                      ? "bg-white border-slate-200 text-slate-700"
                      : "bg-slate-900/60 border-slate-800 text-slate-300"
                }`}
              >
                {col} {col === "1" ? "Column" : "Columns"}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

