import { useState } from "react";
import {
  Sparkles,
  Check,
  X,
  Loader2,
  Wand2,
  Briefcase,
  TrendingUp,
  SearchCheck,
  Image as ImageIcon,
  MessageSquare,
  Lock,
} from "lucide-react";
import { refineSectionWithAI } from "../../../utils/aiUtils";
import { getSectionDisplayName, getSectionEditorMeta } from "../../../utils/editorConfig";
import { notify } from "../../../toast";

const QUICK_AI_PROMPTS = [
  {
    id: "improve",
    label: "Improve Writing",
    prompt: "Improve clarity, flow, and active voice while keeping facts accurate.",
  },
  {
    id: "professional",
    label: "Make Professional",
    prompt: "Rewrite in an executive, polished tone suitable for senior hiring managers.",
  },
  {
    id: "shorter",
    label: "Make Shorter",
    prompt: "Tighten sentences and remove filler to be crisp and scannable.",
  },
  {
    id: "expand",
    label: "Expand Details",
    prompt: "Enrich key points with stronger context, outcomes, and clear value propositions.",
  },
  {
    id: "grammar",
    label: "Fix Grammar",
    prompt: "Correct spelling, punctuation, and grammar without changing meaning.",
  },
];

function summarizeContentForDiff(contentData = {}) {
  const entries = [];
  Object.entries(contentData).forEach(([key, val]) => {
    if (key === "_editor" || val === undefined || val === null || val === "") return;
    if (typeof val === "string") {
      entries.push(`${key}: ${val}`);
    } else if (Array.isArray(val)) {
      const items = val
        .map((item) => {
          if (typeof item === "string") return item;
          if (item && typeof item === "object") {
            return (
              item.title ||
              item.name ||
              item.institution ||
              item.company ||
              item.quote ||
              JSON.stringify(item)
            );
          }
          return String(item);
        })
        .filter(Boolean);
      entries.push(`${key} (${val.length}): ${items.join(" | ")}`);
    }
  });
  return entries.join("\n") || "No text fields";
}

export default function SectionAIInspector({
  section,
  activePageName = "Home",
  isLight,
  onApplySectionData,
  onOpenAiTool,
}) {
  const [customPrompt, setCustomPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [pendingPreview, setPendingPreview] = useState(null);

  if (!section) {
    return (
      <div className="space-y-3 text-xs">
        <div
          className={`p-3 rounded-xl border ${
            isLight ? "bg-slate-50 border-slate-200 text-slate-600" : "bg-slate-900/50 border-slate-800 text-slate-400"
          }`}
        >
          Select any section on the canvas or Section Navigator to run targeted AI refinements with Before/After review.
        </div>
        <AiStudioShortcuts isLight={isLight} onOpenAiTool={onOpenAiTool} />
      </div>
    );
  }

  const st = (section.section_type || "").toLowerCase().trim();
  const meta = getSectionEditorMeta(section);
  const locked = meta.locked;

  const sectionSpecificPrompts = [
    ...(st === "hero"
      ? [
          {
            id: "hero_intro",
            label: "Improve Hero Intro",
            prompt:
              "Craft a high-impact positioning headline, role subheading, and crisp 2-sentence intro hook.",
          },
        ]
      : []),
    ...(st === "projects_grid"
      ? [
          {
            id: "project_desc",
            label: "Generate Project Descriptions",
            prompt:
              "Rewrite project descriptions to highlight problem solved, technical stack, and measurable outcomes.",
          },
        ]
      : []),
    ...QUICK_AI_PROMPTS,
  ];

  const handleRunRefine = async (instruction, label) => {
    if (locked) {
      notify("Unlock this section before applying AI edits.", "info");
      return;
    }
    const cleanPrompt = (instruction || "").trim();
    if (!cleanPrompt) {
      setErrorMsg("Enter an AI instruction first.");
      return;
    }
    setErrorMsg("");
    setIsLoading(true);
    try {
      const cleanBefore = { ...(section.content_data || {}) };
      delete cleanBefore._editor;

      const res = await refineSectionWithAI({
        sectionId: typeof section.id === "number" ? section.id : undefined,
        sectionType: st,
        currentContent: cleanBefore,
        prompt: cleanPrompt,
        page: activePageName,
        apply: false,
      });

      if (!res?.success || !res?.content_data) {
        throw new Error(res?.error || "AI service did not return updated section data.");
      }

      setPendingPreview({
        sectionId: section.id,
        label: label || "Custom Rewrite",
        before: cleanBefore,
        after: res.content_data,
      });
    } catch (err) {
      setErrorMsg(err?.error || err?.message || "Failed to generate AI refinement.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmApply = () => {
    if (!pendingPreview || pendingPreview.sectionId !== section.id) return;
    onApplySectionData(section.id, pendingPreview.after);
    setPendingPreview(null);
    setCustomPrompt("");
    notify("AI refinement applied to section.", "success");
  };

  const handleDiscard = () => {
    setPendingPreview(null);
  };

  const cardCls = `p-3 rounded-xl border space-y-2.5 ${
    isLight ? "bg-slate-50 border-slate-200" : "bg-slate-900/40 border-slate-800"
  }`;

  const labelCls = `block text-[10px] font-bold uppercase tracking-wider ${
    isLight ? "text-slate-600" : "text-slate-400"
  }`;

  return (
    <div className="space-y-3.5 text-xs">
      <div className={cardCls}>
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className={labelCls}>Contextual Section AI</p>
            <p className={`text-[11px] font-semibold mt-0.5 ${isLight ? "text-slate-900" : "text-slate-100"}`}>
              {getSectionDisplayName(section)}
            </p>
          </div>
          {locked && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-500">
              <Lock className="w-2.5 h-2.5" /> Locked
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {sectionSpecificPrompts.map((action) => (
            <button
              key={action.id}
              type="button"
              disabled={isLoading || locked}
              onClick={() => handleRunRefine(action.prompt, action.label)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                isLight
                  ? "bg-white border-slate-200 text-slate-700 hover:border-indigo-400 hover:text-indigo-700"
                  : "bg-slate-950/60 border-slate-700/80 text-slate-200 hover:border-indigo-500 hover:text-indigo-300"
              }`}
            >
              <Sparkles className="w-3 h-3 text-indigo-500 shrink-0" />
              <span>{action.label}</span>
            </button>
          ))}
        </div>

        <div className="space-y-1.5 pt-1">
          <label className={labelCls}>Custom Instruction</label>
          <textarea
            rows={2}
            value={customPrompt}
            disabled={isLoading || locked}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder={`e.g. "Tailor ${getSectionDisplayName(section)} for a backend ML engineer role..."`}
            className={`w-full px-3 py-2 rounded-xl border text-xs outline-none transition-colors focus:border-indigo-500 ${
              isLight
                ? "bg-white border-slate-300 text-slate-900 placeholder:text-slate-400"
                : "bg-slate-950/60 border-slate-700 text-slate-100 placeholder:text-slate-500"
            }`}
          />
          <button
            type="button"
            disabled={isLoading || locked || !customPrompt.trim()}
            onClick={() => handleRunRefine(customPrompt, "Custom AI Rewrite")}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Generating Preview...</span>
              </>
            ) : (
              <>
                <Wand2 className="w-3.5 h-3.5" />
                <span>Preview AI Changes</span>
              </>
            )}
          </button>
        </div>

        {errorMsg && (
          <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-400 text-[11px]">
            {errorMsg}
          </div>
        )}
      </div>

      {pendingPreview && pendingPreview.sectionId === section.id && (
        <div
          className={`p-3 rounded-xl border space-y-2.5 ${
            isLight ? "bg-indigo-50/70 border-indigo-200" : "bg-indigo-950/30 border-indigo-500/40"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-indigo-500">
              Review: {pendingPreview.label}
            </span>
            <span className={`text-[10px] ${isLight ? "text-slate-500" : "text-slate-400"}`}>
              Not saved until applied
            </span>
          </div>

          <div className="space-y-1.5">
            <div className={`text-[10px] font-semibold uppercase ${isLight ? "text-slate-500" : "text-slate-400"}`}>
              Before
            </div>
            <pre
              className={`p-2 rounded-lg text-[10px] whitespace-pre-wrap max-h-24 overflow-y-auto border ${
                isLight ? "bg-white border-slate-200 text-slate-600" : "bg-slate-950/70 border-slate-800 text-slate-400"
              }`}
            >
              {summarizeContentForDiff(pendingPreview.before)}
            </pre>

            <div className="text-[10px] font-semibold uppercase text-emerald-500">
              After (AI Suggestion)
            </div>
            <pre
              className={`p-2 rounded-lg text-[10px] whitespace-pre-wrap max-h-32 overflow-y-auto border ${
                isLight ? "bg-white border-emerald-300 text-slate-900" : "bg-slate-950/90 border-emerald-500/40 text-emerald-100"
              }`}
            >
              {summarizeContentForDiff(pendingPreview.after)}
            </pre>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleConfirmApply}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              Apply Changes
            </button>
            <button
              type="button"
              onClick={handleDiscard}
              className={`inline-flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-lg text-[11px] font-medium border cursor-pointer ${
                isLight
                  ? "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
                  : "bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800"
              }`}
            >
              <X className="w-3.5 h-3.5" />
              Discard
            </button>
          </div>
        </div>
      )}

      <AiStudioShortcuts isLight={isLight} onOpenAiTool={onOpenAiTool} />
    </div>
  );
}

function AiStudioShortcuts({ isLight, onOpenAiTool }) {
  if (!onOpenAiTool) return null;
  const btnCls = `flex items-center gap-2 px-2.5 py-2 rounded-xl border text-[11px] font-medium text-left transition-colors cursor-pointer ${
    isLight
      ? "bg-white border-slate-200 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40"
      : "bg-slate-900/50 border-slate-800 text-slate-300 hover:border-indigo-500/40 hover:bg-slate-800/70"
  }`;

  return (
    <div className="space-y-1.5">
      <p
        className={`text-[10px] font-bold uppercase tracking-wider ${
          isLight ? "text-slate-500" : "text-slate-400"
        }`}
      >
        Full AI Studio Tools
      </p>
      <div className="grid grid-cols-2 gap-1.5">
        <button type="button" onClick={() => onOpenAiTool("chat")} className={btnCls}>
          <MessageSquare className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          <span>AI Copilot Chat</span>
        </button>
        <button type="button" onClick={() => onOpenAiTool("matcher")} className={btnCls}>
          <Briefcase className="w-3.5 h-3.5 text-sky-500 shrink-0" />
          <span>Role Matcher</span>
        </button>
        <button type="button" onClick={() => onOpenAiTool("impact")} className={btnCls}>
          <TrendingUp className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span>Impact Quantifier</span>
        </button>
        <button type="button" onClick={() => onOpenAiTool("image")} className={btnCls}>
          <ImageIcon className="w-3.5 h-3.5 text-violet-500 shrink-0" />
          <span>Image Studio</span>
        </button>
        <button type="button" onClick={() => onOpenAiTool("seo_pitch")} className={`${btnCls} col-span-2`}>
          <SearchCheck className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span>SEO Audit, Elevator Pitch & GitHub Ingest</span>
        </button>
      </div>
    </div>
  );
}

