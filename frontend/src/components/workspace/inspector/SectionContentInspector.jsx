import { useState } from "react";
import { Lock, Plus, Trash2, Upload, X, Unlock, Link as LinkIcon, Image as ImageIcon, ArrowRightLeft, Check } from "lucide-react";
import { getSectionDisplayName, getSectionEditorMeta } from "../../../utils/editorConfig";
import { isAmbiguousExperienceItem } from "../../../utils/sectionSanitizer";
import { notify } from "../../../toast";

export default function SectionContentInspector({
  section,
  isLight,
  onUpdateContent,
  onToggleLocked,
  onRenameSection,
  onVerifyExperienceItem,
  onMoveExperienceItemToProjects,
}) {
  const [labelDraft, setLabelDraft] = useState(null);
  if (!section) return null;

  const st = (section.section_type || "").toLowerCase().trim();
  const data = section.content_data || {};
  const meta = getSectionEditorMeta(section);
  const locked = meta.locked;

  const fieldCls = `w-full px-3 py-2 rounded-xl border text-xs outline-none transition-colors focus:border-indigo-500 ${
    isLight
      ? "bg-white border-slate-300 text-slate-900 placeholder:text-slate-400"
      : "bg-slate-900/60 border-slate-700/80 text-slate-100 placeholder:text-slate-500"
  } ${locked ? "opacity-60 cursor-not-allowed" : ""}`;

  const labelCls = `block text-[10px] font-bold uppercase tracking-wider mb-1 ${
    isLight ? "text-slate-600" : "text-slate-400"
  }`;

  const cardCls = `p-3 rounded-xl border space-y-2.5 ${
    isLight ? "bg-slate-50 border-slate-200" : "bg-slate-900/40 border-slate-800"
  }`;

  const updateField = (key, value) => {
    if (locked) {
      notify("Section is locked. Unlock it first to edit.", "info");
      return;
    }
    onUpdateContent(section.id, key, value);
  };

  const updateArray = (arrayKey, idx, field, value) => {
    if (locked) return;
    const list = (data[arrayKey] || []).map((item, i) => (i === idx ? { ...item, [field]: value } : item));
    onUpdateContent(section.id, arrayKey, list);
  };

  const addArray = (arrayKey, emptyItem) => {
    if (locked) return;
    onUpdateContent(section.id, arrayKey, [...(data[arrayKey] || []), emptyItem]);
  };

  const removeArray = (arrayKey, idx) => {
    if (locked) return;
    onUpdateContent(
      section.id,
      arrayKey,
      (data[arrayKey] || []).filter((_, i) => i !== idx)
    );
  };

  const handleImageFile = (e, onLoaded) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      notify("Image exceeds 2 MB size limit.", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => onLoaded(ev.target.result);
    reader.readAsDataURL(file);
  };

  const renderArrayList = (arrayKey, itemLabel, fields, defaultItem) => {
    const items = Array.isArray(data[arrayKey]) ? data[arrayKey] : [];
    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className={labelCls}>
            {itemLabel} ({items.length})
          </span>
          <button
            type="button"
            disabled={locked}
            onClick={() => addArray(arrayKey, defaultItem)}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-500 hover:text-indigo-400 cursor-pointer disabled:opacity-40"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>

        {items.length === 0 ? (
          <p className="text-[11px] text-slate-500 italic">No items yet. Click Add to insert one.</p>
        ) : (
          <div className="space-y-2.5">
            {items.map((item, idx) => (
              <div key={idx} className={cardCls}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-indigo-400 truncate">
                    #{idx + 1} · {item.title || item.name || item.institution || item.label || itemLabel}
                  </span>
                  <button
                    type="button"
                    disabled={locked}
                    onClick={() => removeArray(arrayKey, idx)}
                    className="p-1 rounded text-rose-400 hover:bg-rose-500/15 cursor-pointer disabled:opacity-40"
                    title="Remove item"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {fields.map((f) => (
                  <div key={f.key}>
                    <label className={labelCls}>{f.label}</label>
                    {f.type === "textarea" ? (
                      <textarea
                        rows={2}
                        disabled={locked}
                        value={item[f.key] ?? ""}
                        onChange={(e) => updateArray(arrayKey, idx, f.key, e.target.value)}
                        placeholder={f.placeholder}
                        className={`${fieldCls} resize-y`}
                      />
                    ) : f.type === "range" ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min={0}
                          max={100}
                          disabled={locked}
                          value={Number(item[f.key] ?? 50)}
                          onChange={(e) => updateArray(arrayKey, idx, f.key, Number(e.target.value))}
                          className="flex-1 accent-indigo-500"
                        />
                        <span className="text-[11px] font-mono w-9 text-right">{item[f.key] ?? 50}%</span>
                      </div>
                    ) : f.type === "tags" ? (
                      <input
                        type="text"
                        disabled={locked}
                        value={Array.isArray(item[f.key]) ? item[f.key].join(", ") : ""}
                        onChange={(e) =>
                          updateArray(
                            arrayKey,
                            idx,
                            f.key,
                            e.target.value
                              .split(",")
                              .map((t) => t.trim())
                              .filter(Boolean)
                          )
                        }
                        placeholder="React, Django, Tailwind"
                        className={fieldCls}
                      />
                    ) : (
                      <input
                        type="text"
                        disabled={locked}
                        value={item[f.key] ?? ""}
                        onChange={(e) => updateArray(arrayKey, idx, f.key, e.target.value)}
                        placeholder={f.placeholder}
                        className={fieldCls}
                      />
                    )}
                  </div>
                ))}

                {arrayKey === "items" && st === "experience" && isAmbiguousExperienceItem(item) && (
                  <div className="pt-2 mt-1 border-t border-amber-500/25 space-y-1.5">
                    <p className="text-[10px] text-amber-400 leading-snug">
                      No employer/company specified. Confirm classification so your history stays accurate:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {onVerifyExperienceItem && (
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() => onVerifyExperienceItem(section.id, idx)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-semibold cursor-pointer disabled:opacity-40"
                        >
                          <Check className="w-3 h-3" /> Keep as Work Experience
                        </button>
                      )}
                      {onMoveExperienceItemToProjects && (
                        <button
                          type="button"
                          disabled={locked}
                          onClick={() => onMoveExperienceItemToProjects(section.id, idx)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 text-[10px] font-semibold cursor-pointer disabled:opacity-40"
                        >
                          <ArrowRightLeft className="w-3 h-3" /> Move to Projects
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {arrayKey === "projects" && (
                  <div className="pt-1 flex items-center justify-between gap-2">
                    <label className="relative inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-400 hover:underline cursor-pointer">
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>{item.projectImage ? "Replace Cover Image" : "Upload Cover Image"}</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={locked}
                        className="sr-only"
                        onChange={(e) =>
                          handleImageFile(e, (url) => {
                            const updated = (data.projects || []).map((p, pIdx) =>
                              pIdx === idx ? { ...p, projectImage: url, hideProjectImage: false } : p
                            );
                            onUpdateContent(section.id, "projects", updated);
                          })
                        }
                      />
                    </label>
                    {item.projectImage && (
                      <button
                        type="button"
                        disabled={locked}
                        onClick={() => {
                          const updated = (data.projects || []).map((p, pIdx) =>
                            pIdx === idx ? { ...p, projectImage: null, hideProjectImage: true } : p
                          );
                          onUpdateContent(section.id, "projects", updated);
                        }}
                        className="text-[11px] text-rose-400 hover:underline cursor-pointer"
                      >
                        Remove Image
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {locked && (
        <div className="p-3 rounded-xl border border-amber-500/35 bg-amber-500/10 flex items-center justify-between gap-2 text-xs">
          <span className="flex items-center gap-1.5 text-amber-400 font-semibold">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            Section Locked
          </span>
          <button
            type="button"
            onClick={() => onToggleLocked && onToggleLocked(section.id)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 font-bold text-[11px] cursor-pointer"
          >
            <Unlock className="w-3 h-3" /> Unlock
          </button>
        </div>
      )}

      {/* Navigation / Display Name */}
      <div>
        <label className={labelCls}>Navigator Label</label>
        <input
          type="text"
          disabled={locked}
          value={labelDraft !== null ? labelDraft : meta.customLabel || getSectionDisplayName(section)}
          onChange={(e) => setLabelDraft(e.target.value)}
          onBlur={() => {
            if (labelDraft !== null && onRenameSection) {
              onRenameSection(section.id, labelDraft);
            }
            setLabelDraft(null);
          }}
          placeholder="Section title in navigator"
          className={fieldCls}
        />
      </div>

      {/* HERO */}
      {st === "hero" && (
        <div className="space-y-3">
          <div>
            <label className={labelCls}>Full Name / Display Heading</label>
            <input
              type="text"
              disabled={locked}
              value={data.heading ?? ""}
              onChange={(e) => updateField("heading", e.target.value)}
              placeholder="Your Name"
              className={fieldCls}
            />
          </div>
          <div>
            <label className={labelCls}>Role / Subheading</label>
            <input
              type="text"
              disabled={locked}
              value={data.subheading ?? ""}
              onChange={(e) => updateField("subheading", e.target.value)}
              placeholder="Software Engineer & Designer"
              className={fieldCls}
            />
          </div>
          <div>
            <label className={labelCls}>Hero Introduction</label>
            <textarea
              rows={3}
              disabled={locked}
              value={data.description ?? ""}
              onChange={(e) => updateField("description", e.target.value)}
              placeholder="Short impactful introduction..."
              className={`${fieldCls} resize-y`}
            />
          </div>
          <div>
            <label className={labelCls}>Primary CTA Button Text</label>
            <input
              type="text"
              disabled={locked}
              value={data.primaryCtaLabel ?? "View My Work"}
              onChange={(e) => updateField("primaryCtaLabel", e.target.value)}
              placeholder="View My Work"
              className={fieldCls}
            />
          </div>
          <div className="grid grid-cols-1 gap-2">
            <div>
              <label className={labelCls}>
                <LinkIcon className="w-3 h-3 inline mr-1" /> Live Website URL
              </label>
              <input
                type="text"
                disabled={locked}
                value={data.liveUrl ?? ""}
                onChange={(e) => updateField("liveUrl", e.target.value)}
                placeholder="https://yoursite.com"
                className={fieldCls}
              />
            </div>
            <div>
              <label className={labelCls}>GitHub URL</label>
              <input
                type="text"
                disabled={locked}
                value={data.github ?? ""}
                onChange={(e) => updateField("github", e.target.value)}
                placeholder="https://github.com/username"
                className={fieldCls}
              />
            </div>
            <div>
              <label className={labelCls}>LinkedIn URL</label>
              <input
                type="text"
                disabled={locked}
                value={data.linkedin ?? ""}
                onChange={(e) => updateField("linkedin", e.target.value)}
                placeholder="https://linkedin.com/in/username"
                className={fieldCls}
              />
            </div>
          </div>

          {/* Hero Side Image Controls */}
          <div className={cardCls}>
            <div className="flex items-center justify-between">
              <span className={labelCls}>Hero Visual Image</span>
              <button
                type="button"
                disabled={locked}
                onClick={() => updateField("hideSideImage", !data.hideSideImage)}
                className="text-[11px] font-semibold text-indigo-400 hover:underline cursor-pointer"
              >
                {data.hideSideImage ? "Show Visual" : "Hide Visual"}
              </button>
            </div>
            <div className="flex items-center gap-2">
              <label className="flex-1 py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold text-center cursor-pointer inline-flex items-center justify-center gap-1.5">
                <Upload className="w-3.5 h-3.5" />
                <span>Replace Image</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={locked}
                  className="sr-only"
                  onChange={(e) =>
                    handleImageFile(e, (url) =>
                      onUpdateContent(section.id, { customSideImage: url, hideSideImage: false })
                    )
                  }
                />
              </label>
              {data.customSideImage && (
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => onUpdateContent(section.id, { customSideImage: "" })}
                  className="p-2 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                  title="Reset image"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ABOUT */}
      {st === "about" && (
        <div className="space-y-3">
          <div>
            <label className={labelCls}>Section Title</label>
            <input
              type="text"
              disabled={locked}
              value={data.title ?? "About Me"}
              onChange={(e) => updateField("title", e.target.value)}
              className={fieldCls}
            />
          </div>
          <div>
            <label className={labelCls}>Biography / Summary</label>
            <textarea
              rows={5}
              disabled={locked}
              value={data.bio ?? ""}
              onChange={(e) => updateField("bio", e.target.value)}
              placeholder="Write your professional story..."
              className={`${fieldCls} resize-y`}
            />
          </div>
          <div className={cardCls}>
            <span className={labelCls}>Profile Photo</span>
            <div className="flex items-center gap-2">
              <label className="flex-1 py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold text-center cursor-pointer inline-flex items-center justify-center gap-1.5">
                <Upload className="w-3.5 h-3.5" />
                <span>{data.customSideImage ? "Replace Photo" : "Upload Photo"}</span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={locked}
                  className="sr-only"
                  onChange={(e) =>
                    handleImageFile(e, (url) =>
                      onUpdateContent(section.id, { customSideImage: url, hideSideImage: false })
                    )
                  }
                />
              </label>
              {data.customSideImage && (
                <button
                  type="button"
                  disabled={locked}
                  onClick={() => onUpdateContent(section.id, { customSideImage: "", hideSideImage: true })}
                  className="p-2 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                  title="Remove photo"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* COMMON SECTION TITLE FOR REMAINING SECTIONS */}
      {st !== "hero" && st !== "about" && (
        <div>
          <label className={labelCls}>Section Heading</label>
          <input
            type="text"
            disabled={locked}
            value={data.title ?? ""}
            onChange={(e) => updateField("title", e.target.value)}
            placeholder="Section Heading"
            className={fieldCls}
          />
        </div>
      )}

      {st === "skills" &&
        renderArrayList(
          "items",
          "Skills",
          [
            { key: "name", label: "Skill Name", placeholder: "e.g. React" },
            { key: "level", label: "Proficiency", type: "range" },
          ],
          { name: "New Skill", level: 75 }
        )}

      {st === "projects_grid" && (
        <>
          {renderArrayList(
            "projects",
            "Projects",
            [
              { key: "title", label: "Title", placeholder: "Project Name" },
              { key: "category", label: "Category", placeholder: "Full Stack" },
              { key: "desc", label: "Description", type: "textarea", placeholder: "Impact & implementation..." },
              { key: "tags", label: "Tech Stack (comma separated)", type: "tags" },
              { key: "projectUrl", label: "Live Demo URL", placeholder: "https://..." },
              { key: "githubUrl", label: "GitHub URL", placeholder: "https://github.com/..." },
            ],
            { title: "New Project", category: "Web App", desc: "Project summary.", tags: ["React"], projectUrl: "", githubUrl: "" }
          )}
          <div>
            <label className={labelCls}>GitHub Calendar Username (optional)</label>
            <input
              type="text"
              disabled={locked}
              value={data.githubUsername ?? ""}
              onChange={(e) => updateField("githubUsername", e.target.value)}
              placeholder="e.g. torvalds"
              className={fieldCls}
            />
          </div>
        </>
      )}

      {st === "experience" &&
        renderArrayList(
          "items",
          "Experience",
          [
            { key: "title", label: "Role / Title", placeholder: "Senior Software Engineer" },
            { key: "company", label: "Company", placeholder: "Company Name" },
            { key: "dates", label: "Dates", placeholder: "2023 - Present" },
            { key: "description", label: "Description", type: "textarea", placeholder: "Key impact..." },
          ],
          { title: "Software Engineer", company: "Company", dates: "2024 - Present", description: "Delivered core features." }
        )}

      {st === "education" &&
        renderArrayList(
          "schools",
          "Education",
          [
            { key: "institution", label: "Institution", placeholder: "University" },
            { key: "degree", label: "Degree / Major", placeholder: "B.S. Computer Science" },
            { key: "years", label: "Years", placeholder: "2021 - 2025" },
            { key: "score", label: "GPA / Score", placeholder: "GPA: 3.9/4.0" },
            { key: "description", label: "Coursework / Honors", type: "textarea", placeholder: "Relevant coursework..." },
          ],
          { institution: "University", degree: "Degree", years: "2021 - 2025", score: "GPA: 3.8", description: "" }
        )}

      {st === "services" &&
        renderArrayList(
          "items",
          "Services",
          [
            { key: "title", label: "Service Name", placeholder: "UI/UX Architecture" },
            { key: "description", label: "Details", type: "textarea", placeholder: "What you deliver..." },
          ],
          { title: "New Service", description: "Detailed offering description." }
        )}

      {st === "testimonials" &&
        renderArrayList(
          "items",
          "Testimonials",
          [
            { key: "quote", label: "Quote", type: "textarea", placeholder: "Client recommendation..." },
            { key: "name", label: "Person Name", placeholder: "Client Name" },
            { key: "role", label: "Role & Company", placeholder: "CTO at Company" },
          ],
          { quote: "Great engineering execution.", name: "Client Name", role: "Role & Company" }
        )}

      {(st === "certifications" || st === "achievements") &&
        renderArrayList(
          "items",
          st === "achievements" ? "Achievements" : "Certifications",
          [
            { key: st === "achievements" ? "title" : "name", label: "Title", placeholder: "Credential Name" },
            { key: "issuer", label: "Organization", placeholder: "Issuer" },
            { key: "date", label: "Date / Year", placeholder: "2025" },
          ],
          st === "achievements"
            ? { title: "New Achievement", issuer: "Organization", date: "2025" }
            : { name: "New Certification", issuer: "Issuer", date: "2025" }
        )}

      {st === "stats" &&
        renderArrayList(
          "items",
          "Metrics",
          [
            { key: "metric", label: "Metric Value", placeholder: "50+" },
            { key: "label", label: "Metric Label", placeholder: "Shipped Projects" },
          ],
          { metric: "99%", label: "Reliability" }
        )}

      {(st === "blog" || st === "articles") &&
        renderArrayList(
          "articles",
          "Articles",
          [
            { key: "title", label: "Article Title", placeholder: "Title" },
            { key: "publisher", label: "Publisher", placeholder: "Medium / Dev.to" },
            { key: "date", label: "Date", placeholder: "2025" },
            { key: "link", label: "URL", placeholder: "https://..." },
          ],
          { title: "Article Title", publisher: "Blog", date: "2025", link: "" }
        )}

      {st === "contact" && (
        <div className="space-y-3">
          <div>
            <label className={labelCls}>Intro Text</label>
            <textarea
              rows={2}
              disabled={locked}
              value={data.text ?? ""}
              onChange={(e) => updateField("text", e.target.value)}
              className={`${fieldCls} resize-y`}
            />
          </div>
          <div>
            <label className={labelCls}>Contact Email</label>
            <input
              type="email"
              disabled={locked}
              value={data.email ?? ""}
              onChange={(e) => updateField("email", e.target.value)}
              placeholder="you@domain.com"
              className={fieldCls}
            />
          </div>
          <div>
            <label className={labelCls}>Phone (optional)</label>
            <input
              type="text"
              disabled={locked}
              value={data.phone ?? ""}
              onChange={(e) => updateField("phone", e.target.value)}
              placeholder="+1 ..."
              className={fieldCls}
            />
          </div>
          <div>
            <label className={labelCls}>LinkedIn URL</label>
            <input
              type="text"
              disabled={locked}
              value={data.linkedin ?? ""}
              onChange={(e) => updateField("linkedin", e.target.value)}
              placeholder="https://linkedin.com/in/..."
              className={fieldCls}
            />
          </div>
          <div>
            <label className={labelCls}>GitHub URL</label>
            <input
              type="text"
              disabled={locked}
              value={data.github ?? ""}
              onChange={(e) => updateField("github", e.target.value)}
              placeholder="https://github.com/..."
              className={fieldCls}
            />
          </div>
        </div>
      )}
    </div>
  );
}

