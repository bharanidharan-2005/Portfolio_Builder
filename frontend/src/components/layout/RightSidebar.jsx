import { useState, useRef, useEffect, memo } from "react";
import { 
    Settings, Paperclip, Zap, Sparkles, User, Rocket, Globe, 
    CheckCircle2, Loader2, TrendingUp, Wand2, 
    LayoutTemplate, PenTool, Activity, Link2, ShieldCheck, 
    GraduationCap, Mail, Crosshair, BarChart, 
    Share2, Send, Copy, Edit3, Download,
    ChevronDown, Check, X, Clock, AlertTriangle,
    Briefcase, Wrench, MessageSquare, Award, BarChart3, BookOpen,
    Sliders, Palette, Columns, MonitorSmartphone, ArrowLeft
} from "lucide-react";
import { PORTFOLIO_THEMES, PORTFOLIO_FONTS } from "../../canvas/themes.js";
import { API } from "../../api";
import { useWorkspace } from "../../context/WorkspaceContext";
import { downloadPortfolioHtml } from "../../utils/exportWebsiteHtml";
import { refineSectionWithAI, generateAITemplate, runAIAssistantAction } from "../../utils/aiUtils";
import { trackClientActivity } from "../../utils/activityTracker";
import { notify } from "../../toast";
import { getSectionDisplayName } from "../../utils/editorConfig";
import SectionContentInspector from "../workspace/inspector/SectionContentInspector";
import SectionDesignInspector from "../workspace/inspector/SectionDesignInspector";
import { SectionLayoutInspector, SectionResponsiveInspector } from "../workspace/inspector/SectionLayoutAndResponsiveInspector";
import SectionAIInspector from "../workspace/inspector/SectionAIInspector";

const UNSPLASH_GALLERY = [
    { id: 'particles_3d', url: 'PARTICLES_3D', label: 'Interactive Particles' },
    { id: 'abs_particles', url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1920&q=80', label: '3D Particles' },
    { id: 'abs_platform', url: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=1920&q=80', label: 'Cyber Platform' },
    { id: 'abs_blocks', url: 'https://images.unsplash.com/photo-1605810230434-7631ac76ec81?auto=format&fit=crop&w=1920&q=80', label: 'Dark Blocks' },
    { id: 'abs_geo', url: 'https://images.unsplash.com/photo-1557672172-298e090bd0f1?auto=format&fit=crop&w=1920&q=80', label: 'Vibrant Geo' },
    { id: 'tech1', url: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?q=80&w=2070', label: 'Tech Nodes' },
    { id: 'tech2', url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=2070', label: 'Circuit Board' },
    { id: 'space1', url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072', label: 'Global Network' },
    { id: 'code1', url: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?q=80&w=2070', label: 'Matrix Code' },
    { id: 'abs1', url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2064', label: 'Liquid Dark' },
    { id: 'abs2', url: 'https://images.unsplash.com/photo-1614850523459-c2f4c699c52e?q=80&w=2070', label: '3D Geometry' },
    { id: 'abs3', url: 'https://images.unsplash.com/photo-1634152962476-4b8a00e1915c?q=80&w=2070', label: 'Dark Glass' },
    { id: 'neon1', url: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?q=80&w=2070', label: 'Cyberpunk Server' },
    { id: 'abs4', url: 'https://images.unsplash.com/photo-1604871000636-074fa5117945?q=80&w=2070', label: 'Dark Waves' },
    { id: 'min1', url: 'https://images.unsplash.com/photo-1478760329108-5c3ed9d495a0?q=80&w=2074', label: 'Minimal Dark' },
    { id: 'abs5', url: 'https://images.unsplash.com/photo-1507413245164-6160d8298b31?q=80&w=2070', label: 'Blue Science' },
    { id: 'nat1', url: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?q=80&w=2070', label: 'Starry Mountains' }
];

const CustomDropdown = ({ value, onChange, options, isLight }) => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    let selectedLabel = "Select...";
    for (const opt of options) {
        if (opt.options) {
            const sub = opt.options.find(o => String(o.value) === String(value));
            if (sub) { selectedLabel = sub.label; break; }
        } else if (String(opt.value) === String(value)) {
            selectedLabel = opt.label;
            break;
        }
    }

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={`w-full text-xs font-semibold p-3.5 rounded-xl border outline-none cursor-pointer transition-all duration-300 flex justify-between items-center ${
                    isOpen ? 'ring-2 ring-blue-500/50' : ''
                } ${isLight ? 'bg-slate-50 border-slate-200 text-slate-800' : 'bg-slate-900/40 backdrop-blur-md border-slate-800 text-slate-200 hover:bg-slate-800/50'}`}
            >
                <span className="truncate">{selectedLabel}</span>
                <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            <div className={`absolute z-50 w-full mt-2 rounded-xl border shadow-2xl overflow-hidden transition-all duration-300 origin-top ${
                isOpen ? 'opacity-100 scale-y-100' : 'opacity-0 scale-y-0 pointer-events-none'
            } ${isLight ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700/50 backdrop-blur-xl'}`}>
                <div className="max-h-64 overflow-y-auto custom-scrollbar p-1.5">
                    {options.map((opt, i) => {
                        if (opt.options) {
                            return (
                                <div key={i} className={`mb-3 last:mb-0 rounded-lg overflow-hidden border ${isLight ? 'border-slate-200' : 'border-slate-700/50'}`}>
                                    <div className={`px-3 py-2.5 text-[11px] font-black tracking-widest uppercase flex items-center gap-2 ${isLight ? 'text-slate-700 bg-slate-100 border-b border-slate-200' : 'text-slate-200 bg-slate-800/80 border-b border-slate-700/50'}`}>
                                        <div className={`w-1.5 h-1.5 rounded-full ${isLight ? 'bg-slate-400' : 'bg-slate-500'}`}></div>
                                        {opt.label}
                                    </div>
                                    <div className={`p-1 space-y-0.5 ${isLight ? 'bg-white' : 'bg-slate-900/30'}`}>
                                        {opt.options.map(subOpt => (
                                            <button
                                                key={subOpt.value}
                                                type="button"
                                                onClick={() => { onChange(subOpt.value); setIsOpen(false); }}
                                                className={`w-full text-left pl-6 pr-3 py-2 text-xs font-medium rounded-md transition-colors flex items-center justify-between ${
                                                    String(value) === String(subOpt.value)
                                                    ? (isLight ? 'bg-blue-50 text-blue-700 font-bold' : 'bg-blue-500/20 text-blue-400 font-bold')
                                                    : (isLight ? 'text-slate-600 hover:bg-slate-50 hover:text-slate-900' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200')
                                                }`}
                                            >
                                                <span className="truncate">{subOpt.label}</span>
                                                {String(value) === String(subOpt.value) && <Check className="w-4 h-4" />}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            );
                        }
                        return (
                            <button
                                key={opt.value}
                                type="button"
                                onClick={() => { onChange(opt.value); setIsOpen(false); }}
                                className={`w-full text-left px-3 py-2.5 text-xs font-medium rounded-lg transition-colors flex items-center justify-between mb-0.5 last:mb-0 ${
                                    String(value) === String(opt.value)
                                    ? (isLight ? 'bg-blue-50 text-blue-600' : 'bg-blue-500/20 text-blue-400')
                                    : (isLight ? 'text-slate-700 hover:bg-slate-100' : 'text-slate-300 hover:bg-white/5')
                                }`}
                            >
                                <span className="truncate">{opt.label}</span>
                                {String(value) === String(opt.value) && <Check className="w-4 h-4" />}
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

const formatCurrentChatTime = () => {
    const d = new Date();
    let hours = d.getHours();
    const minutes = d.getMinutes();
    const ampm = hours >= 12 ? 'pm' : 'am';
    hours = hours % 12;
    hours = hours ? hours : 12;
    const strMinutes = minutes < 10 ? '0' + minutes : minutes;
    const strHours = hours < 10 ? '0' + hours : hours;
    return `${strHours}:${strMinutes} ${ampm}`;
};

function RightSidebar({ 
    activeSectionId,
    themeMode, 
    activeTool, 
    onSelectTool,
    terminalLogs, 
    setTerminalLogs, 
    activeTheme, 
    onThemeChange,
    activeFont,
    onUpdateFont,
    sections = [],
    onUpdateSectionContent,
    onUpdateGlobalBg,
    onAddSection,
    onDeploy,
    onExportZip,
    userData,
    onTemplateChange,
    onClose,
    inspectorTab = "content",
    onChangeInspectorTab,
    canvasViewport = "desktop",
    onSetCanvasViewport,
}) {
    const { 
        pages,
        activePage,
        userData: contextUserData,
        setActiveHighlightSection, 
        aiSuggestionPreview, setAiSuggestionPreview,
        globalBg,
        customFontSize, setCustomFontSize,
        customAccentColor, setCustomAccentColor,
        buttonStyle, setButtonStyle,
        sectionSpacing, setSectionSpacing,
        handleUpdateSectionEditorMeta,
        handleToggleSectionHidden,
        handleToggleSectionLocked,
        handleRenameSection,
    } = useWorkspace();
    const isLight = themeMode === 'light';
    const isSystem = themeMode === 'system';
    const [genTab, setGenTab] = useState("generate");
    const [paletteTab, setPaletteTab] = useState("themes");
    const [chatInput, setChatInput] = useState("");
    const [isProcessing, setIsProcessing] = useState(false);

    // AI Chat & Tool Mode
    const [studioViewMode, setStudioViewMode] = useState("tool");
    const [localInspectorTab, setLocalInspectorTab] = useState("content");
    const activeInspectorTab = onChangeInspectorTab ? inspectorTab : localInspectorTab;
    const setInspectorTab = (tab) => {
        if (onChangeInspectorTab) {
            onChangeInspectorTab(tab);
        } else {
            setLocalInspectorTab(tab);
        }
        if (onSelectTool && activeTool && activeTool !== "structure") {
            onSelectTool("structure");
        }
    };
    const [showRawTerminal, setShowRawTerminal] = useState(false);
    const chatContainerRef = useRef(null);

    const [chatMessages, setChatMessages] = useState([
        {
            id: "msg-welcome",
            type: "welcome",
            text: "Hello! I am your AuraBuild AI Assistant. Tell me what sections, skills, styling, or portfolio projects you want to add or configure, and I will update your canvas in real time."
        }
    ]);

    // Feature States
    const [selectedAiSection, setSelectedAiSection] = useState("all");
    const [refinePrompt, setRefinePrompt] = useState("");
    const [vibeInput, setVibeInput] = useState("");
    
    // NEW: Default to global background
    const [selectedTargetSection, setSelectedTargetSection] = useState("global_bg"); 
    const [imagePrompt, setImagePrompt] = useState("");
    const [jdInput, setJdInput] = useState("");
    const [matchScore, setMatchScore] = useState(null);
    const [missingKeywords, setMissingKeywords] = useState([]);
    const [pitchTab, setPitchTab] = useState("seo");
    const [pitchTarget, setPitchTarget] = useState("");
    const [generatedPitchText, setGeneratedPitchText] = useState("");
    const [seoData, setSeoData] = useState(null);
    const [reviewResult, setReviewResult] = useState(null);
    
    // Image Studio States
    const [imageTab, setImageTab] = useState("ai");
    const [generatedImageUrl, setGeneratedImageUrl] = useState(null);
    const [uploadedImagePreview, setUploadedImagePreview] = useState(null);

    const logContainerRef = useRef(null);
    const largeLogContainerRef = useRef(null);
    const chatFileInputRef = useRef(null);

    const handleChatFileUpload = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        e.target.value = "";
        if (file.size > 5 * 1024 * 1024) {
            notify("File too large (max 5MB)", "error");
            return;
        }
        const ext = (file.name.split('.').pop() || '').toLowerCase();
        if (ext === 'txt' || ext === 'md' || ext === 'json') {
            const reader = new FileReader();
            reader.onload = () => {
                const snippet = String(reader.result || '').trim().slice(0, 1200);
                if (snippet) {
                    setChatInput(prev => (prev ? `${prev}\n${snippet}` : `Use this context from ${file.name}:\n${snippet}`));
                    notify(`Loaded text from ${file.name}`, "success");
                }
            };
            reader.onerror = () => notify(`Could not read ${file.name}`, "error");
            reader.readAsText(file);
            return;
        }
        if (ext === 'pdf' || ext === 'docx' || ext === 'doc') {
            notify("To import PDF/DOCX resumes, use the 'Upload Resume' button in the left sidebar.", "info");
            return;
        }
        notify("For images, use the Media studio tool on the left rail.", "info");
    };

    const effectiveStudioViewMode = activeTool === "activity_log" ? "chat" : studioViewMode;

    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [chatMessages, isProcessing, effectiveStudioViewMode]);

    useEffect(() => {
        if (logContainerRef.current) {
            logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
        }
        if (largeLogContainerRef.current) {
            largeLogContainerRef.current.scrollTop = largeLogContainerRef.current.scrollHeight;
        }
    }, [terminalLogs]);

    useEffect(() => {
        if (sections && sections.length > 0) {
            const isValid = selectedTargetSection === "global_bg" || String(selectedTargetSection).startsWith("hero_side_") || sections.some(sec => String(sec.id) === String(selectedTargetSection));
            if (!isValid) {
                setSelectedTargetSection("global_bg");
            }
        }
    }, [sections, selectedTargetSection]);

    const currentCompleteness = Math.min(
        100,
        Math.round(((new Set((sections || []).map((s) => s.section_type?.toLowerCase()))).size / 6) * 100)
    );

    const handleGenerateSection = (title, type) => {
        setIsProcessing(true);
        setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Generating ${type.toUpperCase()} block...` }]);
        
        try {
            if (onAddSection) onAddSection(type);
            setTerminalLogs(prev => [...prev, { type: "success", text: `[SUCCESS] Added ${title} to canvas.` }]);
        } catch {
            setTerminalLogs(prev => [...prev, { type: "error", text: `[ERROR] Could not generate ${title}.` }]);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleRefineSection = async () => {
        if (!refinePrompt.trim()) {
            setTerminalLogs(prev => [...prev, { type: "error", text: "[ERROR] Please enter refinement instructions." }]);
            return;
        }
        setIsProcessing(true);
        setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Refinement Agent processing prompt: "${refinePrompt}"...` }]);

        try {
            const targetSec = selectedAiSection === "all"
                ? (sections.find(s => s.section_type === 'about') || sections[0])
                : sections.find(s => String(s.id) === String(selectedAiSection));

            if (!targetSec) {
                setTerminalLogs(prev => [...prev, { type: "error", text: `[ERROR] Selected section not found.` }]);
                return;
            }

            const res = await refineSectionWithAI({
                sectionId: /^\d+$/.test(String(targetSec.id)) ? targetSec.id : undefined,
                sectionType: targetSec.section_type,
                currentContent: targetSec.content_data || {},
                prompt: refinePrompt.trim(),
            });

            const refined = res.refined_content || res.data || {};
            const previewKey = targetSec.section_type === 'hero'
                ? 'subheading'
                : targetSec.section_type === 'about'
                    ? 'bio'
                    : targetSec.section_type === 'projects_grid'
                        ? 'projects'
                        : Object.keys(refined)[0];

            if (previewKey && refined[previewKey] !== undefined) {
                setAiSuggestionPreview({
                    targetSectionId: targetSec.id,
                    actionTitle: `AI Refine: ${targetSec.section_type.replace('_', ' ')}`,
                    key: previewKey,
                    originalContent: targetSec.content_data?.[previewKey] ?? "",
                    suggestedContent: refined[previewKey],
                });
                setActiveHighlightSection(targetSec.id);
                setTerminalLogs(prev => [...prev, { type: "success", text: `[SUCCESS] AI suggestion ready to review on canvas.` }]);
            } else {
                setTerminalLogs(prev => [...prev, { type: "error", text: `[ERROR] AI returned no changes for this section.` }]);
            }
            setRefinePrompt("");
        } catch (error) {
            const msg = error?.error || "AI refinement service unavailable.";
            setTerminalLogs(prev => [...prev, { type: "error", text: `[ERROR] ${msg}` }]);
            notify(msg, "error");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleAnalyzeJD = async () => {
        if (!jdInput.trim()) return;
        setIsProcessing(true);
        setMatchScore(null);
        setMissingKeywords([]);
        setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Running AI Job Description analysis...` }]);

        try {
            const res = await runAIAssistantAction('match_jd', { job_description: jdInput }, sections);
            const data = res.data || {};
            const score = Number.isFinite(Number(data.match_score)) ? Math.max(0, Math.min(100, Number(data.match_score))) : 0;
            const missing = Array.isArray(data.missing_keywords) ? data.missing_keywords.slice(0, 8) : [];

            setMatchScore(score);
            setMissingKeywords(missing);
            setTerminalLogs(prev => [...prev, {
                type: "success",
                text: `[SUCCESS] JD Match: ${score}%. Found ${missing.length} missing keyword(s).`
            }]);
        } catch (error) {
            const msg = error?.error || "AI job-match analysis failed.";
            setTerminalLogs(prev => [...prev, { type: "error", text: `[ERROR] ${msg}` }]);
            notify(msg, "error");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleInjectKeywords = async () => {
        if (missingKeywords.length === 0) return;
        setIsProcessing(true);
        setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Preparing keyword injection preview...` }]);
        
        try {
            const skillsSec = sections.find(s => s.section_type === 'skills');
            const aboutSec = sections.find(s => s.section_type === 'about');

            if (skillsSec) {
                const currentSkills = Array.isArray(skillsSec.content_data?.items) ? skillsSec.content_data.items : [];
                const existingNames = new Set(currentSkills.map(sk => String(sk?.name || '').trim().toLowerCase()));
                const skillsToAdd = missingKeywords.filter(kw => !existingNames.has(String(kw).trim().toLowerCase()));
                if (skillsToAdd.length > 0) {
                    const mergedSkills = [...currentSkills, ...skillsToAdd.map(kw => ({ name: kw, level: 75 }))];
                    setAiSuggestionPreview({
                        targetSectionId: skillsSec.id,
                        actionTitle: "Inject Target Keywords",
                        key: "items",
                        injectedKeywords: skillsToAdd,
                        originalContent: currentSkills.map(s => s?.name).filter(Boolean).join(', ') || "Current Skills",
                        suggestedContent: mergedSkills
                    });
                    setActiveHighlightSection(skillsSec.id);
                    return;
                }
            }

            if (aboutSec) {
                const currentBio = aboutSec.content_data?.bio || "";
                const lowerBio = currentBio.toLowerCase();
                const keywordsNotInBio = missingKeywords.filter(kw => !lowerBio.includes(String(kw).toLowerCase()));
                if (keywordsNotInBio.length > 0) {
                    const injectSentence = ` Proficient in ${keywordsNotInBio.join(', ')} for optimized workflows.`;
                    setAiSuggestionPreview({
                        targetSectionId: aboutSec.id,
                        actionTitle: "Inject Target Keywords",
                        key: "bio",
                        injectedKeywords: keywordsNotInBio,
                        originalContent: currentBio,
                        suggestedContent: `${currentBio.trim()}${injectSentence}`.trim()
                    });
                    setActiveHighlightSection(aboutSec.id);
                    return;
                }
            }

            notify("Target keywords are already present in your Skills/About sections.", "info");
            setTerminalLogs(prev => [...prev, { type: "system", text: `[INFO] Add an About or Skills section (or remove duplicates) to inject keywords.` }]);
        } catch {
            setTerminalLogs(prev => [...prev, { type: "error", text: `[ERROR] Injection preview failed.` }]);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleImpactAction = async (title) => {
        setIsProcessing(true);
        setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Running AI pass: ${title}...` }]);

        const instructionMap = {
            "Apply STAR Method": "Rewrite project descriptions clearly into Situation/Task, Action, and factual outcome using ONLY verified facts from the content. Do not invent fake metrics.",
            "Quantify Metrics": "Highlight concrete measurable scope (architecture scale, stack, deliverables) cleanly without inventing unverified percentages or user numbers.",
            "Action Verb Optimizer": "Strengthen weak passive phrasing with crisp engineering leadership and execution verbs while preserving truthfulness.",
            "Grammar & Tone Corrector": "Fix grammar, typos, punctuation, and tone cleanly while keeping all factual details intact.",
        };

        try {
            const targetSec = sections.find(s => s.section_type === 'projects_grid' || s.section_type === 'about');
            if (!targetSec) {
                setTerminalLogs(prev => [...prev, { type: "error", text: `[ERROR] Add an About or Projects section to run ${title}.` }]);
                return;
            }
            const res = await refineSectionWithAI({
                sectionId: /^\d+$/.test(String(targetSec.id)) ? targetSec.id : undefined,
                sectionType: targetSec.section_type,
                currentContent: targetSec.content_data || {},
                prompt: instructionMap[title] || title,
            });
            const refined = res.refined_content || res.data || {};
            const key = targetSec.section_type === 'projects_grid' ? 'projects' : 'bio';
            if (refined[key]) {
                setAiSuggestionPreview({
                    targetSectionId: targetSec.id,
                    actionTitle: title,
                    key,
                    originalContent: key === 'projects' ? 'Projects Data' : (targetSec.content_data?.[key] || ''),
                    suggestedContent: refined[key],
                });
                setActiveHighlightSection(targetSec.id);
                setTerminalLogs(prev => [...prev, { type: "success", text: `[SUCCESS] ${title} suggestion ready to apply.` }]);
            } else {
                setTerminalLogs(prev => [...prev, { type: "error", text: `[ERROR] No updates returned for ${title}.` }]);
            }
        } catch (e) {
            const msg = e?.error || `Failed to execute ${title}.`;
            setTerminalLogs(prev => [...prev, { type: "error", text: `[ERROR] ${msg}` }]);
            notify(msg, "error");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleGenerateVibe = async () => {
        if (!vibeInput.trim()) return;
        setIsProcessing(true);
        setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Matching theme palette for vibe: "${vibeInput}"...` }]);

        try {
            const res = await generateAITemplate(vibeInput.trim());
            const pickedTheme = res?.template?.theme_accent;
            const selectedThemeKey = pickedTheme && PORTFOLIO_THEMES[pickedTheme] ? pickedTheme : "modern_glass";

            if (onThemeChange) onThemeChange(selectedThemeKey);
            setTerminalLogs(prev => [...prev, { type: "success", text: `[SUCCESS] Applied AI theme recommendation: ${selectedThemeKey}.` }]);
            setVibeInput("");
        } catch (e) {
            const msg = e?.error || "Theme generation failed.";
            setTerminalLogs(prev => [...prev, { type: "error", text: `[ERROR] ${msg}` }]);
            notify(msg, "error");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleGenerateSEO = async () => {
        setIsProcessing(true);
        setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Analyzing canvas to generate SEO tags and Analytics...` }]);
        try {
            const res = await API.post('ai-seo-analytics/', { sections: sections });
            if (res.data.success) {
                setSeoData(res.data.data);
                setTerminalLogs(prev => [...prev, { type: "success", text: `[SUCCESS] SEO and Analytics generated successfully.` }]);
            }
        } catch (e) {
            console.error(e);
            setTerminalLogs(prev => [...prev, { type: "error", text: `[ERROR] Failed to generate SEO data.` }]);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleGeneratePitch = async () => {
        if (!pitchTarget.trim()) return;
        setIsProcessing(true);
        setGeneratedPitchText("");
        setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Drafting outreach message for ${pitchTarget}...` }]);

        try {
            const res = await runAIAssistantAction('generate_pitch', {
                target: pitchTarget.trim(),
                channel: pitchTab,
            }, sections);
            const data = res.data || {};
            const formatted = data.subject
                ? `Subject: ${data.subject}\n\n${data.message || ""}`
                : (data.message || "");

            setGeneratedPitchText(formatted);
            setTerminalLogs(prev => [...prev, { type: "success", text: `[SUCCESS] Outreach message drafted using your portfolio profile.` }]);
        } catch (e) {
            const msg = e?.error || "Failed to generate pitch.";
            setTerminalLogs(prev => [...prev, { type: "error", text: `[ERROR] ${msg}` }]);
            notify(msg, "error");
        } finally {
            setIsProcessing(false);
        }
    };

    const executeReviewAction = async (toolName) => {
        setIsProcessing(true);
        setReviewResult(null);
        setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Running audit: ${toolName}...` }]);

        try {
            if (toolName === "Link Validator") {
                const urlChecks = [];
                const pushUrlCheck = (label, raw) => {
                    if (!raw || !String(raw).trim()) return;
                    const val = String(raw).trim();
                    try {
                        const normalized = /^https?:\/\//i.test(val) ? val : `https://${val}`;
                        const parsed = new URL(normalized);
                        const validHost = parsed.hostname.includes('.');
                        urlChecks.push({
                            label,
                            url: val,
                            ok: validHost,
                            detail: validHost ? "Valid URL format" : "Missing domain TLD"
                        });
                    } catch {
                        urlChecks.push({ label, url: val, ok: false, detail: "Malformed URL" });
                    }
                };

                (sections || []).forEach((sec) => {
                    const st = (sec.section_type || '').toLowerCase();
                    const d = sec.content_data || {};
                    if (st === 'hero') {
                        pushUrlCheck('Hero Resume Link', d.resumeUrl);
                        pushUrlCheck('Hero Design Link', d.designUrl);
                        (d.heroProjects || []).forEach((p, idx) => pushUrlCheck(`Hero Project ${idx + 1}`, p?.projectUrl));
                    } else if (st === 'projects_grid') {
                        (d.projects || []).forEach((p, idx) => {
                            pushUrlCheck(`Project ${idx + 1}: ${p?.title || 'Live'}`, p?.projectUrl);
                            pushUrlCheck(`Project ${idx + 1} Repo`, p?.githubUrl);
                        });
                    } else if (st === 'contact') {
                        pushUrlCheck('LinkedIn', d.linkedin);
                        pushUrlCheck('GitHub', d.github);
                        pushUrlCheck('Website', d.website);
                    } else if (st === 'blog' || st === 'articles') {
                        (d.articles || []).forEach((a, idx) => pushUrlCheck(`Article ${idx + 1}`, a?.link));
                    }
                });

                const invalid = urlChecks.filter(c => !c.ok);
                const summary = urlChecks.length === 0
                    ? "No external links configured yet on this page."
                    : invalid.length === 0
                        ? `All ${urlChecks.length} link(s) passed syntax validation.`
                        : `${invalid.length} of ${urlChecks.length} link(s) need attention.`;

                setReviewResult({
                    tool: toolName,
                    ok: invalid.length === 0,
                    summary,
                    details: urlChecks.map(c => `${c.ok ? '✓' : '✗'} ${c.label}: ${c.url} (${c.detail})`),
                });
                setTerminalLogs(prev => [...prev, { type: invalid.length === 0 ? "success" : "error", text: `[AUDIT] ${summary}` }]);
                return;
            }

            if (toolName === "Completeness Score") {
                const { data } = await API.get('portfolio-review/');
                const score = data?.completeness ?? currentCompleteness;
                const missing = Array.isArray(data?.missing_sections) ? data.missing_sections : [];
                const suggestions = Array.isArray(data?.suggestions) ? data.suggestions : [];
                const summary = data?.summary || `Portfolio completeness is ${score}%.`;
                setReviewResult({
                    tool: toolName,
                    ok: score >= 60,
                    summary,
                    details: [
                        ...(missing.length > 0 ? [`Missing recommended sections: ${missing.join(', ')}`] : []),
                        ...suggestions.slice(0, 5),
                    ],
                });
                setTerminalLogs(prev => [...prev, { type: "success", text: `[AUDIT] ${summary}` }]);
                return;
            }

            const res = await runAIAssistantAction('quality_check', { portfolio_theme: activeTheme }, sections);
            const payload = res?.data || {};
            const findings = Array.isArray(payload.recommendations)
                ? payload.recommendations
                : Array.isArray(payload.issues)
                    ? payload.issues
                    : payload.feedback
                        ? [payload.feedback]
                        : [];
            const summary = payload.summary || `ATS Layout Scan completed across ${sections?.length || 0} section(s).`;
            setReviewResult({
                tool: toolName,
                ok: true,
                summary,
                details: findings.slice(0, 5),
            });
            setTerminalLogs(prev => [...prev, { type: "success", text: `[AUDIT] ${summary}` }]);
        } catch (err) {
            const msg = err?.error || err?.response?.data?.error || `Audit '${toolName}' failed.`;
            setReviewResult({ tool: toolName, ok: false, summary: msg, details: [] });
            setTerminalLogs(prev => [...prev, { type: "error", text: `[ERROR] ${msg}` }]);
            notify(msg, "error");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleSendMessage = async (e) => {
        if (e) e.preventDefault();
        if (!chatInput.trim()) return;

        const userMsg = chatInput.trim();
        setChatInput(""); 
        const userTime = formatCurrentChatTime();

        // 1. Append user message immediately
        const userMsgObj = {
            id: 'user-' + Date.now(),
            type: 'user',
            sender: 'user',
            text: userMsg,
            timestamp: userTime
        };
        setChatMessages(prev => [...prev, userMsgObj]);
        setTerminalLogs(prev => [...prev, { type: "user", text: `> ${userMsg}` }]);
        
        // Auto-switch to chat view
        setStudioViewMode('chat');
        if (onSelectTool && activeTool !== 'activity_log') {
            onSelectTool('activity_log');
        }

        setIsProcessing(true);
        const startTime = performance.now();

        const promptLower = userMsg.toLowerCase();

        // Support removing / hiding hero image on request
        if ((promptLower.includes('remove') || promptLower.includes('delete') || promptLower.includes('hide')) && promptLower.includes('image')) {
            const heroSec = sections.find(s => (s.section_type || '').toLowerCase() === 'hero');
            if (heroSec && onUpdateSectionContent) {
                onUpdateSectionContent(heroSec.id, { customSideImage: "", hideSideImage: true });
            }
        }

        try {
            // Strip out heavy base64 strings to prevent 413 Payload Too Large
            const strippedSections = sections.map(sec => {
                const cleanData = { ...(sec.content_data || sec.data || {}) };
                if (cleanData.image) delete cleanData.image;
                if (cleanData.avatar) delete cleanData.avatar;
                if (cleanData.projects) {
                    cleanData.projects = cleanData.projects.map(p => {
                        const rest = { ...p };
                        delete rest.image;
                        return rest;
                    });
                }
                return { ...sec, data: cleanData };
            });

            const response = await API.post("ai-copilot/", {
                prompt: userMsg,
                canvas_state: strippedSections
            });
            
            const data = response.data;
            let responseText = "";
            let isActionExecution = false;
            let executedActivity = null;
            let targetSectionName = null;
            const activitiesList = [];

            const parseDuration = Math.max(0.7, ((performance.now() - startTime) / 1000)).toFixed(1) + 's';

            if (data && data.success && data.action) {
                const action = data.action;
                responseText = action.message || "Executed your request successfully.";

                if (action.action === "update_theme" && onThemeChange) {
                    isActionExecution = true;
                    onThemeChange(action.theme);
                    executedActivity = `Applied ${action.theme} layout theme`;
                    activitiesList.push(`Applied ${action.theme} layout theme`);
                    activitiesList.push("Refreshed color palette and contrast tokens");
                    activitiesList.push(`Synchronized canvas in real-time (${parseDuration})`);
                    setTerminalLogs(prev => [...prev, { type: "success", text: `[ACTIVITY] Theme applied: ${action.theme}` }]);
                } else if (action.action === "update_section" && onUpdateSectionContent) {
                    isActionExecution = true;
                    targetSectionName = action.section_type || "Canvas Section";
                    const secDisplayName = (action.section_type || "section").replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
                    executedActivity = `Updated ${secDisplayName} content`;
                    activitiesList.push(`Updated ${secDisplayName} section content`);

                    const targetSec = sections.find(s => (s.section_type || '').toLowerCase() === (action.section_type || '').toLowerCase());
                    if (targetSec && action.updates) {
                        const updatesToApply = action.updates.data || action.updates;
                        const isProjectsSec = (targetSec.section_type || '').toLowerCase() === 'projects_grid';

                        if (isProjectsSec) {
                            const isHideImageReq = updatesToApply.hideSideImage || updatesToApply.hideProjectImage || updatesToApply.projectImage === null || updatesToApply.projectImage === "";
                            const projects = targetSec.content_data?.projects || [];
                            
                            if (isHideImageReq && projects.length > 0) {
                                let matchedIndex = projects.findIndex(p => {
                                    if (!p.title) return false;
                                    const t = p.title.toLowerCase();
                                    const words = t.split(/\s+/).filter(w => w.length > 3);
                                    return words.some(w => promptLower.includes(w));
                                });
                                
                                if (matchedIndex === -1 && projects.length === 1) {
                                    matchedIndex = 0;
                                }

                                const updatedProjects = projects.map((p, idx) => {
                                    if (matchedIndex === -1 || idx === matchedIndex) {
                                        return { ...p, projectImage: null, hideProjectImage: true };
                                    }
                                    return p;
                                });

                                onUpdateSectionContent(targetSec.id, {
                                    ...updatesToApply,
                                    projects: updatedProjects
                                });
                                activitiesList.push("Removed image from project item");
                            } else {
                                Object.entries(updatesToApply).forEach(([k, v]) => {
                                    onUpdateSectionContent(targetSec.id, k, v);
                                });
                            }
                        } else {
                            Object.entries(updatesToApply).forEach(([k, v]) => {
                                onUpdateSectionContent(targetSec.id, k, v);
                            });
                        }
                        activitiesList.push("Synchronized layout and typography fields");
                        activitiesList.push(`Rendered canvas updates in ${parseDuration}`);
                        setTerminalLogs(prev => [...prev, { type: "success", text: `[ACTIVITY] Updated ${action.section_type} section.` }]);
                    } else if (!targetSec) {
                        activitiesList.push(`Canvas sync complete (${parseDuration})`);
                        setTerminalLogs(prev => [...prev, { type: "error", text: `[ERROR] Section of type '${action.section_type}' not found on canvas.` }]);
                    }
                } else if (action.action === "add_section" && onAddSection) {
                    isActionExecution = true;
                    targetSectionName = action.section_type || "Section";
                    const secDisplayName = (action.section_type || "section").replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
                    executedActivity = `Added section: ${secDisplayName}`;
                    activitiesList.push(`Added new ${secDisplayName} section to canvas`);
                    activitiesList.push("Structured layout components and order");
                    activitiesList.push(`Synchronized canvas in real-time (${parseDuration})`);
                    onAddSection(action.section_type);
                    setTerminalLogs(prev => [...prev, { type: "success", text: `[ACTIVITY] Added new ${action.section_type} section.` }]);
                } else {
                    // Conversational reply: action.action === "reply"
                    isActionExecution = false;
                    activitiesList.push("Analyzed request against canvas structure");
                    activitiesList.push(`Inspected ${sections?.length || 0} active portfolio sections`);
                    activitiesList.push(`Parsed intent in ${parseDuration}`);
                    setTerminalLogs(prev => [...prev, { type: "system", text: `[AI CHAT] ${action.message || "Replied."}` }]);
                }
            } else {
                responseText = data?.message || "I've reviewed your request and kept the canvas synchronized.";
                activitiesList.push("Processed natural language prompt");
                activitiesList.push(`Verified ${sections?.length || 0} canvas sections`);
                activitiesList.push(`Synchronized in ${parseDuration}`);
                setTerminalLogs(prev => [...prev, { type: "system", text: `AuraBuild AI: Response processed.` }]);
            }

            const canvasSectionsList = (sections || []).map(s => {
                const rawName = s.section_type || s.name || s.id || 'Section';
                return rawName.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
            });

            const aiResponseObj = {
                id: 'ai-' + Date.now(),
                type: 'assistant',
                sender: 'ai',
                model: 'Studio Copilot',
                timestamp: formatCurrentChatTime(),
                text: responseText,
                isAction: isActionExecution,
                activity: executedActivity,
                activities: activitiesList,
                duration: parseDuration,
                canvasSections: canvasSectionsList,
                affectedSection: targetSectionName,
                synced: true
            };

            setChatMessages(prev => [...prev, aiResponseObj]);

        } catch (error) {
            console.error("AI copilot error:", error);
            const errDuration = Math.max(0.2, ((performance.now() - startTime) / 1000)).toFixed(1) + 's';
            const errorMsg =
                error?.response?.data?.error ||
                error?.error ||
                error?.message ||
                "AI Copilot service is unavailable right now. Please try again in a moment.";

            setTerminalLogs(prev => [...prev, {
                type: "error",
                text: `[ERROR] AI Copilot failed (${errDuration}): ${errorMsg}`
            }]);
            notify(errorMsg, "error");

            setChatMessages(prev => [...prev, {
                id: 'ai-' + Date.now(),
                type: 'assistant',
                sender: 'ai',
                model: 'Request Failed',
                isError: true,
                timestamp: formatCurrentChatTime(),
                text: errorMsg,
                isAction: false,
                activities: ["No canvas modifications were applied"],
                duration: errDuration,
                synced: false
            }]);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleFileUpload = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onloadend = () => {
            setUploadedImagePreview(reader.result);
            setTerminalLogs(prev => [...prev, { type: "success", text: "[SUCCESS] Local image loaded." }]);
        };
        reader.readAsDataURL(file);
    };

    const handleApplyImage = (url) => {
        if (selectedTargetSection === "global_bg") {
            if (onUpdateGlobalBg) {
                onUpdateGlobalBg(url);
                setTerminalLogs(prev => [...prev, { type: "success", text: `[SUCCESS] Global rotating backdrop applied!` }]);
            } else {
                setTerminalLogs(prev => [...prev, { type: "error", text: `[ERROR] Global background handler missing.` }]);
            }
        } else if (String(selectedTargetSection).startsWith("hero_side_")) {
            const secId = String(selectedTargetSection).replace("hero_side_", "");
            if (onUpdateSectionContent) {
                onUpdateSectionContent(secId, "customSideImage", url);
                setTerminalLogs(prev => [...prev, { type: "success", text: `[SUCCESS] Side image applied!` }]);
            }
        } else {
            if (onUpdateSectionContent) {
                onUpdateSectionContent(selectedTargetSection, "backgroundImage", url);
                setTerminalLogs(prev => [...prev, { type: "success", text: `[SUCCESS] Canvas block backdrop updated!` }]);
            }
        }
    };

    // --- RENDERERS ---

    const renderContentGenerator = () => (
        <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500 ease-out">
            <div className="flex items-center justify-between mb-4 border-b pb-4 border-slate-800/50">
                <span className={`text-[11px] font-black uppercase tracking-widest flex items-center gap-2 ${isLight ? 'text-slate-800' : 'text-slate-200'}`}> <Sparkles className="w-4 h-4 text-blue-500" /> Content Generator </span>
            </div>

            <div className={`flex rounded-xl p-1.5 border shadow-inner transition-colors duration-300 ${isLight ? 'bg-slate-200/50 border-slate-300' : 'bg-slate-900/90 border-slate-800'}`}>
                {["generate", "improve", "ingest", "review"].map((tab) => (
                    <button
                        key={tab}
                        onClick={() => setGenTab(tab)}
                        className={`flex-1 py-2 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all duration-300 cursor-pointer relative overflow-hidden ${
                            genTab === tab 
                            ? (isLight ? 'bg-white text-blue-600 shadow-md ring-1 ring-blue-500/20' : 'bg-gradient-to-br from-slate-700 to-slate-800 text-blue-400 shadow-[0_4px_15px_rgba(0,0,0,0.5)] ring-1 ring-blue-500/30') 
                            : (isLight ? 'text-slate-500 hover:text-slate-800 hover:bg-white/60' : 'text-slate-400 hover:text-slate-100 hover:bg-white/5')
                        }`}
                    >
                        {tab}
                        {genTab === tab && (
                            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1/2 h-[2px] bg-blue-500 rounded-t-full shadow-[0_0_8px_rgba(59,130,246,0.8)]"></div>
                        )}
                    </button>
                ))}
            </div>

            {genTab === "generate" && (
                <div className="space-y-4 animate-in slide-in-from-bottom-4 duration-500">
                    <div className="grid grid-cols-2 gap-2.5 pb-8">
                        {[
                            { title: "Hero Section", sub: "Profile & headline", icon: Sparkles, type: 'hero' },
                            { title: "About Me", sub: "Bio & summary", icon: User, type: 'about' },
                            { title: "Education", sub: "Academic degrees", icon: GraduationCap, type: 'education' },
                            { title: "Skills Map", sub: "Skill proficiency", icon: Zap, type: 'skills' },
                            { title: "Project Grid", sub: "Showcase grids", icon: Rocket, type: 'projects_grid' },
                            { title: "Contact Form", sub: "Reach-out block", icon: Mail, type: 'contact' },
                        ].map((bp, i) => {
                            const IconComponent = bp.icon;
                            return (
                                <button
                                    key={i}
                                    type="button"
                                    disabled={isProcessing}
                                    onClick={() => handleGenerateSection(bp.title, bp.type)}
                                    className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer group text-center ${
                                        isLight 
                                            ? 'bg-white border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 text-slate-700' 
                                            : 'bg-slate-900/60 backdrop-blur-md border-slate-800 hover:border-blue-500/60 hover:bg-slate-800/80 text-slate-300'
                                    }`}
                                >
                                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                                        isLight 
                                            ? 'bg-slate-100 group-hover:bg-blue-100 text-slate-600 group-hover:text-blue-600' 
                                            : 'bg-slate-800/80 group-hover:bg-blue-900/40 text-slate-400 group-hover:text-blue-400'
                                    }`}>
                                        <IconComponent className="w-4 h-4" />
                                    </div>
                                    <span className="text-[11px] font-medium tracking-tight leading-tight line-clamp-1">{bp.title}</span>
                                    <span className={`text-[9px] line-clamp-1 ${isLight ? 'text-slate-400' : 'text-slate-500'}`}>{bp.sub}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {genTab === "improve" && (
                <div className="space-y-5 animate-in slide-in-from-right-2 duration-300">
                    <div className="space-y-2">
                        <label className={`block text-[10px] font-bold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}> Target Canvas Block </label>
                        <CustomDropdown
                            value={selectedAiSection}
                            onChange={setSelectedAiSection}
                            isLight={isLight}
                            options={[
                                { value: "all", label: "Entire Canvas (All Blocks)" },
                                ...(sections || []).map(sec => ({
                                    value: sec.id,
                                    label: `${(sec.section_type || '').toUpperCase().replace('_', ' ')} (ID: ${sec.id})`
                                }))
                            ]}
                        />
                    </div>

                    <div className="space-y-2">
                        <label className={`block text-[10px] font-bold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}> Refinement Instructions </label>
                        <textarea
                            rows="4"
                            value={refinePrompt}
                            onChange={(e) => setRefinePrompt(e.target.value)}
                            placeholder="e.g., Make the tone more executive, concise, or focused on leadership..."
                            className={`w-full text-xs p-3.5 rounded-xl border outline-none resize-none transition-all duration-300 focus:ring-2 focus:ring-blue-500/50 ${isLight ? 'bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400' : 'bg-slate-900/40 backdrop-blur-md border-slate-800 text-slate-200 placeholder-slate-500'}`}
                        />
                    </div>

                    <button
                        disabled={isProcessing || !refinePrompt.trim() || aiSuggestionPreview}
                        onClick={handleRefineSection}
                        className={`w-full py-3.5 rounded-xl text-xs font-bold transition-all duration-300 shadow-lg flex items-center justify-center gap-2 cursor-pointer active:scale-95 ${
                            isProcessing || !refinePrompt.trim() || aiSuggestionPreview ? 'bg-blue-900/30 text-blue-300/50 cursor-not-allowed border border-blue-900/20 shadow-none' : 'bg-gradient-to-b from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 text-white shadow-blue-900/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]'
                        }`}
                    >
                        {isProcessing ? <><Loader2 className="w-4 h-4 animate-spin" /> Rewriting Canvas...</> : <><Edit3 className="w-4 h-4" /> Preview Mutation</>}
                    </button>

                    {aiSuggestionPreview && aiSuggestionPreview.actionTitle.includes("Refine") && (
                        <div className="mt-4 p-4 rounded-xl border border-blue-500/50 bg-blue-900/10 animate-in fade-in slide-in-from-top-2">
                            <h4 className="text-[10px] font-black uppercase text-blue-400 mb-2">Review Suggested Changes</h4>
                            <div className="text-xs text-slate-300 mb-4 bg-black/40 p-2 rounded max-h-32 overflow-y-auto custom-scrollbar">
                                <strong>Before:</strong> {aiSuggestionPreview.originalContent}
                                <br/><br/>
                                <strong>After:</strong> {aiSuggestionPreview.suggestedContent}
                            </div>
                            <div className="flex gap-2">
                                <button 
                                    onClick={() => {
                                        onUpdateSectionContent(aiSuggestionPreview.targetSectionId, aiSuggestionPreview.key, aiSuggestionPreview.suggestedContent);
                                        setAiSuggestionPreview(null);
                                        setActiveHighlightSection(null);
                                        setTerminalLogs(prev => [...prev, { type: "success", text: `[SUCCESS] Refinement applied successfully.` }]);
                                    }}
                                    className="flex-1 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-bold transition-colors"
                                >
                                    Apply
                                </button>
                                <button 
                                    onClick={() => {
                                        setAiSuggestionPreview(null);
                                        setActiveHighlightSection(null);
                                        setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Refinement cancelled.` }]);
                                    }}
                                    className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-xs font-bold transition-colors"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {genTab === "ingest" && (
                <div className="space-y-4 animate-in slide-in-from-right-2 duration-300">
                    <div className="space-y-2">
                        <label className={`block text-[10px] font-bold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}> GitHub Auto-Ingestion </label>
                        <p className={`text-[10px] leading-relaxed mb-4 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}> Enter your GitHub username to automatically fetch repositories and populate your Projects and Skills sections. Make sure those sections exist on your canvas first!</p>
                        <input 
                            type="text" 
                            id="gh-username"
                            placeholder="e.g. torvalds"
                            className={`w-full text-xs p-3.5 rounded-xl border outline-none transition-all duration-300 focus:ring-2 focus:ring-blue-500/50 ${isLight ? 'bg-slate-50 border-slate-200 text-slate-800' : 'bg-slate-900/40 backdrop-blur-md border-slate-800 text-slate-200'}`}
                        />
                    </div>
                    <button
                        disabled={isProcessing}
                        onClick={async () => {
                            const username = document.getElementById('gh-username')?.value;
                            if (!username) return;
                            setIsProcessing(true);
                            setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Scraping GitHub for ${username}...` }]);
                            try {
                                const res = await API.post('ai-github-ingest/', { username });
                                if (res.data.success) {
                                    const { skills, projects } = res.data.data;
                                    
                                    const skillsSec = sections.find(s => s.section_type === 'skills');
                                    const projSec = sections.find(s => s.section_type === 'projects_grid');

                                    const formattedSkills = (skills || []).map(skill => ({ name: skill, level: 80 }));
                                    const formattedProjects = (projects || []).map(p => {
                                        const rawDemo = p.demo_link || p.projectUrl || "";
                                        const rawGithub = p.github_url || p.githubUrl || p.repo_url || p.html_url || "";
                                        const isDemoGit = /github\.com|gitlab\.com|\.git$/i.test(rawDemo);
                                        return {
                                            title: p.title || "",
                                            desc: p.description || p.desc || "",
                                            tags: p.tags || p.tech_stack || [],
                                            projectUrl: isDemoGit ? "" : rawDemo,
                                            githubUrl: isDemoGit ? rawDemo : rawGithub
                                        };
                                    });
                                    
                                    if (skillsSec && onUpdateSectionContent) onUpdateSectionContent(skillsSec.id, 'items', formattedSkills);
                                    if (projSec && onUpdateSectionContent) onUpdateSectionContent(projSec.id, 'projects', formattedProjects);
                                    
                                    if (!skillsSec || !projSec) {
                                        setTerminalLogs(prev => [...prev, { type: "success", text: `[SUCCESS] Data fetched! Please add a Skills or Projects block to see the data.` }]);
                                    } else {
                                        setTerminalLogs(prev => [...prev, { type: "success", text: `[SUCCESS] Ingested ${projects.length} projects and ${skills.length} skills into canvas!` }]);
                                    }
                                }
                            } catch (e) {
                                setTerminalLogs(prev => [...prev, { type: "error", text: `[ERROR] Ingestion failed: ${e.response?.data?.error || e.message}` }]);
                            } finally {
                                setIsProcessing(false);
                            }
                        }}
                        className={`w-full py-3.5 rounded-xl text-xs font-bold transition-all duration-300 shadow-lg flex items-center justify-center gap-2 cursor-pointer active:scale-95 ${
                            isProcessing ? 'bg-blue-900/30 text-blue-300/50 cursor-not-allowed border border-blue-900/20 shadow-none' : 'bg-gradient-to-b from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 text-white shadow-blue-900/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]'
                        }`}
                    >
                        {isProcessing ? <><Loader2 className="w-4 h-4 animate-spin" /> Scraping...</> : <><Globe className="w-4 h-4" /> Sync GitHub Data</>}
                    </button>
                </div>
            )}


            {genTab === "review" && (
                <div className="space-y-3 animate-in slide-in-from-left-2 duration-300">
                    {[
                        { title: "ATS Layout Scan", sub: "Verifies section hierarchy and keyword density.", icon: Activity },
                        { title: "Link Validator", sub: "Validates project targets and social links.", icon: Link2 },
                        { title: "Completeness Score", sub: "Ranks section coverage across candidate criteria.", icon: ShieldCheck, isScore: true },
                    ].map((bp, i) => (
                        <button
                            key={i}
                            disabled={isProcessing}
                            onClick={() => executeReviewAction(bp.title)}
                            className={`w-full flex items-center gap-3 p-3.5 rounded-2xl border transition-all duration-300 text-left cursor-pointer group hover:-translate-y-0.5 ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''} ${isLight ? 'bg-white border-slate-200 hover:border-blue-400 hover:shadow-lg hover:shadow-blue-500/10' : 'bg-slate-900/40 backdrop-blur-md border-slate-800 hover:border-blue-500 hover:bg-slate-800 hover:shadow-lg hover:shadow-blue-900/20'}`}
                        >
                            <bp.icon className={`w-4 h-4 shrink-0 transition-colors ${isLight ? 'text-blue-500 group-hover:text-blue-600' : 'text-blue-400 group-hover:text-blue-300'}`} />
                            <div className="flex-1">
                                <div className={`text-xs font-bold transition-colors ${isLight ? 'text-slate-800' : 'text-slate-200'}`}> {bp.title} </div>
                                <div className={`text-[10px] mt-1 leading-relaxed transition-colors ${isLight ? 'text-slate-500' : 'text-slate-400 group-hover:text-slate-300'}`}> {bp.sub} </div>
                            </div>
                            {bp.isScore && (
                                <span className={`text-xs font-black px-2.5 py-1.5 rounded-lg border ${currentCompleteness > 80 ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' : 'bg-orange-500/10 border-orange-500/20 text-orange-500'}`}>{currentCompleteness}%</span>
                            )}
                        </button>
                    ))}
                    {reviewResult && (
                        <div className={`p-3.5 rounded-2xl border text-xs space-y-2 ${
                            reviewResult.ok
                                ? (isLight ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-emerald-950/30 border-emerald-500/30 text-emerald-200')
                                : (isLight ? 'bg-amber-50 border-amber-200 text-amber-900' : 'bg-amber-950/30 border-amber-500/30 text-amber-200')
                        }`}>
                            <div className="font-bold flex items-center justify-between gap-2">
                                <span>{reviewResult.tool}</span>
                                <button type="button" onClick={() => setReviewResult(null)} className="opacity-60 hover:opacity-100 cursor-pointer" aria-label="Dismiss audit result">
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            </div>
                            <p className="text-[11px] leading-relaxed">{reviewResult.summary}</p>
                            {Array.isArray(reviewResult.details) && reviewResult.details.length > 0 && (
                                <ul className="space-y-1 text-[10.5px] opacity-90 max-h-40 overflow-y-auto custom-scrollbar">
                                    {reviewResult.details.map((line, idx) => (
                                        <li key={idx} className="break-all">{line}</li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );

    const renderRoleMatcher = () => (
        <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500 ease-out">
            <div className="flex items-center justify-between mb-4 border-b pb-4 border-slate-800/50">
                <span className={`text-[11px] font-black uppercase tracking-widest flex items-center gap-2 ${isLight ? 'text-slate-800' : 'text-slate-200'}`}> <Crosshair className="w-4 h-4 text-emerald-500" /> Target Matcher </span>
            </div>
            
            <p className={`text-[11px] leading-relaxed mb-2 bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20 ${isLight ? 'text-emerald-800' : 'text-emerald-400'}`}>
                Paste a Target Job Description. AI extracts missing stack items and injects them directly into your canvas.
            </p>

            <textarea
                rows="5"
                value={jdInput}
                onChange={(e) => setJdInput(e.target.value)}
                placeholder="Paste Target Job Description here..."
                className={`w-full text-xs p-4 rounded-2xl border outline-none resize-none transition-all duration-300 focus:ring-2 focus:ring-emerald-500/50 ${isLight ? 'bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400' : 'bg-slate-900/40 backdrop-blur-md border-slate-800 text-slate-200 placeholder-slate-500'}`}
            />

            <button
                disabled={isProcessing || !jdInput.trim()}
                onClick={handleAnalyzeJD}
                className={`w-full py-3.5 rounded-xl text-xs font-bold transition-all duration-300 shadow-lg flex items-center justify-center gap-2 cursor-pointer active:scale-95 ${
                    isProcessing || !jdInput.trim() ? 'bg-emerald-900/30 text-emerald-300/50 cursor-not-allowed border border-emerald-900/20 shadow-none' : 'bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white shadow-emerald-900/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]'
                }`}
            >
                {isProcessing ? <><Loader2 className="w-4 h-4 animate-spin" /> Extracting Requirements...</> : <><Crosshair className="w-4 h-4" /> Analyze Match</>}
            </button>

            {matchScore !== null && (
                <div className={`p-6 rounded-3xl border flex flex-col items-center justify-center space-y-3 animate-in slide-in-from-bottom-4 duration-500 shadow-xl ${isLight ? 'bg-emerald-50/80 border-emerald-200' : 'bg-[#0B1410] border-emerald-900/50'}`}>
                    <div className={`text-5xl font-black tracking-tighter ${matchScore > 75 ? 'text-transparent bg-clip-text bg-gradient-to-br from-emerald-400 to-emerald-600' : matchScore > 40 ? 'text-orange-500' : 'text-red-500'}`}>
                        {matchScore}%
                    </div>
                    <div className={`text-[10px] font-bold uppercase tracking-widest ${isLight ? 'text-emerald-700' : 'text-emerald-500'}`}>Alignment Score</div>
                    
                    {missingKeywords.length > 0 ? (
                        <>
                            <div className="text-[11px] text-center my-2 text-slate-400 bg-black/20 p-3 rounded-xl border border-white/5">
                                Missing: <span className="font-bold text-orange-400">{missingKeywords.join(', ')}</span>
                            </div>
                            <button 
                                onClick={handleInjectKeywords} 
                                className={`w-full mt-2 px-4 py-3 rounded-xl text-[11px] font-bold border transition-all duration-300 cursor-pointer hover:scale-[1.02] ${isLight ? 'bg-white border-emerald-200 text-emerald-700 hover:bg-emerald-50 shadow-sm' : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 shadow-[inset_0_1px_1px_rgba(16,185,129,0.1)]'}`}
                            >
                                Auto-Inject Missing Keywords onto Canvas
                            </button>
                        </>
                    ) : matchScore === 0 ? (
                        <div className="text-[11px] text-center my-2 text-red-500 font-bold bg-red-500/10 p-3 rounded-xl border border-red-500/20">
                            No matching skills found.
                        </div>
                    ) : (
                        <div className="text-[11px] text-center my-2 text-emerald-500 font-bold bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20">
                            Fully aligned with requirements!
                        </div>
                    )}
                </div>
            )}

            {aiSuggestionPreview && aiSuggestionPreview.actionTitle === "Inject Target Keywords" && (
                <div className="mt-4 p-4 rounded-xl border border-emerald-500/50 bg-emerald-900/10 animate-in fade-in slide-in-from-top-2">
                    <h4 className="text-[10px] font-black uppercase text-emerald-400 mb-2">Review Keyword Injection</h4>
                    <div className="text-xs text-slate-300 mb-4 bg-black/40 p-2 rounded max-h-32 overflow-y-auto custom-scrollbar">
                        <strong>Before:</strong> {typeof aiSuggestionPreview.originalContent === 'object' ? JSON.stringify(aiSuggestionPreview.originalContent) : aiSuggestionPreview.originalContent}
                        <br/><br/>
                        <strong>After:</strong> {typeof aiSuggestionPreview.suggestedContent === 'object' ? "Skills Updated!" : aiSuggestionPreview.suggestedContent}
                    </div>
                    <div className="flex gap-2">
                        <button 
                            onClick={() => {
                                onUpdateSectionContent(aiSuggestionPreview.targetSectionId, aiSuggestionPreview.key, aiSuggestionPreview.suggestedContent);
                                const applied = Array.isArray(aiSuggestionPreview.injectedKeywords) ? aiSuggestionPreview.injectedKeywords : [];
                                setMissingKeywords(prev => prev.filter(kw => !applied.includes(kw)));
                                if (applied.length > 0 && typeof matchScore === 'number') {
                                    setMatchScore(Math.min(100, Math.round(matchScore + ((100 - matchScore) * (applied.length / Math.max(1, missingKeywords.length))))));
                                }
                                setAiSuggestionPreview(null);
                                setActiveHighlightSection(null);
                                setTerminalLogs(prev => [...prev, { type: "success", text: `[SUCCESS] Keywords injected successfully.` }]);
                            }}
                            className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
                        >
                            Apply
                        </button>
                        <button 
                            onClick={() => {
                                setAiSuggestionPreview(null);
                                setActiveHighlightSection(null);
                                setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Injection cancelled.` }]);
                            }}
                            className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-xs font-bold transition-colors"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}
        </div>
    );

    const renderImpactQuantifier = () => (
        <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500 ease-out">
            <div className="flex items-center justify-between mb-4 border-b pb-4 border-slate-800/50">
                <span className={`text-[11px] font-black uppercase tracking-widest flex items-center gap-2 ${isLight ? 'text-slate-800' : 'text-slate-200'}`}> <TrendingUp className="w-4 h-4 text-orange-500" /> Impact Quantifier </span>
            </div>
            <p className={`text-[11px] leading-relaxed mb-4 p-3 rounded-xl border ${isLight ? 'text-orange-800 bg-orange-50 border-orange-200' : 'text-orange-400 bg-orange-500/10 border-orange-500/20'}`}>
                Scans canvas content and upgrades descriptions into metric-driven power statements using the STAR framework.
            </p>

            <div className="space-y-3">
                {[
                    { title: "Apply STAR Method", sub: "Restructures bullet points into Task, Action, Result on canvas.", icon: TrendingUp },
                    { title: "Quantify Metrics", sub: "Injects percentage gains and performance numbers into text.", icon: BarChart },
                    { title: "Action Verb Optimizer", sub: "Replaces weak verbs with strong technical verbs.", icon: PenTool },
                    { title: "Grammar & Tone Corrector", sub: "Fixes typos, punctuation, and formalizes phrasing.", icon: CheckCircle2 },
                ].map((bp, i) => (
                    <button
                        key={i}
                        disabled={isProcessing}
                        onClick={() => handleImpactAction(bp.title)}
                        className={`w-full flex items-start gap-3 p-3.5 rounded-2xl border transition-all duration-300 text-left cursor-pointer group hover:-translate-y-0.5 ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''} ${isLight ? 'bg-white border-slate-200 hover:border-orange-400 hover:shadow-lg hover:shadow-orange-500/10' : 'bg-slate-900/40 backdrop-blur-md border-slate-800 hover:border-orange-500 hover:bg-slate-800 hover:shadow-lg hover:shadow-orange-900/20'}`}
                    >
                        <bp.icon className={`w-4 h-4 mt-0.5 shrink-0 transition-colors ${isLight ? 'text-orange-500 group-hover:text-orange-600' : 'text-orange-400 group-hover:text-orange-300'}`} />
                        <div>
                            <div className={`text-xs font-bold transition-colors ${isLight ? 'text-slate-800' : 'text-slate-200'}`}> {bp.title} </div>
                            <div className={`text-[10px] mt-1 leading-relaxed transition-colors ${isLight ? 'text-slate-500' : 'text-slate-400 group-hover:text-slate-300'}`}> {bp.sub} </div>
                        </div>
                    </button>
                ))}
            </div>

            {aiSuggestionPreview && !aiSuggestionPreview.actionTitle.includes("Refine") && (
                <div className="mt-4 p-4 rounded-xl border border-orange-500/50 bg-orange-900/10 animate-in fade-in slide-in-from-top-2">
                    <h4 className="text-[10px] font-black uppercase text-orange-400 mb-2">Review Impact Changes</h4>
                    <div className="text-xs text-slate-300 mb-4 bg-black/40 p-2 rounded max-h-32 overflow-y-auto custom-scrollbar">
                        <strong>Before:</strong> {typeof aiSuggestionPreview.originalContent === 'object' ? JSON.stringify(aiSuggestionPreview.originalContent) : aiSuggestionPreview.originalContent}
                        <br/><br/>
                        <strong>After:</strong> {typeof aiSuggestionPreview.suggestedContent === 'object' ? "Projects updated!" : aiSuggestionPreview.suggestedContent}
                    </div>
                    <div className="flex gap-2">
                        <button 
                            onClick={() => {
                                onUpdateSectionContent(aiSuggestionPreview.targetSectionId, aiSuggestionPreview.key, aiSuggestionPreview.suggestedContent);
                                setAiSuggestionPreview(null);
                                setActiveHighlightSection(null);
                                setTerminalLogs(prev => [...prev, { type: "success", text: `[SUCCESS] Impact applied successfully.` }]);
                            }}
                            className="flex-1 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-bold transition-colors"
                        >
                            Apply
                        </button>
                        <button 
                            onClick={() => {
                                setAiSuggestionPreview(null);
                                setActiveHighlightSection(null);
                                setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Impact cancelled.` }]);
                            }}
                            className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-xs font-bold transition-colors"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}
        </div>
    );

    const renderPaletteStudio = () => (
        <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500 ease-out">
            <div className="flex items-center justify-between mb-4 border-b pb-4 border-slate-800/50">
                <span className={`text-[11px] font-black uppercase tracking-widest flex items-center gap-2 ${isLight ? 'text-slate-800' : 'text-slate-200'}`}> <Wand2 className="w-4 h-4 text-purple-500" /> Palette Studio </span>
            </div>
            
            <div className={`flex rounded-xl p-1.5 border shadow-inner transition-colors duration-300 ${isLight ? 'bg-slate-200/50 border-slate-300' : 'bg-slate-900/90 border-slate-800'}`}>
                {["themes", "fonts"].map((tab) => (
                    <button
                        key={tab}
                        onClick={() => setPaletteTab(tab)}
                        className={`flex-1 py-2 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all duration-300 cursor-pointer relative overflow-hidden ${
                            paletteTab === tab 
                            ? (isLight ? 'bg-white text-purple-600 shadow-md ring-1 ring-purple-500/20' : 'bg-gradient-to-br from-slate-700 to-slate-800 text-purple-400 shadow-[0_4px_15px_rgba(0,0,0,0.5)] ring-1 ring-purple-500/30') 
                            : (isLight ? 'text-slate-500 hover:text-slate-800 hover:bg-white/60' : 'text-slate-400 hover:text-slate-100 hover:bg-white/5')
                        }`}
                    >
                        {tab}
                        {paletteTab === tab && (
                            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1/2 h-[2px] bg-purple-500 rounded-t-full shadow-[0_0_8px_rgba(168,85,247,0.8)]"></div>
                        )}
                    </button>
                ))}
            </div>

            {paletteTab === "themes" && (
                <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                    <div className="space-y-3">
                        <label className={`block text-[10px] font-bold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}> Describe your Vibe (AI Theme Selector) </label>
                        <div className="flex gap-2 relative group/input">
                            <input 
                                type="text" 
                                value={vibeInput}
                                onChange={(e) => setVibeInput(e.target.value)}
                                placeholder="e.g. Cyberpunk dark, clean minimal..."
                                className={`flex-1 text-xs px-4 py-3.5 rounded-xl border outline-none focus:ring-2 focus:ring-purple-500/50 transition-all duration-300 ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-900/40 backdrop-blur-md border-slate-800'}`}
                            />
                            <button 
                                disabled={isProcessing || !vibeInput.trim()}
                                onClick={handleGenerateVibe} 
                                className={`bg-gradient-to-b from-purple-500 to-purple-600 hover:from-purple-400 hover:to-purple-500 text-white px-5 py-3.5 rounded-xl text-xs font-bold transition-all duration-300 shadow-lg active:scale-95 shadow-purple-900/20 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)] ${isProcessing || !vibeInput.trim() ? 'opacity-50 cursor-not-allowed shadow-none' : 'cursor-pointer hover:shadow-xl hover:-translate-y-0.5'}`}
                            >
                                {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Gen'}
                            </button>
                        </div>
                    </div>

                    <div className="space-y-3">
                        <label className={`block text-[10px] font-bold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}> Preset Brand Themes </label>
                        <div className="grid grid-cols-1 gap-3 pb-6">
                            {PORTFOLIO_THEMES && Object.entries(PORTFOLIO_THEMES).map(([themeKey, theme]) => {
                                const isSelected = activeTheme === themeKey;
                                return (
                                    <button
                                        key={themeKey}
                                        onClick={() => {
                                            if (onThemeChange) onThemeChange(themeKey);
                                            setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Applied ${theme.name} layout theme.` }]);
                                        }}
                                        className={`w-full flex items-center justify-between p-4 rounded-2xl border text-xs font-bold text-left transition-all duration-300 cursor-pointer group hover:-translate-y-0.5 ${
                                            isSelected 
                                                ? (isLight ? 'bg-gradient-to-r from-purple-50 to-pink-50 border-purple-400 text-purple-700 shadow-lg ring-2 ring-purple-400/20' : 'bg-gradient-to-r from-purple-900/20 to-pink-900/20 border-purple-500 text-purple-400 ring-2 ring-purple-500/30 shadow-[0_0_20px_rgba(168,85,247,0.15)]') 
                                                : (isLight ? 'bg-white border-slate-200 text-slate-700 hover:border-purple-300 hover:shadow-md' : 'bg-slate-900/40 backdrop-blur-md border-slate-800 text-slate-300 hover:border-purple-500/50 hover:bg-slate-800 hover:shadow-lg')
                                        }`}
                                    >
                                        <span className="tracking-wide"> {theme.name} </span> 
                                        {isSelected && <CheckCircle2 className="w-4 h-4 shrink-0 animate-in zoom-in" />}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}



            {paletteTab === "fonts" && (
                <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                    
                    {/* NEW: Global Typography Controls */}
                    <div className="space-y-4 mb-6 pb-6 border-b border-slate-700/50">
                        <label className={`block text-[10px] font-bold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}> Typography Controls </label>
                        
                        <div className="space-y-2">
                            <span className="text-[11px] font-semibold text-slate-500">Base Font Size</span>
                            <div className="flex gap-2">
                                {["sm", "base", "lg", "xl"].map(size => (
                                    <button 
                                        key={size}
                                        onClick={() => setCustomFontSize(size)}
                                        className={`flex-1 py-2 rounded-xl text-xs font-bold capitalize transition-all ${customFontSize === size ? 'bg-blue-500 text-white shadow-md' : (isLight ? 'bg-slate-100 text-slate-600 hover:bg-slate-200' : 'bg-slate-800 text-slate-400 hover:bg-slate-700')}`}
                                    >
                                        {size}
                                    </button>
                                ))}
                            </div>
                        </div>
                        
                        <div className="space-y-2 pt-2">
                            <span className="text-[11px] font-semibold text-slate-500">Custom Accent Color</span>
                            <div className="flex gap-2">
                                {["#7c00ff", "#3b82f6", "#8b5cf6", "#ec4899", "#10b981", "#f59e0b", null].map((color, i) => (
                                    <button 
                                        key={i}
                                        onClick={() => setCustomAccentColor(color)}
                                        className={`w-8 h-8 rounded-full border-2 transition-all ${customAccentColor === color ? 'border-white scale-110 shadow-lg' : 'border-transparent hover:scale-105'}`}
                                        style={{ backgroundColor: color || (isLight ? '#e2e8f0' : '#1e293b') }}
                                        title={color ? (color === "#7c00ff" ? "System Accent (#7c00ff)" : "Set accent color") : "Reset to default"}
                                    >
                                        {!color && <span className="text-[10px] text-slate-400">↺</span>}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="space-y-3">
                        <label className={`block text-[10px] font-bold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}> Font Family Engine </label>
                        <div className="grid grid-cols-1 gap-3 pb-6">
                            {PORTFOLIO_FONTS && PORTFOLIO_FONTS.map((font) => {
                                const isSelected = activeFont === font.id;
                                return (
                                    <button
                                        key={font.id}
                                        onClick={() => {
                                            if (onUpdateFont) onUpdateFont(font.id);
                                            setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Applied ${font.name} typography.` }]);
                                        }}
                                        className={`w-full flex items-center justify-between p-4 rounded-2xl border text-xs font-bold text-left transition-all duration-300 cursor-pointer group hover:-translate-y-0.5 ${
                                            isSelected 
                                                ? (isLight ? 'bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-400 text-blue-700 shadow-lg ring-2 ring-blue-400/20' : 'bg-gradient-to-r from-blue-900/20 to-indigo-900/20 border-blue-500 text-blue-400 ring-2 ring-blue-500/30 shadow-[0_0_20px_rgba(59,130,246,0.15)]') 
                                                : (isLight ? 'bg-white border-slate-200 text-slate-700 hover:border-blue-300 hover:shadow-md' : 'bg-slate-900/40 backdrop-blur-md border-slate-800 text-slate-300 hover:border-blue-500/50 hover:bg-slate-800 hover:shadow-lg')
                                        }`}
                                        style={font.style}
                                    >
                                        <span className="tracking-wide text-sm"> {font.name} </span> 
                                        {isSelected && <CheckCircle2 className="w-4 h-4 shrink-0 animate-in zoom-in" />}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );

    const renderSeoAndPitch = () => (
        <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500 ease-out">
            <div className="flex items-center justify-between mb-4 border-b pb-4 border-slate-800/50">
                <span className={`text-[11px] font-black uppercase tracking-widest flex items-center gap-2 ${isLight ? 'text-slate-800' : 'text-slate-200'}`}> <Mail className="w-4 h-4 text-indigo-500" /> SEO & Cold Pitch </span>
            </div>

            <div className={`flex rounded-xl p-1 border shadow-inner ${isLight ? 'bg-slate-100/50 border-slate-200' : 'bg-slate-900/80 border-slate-800'}`}>
                {["seo", "email", "linkedin"].map((tab) => (
                    <button
                        key={tab}
                        onClick={() => {
                            setPitchTab(tab);
                            setGeneratedPitchText(""); 
                        }}
                        className={`flex-1 py-1.5 text-[10px] font-bold uppercase rounded-lg transition-all duration-300 cursor-pointer ${
                            pitchTab === tab 
                            ? (isLight ? 'bg-white text-indigo-600 shadow-sm ring-1 ring-slate-900/5' : 'bg-slate-700 text-white shadow-md ring-1 ring-white/10') 
                            : (isLight ? 'text-slate-500 hover:text-slate-800 hover:bg-white/50' : 'text-slate-400 hover:text-slate-200 hover:bg-white/5')
                        }`}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            {pitchTab === "seo" && (
                <div className="space-y-4 animate-in slide-in-from-bottom-2 duration-300">
                    {!seoData ? (
                        <>
                            <p className={`text-[11px] leading-relaxed mb-4 p-3 rounded-xl border ${isLight ? 'text-indigo-800 bg-indigo-50 border-indigo-200' : 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20'}`}>
                                Auto-generate meta descriptions, OpenGraph tags, and layout analytics extracted from your canvas content.
                            </p>
                            <button disabled={isProcessing} onClick={handleGenerateSEO} className={`w-full py-3.5 rounded-xl text-white text-xs font-bold shadow-lg transition-all duration-300 flex items-center justify-center gap-2 active:scale-95 ${isProcessing ? 'bg-indigo-900/30 text-indigo-300/50 cursor-not-allowed shadow-none' : 'bg-gradient-to-b from-indigo-500 to-indigo-600 hover:from-indigo-400 hover:to-indigo-500 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)] shadow-indigo-900/20 hover:-translate-y-0.5'}`}>
                                {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Share2 className="w-4 h-4" />} Generate SEO Setup
                            </button>
                        </>
                    ) : (
                        <div className="space-y-4">
                            <div className={`p-3 rounded-xl border ${isLight ? 'bg-white border-slate-200' : 'bg-slate-900/40 backdrop-blur-md border-slate-800'}`}>
                                <h4 className={`text-[10px] font-bold uppercase tracking-wider mb-2 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Title Tag</h4>
                                <p className={`text-xs ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>{seoData.title_tag}</p>
                            </div>
                            <div className={`p-3 rounded-xl border ${isLight ? 'bg-white border-slate-200' : 'bg-slate-900/40 backdrop-blur-md border-slate-800'}`}>
                                <h4 className={`text-[10px] font-bold uppercase tracking-wider mb-2 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>Meta Description</h4>
                                <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>{seoData.meta_description}</p>
                            </div>
                            {seoData.analytics_suggestions && (
                                <div className={`p-3 rounded-xl border ${isLight ? 'bg-indigo-50/50 border-indigo-200' : 'bg-indigo-500/10 border-indigo-500/20'}`}>
                                    <h4 className={`text-[10px] font-bold uppercase tracking-wider mb-2 ${isLight ? 'text-indigo-600' : 'text-indigo-400'}`}>UX Analytics Report</h4>
                                    <ul className="space-y-2">
                                        {seoData.analytics_suggestions.map((suggestion, idx) => (
                                            <li key={idx} className={`text-xs flex gap-2 ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>
                                                <span className="text-indigo-500 font-bold">•</span>
                                                {suggestion}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                            <button onClick={() => setSeoData(null)} className={`w-full py-2 rounded-lg text-xs font-bold transition-colors ${isLight ? 'text-slate-500 hover:bg-slate-100' : 'text-slate-400 hover:bg-white/5'}`}>
                                Regenerate
                            </button>
                        </div>
                    )}
                </div>
            )}

            {(pitchTab === "email" || pitchTab === "linkedin") && (
                <div className="space-y-4 animate-in slide-in-from-bottom-2 duration-300">
                    <label className={`block text-[10px] font-bold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}> Target Company / Role </label>
                    <input 
                        type="text" 
                        value={pitchTarget}
                        onChange={(e) => setPitchTarget(e.target.value)}
                        placeholder="e.g. Hiring Manager at Google"
                        className={`w-full text-xs px-4 py-3.5 rounded-xl border outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all duration-300 ${isLight ? 'bg-slate-50 border-slate-200' : 'bg-slate-900/40 backdrop-blur-md border-slate-800'}`}
                    />
                    <button 
                        disabled={!pitchTarget.trim() || isProcessing}
                        onClick={handleGeneratePitch} 
                        className={`w-full py-3.5 rounded-xl text-white text-xs font-bold shadow-lg transition-all duration-300 flex items-center justify-center gap-2 active:scale-95 ${
                            !pitchTarget.trim() || isProcessing ? 'bg-indigo-900/30 text-indigo-300/50 cursor-not-allowed border border-indigo-900/20 shadow-none' : 'bg-gradient-to-b from-indigo-500 to-indigo-600 hover:from-indigo-400 hover:to-indigo-500 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)] shadow-indigo-900/20 cursor-pointer hover:-translate-y-0.5'
                        }`}
                    >
                        {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} Draft Tailored {pitchTab === "email" ? "Cold Email" : "DM"}
                    </button>

                    {generatedPitchText && (
                        <div className="mt-6 space-y-3 animate-in slide-in-from-bottom-4 duration-500">
                            <label className={`block text-[10px] font-bold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}> Generated Pitch </label>
                            <textarea
                                rows="8"
                                value={generatedPitchText}
                                onChange={(e) => setGeneratedPitchText(e.target.value)}
                                className={`w-full text-xs p-4 rounded-2xl border outline-none resize-none transition-all duration-300 focus:ring-2 focus:ring-indigo-500/50 ${isLight ? 'bg-indigo-50/30 border-indigo-200 text-slate-800' : 'bg-indigo-500/5 border-indigo-900/50 text-slate-200'}`}
                            />
                            <button
                                onClick={() => {
                                    navigator.clipboard.writeText(generatedPitchText);
                                    setTerminalLogs(prev => [...prev, { type: "success", text: "[SUCCESS] Pitch copied to clipboard!" }]);
                                }}
                                className={`w-full py-3.5 rounded-xl border text-xs font-bold transition-all duration-300 flex items-center justify-center gap-2 cursor-pointer hover:-translate-y-0.5 active:scale-95 ${isLight ? 'bg-white border-slate-200 hover:border-indigo-400 hover:shadow-md text-slate-700' : 'bg-slate-900 border-slate-800 hover:border-indigo-500 hover:bg-slate-800 text-slate-300 shadow-[0_4px_20px_rgba(0,0,0,0.3)]'}`}
                            >
                                <Copy className="w-4 h-4" /> Copy to Clipboard
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );

    const renderImageCustomizer = () => (
        <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500 ease-out">
            <div className="flex items-center justify-between border-b pb-4 border-slate-800/50">
                <span className={`text-[11px] font-black uppercase tracking-widest flex items-center gap-2 ${isLight ? 'text-slate-800' : 'text-slate-200'}`}> 🖼️ Image Studio </span>
            </div>

            <div className={`flex rounded-xl p-1 border shadow-inner ${isLight ? 'bg-slate-100/50 border-slate-200' : 'bg-slate-900/80 border-slate-800'}`}>
                {[
                    { id: "ai", label: "AI Gen" },
                    { id: "upload", label: "Upload" },
                    { id: "gallery", label: "Gallery" }
                ].map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setImageTab(tab.id)}
                        className={`flex-1 py-1.5 text-[10px] font-bold uppercase rounded-lg transition-all duration-300 cursor-pointer ${
                            imageTab === tab.id 
                            ? (isLight ? 'bg-white text-blue-600 shadow-sm ring-1 ring-slate-900/5' : 'bg-slate-700 text-white shadow-md ring-1 ring-white/10') 
                            : (isLight ? 'text-slate-500 hover:text-slate-800 hover:bg-white/50' : 'text-slate-400 hover:text-slate-200 hover:bg-white/5')
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            <div className="space-y-2">
                <label className={`block text-[10px] font-bold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}> Target Canvas Block </label>
                <CustomDropdown
                    value={selectedTargetSection}
                    onChange={setSelectedTargetSection}
                    isLight={isLight}
                    options={[
                        { value: "global_bg", label: "Entire Portfolio (Global Background)" },
                        ...((sections && sections.length > 0) ? sections.map(sec => {
                            const groupLabel = `${(sec.section_type || '').toUpperCase().replace('_', ' ')} (ID: ${sec.id})`;
                            const groupOptions = [
                                { value: sec.id, label: 'Background Image' }
                            ];
                            if (sec.section_type === 'hero' || sec.section_type === 'about') {
                                groupOptions.push({ value: `hero_side_${sec.id}`, label: 'Side Image' });
                            }
                            return {
                                label: groupLabel,
                                options: groupOptions
                            };
                        }) : [])
                    ]}
                />
            </div>

            {imageTab === "ai" ? (
                <div className="space-y-4 animate-in slide-in-from-left-2 duration-300">
                    <div className="space-y-2">
                        <label className={`block text-[10px] font-bold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}> Custom Image Prompt </label>
                        <textarea
                            rows="3"
                            value={imagePrompt}
                            onChange={(e) => setImagePrompt(e.target.value)}
                            placeholder="e.g. Glowing neural network connections..."
                            className={`w-full text-xs p-4 rounded-xl border outline-none resize-none transition-all duration-300 focus:ring-2 focus:ring-blue-500/50 ${isLight ? 'bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400' : 'bg-slate-900/40 backdrop-blur-md border-slate-800 text-slate-200 placeholder-slate-500'}`}
                        />
                    </div>

                    <button
                        disabled={isProcessing}
                        onClick={async () => {
                            if (!imagePrompt.trim()) return setTerminalLogs(prev => [...prev, { type: "error", text: "[ERROR] Enter prompt." }]);
                            setIsProcessing(true);
                            
                            try {
                                const response = await API.post("generate-image/", { prompt: imagePrompt });
                                if (response.data && response.data.success) {
                                    setGeneratedImageUrl(response.data.image_url);
                                    setTerminalLogs(prev => [...prev, { type: "success", text: "[SUCCESS] Image generated successfully!" }]);
                                } else {
                                    setTerminalLogs(prev => [...prev, { type: "error", text: "[ERROR] Image generation returned no url." }]);
                                }
                            } catch (error) {
                                const errorMsg = error.response?.data?.error || "Image generation failed.";
                                setTerminalLogs(prev => [...prev, { type: "error", text: `[ERROR] ${errorMsg}` }]);
                            } finally {
                                setIsProcessing(false);
                            }
                        }}
                        className={`w-full py-3.5 rounded-xl text-xs font-bold transition-all duration-300 shadow-lg flex items-center justify-center gap-2 cursor-pointer active:scale-95 ${
                            isProcessing ? 'bg-purple-900/30 text-purple-300/50 cursor-not-allowed border border-purple-900/20 shadow-none' : 'bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)] hover:-translate-y-0.5 hover:shadow-xl'
                        }`}
                    >
                        {isProcessing ? <><Loader2 className="w-4 h-4 animate-spin" /> Rendering...</> : <><Wand2 className="w-4 h-4" /> Generate Backdrop</>}
                    </button>

                    {generatedImageUrl && (
                        <div className={`p-5 rounded-3xl border space-y-4 animate-in slide-in-from-bottom-4 duration-500 shadow-xl ${isLight ? 'bg-white border-slate-200' : 'bg-slate-900/50 border-slate-800 backdrop-blur-sm'}`}>
                            <div className="relative group/preview overflow-hidden rounded-2xl border border-slate-700/50">
                                <img src={generatedImageUrl} alt="AI Output Preview" className="w-full h-40 object-cover transition-transform duration-500 group-hover/preview:scale-105" />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover/preview:opacity-100 transition-opacity duration-300"></div>
                            </div>
                            <button onClick={() => handleApplyImage(generatedImageUrl)} className="w-full py-3.5 rounded-xl bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white text-xs font-bold cursor-pointer transition-all duration-300 active:scale-95 shadow-lg shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]">
                                Apply Image
                            </button>
                        </div>
                    )}
                </div>
            ) : imageTab === "upload" ? (
                <div className="space-y-4 animate-in slide-in-from-right-2 duration-300">
                    <div className="space-y-2">
                        <label className={`block text-[10px] font-bold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}> Upload Local Image </label>
                        <input 
                            type="file" 
                            accept="image/*"
                            onChange={handleFileUpload}
                            className={`w-full text-xs p-2 file:mr-4 file:py-2.5 file:px-5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:cursor-pointer file:transition-all ${isLight ? 'text-slate-500 file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100' : 'text-slate-400 file:bg-slate-800 file:text-slate-200 hover:file:bg-slate-700'}`}
                        />
                    </div>

                    {uploadedImagePreview && (
                        <div className={`p-5 rounded-3xl border space-y-4 animate-in slide-in-from-bottom-4 duration-500 shadow-xl ${isLight ? 'bg-white border-slate-200' : 'bg-slate-900/50 border-slate-800 backdrop-blur-sm'}`}>
                            <div className="relative group/preview overflow-hidden rounded-2xl border border-slate-700/50">
                                <img src={uploadedImagePreview} alt="Uploaded Preview" className="w-full h-40 object-cover transition-transform duration-500 group-hover/preview:scale-105" />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover/preview:opacity-100 transition-opacity duration-300"></div>
                            </div>
                            <button onClick={() => handleApplyImage(uploadedImagePreview)} className="w-full py-3.5 rounded-xl bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white text-xs font-bold cursor-pointer transition-all duration-300 active:scale-95 shadow-lg shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]">
                                Apply Image
                            </button>
                        </div>
                    )}
                </div>
            ) : imageTab === "gallery" ? (
                <div className="space-y-4 animate-in slide-in-from-right-2 duration-300">
                    <label className={`block text-[10px] font-bold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}> Curated Backgrounds </label>
                    <div className="grid grid-cols-2 gap-3 pb-8">
                        {UNSPLASH_GALLERY.map((img) => (
                            <div 
                                key={img.id} 
                                onClick={() => handleApplyImage(img.url)}
                                className="relative group/gal overflow-hidden rounded-xl border border-slate-700/30 cursor-pointer bg-slate-900"
                            >
                                <img src={img.url} alt={img.label} className="w-full h-24 object-cover transition-transform duration-500 group-hover/gal:scale-110" />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover/gal:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-2">
                                    <span className="text-white text-[10px] font-bold truncate">{img.label}</span>
                                    <span className="text-emerald-400 text-[9px] font-bold uppercase mt-0.5">Apply</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            ) : null}
        </div>
    );

    const renderAiChat = () => (
        <div className="flex-1 flex flex-col h-full min-h-0 animate-in fade-in duration-300">
            {/* Messages Scroll Area */}
            <div 
                ref={chatContainerRef}
                className="flex-1 overflow-y-auto overflow-x-hidden space-y-4 pr-1 pb-4 custom-scrollbar text-sm"
            >
                {chatMessages.map((msg) => {
                    if (msg.type === "welcome") {
                        return (
                            <div 
                                key={msg.id}
                                className={`rounded-2xl border p-4 sm:p-5 transition-all shadow-xs ${
                                    isLight 
                                        ? 'bg-[#f8fafc] border-slate-200/80 text-slate-700' 
                                        : 'bg-slate-900/60 border-slate-800 text-slate-300'
                                }`}
                            >
                                <p className="text-[13.5px] leading-relaxed font-normal">
                                    {msg.text}
                                </p>
                            </div>
                        );
                    }

                    if (msg.type === "user") {
                        return (
                            <div key={msg.id} className="flex flex-col items-end my-3 w-full">
                                <div className="text-xs text-slate-400 dark:text-slate-500 font-medium mr-1 mb-1 select-none">
                                    You • {msg.timestamp}
                                </div>
                                <div className="bg-[#1a68f0] text-white px-4 py-2.5 rounded-2xl rounded-tr-xs text-sm font-medium shadow-xs max-w-[85%] leading-relaxed break-words text-left">
                                    {msg.text}
                                </div>
                            </div>
                        );
                    }

                    if (msg.type === "assistant") {
                        return (
                            <div key={msg.id} className="flex flex-col items-start my-3 w-full">
                                {/* Header: Bot Icon + AuraBuild AI • Studio Copilot • timestamp • Parsed in Xs */}
                                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium ml-1 mb-1.5 select-none flex-wrap">
                                    <div className="w-4 h-4 rounded bg-[#7c3aed]/15 border border-[#7c3aed]/35 flex items-center justify-center text-[#7c3aed] shrink-0">
                                        <svg viewBox="0 0 24 24" className="w-2.5 h-2.5 fill-current">
                                            <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.38-1 1.72V7h4a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3h4V5.72A2 2 0 0 1 10 4a2 2 0 0 1 2-2zm-5 7a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1H7zm2 3a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm6 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z"/>
                                        </svg>
                                    </div>
                                    <span className="font-semibold text-slate-800 dark:text-slate-200">AuraBuild AI</span>
                                    <span className="text-slate-300 dark:text-slate-600">•</span>
                                    <span className="font-mono text-[11px] text-[#7c3aed] dark:text-[#a78bfa] font-medium px-1.5 py-0.5 rounded bg-[#7c3aed]/10 border border-[#7c3aed]/25 whitespace-nowrap shrink-0">
                                        {msg.model || "Studio Copilot"}
                                    </span>
                                    <span className="text-slate-300 dark:text-slate-600">•</span>
                                    <span className="text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0">{msg.timestamp}</span>
                                    {msg.duration && (
                                        <>
                                            <span className="text-slate-300 dark:text-slate-600">•</span>
                                            <span className="font-mono text-[10.5px] text-emerald-600 dark:text-emerald-400 font-semibold px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/25 whitespace-nowrap shrink-0 flex items-center gap-1">
                                                <Clock className="w-2.5 h-2.5" />
                                                <span>Parsed in {msg.duration}</span>
                                            </span>
                                        </>
                                    )}
                                </div>

                                {/* Response Card - Left Aligned */}
                                <div className={`rounded-2xl border p-4 sm:p-5 shadow-xs space-y-3.5 transition-all max-w-[92%] sm:max-w-[88%] text-left ${
                                    msg.isError
                                        ? (isLight ? 'bg-rose-50 border-rose-200 text-rose-900' : 'bg-rose-950/40 border-rose-800/70 text-rose-100')
                                        : isLight 
                                            ? 'bg-white border-slate-200 text-slate-800' 
                                            : 'bg-slate-900/90 border-slate-800 text-slate-200'
                                }`}>
                                    {/* Description / Text Content */}
                                    <p className={`text-[13.5px] font-normal leading-relaxed ${
                                        msg.isError
                                            ? (isLight ? 'text-rose-800' : 'text-rose-200')
                                            : 'text-slate-700 dark:text-slate-200'
                                    }`}>
                                        {msg.text}
                                    </p>

                                    {/* All Activities Performed */}
                                    {msg.activities && msg.activities.length > 0 && (
                                        <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2">
                                            <div className="flex items-center justify-between">
                                                <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                                                    ACTIVITIES PERFORMED ({msg.activities.length}):
                                                </span>
                                                {msg.duration && (
                                                    <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                                                        Time: {msg.duration}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex flex-col gap-1.5">
                                                {msg.activities.map((act, idx) => (
                                                    <div key={idx} className={`flex items-center gap-2 text-xs px-2.5 py-1.5 rounded-lg border ${
                                                        isLight ? 'bg-purple-50/70 border-purple-200/80 text-purple-900' : 'bg-purple-950/30 border-purple-800/60 text-purple-200'
                                                    }`}>
                                                        <CheckCircle2 className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />
                                                        <span className="font-medium text-[11.5px]">{act}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Single Activity fallback if activities array not populated */}
                                    {(!msg.activities || msg.activities.length === 0) && msg.activity && (
                                        <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                                            <div className="flex items-center gap-2">
                                                <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">Activity:</span>
                                                <span className={`text-xs font-semibold px-2 py-0.5 rounded-md border ${
                                                    isLight ? 'bg-purple-50 border-purple-200 text-purple-700' : 'bg-purple-950/40 border-purple-800 text-purple-300'
                                                }`}>
                                                    {msg.activity}
                                                </span>
                                            </div>
                                        </div>
                                    )}

                                    {/* Canvas Sections Synchronized Chips */}
                                    {msg.canvasSections && msg.canvasSections.length > 0 && (
                                        <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800">
                                            <div className="text-[10px] font-bold text-slate-400 dark:text-slate-500 tracking-wider uppercase mb-1.5">
                                                CANVAS SECTIONS ({msg.canvasSections.length}):
                                            </div>
                                            <div className="flex flex-wrap gap-1.5">
                                                {msg.canvasSections.map((secName, idx) => (
                                                    <span key={idx} className={`text-[10.5px] font-medium px-2 py-0.5 rounded-md border ${
                                                        isLight ? 'bg-slate-100 border-slate-200 text-slate-700' : 'bg-slate-800/80 border-slate-700 text-slate-300'
                                                    }`}>
                                                        {secName}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {/* Bottom Status & Sync Bar */}
                                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                                        <div className="text-slate-400 dark:text-slate-500 font-medium text-[11px] flex items-center gap-1.5">
                                            <span className={`w-1.5 h-1.5 rounded-full ${msg.isError ? 'bg-rose-500' : 'bg-emerald-500 animate-pulse'}`}></span>
                                            <span>{msg.isError ? 'Copilot Request Error' : 'Studio Copilot Active'}</span>
                                            {msg.duration && (
                                                <>
                                                    <span>•</span>
                                                    <span className="font-mono text-[10px] text-slate-400">{msg.isError ? `Failed in ${msg.duration}` : `Parsed in ${msg.duration}`}</span>
                                                </>
                                            )}
                                        </div>

                                        {msg.isError ? (
                                            <div className="flex items-center gap-1 text-rose-600 dark:text-rose-400 font-semibold text-xs">
                                                <AlertTriangle className="w-4 h-4 text-rose-500" />
                                                <span>Not Synced</span>
                                            </div>
                                        ) : (
                                            <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold text-xs">
                                                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                                <span>Canvas Synced</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    }
                    return null;
                })}

                {/* Real-time processing indicator */}
                {isProcessing && (
                    <div className="flex flex-col space-y-1.5 my-2 animate-in fade-in duration-200">
                        <div className="flex items-center gap-1.5 text-xs text-slate-400 ml-1">
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-500" />
                            <span className="font-semibold text-slate-600 dark:text-slate-300">AuraBuild AI</span>
                            <span>•</span>
                            <span className="font-mono text-[11px] text-purple-500">processing request...</span>
                        </div>
                        <div className={`rounded-2xl border p-4 text-xs font-medium flex items-center gap-2.5 ${
                            isLight ? 'bg-slate-50 border-slate-200 text-slate-600' : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}>
                            <div className="w-2 h-2 rounded-full bg-blue-500 animate-ping"></div>
                            <span>Applying modifications and synchronizing canvas in real time...</span>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );

    const renderActivityLog = () => (
        <div className="flex-1 flex flex-col h-full min-h-0">
            <div className="flex items-center justify-between mb-3 border-b pb-2.5 border-slate-200 dark:border-slate-800 shrink-0">
                <div className="flex items-center gap-2">
                    <MessageSquare className={`w-4 h-4 ${isLight ? 'text-blue-600' : 'text-blue-400'}`} />
                    <span className={`text-[11px] font-black uppercase tracking-wider ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                        AI Chat & Logs
                    </span>
                </div>
                <button
                    type="button"
                    onClick={() => setShowRawTerminal(!showRawTerminal)}
                    title={showRawTerminal ? "View AI Chat" : "View Raw Logs"}
                    className="text-[10px] font-mono px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
                >
                    {showRawTerminal ? "Chat UI" : "Console Logs"}
                </button>
            </div>

            {showRawTerminal ? (
                <div ref={largeLogContainerRef} className={`flex-1 overflow-y-auto space-y-3 p-4 rounded-xl border shadow-inner text-xs font-mono custom-scrollbar ${isLight ? 'bg-slate-50 border-slate-200 text-slate-600' : 'bg-[#090A0F] border-slate-800 text-slate-400'}`}>
                    <div className="flex items-center gap-1.5 mb-4 opacity-50 pb-3 border-b border-slate-700/50 shrink-0">
                        <div className="w-2.5 h-2.5 rounded-full bg-red-500"></div>
                        <div className="w-2.5 h-2.5 rounded-full bg-yellow-500"></div>
                        <div className="w-2.5 h-2.5 rounded-full bg-green-500"></div>
                        <span className="ml-2 text-[10px] uppercase tracking-widest">Studio Terminal v2.1</span>
                    </div>
                    {terminalLogs && terminalLogs.map((log, i) => {
                        const urlRegex = /(https?:\/\/[^\s]+)/g;
                        const parts = log.text.split(urlRegex);
                        return (
                            <div key={i} className={`flex flex-col gap-1 ${
                                log.type === 'system' ? 'opacity-70' : log.type === 'success' ? 'text-emerald-400 font-bold' : log.type === 'error' ? 'text-red-400 font-bold' : log.type === 'user' ? (isLight ? 'text-blue-600 font-bold' : 'text-orange-400 font-bold') : 'italic opacity-50'
                            }`}>
                                <div className="flex items-start gap-3">
                                    <span className="opacity-50 select-none mt-0.5">{">"}</span>
                                    <span className="leading-relaxed whitespace-pre-wrap flex-1 break-all">
                                        {parts.map((part, index) => {
                                            if (part.match(urlRegex)) {
                                                return (
                                                    <span key={index} className="inline-flex items-center gap-1.5 break-all">
                                                        <a href={part} target="_blank" rel="noopener noreferrer" className="underline hover:text-white transition-colors">{part}</a>
                                                        <button 
                                                            onClick={(e) => { e.preventDefault(); navigator.clipboard.writeText(part); notify("Copied to clipboard!", "success"); }}
                                                            className="p-1 rounded-md bg-white/10 hover:bg-white/20 transition-all cursor-pointer inline-flex items-center"
                                                            title="Copy URL"
                                                        >
                                                            <Copy className="w-3 h-3 text-slate-300" />
                                                        </button>
                                                    </span>
                                                );
                                            }
                                            return <span key={index}>{part}</span>;
                                        })}
                                    </span>
                                </div>
                                {log.timestamp && (
                                    <span className="text-[9px] opacity-40 ml-5 font-sans tracking-widest uppercase">{log.timestamp}</span>
                                )}
                            </div>
                        );
                    })}
                </div>
            ) : (
                renderAiChat()
            )}
        </div>
    );

    const renderCodeExport = () => (
        <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500 ease-out">
            <div className="flex items-center justify-between mb-4 border-b pb-4 border-slate-800/50">
                <span className={`text-[11px] font-black uppercase tracking-widest flex items-center gap-2 ${isLight ? 'text-slate-800' : 'text-slate-200'}`}> <Globe className="w-4 h-4 text-cyan-500" /> Code Export Shell </span>
            </div>
            <p className={`text-[11px] leading-relaxed mb-4 p-3 rounded-xl border ${isLight ? 'text-cyan-800 bg-cyan-50 border-cyan-200' : 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20'}`}> 
                Deploy to edge or download your raw React source code. 
            </p>
            
            <div className="space-y-4 pt-2">
                <button 
                    disabled={isProcessing}
                    onClick={async () => {
                        setIsProcessing(true);
                        if (onExportZip) {
                            await onExportZip();
                            trackClientActivity("resume_exported", { format: "zip" });
                        }
                        setIsProcessing(false);
                    }}
                    className={`w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-xs font-bold transition-all duration-300 shadow-md cursor-pointer active:scale-95 hover:-translate-y-0.5 ${
                        isProcessing 
                            ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700 shadow-none' 
                            : (isLight ? 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:shadow-lg' : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700 hover:shadow-[0_4px_20px_rgba(0,0,0,0.3)]')
                    }`}
                >
                    {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} 
                    {isProcessing ? 'Packaging...' : 'Download Source (.zip)'}
                </button>

                <button 
                    disabled={isProcessing}
                    onClick={() => {
                        const pagesToExport = (pages && pages.length > 0) ? pages : [{ name: activePage || 'Home', sections }];
                        downloadPortfolioHtml({ 
                            pages: pagesToExport, 
                            activePage: activePage || 'Home', 
                            userData: userData || contextUserData 
                        });
                        trackClientActivity("resume_exported", { format: "html" });
                    }}
                    className={`w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-xs font-bold transition-all duration-300 shadow-md cursor-pointer active:scale-95 hover:-translate-y-0.5 ${
                        isLight ? 'bg-slate-100 border border-slate-300 text-slate-800 hover:bg-slate-200' : 'bg-slate-900 border border-slate-700 text-cyan-400 hover:bg-slate-850'
                    }`}
                >
                    <Download className="w-4 h-4 text-cyan-400" />
                    Download Standalone HTML (SEO Ready)
                </button>

                <div className="relative flex items-center py-2">
                    <div className="flex-grow border-t border-slate-700/50"></div>
                    <span className="flex-shrink-0 mx-4 text-slate-500 text-[10px] font-bold uppercase tracking-widest">Or</span>
                    <div className="flex-grow border-t border-slate-700/50"></div>
                </div>

                <button 
                    disabled={isProcessing}
                    onClick={async () => {
                        setIsProcessing(true);
                        setTerminalLogs(prev => [...prev, { type: "system", text: "[SYSTEM] Initiating production build sequence..." }]);
                        try {
                            if (onDeploy) await onDeploy(); 
                        } catch {
                            setTerminalLogs(prev => [...prev, { type: "error", text: "[ERROR] Deployment Pipeline Failed." }]);
                        } finally {
                            setIsProcessing(false);
                        }
                    }}
                    className={`w-full flex items-center justify-center gap-2 py-4 rounded-xl text-xs font-bold transition-all duration-300 shadow-lg cursor-pointer active:scale-95 hover:-translate-y-0.5 ${
                        isProcessing 
                            ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700 shadow-none' 
                            : (isLight ? 'bg-slate-900 text-white hover:bg-black shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]' : 'bg-gradient-to-b from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)] shadow-blue-900/20')
                    }`}
                >
                    {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />} 
                    {isProcessing ? 'Deploying to Edge...' : 'Deploy Animated Site'}
                </button>
            </div>
        </div>
    );

    const renderStructureBuilder = () => {
        const hasSections = sections && sections.length > 0;
        const isBlockSelected = hasSections && sections.some(s => s.id === activeSectionId);
        
        if (isBlockSelected) {
            return (
                <div className="flex flex-col items-center justify-center h-56 text-center px-6 animate-in fade-in zoom-in-95 duration-500 ease-out bg-slate-900/30 rounded-3xl border border-slate-800/50 shadow-inner">
                    <div className="relative mb-5">
                        <div className="absolute inset-0 bg-blue-500/20 blur-xl rounded-full animate-pulse"></div>
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center relative shadow-lg ${isLight ? 'bg-blue-50 border border-blue-100' : 'bg-gradient-to-b from-slate-800 to-slate-900 border border-slate-700'}`}>
                            <Settings className={`h-7 w-7 animate-[spin_4s_linear_infinite] ${isLight ? 'text-blue-500' : 'text-blue-400'}`} />
                        </div>
                    </div>
                    <h3 className={`text-sm font-black tracking-wide mb-2 ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>Block Selected</h3>
                    <p className={`text-[11px] leading-relaxed max-w-[220px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                        Edit the text directly by clicking on it in the main canvas to the left.
                    </p>
                </div>
            );
        }

        const quickInsertModules = [
            { label: "Hero Header", type: "hero", icon: Sparkles },
            { label: "About Bio", type: "about", icon: User },
            { label: "Education", type: "education", icon: GraduationCap },
            { label: "Skills Map", type: "skills", icon: Zap },
            { label: "Project Grid", type: "projects_grid", icon: Rocket },
            { label: "Contact Form", type: "contact", icon: Mail },
            { label: "Experience", type: "experience", icon: Briefcase },
            { label: "Services", type: "services", icon: Wrench },
            { label: "Testimonials", type: "testimonials", icon: MessageSquare },
            { label: "Certifications", type: "certifications", icon: Award },
            { label: "Achievements", type: "achievements", icon: Award },
            { label: "Key Stats", type: "stats", icon: BarChart3 },
            { label: "Blog", type: "blog", icon: BookOpen },
        ];

        return (
            <div className="flex-1 space-y-6 animate-in fade-in zoom-in-95 duration-500 ease-out">
                <div className="flex items-center gap-2 mb-4 border-b pb-4 border-slate-800/50">
                    <LayoutTemplate className={`w-4 h-4 ${isLight ? 'text-blue-600' : 'text-blue-400'}`} />
                    <span className={`text-[11px] font-black uppercase tracking-widest ${isLight ? 'text-slate-800' : 'text-slate-200'}`}> Structure Builder </span>
                </div>

                <div className="space-y-4">
                    <label className={`block text-[10px] font-bold uppercase tracking-wider ${isLight ? 'text-slate-500' : 'text-slate-400'}`}> Quick Insert Modules </label>
                    <div className="grid grid-cols-2 gap-2.5">
                        {quickInsertModules.map(block => {
                            const IconComponent = block.icon;
                            return (
                                <button
                                    key={block.type}
                                    type="button"
                                    onClick={() => onAddSection && onAddSection(block.type)}
                                    className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-2 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer group text-center ${
                                        isLight 
                                            ? 'bg-white border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 text-slate-700' 
                                            : 'bg-slate-900/60 backdrop-blur-md border-slate-800 hover:border-blue-500/60 hover:bg-slate-800/80 text-slate-300'
                                    }`}
                                >
                                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                                        isLight 
                                            ? 'bg-slate-100 group-hover:bg-blue-100 text-slate-600 group-hover:text-blue-600' 
                                            : 'bg-slate-800/80 group-hover:bg-blue-900/40 text-slate-400 group-hover:text-blue-400'
                                    }`}>
                                        <IconComponent className="w-4 h-4" />
                                    </div>
                                    <span className="text-[11px] font-medium tracking-tight leading-tight line-clamp-1">{block.label}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        );
    };

    const renderFrontpageTemplates = () => {
        const templates = [
            { id: "template1", name: "Minimalist Centered", visual: <div className="w-full h-20 bg-[#05050A] flex flex-col items-center justify-center gap-1"><div className="w-16 h-1.5 bg-white/80 rounded"></div><div className="w-10 h-1.5 bg-blue-500 rounded"></div></div> },
            { id: "template2", name: "Split Screen", visual: <div className="w-full h-20 flex"><div className="flex-1 bg-slate-900 flex flex-col items-end justify-center pr-2 gap-1"><div className="w-8 h-1 bg-white/80 rounded"></div><div className="w-6 h-1 bg-emerald-400 rounded"></div></div><div className="flex-1 bg-emerald-500/20 relative"><div className="absolute inset-2 bg-emerald-500/40 rounded-sm"></div></div></div> },
            { id: "template3", name: "Glassmorphism", visual: <div className="w-full h-20 bg-slate-900 relative flex items-center justify-center overflow-hidden"><div className="absolute w-12 h-12 bg-purple-500/50 rounded-full blur-md"></div><div className="w-16 h-10 bg-white/10 backdrop-blur-sm border border-white/20 rounded-md flex flex-col items-center justify-center gap-1"><div className="w-8 h-1 bg-white/80 rounded"></div></div></div> },
            { id: "template4", name: "Neo-Brutalism", visual: <div className="w-full h-20 bg-yellow-400 flex items-center justify-center"><div className="w-16 h-10 bg-white border-2 border-black shadow-[2px_2px_0px_rgba(0,0,0,1)] flex flex-col items-start justify-center pl-2 gap-1"><div className="w-8 h-1 bg-black rounded-none"></div></div></div> },
            { id: "template5", name: "Cyberpunk / Sci-Fi", visual: <div className="w-full h-20 bg-[#0B0C10] relative flex items-center justify-center overflow-hidden"><div className="absolute inset-x-0 bottom-2 h-[1px] bg-cyan-500/50"></div><div className="w-16 h-8 border border-pink-500/50 bg-pink-500/10 flex items-center justify-center skew-x-[-10deg]"><div className="w-8 h-1 bg-cyan-400 rounded-sm shadow-[0_0_5px_rgba(34,211,238,1)]"></div></div></div> },
            { id: "template6", name: "Bento Box Grid", visual: <div className="w-full h-20 bg-slate-100 p-2 grid grid-cols-2 grid-rows-2 gap-1"><div className="col-span-1 row-span-2 bg-white rounded-md border border-slate-200"></div><div className="bg-blue-500 rounded-md"></div><div className="bg-white rounded-md border border-slate-200"></div></div> },
            { id: "template7", name: "Elegant Serif", visual: <div className="w-full h-20 bg-[#F5F5F0] flex flex-col items-center justify-center gap-1 border-y border-slate-300"><div className="w-12 h-1.5 bg-slate-800 rounded-none"></div><div className="w-16 h-0.5 bg-slate-400 rounded-none"></div></div> },
            { id: "template8", name: "Dark Gradient Mesh", visual: <div className="w-full h-20 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-purple-900 via-slate-900 to-black flex items-center justify-center"><div className="w-12 h-2 bg-white/80 rounded-full shadow-[0_0_10px_rgba(255,255,255,0.5)]"></div></div> },
            { id: "template9", name: "Typography Hero", visual: <div className="w-full h-20 bg-white flex items-center justify-center"><div className="font-black text-slate-900 text-xs tracking-tighter scale-150 transform">HELLO.</div></div> },
            { id: "template10", name: "Card Flip 3D", visual: <div className="w-full h-20 bg-slate-900 flex items-center justify-center perspective-[500px]"><div className="w-12 h-16 bg-blue-600 rounded-md transform rotate-y-[30deg] rotate-x-[15deg] shadow-xl border border-blue-400/50"></div></div> },
            { id: "template11", name: "Wave / Organic", visual: <div className="w-full h-20 bg-slate-50 relative overflow-hidden"><div className="absolute inset-x-0 bottom-0 h-10 bg-blue-500 rounded-t-[100%]"></div><div className="absolute top-4 left-1/2 -translate-x-1/2 w-8 h-1.5 bg-slate-800 rounded-full"></div></div> },
            { id: "template12", name: "Particle Network", visual: <div className="w-full h-20 bg-black relative flex items-center justify-center"><div className="absolute w-1 h-1 bg-cyan-400 rounded-full top-3 left-4"></div><div className="absolute w-1 h-1 bg-cyan-400 rounded-full bottom-4 right-6"></div><div className="absolute w-1 h-1 bg-cyan-400 rounded-full top-5 right-4"></div><div className="w-8 h-8 rounded-full border border-cyan-500/30"></div></div> },
            { id: "template13", name: "Retro Arcade", visual: <div className="w-full h-20 bg-[#2b00ff] flex flex-col items-center justify-center gap-2"><div className="w-14 h-2 bg-[#ff00a0] rounded-none shadow-[2px_2px_0px_#000]"></div><div className="w-8 h-1.5 bg-[#00ff00] rounded-none shadow-[2px_2px_0px_#000]"></div></div> },
            { id: "template14", name: "Photography Focus", visual: <div className="w-full h-20 bg-slate-800 relative flex"><div className="flex-1 bg-slate-400"></div><div className="absolute inset-x-4 top-1/2 -translate-y-1/2 h-8 bg-white/90 backdrop-blur-sm flex items-center justify-center"><div className="w-10 h-1 bg-black/80 rounded-sm"></div></div></div> },
            { id: "template15", name: "3D Floating Elements", visual: <div className="w-full h-20 bg-slate-900 relative flex items-center justify-center"><div className="w-10 h-10 bg-rose-500 rounded-xl transform rotate-12 absolute -ml-6 -mt-2"></div><div className="w-10 h-10 bg-blue-500 rounded-full absolute ml-6 mt-4 opacity-80"></div><div className="w-14 h-8 bg-white/10 backdrop-blur-md border border-white/20 rounded-lg absolute z-10 flex items-center justify-center"><div className="w-6 h-1 bg-white/80 rounded"></div></div></div> },
            { id: "template16", name: "Editorial Magazine", visual: <div className="w-full h-20 bg-[#faf7f2] p-2.5 flex items-center gap-2 border-y border-stone-200"><div className="flex-1 space-y-1"><div className="w-10 h-1.5 bg-stone-900"></div><div className="w-7 h-1 bg-amber-800/70"></div></div><div className="w-8 h-12 bg-stone-300 border border-stone-400"></div></div> },
            { id: "template17", name: "Terminal Shell", visual: <div className="w-full h-20 bg-[#0b1016] p-2 flex flex-col justify-between border border-emerald-500/20"><div className="flex gap-1"><span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span><span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span><span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span></div><div className="space-y-1"><div className="w-12 h-1 bg-emerald-400 rounded-sm"></div><div className="w-8 h-1 bg-slate-400 rounded-sm"></div></div></div> },
            { id: "template18", name: "Swiss Grid Architect", visual: <div className="w-full h-20 bg-white grid grid-cols-3 border-y border-neutral-300"><div className="col-span-2 border-r border-neutral-300 p-2 flex flex-col justify-between"><div className="w-3 h-1.5 bg-red-600"></div><div className="w-10 h-2 bg-neutral-900"></div></div><div className="bg-neutral-100"></div></div> },
            { id: "template19", name: "Gradient Aurora Glass", visual: <div className="w-full h-20 bg-slate-950 relative flex items-center justify-center overflow-hidden"><div className="w-10 h-10 bg-indigo-500/40 rounded-full blur-md -ml-6"></div><div className="w-10 h-10 bg-cyan-500/30 rounded-full blur-md ml-6"></div><div className="w-16 h-10 rounded-lg bg-white/10 border border-white/20 absolute flex items-center justify-center"><div className="w-8 h-1 bg-white/80 rounded"></div></div></div> },
            { id: "template20", name: "Minimalist Resume Sheet", visual: <div className="w-full h-20 bg-slate-100 p-2 flex items-center justify-center"><div className="w-16 h-14 bg-white rounded border border-slate-200 p-1.5 space-y-1"><div className="w-8 h-1.5 bg-slate-800 rounded"></div><div className="w-10 h-1 bg-indigo-500 rounded"></div><div className="w-12 h-1 bg-slate-300 rounded"></div></div></div> },
            { id: "template21", name: "Dark Monolith", visual: <div className="w-full h-20 bg-[#0a0a0a] p-2.5 flex items-end justify-between"><div className="space-y-1"><div className="w-10 h-2 bg-white"></div><div className="w-8 h-1.5 bg-zinc-600"></div></div><div className="w-6 h-10 bg-zinc-800 rounded-sm"></div></div> },
            { id: "template22", name: "Research Academic", visual: <div className="w-full h-20 bg-[#f8fafc] grid grid-cols-3"><div className="bg-slate-900 p-1.5 flex items-end"><div className="w-5 h-1 bg-amber-300"></div></div><div className="col-span-2 p-2 flex flex-col justify-center gap-1"><div className="w-12 h-1.5 bg-slate-800"></div><div className="w-9 h-1 bg-indigo-600"></div></div></div> },
        ];
        
        const currentTemplate = userData?.frontpageTemplate || "template1";

        return (
            <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500 ease-out pb-20">
                <div className="flex items-center justify-between mb-4 border-b pb-4 border-slate-800/50">
                    <span className={`text-[11px] font-black uppercase tracking-widest flex items-center gap-2 ${isLight ? 'text-slate-800' : 'text-slate-200'}`}> 
                        <LayoutTemplate className="w-4 h-4 text-blue-500" /> {templates.length} Frontpage Layouts
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> Live on Canvas
                    </span>
                </div>
                <p className={`text-[10px] leading-relaxed mb-4 ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                    Select a visually stunning introductory landing page for your generated portfolio.
                </p>
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                    {templates.map(tpl => (
                        <button
                            key={tpl.id}
                            onClick={() => onTemplateChange && onTemplateChange(tpl.id)}
                            className={`rounded-2xl border overflow-hidden flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-xl cursor-pointer group ${
                                currentTemplate === tpl.id
                                    ? (isLight ? 'border-blue-500 shadow-[0_4px_20px_rgba(37,99,235,0.2)] ring-2 ring-blue-500' : 'border-blue-500 shadow-[0_4px_20px_rgba(59,130,246,0.4)] ring-2 ring-blue-500')
                                    : (isLight ? 'border-slate-200 hover:border-blue-300 bg-white' : 'border-slate-800 hover:border-blue-500/50 bg-slate-900/40')
                            }`}
                        >
                            {tpl.visual}
                            <div className={`p-2.5 sm:p-3 w-full flex items-center justify-between ${currentTemplate === tpl.id ? (isLight ? 'bg-blue-50' : 'bg-blue-900/30') : ''}`}>
                                <span className={`text-[10px] font-bold tracking-wide truncate ${currentTemplate === tpl.id ? (isLight ? 'text-blue-700' : 'text-blue-400') : (isLight ? 'text-slate-700' : 'text-slate-300')}`}>{tpl.name}</span>
                                {currentTemplate === tpl.id && <CheckCircle2 className="w-4 h-4 text-blue-500 shrink-0" />}
                            </div>
                        </button>
                    ))}
                </div>
            </div>
        );
    };

    const activeSectionObj = (sections || []).find((s) => s.id === activeSectionId) || null;
    const isSpecializedTool = Boolean(activeTool && activeTool !== "structure" && activeTool !== "activity_log");

    const INSPECTOR_TABS = [
        { id: "content", label: "Content", icon: Sliders },
        { id: "design", label: "Design", icon: Palette },
        { id: "layout", label: "Layout", icon: Columns },
        { id: "responsive", label: "Device", icon: MonitorSmartphone },
        { id: "ai", label: "AI", icon: Sparkles },
    ];

    return (
        <div className={`h-full w-full flex flex-col transition-colors duration-500 ${isSystem ? 'bg-[#0c051a]/95 backdrop-blur-2xl' : (isLight ? 'bg-slate-50/50 backdrop-blur-xl' : 'bg-[#0B0C10]/80 backdrop-blur-2xl')}`}>
            {/* Top Inspector / Studio Header */}
            <div className={`px-2.5 sm:px-3 py-2 border-b shrink-0 space-y-2 min-w-0 ${
                isSystem
                    ? 'border-[#7c00ff]/30 bg-[#0e0720]/90 backdrop-blur-xl'
                    : (isLight ? 'border-slate-200/90 bg-white/90 backdrop-blur-xl' : 'border-white/10 bg-[#0b0f19]/90 backdrop-blur-xl')
            }`}>
                <div className="flex items-center justify-between gap-1.5 min-w-0">
                    <div className={`flex items-center p-0.5 rounded-xl border text-xs font-semibold min-w-0 flex-1 ${
                        isSystem
                            ? 'border-[#7c00ff]/30 bg-[#120826]/90'
                            : (isLight ? 'border-slate-200 bg-slate-100/90' : 'border-slate-800/80 bg-slate-900/80')
                    }`}>
                        <button
                            type="button"
                            onClick={() => {
                                setStudioViewMode('tool');
                                if (onSelectTool) onSelectTool('structure');
                            }}
                            className={`flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg transition-all cursor-pointer text-[11px] whitespace-nowrap ${
                                !isSpecializedTool && effectiveStudioViewMode !== 'chat'
                                    ? (isLight ? 'bg-white text-indigo-700 shadow-xs font-bold' : 'bg-indigo-600 text-white shadow-xs font-bold')
                                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                            }`}
                        >
                            <Sliders className="w-3 h-3 shrink-0" />
                            <span>Inspector</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setStudioViewMode('chat');
                                if (onSelectTool) onSelectTool('activity_log');
                            }}
                            className={`flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg transition-all cursor-pointer text-[11px] whitespace-nowrap ${
                                effectiveStudioViewMode === 'chat'
                                    ? (isLight ? 'bg-white text-indigo-700 shadow-xs font-bold' : 'bg-indigo-600 text-white shadow-xs font-bold')
                                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                            }`}
                        >
                            <MessageSquare className="w-3 h-3 shrink-0" />
                            <span>AI Chat</span>
                        </button>
                        {isSpecializedTool && (
                            <span className={`px-2 py-1 rounded-lg text-[10px] font-bold truncate ${
                                isLight ? 'bg-indigo-50 text-indigo-700' : 'bg-indigo-500/20 text-indigo-300'
                            }`}>
                                {({
                                    generator: 'Generator',
                                    matcher: 'Matcher',
                                    impact: 'Impact',
                                    palette: 'Palette',
                                    image: 'Media',
                                    seo_pitch: 'SEO',
                                    templates: 'Templates',
                                    export: 'Export'
                                })[activeTool] || 'Tool'}
                            </span>
                        )}
                    </div>

                    {onClose && (
                        <button
                            type="button"
                            onClick={onClose}
                            title="Close Inspector Panel"
                            className={`p-1.5 rounded-xl transition-all cursor-pointer flex items-center border shrink-0 ${
                                isLight
                                    ? 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-600'
                                    : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-400 hover:text-white'
                            }`}
                            aria-label="Close Studio Panel"
                        >
                            <X className="w-3.5 h-3.5 shrink-0" />
                        </button>
                    )}
                </div>

                {/* 5-Tab Contextual Inspector Bar */}
                {!isSpecializedTool && effectiveStudioViewMode !== 'chat' && (
                    <div className="space-y-1.5">
                        <div className="grid grid-cols-5 gap-1">
                            {INSPECTOR_TABS.map((tab) => {
                                const Icon = tab.icon;
                                const active = activeInspectorTab === tab.id;
                                return (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => setInspectorTab(tab.id)}
                                        className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-lg border text-[10px] font-semibold transition-colors cursor-pointer ${
                                            active
                                                ? isLight
                                                    ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                                                    : 'bg-indigo-600/25 border-indigo-500/50 text-indigo-300'
                                                : isLight
                                                    ? 'bg-white border-slate-200/80 text-slate-500 hover:text-slate-800'
                                                    : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:text-slate-200'
                                        }`}
                                    >
                                        <Icon className="w-3 h-3 shrink-0" />
                                        <span className="truncate">{tab.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                        <div className="flex items-center justify-between gap-2 px-1">
                            <span className={`text-[10px] truncate ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                                {activeSectionObj
                                    ? `Target: ${getSectionDisplayName(activeSectionObj)}`
                                    : 'Portfolio & Theme Properties'}
                            </span>
                            {activeSectionObj && (
                                <button
                                    type="button"
                                    onClick={() => setActiveHighlightSection(null)}
                                    className="text-[10px] text-indigo-400 hover:underline cursor-pointer shrink-0"
                                >
                                    Deselect
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {isSpecializedTool && (
                    <button
                        type="button"
                        onClick={() => onSelectTool && onSelectTool('structure')}
                        className={`w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg border text-[11px] font-medium cursor-pointer ${
                            isLight
                                ? 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                                : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-800'
                        }`}
                    >
                        <ArrowLeft className="w-3 h-3" />
                        <span>Back to Contextual Inspector</span>
                    </button>
                )}
            </div>

            <div className="flex-1 flex flex-col overflow-y-auto p-3.5 sm:p-4 custom-scrollbar overflow-x-hidden min-h-0">
                {effectiveStudioViewMode === "chat" ? (
                    renderActivityLog()
                ) : isSpecializedTool ? (
                    <>
                        {activeTool === "generator" && renderContentGenerator()}
                        {activeTool === "matcher" && renderRoleMatcher()}
                        {activeTool === "impact" && renderImpactQuantifier()}
                        {activeTool === "palette" && renderPaletteStudio()}
                        {activeTool === "image" && renderImageCustomizer()}
                        {activeTool === "seo_pitch" && renderSeoAndPitch()}
                        {activeTool === "templates" && renderFrontpageTemplates()}
                        {activeTool === "export" && renderCodeExport()}
                    </>
                ) : (
                    <>
                        {activeInspectorTab === "content" && (
                            activeSectionObj ? (
                                <SectionContentInspector
                                    section={activeSectionObj}
                                    isLight={isLight}
                                    onUpdateContent={onUpdateSectionContent}
                                    onToggleLocked={handleToggleSectionLocked}
                                    onRenameSection={handleRenameSection}
                                />
                            ) : (
                                renderStructureBuilder()
                            )
                        )}
                        {activeInspectorTab === "design" && (
                            <SectionDesignInspector
                                section={activeSectionObj}
                                isLight={isLight}
                                activeTheme={activeTheme}
                                onThemeChange={onThemeChange}
                                activeFont={activeFont}
                                onUpdateFont={onUpdateFont}
                                globalBg={globalBg}
                                onUpdateGlobalBg={onUpdateGlobalBg}
                                frontpageTemplate={userData?.frontpageTemplate || contextUserData?.frontpageTemplate}
                                onTemplateChange={onTemplateChange}
                                customFontSize={customFontSize}
                                setCustomFontSize={setCustomFontSize}
                                customAccentColor={customAccentColor}
                                setCustomAccentColor={setCustomAccentColor}
                                buttonStyle={buttonStyle}
                                setButtonStyle={setButtonStyle}
                                sectionSpacing={sectionSpacing}
                                setSectionSpacing={setSectionSpacing}
                                onUpdateSectionEditorMeta={handleUpdateSectionEditorMeta}
                                onUpdateSectionContent={onUpdateSectionContent}
                            />
                        )}
                        {activeInspectorTab === "layout" && (
                            <SectionLayoutInspector
                                section={activeSectionObj}
                                isLight={isLight}
                                onUpdateSectionEditorMeta={handleUpdateSectionEditorMeta}
                            />
                        )}
                        {activeInspectorTab === "responsive" && (
                            <SectionResponsiveInspector
                                section={activeSectionObj}
                                isLight={isLight}
                                canvasViewport={canvasViewport}
                                onSetCanvasViewport={onSetCanvasViewport}
                                onUpdateSectionEditorMeta={handleUpdateSectionEditorMeta}
                                onToggleHidden={handleToggleSectionHidden}
                            />
                        )}
                        {activeInspectorTab === "ai" && (
                            <SectionAIInspector
                                section={activeSectionObj}
                                activePageName={activePage}
                                isLight={isLight}
                                onApplySectionData={(sectionId, updatedContent) => {
                                    const targetSec = (sections || []).find((s) => s.id === sectionId);
                                    const preservedEditor = targetSec?.content_data?._editor;
                                    Object.entries(updatedContent || {}).forEach(([field, val]) => {
                                        if (field !== "_editor" && onUpdateSectionContent) {
                                            onUpdateSectionContent(sectionId, field, val);
                                        }
                                    });
                                    if (preservedEditor && onUpdateSectionContent) {
                                        onUpdateSectionContent(sectionId, "_editor", preservedEditor);
                                    }
                                }}
                                onOpenAiTool={(toolKey) => {
                                    if (!onSelectTool) return;
                                    if (toolKey === "chat") {
                                        setStudioViewMode("chat");
                                        onSelectTool("activity_log");
                                    } else {
                                        setStudioViewMode("tool");
                                        onSelectTool(toolKey);
                                    }
                                }}
                            />
                        )}
                    </>
                )}
            </div>

            {/* AI Copilot Response Bar (Smooth Sleek Design) */}
            <div className={`shrink-0 border-t p-2.5 sm:p-3.5 pb-3 sm:pb-3.5 mb-[env(safe-area-inset-bottom,0px)] flex flex-col gap-1.5 sm:gap-2 z-10 transition-colors duration-300 ${
                isSystem 
                    ? 'border-[#7c00ff]/20 bg-[#0e0720]/95 backdrop-blur-2xl' 
                    : isLight 
                        ? 'border-slate-200/80 bg-white/95 backdrop-blur-xl' 
                        : 'border-white/10 bg-[#0b0f19]/95 backdrop-blur-2xl'
            }`}>
                <form 
                    onSubmit={handleSendMessage} 
                    className={`relative flex items-center w-full rounded-2xl px-2 py-1 sm:py-1.5 transition-all duration-200 border ${
                        isSystem 
                            ? 'bg-[#150a2e]/90 border-[#7c00ff]/30 focus-within:border-[#7c00ff]/70 shadow-[0_2px_12px_rgba(124,0,255,0.12)]' 
                            : isLight 
                                ? 'bg-white border-slate-200/90 shadow-sm focus-within:border-blue-400 focus-within:shadow-[0_4px_16px_rgba(37,99,235,0.08)]' 
                                : 'bg-[#0f172a] border-slate-800 shadow-sm focus-within:border-blue-500/60 focus-within:shadow-[0_4px_16px_rgba(59,130,246,0.12)]'
                    }`}
                >
                    <input
                        type="file"
                        ref={chatFileInputRef}
                        className="hidden"
                        accept=".pdf,.docx,.txt,image/*"
                        onChange={handleChatFileUpload}
                    />

                    <button
                        type="button"
                        onClick={() => chatFileInputRef.current?.click()}
                        title="Attach Document or Image"
                        className={`p-1.5 sm:p-2 rounded-xl transition-all duration-200 cursor-pointer flex items-center justify-center shrink-0 ${
                            isSystem 
                                ? 'text-purple-300/70 hover:text-purple-200 hover:bg-[#7c00ff]/20' 
                                : isLight 
                                    ? 'text-slate-400 hover:text-blue-600 hover:bg-slate-100' 
                                    : 'text-slate-400 hover:text-blue-400 hover:bg-white/5'
                        }`}
                    >
                        <Paperclip className="w-4 h-4" />
                    </button>

                    <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Ask AI Studio to edit or restyle..."
                        disabled={isProcessing}
                        className={`w-full text-xs sm:text-[13px] px-2 py-1 sm:py-1.5 outline-none bg-transparent font-medium border-0 ring-0 focus:ring-0 focus:outline-none transition-colors ${
                            isSystem 
                                ? 'text-slate-100 placeholder-purple-300/40' 
                                : isLight 
                                    ? 'text-slate-800 placeholder-slate-400' 
                                    : 'text-slate-200 placeholder-slate-500'
                        }`}
                    />

                    <button 
                        type="submit" 
                        disabled={isProcessing || !chatInput.trim()}
                        title="Send to AI Studio"
                        className={`p-1.5 sm:p-2 rounded-xl transition-all duration-200 cursor-pointer flex items-center justify-center shrink-0 ${
                            chatInput.trim()
                                ? (isSystem 
                                    ? 'bg-gradient-to-r from-[#7c00ff] to-[#a855f7] text-white shadow-md shadow-purple-900/40 hover:scale-105 active:scale-95' 
                                    : 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-900/40 hover:scale-105 active:scale-95')
                                : (isSystem
                                    ? 'text-purple-400/40 hover:text-purple-300/60'
                                    : isLight 
                                        ? 'text-slate-300 hover:text-slate-400' 
                                        : 'text-slate-600 hover:text-slate-400')
                        } ${isProcessing ? 'opacity-80 cursor-wait' : ''}`}
                    >
                        {isProcessing ? (
                            <Loader2 className="w-4 h-4 animate-spin text-white" />
                        ) : (
                            <Send className="w-4 h-4" />
                        )}
                    </button>
                </form>

                {/* Subtext info */}
                <div className="flex items-center justify-between px-1.5 text-[10px]">
                    <span className="flex items-center gap-1.5 text-slate-400">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                        <span className="font-semibold tracking-tight">AuraBuild AI Studio</span>
                    </span>
                    <span className="text-[9px] uppercase tracking-wider text-slate-400/60 font-mono">
                        Press ↵ to send
                    </span>
                </div>
            </div>
        </div>
    );
}

export default memo(RightSidebar);
