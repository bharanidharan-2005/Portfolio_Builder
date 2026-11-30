import { useState, createContext, useContext, useEffect, useRef } from "react";
import { notify } from "../toast";
import { sendContactForm } from "../utils/contactUtils";
import { getRoleImage } from "../utils/constants";
import { downloadPortfolioPdf } from "../utils/downloadResumePdf";
import EditableText from "./EditableText";
import { PORTFOLIO_THEMES } from "./themes";
import { motion } from "framer-motion";
import { HeroParticles } from "./HeroParticles";
import { GitHubCalendar } from 'react-github-calendar';
import { WorkspaceContext } from "../context/WorkspaceContext";
import { getSkillIconUrl, getFallbackLucideIcon } from "../utils/skillIcons";
import {
    buildButtonShapeClass,
    buildGridColumnsClass,
    buildHeadingWeightClass,
    buildInnerMaxWidthClass,
    buildResponsiveVisibilityClasses,
    buildSectionPaddingYClass,
    buildSectionStyleClasses,
    getSectionEditorMeta,
} from "../utils/editorConfig";
import { X, Sparkles } from "lucide-react";

const PortfolioRenderContext = createContext({ isPreview: false, locked: false });

function TextElement({ value, placeholder, onCommit, multiline = false, as = 'span', className = '' }) {
    const { isPreview, locked } = useContext(PortfolioRenderContext);
    if (isPreview) {
        if (!value) return null;
        const Tag = as;
        return (
            <Tag className={`inline-block w-full max-w-full min-w-0 break-words ${multiline ? "whitespace-pre-wrap" : ""} ${className}`}>
                {value}
            </Tag>
        );
    }
    return (
        <div className={`inline-block w-full max-w-full min-w-0 break-words ${multiline ? "whitespace-normal" : ""} ${className}`}>
            <EditableText as={as} value={value} placeholder={placeholder} onCommit={onCommit} multiline={multiline} disabled={locked} />
        </div>
    );
}

// --- Subdued Premium Animation Configurations ---
const springTransition = { type: "spring", stiffness: 250, damping: 25 };

const fadeUpConfig = {
    initial: { opacity: 0, y: 20, scale: 0.99 },
    whileInView: { opacity: 1, y: 0, scale: 1 },
    viewport: { once: false, margin: "-40px", amount: 0.1 },
    transition: { ...springTransition, duration: 0.4 }
};

const staggerContainer = {
    hidden: { opacity: 0 },
    show: {
        opacity: 1,
        transition: { staggerChildren: 0.1, delayChildren: 0.05 }
    }
};

const staggerItem = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0, transition: springTransition }
};

export default function RenderPageContent({ section, portfolioTheme, sections, onInlineEdit, isPreview = false, aiSuggestionPreview = null }) {
    const [openMenu, setOpenMenu] = useState(null);
    const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
    const [cName, setCName] = useState("");
    const [cEmail, setCEmail] = useState("");
    const [cMessage, setCMessage] = useState("");
    const [cSending, setCSending] = useState(false);
    const heroMenusRef = useRef(null);

    useEffect(() => {
        if (!openMenu) return;
        const onDocClick = (e) => {
            if (heroMenusRef.current && !heroMenusRef.current.contains(e.target)) {
                setOpenMenu(null);
            }
        };
        const onKey = (e) => {
            if (e.key === "Escape") setOpenMenu(null);
        };
        document.addEventListener("mousedown", onDocClick);
        window.addEventListener("keydown", onKey);
        return () => {
            document.removeEventListener("mousedown", onDocClick);
            window.removeEventListener("keydown", onKey);
        };
    }, [openMenu]);

    const workspace = useContext(WorkspaceContext);
    const customFontSz = workspace?.customFontSize || "base";
    const customAccent = workspace?.customAccentColor || null;
    const globalButtonStyle = workspace?.buttonStyle || "rounded";
    const globalSectionSpacing = workspace?.sectionSpacing || "normal";

    const sectionId = section?.id;
    const rawSideImage = section?.content_data?.customSideImage;
    const rawHideSideImage = section?.content_data?.hideSideImage;
    const prevCustomImageRef = useRef(rawSideImage);

    useEffect(() => {
        if (!isPreview && onInlineEdit && sectionId) {
            if (rawSideImage && rawSideImage !== prevCustomImageRef.current) {
                if (rawHideSideImage === true || String(rawHideSideImage).toLowerCase() === 'true') {
                    onInlineEdit(sectionId, 'hideSideImage', false);
                }
            }
        }
        prevCustomImageRef.current = rawSideImage;
    }, [rawSideImage, rawHideSideImage, onInlineEdit, isPreview, sectionId]);

    if (!section) return null;

    const currentType = (section.section_type || "").toLowerCase().trim();
    const data = section.content_data || {};
    const customSideImage = data.customSideImage || null;
    const editorMeta = getSectionEditorMeta(section);

    // Strictly hide hidden sections on live preview / published portfolio
    if (isPreview && editorMeta.hidden) {
        return null;
    }

    const sectionAccent = editorMeta.design?.accentOverride || customAccent;
    const sectionStyleClasses = buildSectionStyleClasses(editorMeta, globalSectionSpacing);
    const responsiveVisibilityClass = buildResponsiveVisibilityClasses(editorMeta.responsive, isPreview);
    const headingWeightOverride = buildHeadingWeightClass(editorMeta.design?.headingWeight);
    const btnShapeClass = buildButtonShapeClass(globalButtonStyle);
    const layoutAlign = editorMeta.layout?.alignment || "default";
    const isLeftAlign = layoutAlign === "left";
    const isCenterAlign = layoutAlign === "center";
    const sectionTextAlignClass = isLeftAlign ? "text-left" : isCenterAlign ? "text-center" : "";
    const headingRowAlignClass = isLeftAlign ? "justify-start text-left" : "justify-center text-center";
    const headingTextAlignClass = isLeftAlign ? "text-left" : "text-center";
    const innerWidthDefault6xl = buildInnerMaxWidthClass(editorMeta.layout?.maxWidth, "max-w-6xl mx-auto");
    const innerWidthDefault5xl = buildInnerMaxWidthClass(editorMeta.layout?.maxWidth, "max-w-5xl mx-auto");
    const innerWidthDefault4xl = buildInnerMaxWidthClass(editorMeta.layout?.maxWidth, "max-w-4xl mx-auto");
    const sectionPaddingStd = buildSectionPaddingYClass(editorMeta.layout?.paddingY, "py-8 sm:py-12 md:py-16");
    const sectionPaddingTall = buildSectionPaddingYClass(editorMeta.layout?.paddingY, "py-8 sm:py-16 md:py-24");
    const projectCols = Number(editorMeta.layout?.columns) || 2;
    const sectionBgImageStyle = data.backgroundImage
        ? {
            backgroundImage: `linear-gradient(rgba(8,13,28,0.68), rgba(8,13,28,0.68)), url(${data.backgroundImage})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
        }
        : undefined;

    // --- Dynamic Theme Integration ---
    const themeDef = PORTFOLIO_THEMES[portfolioTheme] || PORTFOLIO_THEMES.modern_glass || {};
    const hasGlobalBg = Boolean(workspace?.globalBg);
    const isLightCanvas = Boolean(themeDef.isLight) && !hasGlobalBg && !data.backgroundImage;

    // Apply Font Size Modifier
    const fontSizeMap = {
        "sm": "text-sm",
        "base": "text-base",
        "lg": "text-lg",
        "xl": "text-xl"
    };
    const fontSzClass = fontSizeMap[customFontSz] || "text-base";

    const useScrimDarkFallback = Boolean(themeDef.isLight) && (hasGlobalBg || Boolean(data.backgroundImage));
    const borderClass = useScrimDarkFallback ? "border-white/15" : (themeDef.border || "border-white/5");
    const innerBorderClass = borderClass.split(' ').find(c => c.startsWith('border-')) || "border-white/5";

    // Subdued premium aesthetic defaults (inline style fallback prevents Tailwind JIT missing dynamic hex colors)
    const accentText = useScrimDarkFallback ? "text-blue-400" : (themeDef.accentText || "text-blue-400");
    const accentBg = useScrimDarkFallback ? "bg-blue-600" : (themeDef.accentBg || "bg-blue-600");
    const accentTextStyle = sectionAccent ? { color: sectionAccent } : undefined;
    const accentBgStyle = sectionAccent ? { backgroundColor: sectionAccent } : undefined;
    const textPrimary = useScrimDarkFallback ? "text-slate-50" : (themeDef.textPrimary || "text-slate-50");
    const textSecondary = useScrimDarkFallback ? "text-slate-300" : (themeDef.textSecondary || "text-slate-400");
    const placeholderClass = useScrimDarkFallback ? "placeholder-slate-400" : (themeDef.placeholderClass || (isLightCanvas ? "placeholder-slate-400" : "placeholder-slate-500"));
    const cardBg = useScrimDarkFallback ? "bg-slate-900/70 border border-white/15 backdrop-blur-xl" : (themeDef.cardBg || "bg-white/[0.02] backdrop-blur-2xl");
    const trackBg = useScrimDarkFallback ? "bg-slate-900/80 border border-white/15" : (themeDef.trackBg || "bg-white/[0.03]");
    const trackBgLight = useScrimDarkFallback ? "bg-slate-900/60" : (themeDef.trackBgLight || "bg-white/[0.01]");
    const badgeClass = `${useScrimDarkFallback ? 'bg-slate-900/80 border-white/20 text-slate-200' : `${themeDef.badgeBg || trackBg} ${themeDef.badgeText || (isLightCanvas ? 'text-slate-800' : 'text-slate-300')}`} border ${innerBorderClass} shadow-sm backdrop-blur-md font-mono text-xs`;

    // Inline text elements now use the top-level TextElement component via PortfolioRenderContext.

    // Determine globally if the side image is explicitly hidden by the AI
    const isImageHidden = data.hideSideImage === true || String(data.hideSideImage).toLowerCase() === 'true';

    // --- Data Mutation Helpers ---
    const updateScalar = (key, value) => {
        if (onInlineEdit && !isPreview) onInlineEdit(section.id, key, value);
    };

    const updateArrayItem = (key, index, field, value) => {
        if (!onInlineEdit || isPreview) return;
        const list = (data[key] || []).map((item, i) =>
            i === index ? {...item, [field]: value } : item
        );
        onInlineEdit(section.id, key, list);
    };

    const addArrayItem = (key, defaultItem) => {
        if (!onInlineEdit || isPreview) return;
        const list = [...(data[key] || []), defaultItem];
        onInlineEdit(section.id, key, list);
    };

    const removeArrayItem = (key, index) => {
        if (!onInlineEdit || isPreview) return;
        const list = (data[key] || []).filter((_, i) => i !== index);
        onInlineEdit(section.id, key, list);
    };

    // --- SUBMIT CONTACT FIX ---
    const submitContact = async(e) => {
        e.preventDefault();
        
        // BUG FIX: Forms should ONLY be submittable in Preview Mode / Live Website
        if (!isPreview) {
            return notify("Form submissions are disabled inside the editor. Please test this in Live Preview.", 'info');
        }
        
        if (!cName.trim() || !cEmail.trim() || !cMessage.trim()) {
            notify("Please fill in your name, email and message.", 'error');
            return;
        }
        
        setCSending(true);
        const result = await sendContactForm({ 
            name: cName, 
            email: cEmail, 
            message: cMessage,
            owner_email: data.email || "" // Passing the portfolio owner's email so the backend knows who to notify
        });

        if (result.success) {
            notify("Message sent! The owner will be notified.", 'success');
            setCName(""); setCEmail(""); setCMessage("");
        } else {
            notify(result.error, 'error');
        }
        setCSending(false);
    };

    const openExternal = (url) => {
        const targetUrl = url.startsWith("http") ? url : `https://${url}`;
        window.open(targetUrl, "_blank", "noopener,noreferrer");
    };

    const heroProjects = [];
    if (Array.isArray(sections)) {
        const pg = sections.find((s) => { const st = (s.section_type || "").toLowerCase().trim(); return st === "projects_grid" || st === "projects"; });
        if (pg && pg.content_data && pg.content_data.projects) {
            heroProjects.push(...pg.content_data.projects);
        }
    }

    const heroLiveOptions = [];
    if (data.liveUrl) heroLiveOptions.push({ label: "Live Website", url: data.liveUrl });
    if (data.github) heroLiveOptions.push({ label: "GitHub", url: data.github });
    if (data.linkedin) heroLiveOptions.push({ label: "LinkedIn", url: data.linkedin });

    const heroDesignOptions = [];
    if (data.designUrl) heroDesignOptions.push({ label: "Design Repository", url: data.designUrl });
    heroProjects.forEach((project) => {
        heroDesignOptions.push({ label: project.title || "Untitled Project", url: project.projectUrl });
    });

    // Check if this section has an active AI Suggestion
    const hasAiSuggestion = aiSuggestionPreview && String(aiSuggestionPreview.targetSectionId) === String(section.id);

    return (
        <PortfolioRenderContext.Provider value={{ isPreview, locked: editorMeta.locked }}>
        <div
            style={sectionBgImageStyle}
            className={`w-full relative ${fontSzClass} ${sectionStyleClasses} ${responsiveVisibilityClass} ${headingWeightOverride} ${isPreview ? '' : 'group/section'} hover:z-[90] focus-within:z-[90] ${openMenu ? 'z-[90]' : 'z-10'}`}
        >
            {/* AI Suggestion Overlay */}
            {hasAiSuggestion && !isPreview && (
                <div className="absolute inset-0 z-[100] pointer-events-none p-4 animate-in fade-in zoom-in-95 duration-500">
                    <div className="w-full h-full rounded-[2rem] border-2 border-blue-500/50 bg-blue-900/10 backdrop-blur-[2px] flex items-center justify-center">
                        <div className="bg-slate-900/95 border border-blue-500/50 shadow-2xl p-6 rounded-2xl pointer-events-auto max-w-lg text-center backdrop-blur-xl">
                            <h4 className="text-blue-400 font-bold mb-2 flex items-center justify-center gap-2">
                                <Sparkles className="w-4 h-4" /> AI Suggestion: {aiSuggestionPreview.actionTitle || "Content Update"}
                            </h4>
                            <p className="text-sm text-slate-300 mb-4 whitespace-pre-wrap text-left bg-black/40 p-3 rounded-lg border border-slate-700 max-h-40 overflow-y-auto custom-scrollbar">
                                {aiSuggestionPreview.suggestedContent}
                            </p>
                            <div className="text-xs text-slate-500">
                                Review in the Right Panel to Apply or Cancel
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* 1. HERO SECTION */}
            {currentType === "hero" && (() => {
                const shouldCenterHero = isCenterAlign || (!isLeftAlign && (isImageHidden || !data.heroImage));
                const heroTextCls = isCenterAlign
                    ? 'mx-auto text-center'
                    : isLeftAlign
                        ? 'mx-0 text-left'
                        : shouldCenterHero
                            ? 'mx-auto text-center'
                            : 'mx-auto lg:mx-0 text-center lg:text-left';

                return (
                <motion.div 
                    {...fadeUpConfig}
                    className={`${sectionPaddingStd} px-4 sm:px-8 md:px-12 relative rounded-3xl bg-transparent overflow-visible`}
                >
                    <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-3xl">
                        <HeroParticles isDark={!isLightCanvas} />
                    </div>
                    
                    <div className={`relative z-10 w-full ${innerWidthDefault6xl} flex flex-col-reverse lg:flex-row items-center justify-between gap-8 sm:gap-10 lg:gap-8 xl:gap-12 min-w-0 ${shouldCenterHero ? 'justify-center' : ''}`}>
                        
                        {/* LEFT COLUMN: TEXT */}
                        <div className={`flex-1 min-w-0 space-y-5 sm:space-y-6 flex flex-col w-full ${isCenterAlign ? 'items-center text-center max-w-4xl' : isLeftAlign ? 'items-start text-left' : shouldCenterHero ? 'items-center text-center max-w-4xl' : 'items-center lg:items-start text-center lg:text-left'}`}>
                            
                            {/* Status Indicator */}
                            <motion.div 
                                initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }}
                                className={`inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs font-bold ${borderClass} border shadow-sm ${cardBg} backdrop-blur-md`}
                            >
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                                <span className={textSecondary}>Open to opportunities</span>
                            </motion.div>

                            <div className={`space-y-3 sm:space-y-4 w-full min-w-0 ${fontSzClass} flex flex-col ${isCenterAlign ? 'items-center text-center' : isLeftAlign ? 'items-start text-left' : shouldCenterHero ? 'items-center text-center' : 'items-center lg:items-start text-center lg:text-left'}`}>
                                <motion.h1
                                    initial={{ opacity: 0, y: 15 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: false, amount: 0.1 }}
                                    transition={springTransition}
                                    className={`font-display ${headingWeightOverride} tracking-tight leading-[1.08] w-full max-w-full text-2xl sm:text-4xl md:text-5xl lg:text-4xl xl:text-5xl 2xl:text-6xl break-words hyphens-auto ${textPrimary} overflow-hidden ${heroTextCls}`}
                                >
                                    <TextElement
                                        value={data.heading || "YOUR NAME"}
                                        placeholder="Your Name"
                                        onCommit={(v) => updateScalar("heading", v)}
                                    />
                                </motion.h1>
                                
                                <motion.p 
                                    initial={{ opacity: 0, y: 15 }} 
                                    whileInView={{ opacity: 1, y: 0 }} 
                                    viewport={{ once: false, amount: 0.1 }}
                                    transition={{ ...springTransition, delay: 0.1 }}
                                    style={accentTextStyle}
                                    className={`text-base sm:text-xl md:text-2xl font-bold w-full max-w-full min-w-0 break-words ${accentText} ${heroTextCls}`}
                                >
                                    <TextElement 
                                        value={data.subheading || "Professional Headline"}
                                        placeholder="Professional Headline"
                                        onCommit={(v) => updateScalar("subheading", v)}
                                    />
                                </motion.p>
                                
                                <motion.div 
                                    initial={{ opacity: 0, y: 15 }} 
                                    whileInView={{ opacity: 1, y: 0 }} 
                                    viewport={{ once: false, amount: 0.1 }}
                                    transition={{ ...springTransition, delay: 0.15 }}
                                    className={`text-xs sm:text-sm md:text-base lg:text-lg leading-relaxed w-full max-w-2xl min-w-0 font-medium ${textSecondary} break-words ${heroTextCls}`}
                                >
                                    <TextElement 
                                        multiline
                                        value={data.description || ""}
                                        placeholder="Introduction ..."
                                        onCommit={(v) => updateScalar("description", v)}
                                    />
                                </motion.div>
                            </div>

                            <motion.div 
                                initial={{ opacity: 0, y: 15 }} 
                                whileInView={{ opacity: 1, y: 0 }} 
                                viewport={{ once: false, amount: 0.1 }}
                                transition={{ ...springTransition, delay: 0.2 }}
                                className={`flex flex-col gap-4 sm:gap-6 pt-2 sm:pt-4 w-full ${isCenterAlign ? 'items-center' : isLeftAlign ? 'items-start' : shouldCenterHero ? 'items-center' : 'items-center lg:items-start'}`}
                            >
                                <div className={`flex flex-col sm:flex-row flex-wrap items-center gap-3 sm:gap-4 w-full ${isCenterAlign ? 'justify-center' : isLeftAlign ? 'justify-start' : shouldCenterHero ? 'justify-center' : 'justify-center lg:justify-start'}`}>
                                    <motion.button 
                                        whileHover={{ scale: 1.05 }}
                                        whileTap={{ scale: 0.95 }}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            const projectsSection = document.getElementById('preview-node-block-' + (sections.find(s => s.section_type === 'projects_grid')?.id || ''));
                                            if (projectsSection) projectsSection.scrollIntoView({ behavior: 'smooth' });
                                        }}
                                        style={accentBgStyle}
                                        className={`w-full sm:w-auto px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl ${btnShapeClass} text-sm md:text-base font-bold transition-all shadow-[0_0_20px_rgba(59,130,246,0.15)] hover:shadow-[0_0_30px_rgba(59,130,246,0.3)] hover:-translate-y-1 ${accentBg} text-white flex items-center justify-center gap-2`}
                                    >
                                        {data.primaryCtaLabel || "View My Work"} &rarr;
                                    </motion.button>
                                    
                                    {isPreview && (
                                        <button
                                            type="button"
                                            disabled={isDownloadingPdf}
                                            onClick={async (e) => {
                                                e.stopPropagation();
                                                setIsDownloadingPdf(true);
                                                try {
                                                    await downloadPortfolioPdf(
                                                        sections,
                                                        `${data.heading?.replace(/\s+/g, '_') || 'Portfolio'}_Resume.pdf`
                                                    );
                                                } catch {
                                                    notify('Failed to generate PDF resume.', 'error');
                                                } finally {
                                                    setIsDownloadingPdf(false);
                                                }
                                            }}
                                            className={`w-full sm:w-auto px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl text-sm md:text-base font-bold transition-all hover:bg-white/5 border border-white/10 shadow-sm hover:shadow-md hover:-translate-y-1 text-center justify-center cursor-pointer disabled:opacity-60 ${textPrimary} ${cardBg}`}
                                        >
                                            {isDownloadingPdf ? 'Preparing...' : 'Download Resume'}
                                        </button>
                                    )}
                                </div>
                                
                                {/* Sleek Side-by-Side Dropdowns */}
                                {(heroLiveOptions.length > 0 || heroDesignOptions.length > 0) && (
                                    <div ref={heroMenusRef} className={`relative z-[100] flex flex-wrap items-center gap-3 w-full mt-2 ${isCenterAlign ? 'justify-center' : isLeftAlign ? 'justify-start' : shouldCenterHero ? 'justify-center' : 'justify-center lg:justify-start'}`}>
                                        
                                        {/* See Live Dropdown */}
                                        {heroLiveOptions.length > 0 && (
                                            <div className="group relative z-[110]">
                                                <button 
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        if (heroLiveOptions.length === 1) {
                                                            openExternal(heroLiveOptions[0].url);
                                                        } else {
                                                            setOpenMenu(prev => prev === 'live' ? null : 'live');
                                                        }
                                                    }}
                                                    aria-expanded={heroLiveOptions.length > 1 ? openMenu === 'live' : undefined}
                                                    className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all border shadow-lg flex items-center gap-2 backdrop-blur-md cursor-pointer ${
                                                        isLightCanvas
                                                            ? 'border-slate-200 bg-slate-900/5 hover:bg-slate-900/10 text-slate-900'
                                                            : 'border-white/5 bg-white/5 hover:bg-white/10 text-white'
                                                    }`}
                                                >
                                                    See Live {heroLiveOptions.length > 1 ? '▾' : '↗'}
                                                </button>
                                                {heroLiveOptions.length > 1 && (
                                                    <div className={`absolute top-full left-1/2 -translate-x-1/2 lg:left-0 lg:translate-x-0 mt-2 w-52 rounded-xl border backdrop-blur-2xl shadow-2xl transition-all duration-200 flex flex-col p-2 max-h-64 overflow-y-auto custom-scrollbar z-[120] ${
                                                        openMenu === 'live'
                                                            ? 'opacity-100 visible translate-y-0'
                                                            : 'opacity-0 invisible translate-y-1 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:visible'
                                                    } ${
                                                        isLightCanvas
                                                            ? 'border-slate-200 bg-white/95'
                                                            : 'border-white/15 bg-[#0a0a0f]/95'
                                                    }`}>
                                                        {heroLiveOptions.map((link, i) => (
                                                            <button
                                                                key={`social-${i}`}
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setOpenMenu(null);
                                                                    openExternal(link.url);
                                                                }}
                                                                className={`text-left px-4 py-2.5 rounded-lg text-xs font-semibold transition-all truncate flex items-center justify-between cursor-pointer ${
                                                                    isLightCanvas
                                                                        ? 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
                                                                        : 'text-slate-200 hover:text-white hover:bg-white/10'
                                                                }`}
                                                            >
                                                                <span>{link.label}</span>
                                                                <span className="opacity-60 text-[10px]">↗</span>
                                                            </button>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                        
                                        {/* Projects Dropdown */}
                                        {heroDesignOptions.length > 0 && (
                                            <div className="group relative z-[105]">
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setOpenMenu(prev => prev === 'projects' ? null : 'projects');
                                                    }}
                                                    aria-expanded={openMenu === 'projects'}
                                                    className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all border shadow-lg flex items-center gap-2 backdrop-blur-md cursor-pointer ${
                                                        isLightCanvas
                                                            ? 'border-slate-200 bg-slate-900/5 hover:bg-slate-900/10 text-slate-900'
                                                            : 'border-white/5 bg-white/5 hover:bg-white/10 text-white'
                                                    }`}
                                                >
                                                    Projects ▾
                                                </button>
                                                <div className={`absolute top-full left-1/2 -translate-x-1/2 lg:left-0 lg:translate-x-0 mt-2 w-56 rounded-xl border backdrop-blur-2xl shadow-2xl transition-all duration-200 flex flex-col p-2 max-h-64 overflow-y-auto custom-scrollbar z-[120] ${
                                                    openMenu === 'projects'
                                                        ? 'opacity-100 visible translate-y-0'
                                                        : 'opacity-0 invisible translate-y-1 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:visible'
                                                } ${
                                                    isLightCanvas
                                                        ? 'border-slate-200 bg-white/95'
                                                        : 'border-white/15 bg-[#0a0a0f]/95'
                                                }`}>
                                                    {heroDesignOptions.map((link, i) => (
                                                        <button
                                                            key={`proj-${i}`}
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setOpenMenu(null);
                                                                openExternal(link.url);
                                                            }}
                                                            className={`text-left px-4 py-2.5 rounded-lg text-xs font-semibold transition-all truncate flex items-center justify-between cursor-pointer ${
                                                                isLightCanvas
                                                                    ? 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
                                                                    : 'text-slate-200 hover:text-white hover:bg-white/10'
                                                            }`}
                                                        >
                                                            <span>{link.label}</span>
                                                            <span className="opacity-60 text-[10px]">↗</span>
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </motion.div>
                        </div>

                        {/* RIGHT COLUMN: 3D VISUAL */}
                        {!isImageHidden && (
                            <motion.div 
                                initial={{ opacity: 0, scale: 0.8, rotateY: -15 }}
                                whileInView={{ opacity: 1, scale: 1, rotateY: 0 }}
                                transition={{ type: "spring", damping: 20, stiffness: 40, delay: 0.3 }}
                                className="flex-1 min-w-0 w-full flex justify-center lg:justify-end relative shrink-0"
                            >
                            <motion.div 
                                animate={{ y: [-10, 10, -10], rotateZ: [-1, 1, -1] }}
                                whileHover={{ y: 0, rotateZ: 0, scale: 1.02, transition: { duration: 0.3 } }}
                                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                                className="relative group w-[220px] h-[220px] sm:w-[280px] sm:h-[280px] md:w-[320px] md:h-[320px] lg:w-[300px] lg:h-[300px] xl:w-[360px] xl:h-[360px] 2xl:w-[400px] 2xl:h-[400px] max-w-full aspect-square shrink-0 rounded-3xl overflow-hidden shadow-2xl"
                            >
                                <div className="absolute inset-0 bg-blue-500/20 rounded-full blur-[80px] pointer-events-none"></div>
                                <img 
                                    src={customSideImage || getRoleImage(data.subheading || "")} 
                                    alt="3D Workspace" 
                                    className={`w-full h-full object-cover opacity-90 transition-all duration-500 rounded-3xl ${!customSideImage ? 'mix-blend-screen' : 'shadow-2xl'}`}
                                    style={{ filter: "drop-shadow(0 0 30px rgba(59,130,246,0.3))" }}
                                />
                                {!isPreview && (
                                    <>
                                        <div className="absolute inset-0 rounded-3xl bg-black/60 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10 cursor-pointer">
                                            <span className="text-[10px] text-white font-bold uppercase tracking-widest bg-black/50 px-3 py-1.5 rounded-lg mb-2">Upload Image</span>
                                            <input 
                                                type="file" 
                                                accept="image/*"
                                                className="absolute inset-0 opacity-0 cursor-pointer"
                                                title="Upload Image"
                                                onChange={(e) => {
                                                    const file = e.target.files[0];
                                                    if (file) {
                                                        if (file.size > 2 * 1024 * 1024) {
                                                            notify("File is too large (max 2MB).", "error");
                                                            return;
                                                        }
                                                        const reader = new FileReader();
                                                        reader.onload = (ev) => {
                                                            onInlineEdit(section.id, { customSideImage: ev.target.result, hideSideImage: false });
                                                        };
                                                        reader.readAsDataURL(file);
                                                    }
                                                }}
                                            />
                                        </div>
                                            <button 
                                                onClick={(e) => { 
                                                    e.preventDefault();
                                                    e.stopPropagation(); 
                                                    onInlineEdit(section.id, { hideSideImage: true, customSideImage: "" });
                                                }}
                                                className="absolute top-3 right-3 sm:top-4 sm:right-4 bg-red-500 hover:bg-red-600 text-white rounded-full w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center text-xs opacity-100 sm:opacity-0 sm:group-hover:opacity-100 z-30 shadow-lg font-bold cursor-pointer transition-all active:scale-95"
                                                title="Remove Image"
                                                aria-label="Remove Image"
                                            >
                                                <X className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
                                            </button>
                                    </>
                                )}
                            </motion.div>
                        </motion.div>
                        )}
                    </div>
                </motion.div>
            )})()}

            {/* 2. ABOUT SECTION */}
            {currentType === "about" && (
                <motion.div {...fadeUpConfig} className={`${sectionPaddingTall} px-4 sm:px-6 md:px-12 relative rounded-2xl sm:rounded-[3rem] border border-white/5 shadow-2xl ${cardBg} backdrop-blur-3xl overflow-hidden`}>
                    {/* Subtle Internal Glow */}
                    <div className="absolute top-0 right-0 w-[50%] h-[50%] bg-blue-500/5 rounded-full blur-[80px]"></div>
                    <div className="absolute bottom-0 left-0 w-[50%] h-[50%] bg-purple-500/5 rounded-full blur-[80px]"></div>
                    
                    <div className={`flex flex-wrap justify-center items-center gap-8 sm:gap-12 relative z-10 w-full ${innerWidthDefault6xl}`}>
                        {customSideImage && !isImageHidden && (
                            <motion.div 
                                initial={{ opacity: 0, scale: 0.9 }}
                                whileInView={{ opacity: 1, scale: 1 }}
                                viewport={{ once: false, amount: 0.2 }}
                                transition={springTransition}
                                className="shrink-0 relative group w-44 h-44 sm:w-56 sm:h-56 md:w-72 md:h-72 mx-auto lg:mx-0"
                            >
                                <div className={`absolute inset-0 rounded-2xl sm:rounded-[3rem] blur-xl opacity-30 bg-gradient-to-tr from-blue-500 to-purple-500 group-hover:opacity-50 transition-opacity duration-700`}></div>
                                <img 
                                    src={customSideImage} 
                                    alt="Profile" 
                                    className={`relative w-full h-full object-cover rounded-2xl sm:rounded-[3rem] border border-white/10 shadow-2xl transition-transform duration-700 group-hover:scale-[1.03]`}
                                    loading="lazy"
                                />
                                {!isPreview && (
                                    <>
                                        <div className="absolute inset-0 rounded-2xl sm:rounded-[3rem] bg-black/60 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10 cursor-pointer">
                                            <span className="text-[10px] text-white font-bold uppercase tracking-widest bg-black/50 px-3 py-1.5 rounded-lg mb-2">Upload Image</span>
                                            <input 
                                                type="file" 
                                                accept="image/*"
                                                className="absolute inset-0 opacity-0 cursor-pointer"
                                                title="Upload Image"
                                                onChange={(e) => {
                                                    const file = e.target.files[0];
                                                    if (file) {
                                                        if (file.size > 2 * 1024 * 1024) {
                                                            notify("File is too large (max 2MB).", "error");
                                                            return;
                                                        }
                                                        const reader = new FileReader();
                                                        reader.onload = (ev) => {
                                                            onInlineEdit(section.id, { customSideImage: ev.target.result, hideSideImage: false });
                                                        };
                                                        reader.readAsDataURL(file);
                                                    }
                                                }}
                                            />
                                        </div>
                                        <button 
                                            onClick={(e) => { 
                                                e.preventDefault();
                                                e.stopPropagation(); 
                                                onInlineEdit(section.id, { hideSideImage: true, customSideImage: "" });
                                            }}
                                            className="absolute top-3 right-3 sm:top-4 sm:right-4 bg-red-500 hover:bg-red-600 text-white rounded-full w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center text-xs opacity-100 sm:opacity-0 sm:group-hover:opacity-100 z-30 shadow-lg font-bold cursor-pointer transition-all active:scale-95"
                                            title="Remove Image"
                                            aria-label="Remove Image"
                                        >
                                            <X className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
                                        </button>
                                    </>
                                )}
                            </motion.div>
                        )}
                        <div className={`flex-[1_1_300px] space-y-4 sm:space-y-6 w-full ${isLeftAlign ? 'text-left flex flex-col items-start' : (isCenterAlign || !customSideImage || isImageHidden) ? 'text-center flex flex-col items-center' : 'text-center lg:text-left'}`}>
                            <motion.div 
                                initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false }}
                                className={`flex items-center gap-3 sm:gap-4 w-full ${isLeftAlign ? 'justify-start' : (isCenterAlign || !customSideImage || isImageHidden) ? 'justify-center' : 'justify-start'}`}
                            >
                                {!isLeftAlign && <span className={`h-px w-8 sm:w-12 bg-blue-500/50 hidden lg:block ${(!customSideImage || isImageHidden) ? 'lg:hidden' : ''}`}></span>}
                                <h2 className={`text-2xl sm:text-3xl md:text-4xl uppercase font-display ${headingWeightOverride} tracking-widest ${textPrimary} ${sectionTextAlignClass}`}>
                                    <TextElement 
                                        value={data.title || "About Me"} 
                                        placeholder="About Me" 
                                        onCommit={(v) => updateScalar("title", v)} 
                                    />
                                </h2>
                                <span className={`h-px w-8 sm:w-12 bg-blue-500/50 hidden lg:block ${(!customSideImage || isImageHidden) ? 'lg:hidden' : ''}`}></span>
                            </motion.div>
                            
                            <div className={`text-base sm:text-lg md:text-xl leading-relaxed break-words w-full max-w-3xl font-medium ${textSecondary} ${sectionTextAlignClass}`}>
                                <TextElement 
                                    multiline 
                                    value={data.bio || ""}
                                    placeholder="Provide a professional summary profile."
                                    onCommit={(v) => updateScalar("bio", v)}
                                />
                            </div>
                        </div>
                    </div>
                </motion.div>
            )}

            {/* 3. EDUCATION SECTION */}
            {currentType === "education" && (
                <motion.div {...fadeUpConfig} className={`space-y-6 ${sectionPaddingStd} px-2 sm:px-4 ${innerWidthDefault5xl}`}>
                    <motion.div 
                        initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false }}
                        className={`flex items-center ${headingRowAlignClass} gap-3 sm:gap-4 w-full mb-8 sm:mb-12`}
                    >
                        {!isLeftAlign && <span className="h-px w-8 sm:w-16 bg-blue-500/50 hidden sm:block"></span>}
                        <h2 className={`text-2xl sm:text-3xl md:text-4xl uppercase font-display ${headingWeightOverride} tracking-widest ${headingTextAlignClass} ${textPrimary}`}>
                            <TextElement 
                                value={data.title || "Educational Background"}
                                placeholder="Educational Background"
                                onCommit={(v) => updateScalar("title", v)}
                            />
                        </h2>
                        <span className={`h-px w-8 sm:w-16 bg-blue-500/50 hidden sm:block`}></span>
                    </motion.div>
                    
                    <motion.div 
                        variants={staggerContainer}
                        initial="hidden"
                        whileInView="show"
                        viewport={{ once: false, margin: "-20px", amount: 0.1 }}
                        className="space-y-6 sm:space-y-8 relative border-l-2 ml-3 sm:ml-6 md:ml-8" style={{ borderColor: 'rgba(59,130,246,0.2)' }}
                    >
                        {(data.schools || []).length === 0 && isPreview && (
                            <div className={`p-8 sm:p-12 flex flex-col items-center justify-center text-center rounded-2xl sm:rounded-3xl border ${borderClass} ${cardBg} w-full max-w-2xl mx-auto my-6 sm:my-8 shadow-sm`}>
                                <div className="w-14 h-14 sm:w-16 sm:h-16 mb-4 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500/50">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
                                </div>
                                <h3 className={`text-base sm:text-lg font-bold mb-2 ${textPrimary}`}>No Education Added</h3>
                                <p className={`text-xs sm:text-sm max-w-sm mx-auto ${textSecondary}`}>This section is currently empty. Check back later for updates.</p>
                            </div>
                        )}
                        {(data.schools || []).map((school, i) => (
                            <motion.div 
                                variants={staggerItem}
                                key={i}
                                className={`relative group pl-5 sm:pl-8 md:pl-10 transition-all`}
                            >
                                {/* Timeline Node */}
                                <div className={`absolute left-0 top-7 -translate-x-1/2 w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full border-2 ${borderClass} bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]`}></div>
                                
                                <div className={`relative p-4 sm:p-6 rounded-2xl border transition-all ${cardBg} ${borderClass} ${!isPreview ? 'hover:shadow-md' : ''}`}>
                                    {!isPreview && (
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); removeArrayItem('schools', i); }}
                                            className="absolute -top-2.5 -right-2.5 w-7 h-7 flex items-center justify-center text-white opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all rounded-full bg-red-500 hover:bg-red-600 shadow-lg z-30 text-xs font-bold cursor-pointer active:scale-95"
                                            title="Delete Education"
                                            aria-label="Delete Education"
                                        >
                                            <X className="w-3.5 h-3.5 text-white" />
                                        </button>
                                    )}
                                    
                                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 sm:gap-4">
                                        <div className="space-y-1 w-full sm:w-auto flex-1 min-w-0">
                                            <h3 className={`text-base sm:text-lg font-display font-bold uppercase tracking-wide break-words max-w-full ${textPrimary}`}>
                                                <TextElement 
                                                    value={school.institution || ""}
                                                    placeholder="Institution Name"
                                                    onCommit={(v) => updateArrayItem("schools", i, "institution", v)}
                                                />
                                            </h3>
                                            <p className={`text-sm sm:text-base font-medium break-words max-w-full ${textSecondary}`}>
                                                <TextElement 
                                                    value={school.degree || ""}
                                                    placeholder="Degree / Major"
                                                    onCommit={(v) => updateArrayItem("schools", i, "degree", v)}
                                                />
                                            </p>
                                        </div>
                                        <span className={`text-xs sm:text-sm font-mono px-3 py-1 sm:px-4 sm:py-1.5 rounded-lg shrink-0 w-max transition-colors max-w-full ${badgeClass}`}>
                                            <TextElement 
                                                value={school.years || ""}
                                                placeholder="Years"
                                                onCommit={(v) => updateArrayItem("schools", i, "years", v)}
                                            />
                                        </span>
                                    </div>

                                    {(school.description || !isPreview) && (
                                        <div className={`mt-2.5 text-xs sm:text-sm leading-relaxed ${textSecondary}`}>
                                            <TextElement 
                                                multiline 
                                                value={school.description || ""}
                                                placeholder="Coursework, honors, or activities (optional)..."
                                                onCommit={(v) => updateArrayItem("schools", i, "description", v)}
                                            />
                                        </div>
                                    )}

                                    <div className={`mt-3 pt-3 border-t flex flex-wrap items-center gap-2 text-xs sm:text-sm overflow-hidden ${innerBorderClass}`}>
                                        <span className={`shrink-0 ${textSecondary}`}>Performance:</span>
                                        <span style={accentTextStyle} className={`font-mono font-bold whitespace-nowrap shrink-0 ${accentText}`}>
                                            <TextElement 
                                                value={school.score || ""}
                                                placeholder="GPA / Score"
                                                onCommit={(v) => updateArrayItem("schools", i, "score", v)}
                                                className="whitespace-nowrap"
                                            />
                                        </span>
                                    </div>
                                </div>
                            </motion.div>
                        ))}
                    </motion.div>
                    
                    {!isPreview && (
                        <div className="pt-4 px-2">
                            <button 
                                onClick={(e) => { e.stopPropagation(); addArrayItem('schools', { institution: "New Institution", degree: "New Degree", years: "YYYY - YYYY", score: "GPA: 0.0" }); }}
                                className={`w-full py-3.5 sm:py-4 rounded-xl border border-dashed text-sm sm:text-base font-bold opacity-60 hover:opacity-100 transition-all hover:bg-white/5 flex justify-center items-center gap-2 ${textPrimary} ${borderClass}`}
                            >
                                + Add Education
                            </button>
                        </div>
                    )}
                </motion.div>
            )}

            {/* 4. SKILLS SECTION */}
            {currentType === "skills" && (
                <motion.div {...fadeUpConfig} className={`space-y-6 sm:space-y-8 ${sectionPaddingStd} px-2 sm:px-4 ${innerWidthDefault5xl}`}>
                    <motion.div 
                        initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false }}
                        className={`flex items-center ${headingRowAlignClass} gap-3 sm:gap-4 w-full mb-8 sm:mb-12`}
                    >
                        {!isLeftAlign && <span className="h-px w-8 sm:w-16 bg-blue-500/50 hidden sm:block"></span>}
                        <h2 className={`text-2xl sm:text-3xl md:text-4xl uppercase font-display ${headingWeightOverride} tracking-widest ${headingTextAlignClass} ${textPrimary}`}>
                            <TextElement 
                                value={data.title || "Core Expertise"}
                                placeholder="Core Expertise"
                                onCommit={(v) => updateScalar("title", v)}
                            />
                        </h2>
                        <span className={`h-px w-8 sm:w-16 bg-blue-500/50 hidden sm:block`}></span>
                    </motion.div>
                    
                    <div className={`flex flex-col gap-4 sm:gap-6 pt-2 w-full ${innerWidthDefault5xl} px-1 sm:px-2`}>
                        {(data.items || []).length === 0 && isPreview && (
                            <div className={`p-8 sm:p-12 flex flex-col items-center justify-center text-center rounded-2xl sm:rounded-3xl border ${borderClass} ${cardBg} w-full shadow-sm`}>
                                <div className="w-14 h-14 sm:w-16 sm:h-16 mb-4 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500/50">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m8 3 4 8 5-5 5 15H2L8 3z"/></svg>
                                </div>
                                <h3 className={`text-base sm:text-lg font-bold mb-2 ${textPrimary}`}>No Skills Added</h3>
                                <p className={`text-xs sm:text-sm max-w-sm mx-auto ${textSecondary}`}>This section is currently empty. Check back later for updates.</p>
                            </div>
                        )}
                        {(data.items || []).map((skill, i) => {
                            const isEven = i % 2 === 0; 
                            
                            return (
                                <motion.div 
                                    key={i}
                                    initial={{ opacity: 0, x: isEven ? -25 : 25, scale: 0.98 }} 
                                    whileInView={{ opacity: 1, x: 0, scale: 1 }}
                                    viewport={{ once: false, margin: "-20px", amount: 0.1 }}
                                    transition={{ ...springTransition, delay: 0.1 }}
                                    className={`relative group space-y-4 sm:space-y-5 p-4 sm:p-6 md:p-8 rounded-2xl sm:rounded-3xl transition-all w-full md:w-[75%] border shadow-md ${borderClass} ${cardBg} ${
                                        isEven ? 'self-start' : 'self-end'
                                    } ${!isPreview ? 'hover:scale-[1.01] hover:bg-white/5' : ''}`}
                                >
                                    {!isPreview && (
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); removeArrayItem('items', i); }}
                                            className={`absolute -top-2.5 ${isEven ? '-right-2.5' : '-left-2.5'} w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center text-white opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all rounded-full bg-red-500 hover:bg-red-600 shadow-lg z-30 text-xs font-bold cursor-pointer active:scale-95`}
                                            title="Delete Skill"
                                            aria-label="Delete Skill"
                                        >
                                            <X className="w-3.5 h-3.5 text-white" />
                                        </button>
                                    )}

                                    <div className="flex justify-between items-center text-lg font-bold gap-4">
                                        <div className="flex items-center gap-3 flex-1 min-w-0">
                                            {(() => {
                                                const iconUrl = skill.customIcon || getSkillIconUrl(skill.name);
                                                const FallbackIcon = getFallbackLucideIcon(skill.name);
                                                
                                                return (
                                                    <div className={`relative shrink-0 flex items-center justify-center w-8 h-8 md:w-10 md:h-10 rounded-xl md:rounded-2xl border ${borderClass} bg-slate-900/40 backdrop-blur-md shadow-inner overflow-hidden group/icon transition-all duration-300 ${!isPreview ? 'hover:scale-105 hover:shadow-[0_0_15px_rgba(59,130,246,0.3)] cursor-pointer' : ''}`}>
                                                        {iconUrl ? (
                                                            <img 
                                                                src={iconUrl} 
                                                                alt={skill.name} 
                                                                className="w-5 h-5 md:w-6 md:h-6 object-contain" 
                                                                onError={(e) => {
                                                                    e.target.style.display = 'none';
                                                                    e.target.nextSibling.style.display = 'block';
                                                                }} 
                                                            />
                                                        ) : null}
                                                        <FallbackIcon className="w-4 h-4 md:w-5 md:h-5 text-slate-400" style={{ display: iconUrl ? 'none' : 'block' }} />
                                                        
                                                        {/* Edit Mode Overlay */}
                                                        {!isPreview && (
                                                            <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center opacity-0 group-hover/icon:opacity-100 transition-opacity">
                                                                <span className="text-[8px] text-white font-bold uppercase tracking-widest text-center leading-none">Edit</span>
                                                                <input 
                                                                    type="file" 
                                                                    accept="image/*"
                                                                    className="absolute inset-0 opacity-0 cursor-pointer"
                                                                    title="Upload Custom Icon"
                                                                    onChange={(e) => {
                                                                        const file = e.target.files[0];
                                                                        if (file) {
                                                                            if (file.size > 2 * 1024 * 1024) {
                                                                                notify("File is too large (max 2MB).", "error");
                                                                                return;
                                                                            }
                                                                            const reader = new FileReader();
                                                                            reader.onload = (ev) => {
                                                                                updateArrayItem("items", i, "customIcon", ev.target.result);
                                                                            };
                                                                            reader.readAsDataURL(file);
                                                                        }
                                                                    }}
                                                                />
                                                                {skill.customIcon && (
                                                                    <button 
                                                                        onClick={(e) => { 
                                                                            e.preventDefault();
                                                                            e.stopPropagation(); 
                                                                            updateArrayItem("items", i, "customIcon", null); 
                                                                        }}
                                                                        className="absolute -top-1.5 -right-1.5 bg-red-500 hover:bg-red-600 text-white rounded-full w-4 h-4 sm:w-5 sm:h-5 flex items-center justify-center text-[10px] z-20 shadow-md cursor-pointer transition-all active:scale-95"
                                                                        title="Remove Custom Icon"
                                                                        aria-label="Remove Custom Icon"
                                                                    >
                                                                        <X className="w-2.5 h-2.5 text-white" />
                                                                    </button>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })()}
                                            <span className={`break-words truncate tracking-wide ${textPrimary}`}>
                                                <TextElement 
                                                    value={skill.name || ""}
                                                    placeholder="Skill Name"
                                                    onCommit={(v) => updateArrayItem("items", i, "name", v)}
                                                />
                                            </span>
                                        </div>
                                        <span style={!themeDef.badgeText ? accentTextStyle : undefined} className={`${themeDef.badgeText || accentText} font-mono font-bold text-sm flex items-center shrink-0 ${trackBg} px-4 py-2 rounded-xl border ${borderClass} shadow-inner`}>
                                            <TextElement 
                                                value={String((skill.level !== undefined && skill.level !== null && skill.level !== '') ? skill.level : 50)}
                                                placeholder="50"
                                                onCommit={(v) => {
                                                    let num = parseInt(v, 10);
                                                    if (isNaN(num)) num = 50;
                                                    num = Math.max(0, Math.min(100, num));
                                                    updateArrayItem("items", i, "level", num);
                                                }}
                                            />%
                                        </span>
                                    </div>
                                    
                                    <div 
                                        className={`w-full h-3.5 rounded-full overflow-hidden border ${borderClass} ${trackBg} relative group/bar transition-all ${!isPreview ? 'cursor-pointer hover:h-4 shadow-inner' : ''}`}
                                        onClick={(e) => {
                                            if (isPreview) return;
                                            e.stopPropagation();
                                            const rect = e.currentTarget.getBoundingClientRect();
                                            const newLevel = Math.max(0, Math.min(100, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
                                            updateArrayItem("items", i, "level", newLevel);
                                        }}
                                    >
                                        <motion.div 
                                            className={`h-full rounded-full ${accentBg}`}
                                            initial={{ width: 0 }}
                                            whileInView={{ width: `${(skill.level !== undefined && skill.level !== null && skill.level !== '') ? skill.level : 50}%` }}
                                            viewport={{ once: false }}
                                            transition={{ duration: 1, ease: "easeOut" }}
                                            style={{ ...(accentBgStyle || {}), boxShadow: 'inset 0 1px 3px rgba(255,255,255,0.3), 0 0 10px rgba(168,85,247,0.4)' }}
                                        />
                                        {!isPreview && <div className="absolute inset-0 bg-white/10 opacity-0 group-hover/bar:opacity-100 transition-opacity pointer-events-none" />}
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                    
                    {!isPreview && (
                        <div className="pt-12">
                            <button 
                                onClick={(e) => { e.stopPropagation(); addArrayItem('items', { name: "New Skill", level: 50 }); }}
                                className={`w-full max-w-5xl mx-auto py-4 rounded-xl border border-dashed text-base font-bold opacity-50 hover:opacity-100 transition-all hover:bg-white/5 flex justify-center items-center ${textPrimary} ${borderClass}`}
                            >
                                + Add Skill
                            </button>
                        </div>
                    )}
                </motion.div>
            )}

            {/* 5. PROJECTS SECTION */}
            {currentType === "projects_grid" && (
                <div className={`space-y-6 sm:space-y-8 ${sectionPaddingStd}`}>
                    <motion.div 
                        initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false }}
                        className={`flex items-center ${headingRowAlignClass} gap-3 sm:gap-4 w-full mb-8 sm:mb-12 ${innerWidthDefault5xl} px-2`}
                    >
                        {!isLeftAlign && <span className="h-px w-8 sm:w-16 bg-blue-500/50 hidden sm:block"></span>}
                        <h2 className={`text-2xl sm:text-3xl md:text-4xl uppercase font-display ${headingWeightOverride} tracking-widest ${headingTextAlignClass} ${textPrimary}`}>
                            <TextElement 
                                value={data.title || "Showcase of Innovations"}
                                placeholder="Showcase of Innovations"
                                onCommit={(v) => updateScalar("title", v)}
                            />
                        </h2>
                        <span className={`h-px w-8 sm:w-16 bg-blue-500/50 hidden sm:block`}></span>
                    </motion.div>
                    
                    <div data-mobile-cols={editorMeta.responsive?.mobileColumns || "1"} className={`grid ${buildGridColumnsClass(projectCols, editorMeta.responsive?.mobileColumns, "grid-cols-1 md:grid-cols-2")} gap-6 sm:gap-8 w-full ${innerWidthDefault5xl} px-2`}>
                        {(data.projects || []).length === 0 && isPreview && (
                            <div className={`p-8 sm:p-12 flex flex-col items-center justify-center text-center rounded-2xl sm:rounded-3xl border ${borderClass} ${cardBg} w-full shadow-sm`}>
                                <div className="w-14 h-14 sm:w-16 sm:h-16 mb-4 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500/50">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/></svg>
                                </div>
                                <h3 className={`text-base sm:text-lg font-bold mb-2 ${textPrimary}`}>No Projects Yet</h3>
                                <p className={`text-xs sm:text-sm max-w-sm mx-auto ${textSecondary}`}>This section is currently empty. Check back later for updates.</p>
                            </div>
                        )}
                        {(data.projects || []).map((project, i) => {
                            const isProjImgHidden = project.hideProjectImage === true || String(project.hideProjectImage).toLowerCase() === 'true';
                            const hasProjImg = project.projectImage && !isProjImgHidden;

                            let effectiveGithubUrl = project.githubUrl || project.github || project.repo || project.repo_url || project.html_url || "";
                            let effectiveProjectUrl = project.projectUrl || project.liveUrl || project.demo_link || project.url || "";

                            // If projectUrl is a GitHub repo link and githubUrl is empty, route it to githubUrl
                            if (effectiveProjectUrl && (effectiveProjectUrl.includes("github.com") || effectiveProjectUrl.includes("gitlab.com") || effectiveProjectUrl.endsWith(".git"))) {
                                if (!effectiveGithubUrl) {
                                    effectiveGithubUrl = effectiveProjectUrl;
                                    effectiveProjectUrl = "";
                                } else if (effectiveGithubUrl === effectiveProjectUrl) {
                                    effectiveProjectUrl = "";
                                }
                            }

                            return (
                            <div 
                                key={i}
                                id={`project-card-${i}`}
                                className={`relative group p-4 sm:p-6 md:p-8 rounded-2xl sm:rounded-[2rem] border flex flex-col ${projectCols === 1 ? 'md:flex-row gap-5 md:gap-8' : 'gap-4'} items-stretch shadow-md backdrop-blur-xl w-full overflow-hidden transition-all duration-300 ${cardBg} ${borderClass} ${sectionTextAlignClass} hover:shadow-[0_20px_40px_rgb(0,0,0,0.2)] hover:border-white/20 z-10 hover:z-20`}
                            >
                                <div style={accentTextStyle} className={`absolute bottom-0 left-1/2 -translate-x-1/2 w-0 h-0.5 transition-all duration-500 group-hover:w-full bg-current ${accentText}`}></div>

                                {!isPreview && (
                                    <button 
                                        onClick={(e) => { e.stopPropagation(); removeArrayItem('projects', i); }}
                                        className="absolute top-3 right-3 sm:top-4 sm:right-4 w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center text-white opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all rounded-full bg-red-500 hover:bg-red-600 shadow-lg z-30 text-xs font-bold cursor-pointer active:scale-95"
                                        title="Delete Project"
                                        aria-label="Delete Project"
                                    >
                                        <X className="w-3.5 h-3.5 text-white" />
                                    </button>
                                )}

                                {/* LEFT / TOP: PROJECT IMAGE */}
                                {hasProjImg && (
                                    <div className={`w-full ${projectCols === 1 ? 'md:w-[45%] min-h-[220px] md:min-h-[280px]' : 'h-48 sm:h-52'} relative group/image shrink-0 rounded-[1.5rem] overflow-hidden ${trackBgLight} border ${borderClass} flex items-center justify-center`}>
                                        <img src={project.projectImage} alt={project.title} className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover/image:scale-[1.03]" />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-50 group-hover/image:opacity-30 transition-opacity pointer-events-none"></div>
                                        
                                        {!isPreview && (
                                            <>
                                                <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center opacity-0 group-hover/image:opacity-100 transition-opacity z-10 cursor-pointer">
                                                    <span className="text-[10px] text-white font-bold uppercase tracking-widest bg-black/50 px-3 py-1.5 rounded-lg mb-2">Upload Image</span>
                                                    <input 
                                                        type="file" 
                                                        accept="image/*"
                                                        className="absolute inset-0 opacity-0 cursor-pointer"
                                                        title="Upload Project Image"
                                                        onChange={(e) => {
                                                            const file = e.target.files[0];
                                                            if (file) {
                                                                if (file.size > 2 * 1024 * 1024) {
                                                                    notify("File is too large (max 2MB).", "error");
                                                                    return;
                                                                }
                                                                const reader = new FileReader();
                                                                reader.onload = (ev) => {
                                                                    const list = (data.projects || []).map((item, idx) =>
                                                                        idx === i ? { ...item, projectImage: ev.target.result, hideProjectImage: false } : item
                                                                    );
                                                                    onInlineEdit(section.id, "projects", list);
                                                                };
                                                                reader.readAsDataURL(file);
                                                            }
                                                        }}
                                                    />
                                                </div>
                                                <button 
                                                    onClick={(e) => { 
                                                        e.preventDefault();
                                                        e.stopPropagation(); 
                                                        const list = (data.projects || []).map((item, idx) =>
                                                            idx === i ? { ...item, projectImage: null, hideProjectImage: true } : item
                                                        );
                                                        onInlineEdit(section.id, "projects", list);
                                                    }}
                                                    className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 bg-red-500 hover:bg-red-600 text-white rounded-full w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center text-[10px] opacity-100 sm:opacity-0 sm:group-hover/image:opacity-100 z-30 shadow-lg font-bold cursor-pointer transition-all active:scale-95"
                                                    title="Remove Image"
                                                    aria-label="Remove Image"
                                                >
                                                    <X className="w-3.5 h-3.5 text-white" />
                                                </button>
                                            </>
                                        )}
                                    </div>
                                )}

                                {/* RIGHT: CONTENT */}
                                <div className={`w-full ${hasProjImg && projectCols === 1 ? 'md:w-[55%]' : ''} ${isLeftAlign ? 'items-start text-left' : isCenterAlign ? 'items-center text-center' : (!hasProjImg ? 'items-center text-center' : '')} flex flex-col py-2 relative z-10`}>
                                    {!hasProjImg && !isPreview && (
                                        <div className={`relative inline-flex items-center justify-center px-4 py-2 mb-4 text-[10px] font-bold text-white bg-blue-600 rounded-lg cursor-pointer hover:bg-blue-700 w-max ${isLeftAlign ? 'self-start' : 'self-center'} shadow-md`}>
                                            <span>+ Add Project Image</span>
                                            <input 
                                                type="file" 
                                                accept="image/*"
                                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                                onChange={(e) => {
                                                    const file = e.target.files[0];
                                                    if (file) {
                                                        const reader = new FileReader();
                                                        reader.onload = (ev) => {
                                                            const list = (data.projects || []).map((item, idx) =>
                                                                idx === i ? { ...item, projectImage: ev.target.result, hideProjectImage: false } : item
                                                            );
                                                            onInlineEdit(section.id, "projects", list);
                                                        };
                                                        reader.readAsDataURL(file);
                                                    }
                                                }}
                                            />
                                        </div>
                                    )}
                                    <div style={accentTextStyle} className={`text-xs font-bold uppercase tracking-widest mb-3 ${accentText}`}>
                                        {isPreview ? (
                                            project.category && <span>{project.category}</span>
                                        ) : (
                                            <TextElement 
                                                value={project.category || ""}
                                                placeholder="Category (e.g. Full Stack)"
                                                onCommit={(v) => updateArrayItem("projects", i, "category", v)}
                                            />
                                        )}
                                    </div>

                                    <motion.h3 
                                        initial={{ opacity: 0, x: -20 }}
                                        whileInView={{ opacity: 1, x: 0 }}
                                        viewport={{ once: false, amount: 0.1 }}
                                        transition={{ duration: 0.5, ease: "easeOut" }}
                                        className={`text-xl md:text-2xl font-black uppercase tracking-wide break-words w-full transition-colors ${isLightCanvas ? 'group-hover:text-slate-950' : 'group-hover:text-white'} ${textPrimary}`}
                                    >
                                        <TextElement 
                                            value={project.title || ""}
                                            placeholder="Project Name"
                                            onCommit={(v) => updateArrayItem("projects", i, "title", v)}
                                        />
                                    </motion.h3>
                                    
                                    <motion.div 
                                        initial={{ opacity: 0, x: 20 }}
                                        whileInView={{ opacity: 1, x: 0 }}
                                        viewport={{ once: false, amount: 0.1 }}
                                        transition={{ duration: 0.5, ease: "easeOut", delay: 0.1 }}
                                        className={`mt-4 text-sm md:text-base leading-relaxed break-words w-full font-medium ${textSecondary}`}
                                    >
                                        <TextElement 
                                            multiline 
                                            value={project.desc || ""}
                                            placeholder="Describe the project in detail, highlighting your role and the impact."
                                            onCommit={(v) => updateArrayItem("projects", i, "desc", v)}
                                        />
                                    </motion.div>

                                    <div className={`mt-6 flex flex-wrap gap-2.5 ${isCenterAlign ? 'justify-center' : isLeftAlign ? 'justify-start' : (!hasProjImg ? 'justify-center' : 'justify-start')}`}>
                                        {(project.tags || []).length > 0 ? (
                                            (project.tags || []).map((tag, tIdx) => {
                                                const iconUrl = getSkillIconUrl(tag);
                                                const FallbackIcon = getFallbackLucideIcon(tag);
                                                return (
                                                    <span key={tIdx} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] md:text-xs font-bold uppercase tracking-wider border ${trackBg} shadow-inner break-words transition-colors hover:brightness-110 ${textPrimary} ${borderClass}`}>
                                                        {iconUrl ? (
                                                            <img src={iconUrl} className="w-3.5 h-3.5 object-contain" alt="" />
                                                        ) : (
                                                            <FallbackIcon className="w-3.5 h-3.5 opacity-80" />
                                                        )}
                                                        {tag}
                                                    </span>
                                                );
                                            })
                                        ) : (
                                            isPreview ? null : <span className={`text-xs italic opacity-50 ${textSecondary}`}>No tools added yet.</span>
                                        )}
                                    </div>
                                    
                                    {!isPreview && (
                                        <div className={`mt-3 text-xs flex items-center gap-3 opacity-50 hover:opacity-100 transition-opacity w-full ${textSecondary}`}>
                                            <span className="shrink-0 font-bold">✎ Edit Tools:</span>
                                            <div className={`flex-1 ${trackBgLight} px-4 py-2 rounded-xl border border-transparent hover:border-slate-500/30 transition-colors w-full overflow-hidden`}>
                                                <TextElement 
                                                    value={(project.tags || []).join(", ")}
                                                    placeholder="React.js, Node.js, MongoDB"
                                                    onCommit={(v) => updateArrayItem("projects", i, "tags", v.split(",").map(t => t.trim()).filter(Boolean))}
                                                />
                                            </div>
                                        </div>
                                    )}

                                    <div className="mt-8 flex flex-wrap gap-3 mt-auto pt-4 border-t border-dashed" style={{ borderColor: 'inherit' }}>
                                        {effectiveProjectUrl && effectiveProjectUrl.trim() !== "" && (
                                            <motion.button 
                                                initial={{ scale: 0.9, opacity: 0 }}
                                                whileInView={{ scale: 1, opacity: 1 }}
                                                viewport={{ once: false, amount: 0.1 }}
                                                animate={{ 
                                                    scale: [1, 1.02, 1], 
                                                    opacity: [1, 0.9, 1],
                                                    boxShadow: [
                                                        "0 0 0px rgba(59,130,246,0)", 
                                                        "0 0 10px rgba(59,130,246,0.3)", 
                                                        "0 0 0px rgba(59,130,246,0)"
                                                    ] 
                                                }}
                                                transition={{ 
                                                    scale: { repeat: Infinity, duration: 3, ease: "easeInOut" },
                                                    opacity: { repeat: Infinity, duration: 3, ease: "easeInOut" },
                                                    boxShadow: { repeat: Infinity, duration: 3, ease: "easeInOut" }
                                                }}
                                                onClick={(e) => { e.stopPropagation(); openExternal(effectiveProjectUrl); }}
                                                className={`inline-flex items-center justify-center px-6 py-2.5 rounded-xl text-sm font-bold transition-all border shadow-sm ${badgeClass}`}
                                            >
                                                Live Demo ↗
                                            </motion.button>
                                        )}
                                        {effectiveGithubUrl && effectiveGithubUrl.trim() !== "" && (
                                            <motion.button 
                                                initial={{ scale: 0.9, opacity: 0 }}
                                                whileInView={{ scale: 1, opacity: 1 }}
                                                viewport={{ once: false, amount: 0.1 }}
                                                whileHover={{ scale: 1.03 }}
                                                onClick={(e) => { e.stopPropagation(); openExternal(effectiveGithubUrl); }}
                                                className={`inline-flex items-center justify-center px-6 py-2.5 rounded-xl text-sm font-bold transition-all border shadow-sm ${trackBg} ${textPrimary} ${borderClass} hover:bg-white/5`}
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="mr-2" viewBox="0 0 16 16">
                                                    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8"/>
                                                </svg>
                                                GitHub ↗
                                            </motion.button>
                                        )}
                                    </div>

                                    {!isPreview && (
                                        <div className="flex flex-col gap-2 mt-4">
                                            <div className={`text-xs font-mono w-full ${textSecondary} flex items-center gap-3 p-2 rounded-xl ${trackBgLight} border ${borderClass}`}>
                                                <span className="text-xs shrink-0 font-bold">🔗 Live:</span>
                                                <div className="flex-1 truncate w-full">
                                                    <TextElement 
                                                        value={effectiveProjectUrl || ""}
                                                        placeholder="Paste Live URL"
                                                        onCommit={(v) => {
                                                            const val = (v || "").trim();
                                                            if (val.includes("github.com") || val.includes("gitlab.com") || val.endsWith(".git")) {
                                                                updateArrayItem("projects", i, "githubUrl", val);
                                                                updateArrayItem("projects", i, "projectUrl", "");
                                                            } else {
                                                                updateArrayItem("projects", i, "projectUrl", val);
                                                            }
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                            <div className={`text-xs font-mono w-full ${textSecondary} flex items-center gap-3 p-2 rounded-xl ${trackBgLight} border ${borderClass}`}>
                                                <span className="text-xs shrink-0 font-bold">🐙 Git:</span>
                                                <div className="flex-1 truncate w-full">
                                                    <TextElement 
                                                        value={effectiveGithubUrl || ""}
                                                        placeholder="Paste GitHub Repo URL"
                                                        onCommit={(v) => {
                                                            const val = (v || "").trim();
                                                            updateArrayItem("projects", i, "githubUrl", val);
                                                            if (project.projectUrl && (project.projectUrl.includes("github.com") || project.projectUrl === val)) {
                                                                updateArrayItem("projects", i, "projectUrl", "");
                                                            }
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )})}
                    </div>

                    {data.githubUsername && data.githubUsername.trim() !== "" && (
                        <div className={`w-full ${innerWidthDefault5xl} mt-16 p-4 sm:p-8 rounded-3xl border shadow-lg overflow-hidden ${cardBg} ${borderClass}`}>
                            <h3 style={accentTextStyle} className={`text-sm font-black tracking-widest uppercase mb-8 text-center w-full ${accentText}`}>
                                Open Source Contributions
                            </h3>
                            <div className={`w-full overflow-x-auto custom-scrollbar pb-4 ${textPrimary}`}>
                                <div className="w-max mx-auto px-2" style={{ color: 'inherit' }}>
                                    <GitHubCalendar 
                                        username={data.githubUsername.trim()} 
                                        colorScheme={isLightCanvas ? 'light' : 'dark'}
                                        blockSize={12}
                                        blockMargin={4}
                                        fontSize={12}
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {!isPreview && (
                        <div className={`pt-10 w-full px-2 ${innerWidthDefault5xl} space-y-4`}>
                            <button 
                                onClick={(e) => { e.stopPropagation(); addArrayItem('projects', { title: "New Project", desc: "Brief description of the project.", tags: ["React", "Tailwind CSS"], projectUrl: "", githubUrl: "", category: "New Category", projectImage: null }); }}
                                className={`w-full py-5 rounded-xl border border-dashed text-base font-bold opacity-50 hover:opacity-100 transition-all hover:bg-white/5 flex flex-col justify-center items-center ${textPrimary} ${borderClass}`}
                            >
                                + Add Another Project
                            </button>
                            
                            <div className={`text-sm font-mono w-full ${textSecondary} flex items-center gap-3 p-3 rounded-xl ${trackBgLight} border ${borderClass}`}>
                                <span className="text-xl shrink-0">🐙</span>
                                <div className="flex-1 truncate w-full">
                                    <TextElement 
                                        value={data.githubUsername || ""}
                                        placeholder="Enter your GitHub Username (e.g., torvalds) to show your contribution graph!"
                                        onCommit={(v) => updateScalar("githubUsername", v)}
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* 6. CONTACT SECTION (FIXED FOR LIVE PREVIEW) */}
            {currentType === "contact" && (
                <div className={`relative ${isLeftAlign ? 'text-left' : 'text-center'} ${sectionPaddingTall} border-t ${borderClass} ${innerWidthDefault5xl}`}>
                    
                    {/* Ambient Animated Glow Orb */}
                    <motion.div 
                        animate={{ scale: [1, 1.05, 1], opacity: [0.1, 0.15, 0.1] }}
                        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg h-full max-h-96 bg-blue-500 rounded-full blur-[120px] pointer-events-none z-0"
                    />

                    <div className="relative z-10 px-2 sm:px-4">
                        <motion.div 
                            initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false }}
                            className={`flex items-center ${headingRowAlignClass} gap-3 sm:gap-4 w-full mb-6`}
                        >
                            {!isLeftAlign && <span className="h-px w-8 sm:w-16 bg-blue-500/50 hidden sm:block"></span>}
                            <h2 className={`text-2xl sm:text-3xl md:text-4xl uppercase font-display ${headingWeightOverride} tracking-widest ${headingTextAlignClass} ${textPrimary}`}>
                                <TextElement 
                                    value={data.title || "Get In Touch"}
                                    placeholder="Get In Touch"
                                    onCommit={(v) => updateScalar("title", v)}
                                />
                            </h2>
                            <span className={`h-px w-8 sm:w-16 bg-blue-500/50 hidden sm:block`}></span>
                        </motion.div>
                        
                        <motion.div 
                            initial={{ opacity: 0 }}
                            whileInView={{ opacity: 1 }}
                            viewport={{ once: false, amount: 0.1 }}
                            transition={{ delay: 0.1 }}
                            className={`text-sm sm:text-base max-w-lg ${isLeftAlign ? '' : 'mx-auto'} leading-relaxed break-words font-medium ${textSecondary}`}
                        >
                            <TextElement 
                                multiline 
                                value={data.text || ""}
                                placeholder="Reach out for collaborations."
                                onCommit={(v) => updateScalar("text", v)}
                            />
                        </motion.div>

                        {(data.email || data.phone || data.linkedin || data.github) && (
                            <motion.div 
                                variants={staggerContainer}
                                initial="hidden"
                                whileInView="show"
                                viewport={{ once: false, amount: 0.1 }}
                                className={`flex flex-wrap ${isLeftAlign ? 'justify-start' : 'justify-center'} gap-2.5 sm:gap-4 mt-6 sm:mt-8 max-w-full`}
                            >
                                {data.email && (
                                    <motion.span variants={staggerItem} whileHover={{ scale: 1.03 }} className={`px-4 sm:px-5 py-2 sm:py-2.5 border rounded-full text-xs sm:text-sm font-bold transition-colors shadow-sm max-w-full break-all ${badgeClass}`}>
                                        <TextElement value={data.email} placeholder="email" onCommit={(v) => updateScalar("email", v)} />
                                    </motion.span>
                                )}
                                {data.phone && (
                                    <motion.span variants={staggerItem} whileHover={{ scale: 1.03 }} className={`px-4 sm:px-5 py-2 sm:py-2.5 border rounded-full text-xs sm:text-sm font-bold transition-colors shadow-sm max-w-full break-all ${badgeClass}`}>
                                        <TextElement value={data.phone} placeholder="phone" onCommit={(v) => updateScalar("phone", v)} />
                                    </motion.span>
                                )}
                                {data.linkedin && (
                                    <motion.a variants={staggerItem} whileHover={{ scale: 1.03 }} href={data.linkedin.startsWith("http") ? data.linkedin : `https://${data.linkedin}`} target="_blank" rel="noopener noreferrer" className={`px-4 sm:px-5 py-2 sm:py-2.5 border rounded-full text-xs sm:text-sm font-bold transition-colors hover:bg-white/5 shadow-sm ${badgeClass}`}>
                                        LinkedIn
                                    </motion.a>
                                )}
                                {data.github && (
                                    <motion.a variants={staggerItem} whileHover={{ scale: 1.03 }} href={data.github.startsWith("http") ? data.github : `https://${data.github}`} target="_blank" rel="noopener noreferrer" className={`px-4 sm:px-5 py-2 sm:py-2.5 border rounded-full text-xs sm:text-sm font-bold transition-colors hover:bg-white/5 shadow-sm ${badgeClass}`}>
                                        GitHub
                                    </motion.a>
                                )}
                            </motion.div>
                        )}

                        <motion.form 
                            variants={staggerContainer}
                            initial="hidden"
                            whileInView="show"
                            viewport={{ once: false, amount: 0.1 }}
                            onSubmit={submitContact} 
                            onClick={(e) => e.stopPropagation()} 
                            className={`max-w-md mx-auto mt-12 flex flex-col gap-5 text-left p-8 rounded-3xl border shadow-lg backdrop-blur-xl ${cardBg} ${borderClass}`}
                        >
                            <motion.div variants={staggerItem} className="group/input">
                                {/* FIX: Input is unlocked ONLY when isPreview is true */}
                                <input 
                                    type="text"
                                    value={cName}
                                    onChange={(e) => setCName(e.target.value)}
                                    placeholder="Your name"
                                    readOnly={!isPreview}
                                    className={`w-full px-5 py-4 rounded-xl text-base font-medium outline-none border transition-all duration-300 focus:-translate-y-1 focus:ring-2 focus:ring-blue-500/30 ${trackBgLight} focus:${trackBg} ${borderClass} ${textPrimary} ${placeholderClass} ${!isPreview ? 'opacity-50 cursor-not-allowed' : ''}`}
                                />
                            </motion.div>
                            <motion.div variants={staggerItem} className="group/input">
                                {/* FIX: Input is unlocked ONLY when isPreview is true */}
                                <input 
                                    type="email"
                                    value={cEmail}
                                    onChange={(e) => setCEmail(e.target.value)}
                                    placeholder="you@email.com"
                                    readOnly={!isPreview}
                                    className={`w-full px-5 py-4 rounded-xl text-base font-medium outline-none border transition-all duration-300 focus:-translate-y-1 focus:ring-2 focus:ring-blue-500/30 ${trackBgLight} focus:${trackBg} ${borderClass} ${textPrimary} ${placeholderClass} ${!isPreview ? 'opacity-50 cursor-not-allowed' : ''}`}
                                />
                            </motion.div>
                            <motion.div variants={staggerItem} className="group/input">
                                {/* FIX: Textarea is unlocked ONLY when isPreview is true */}
                                <textarea 
                                    rows="4"
                                    value={cMessage}
                                    onChange={(e) => setCMessage(e.target.value)}
                                    placeholder="Tell me about your project…"
                                    readOnly={!isPreview}
                                    className={`w-full px-5 py-4 rounded-xl text-base font-medium outline-none border resize-none transition-all duration-300 focus:-translate-y-1 focus:ring-2 focus:ring-blue-500/30 ${trackBgLight} focus:${trackBg} ${borderClass} ${textPrimary} ${placeholderClass} ${!isPreview ? 'opacity-50 cursor-not-allowed' : ''}`}
                                />
                            </motion.div>
                            
                            <motion.button 
                                variants={staggerItem}
                                type="submit"
                                // FIX: Button is fully functional ONLY when isPreview is true
                                disabled={cSending || !isPreview}
                                whileHover={isPreview ? { scale: 1.02 } : {}}
                                whileTap={isPreview ? { scale: 0.98 } : {}}
                                className={`w-full py-4 mt-2 rounded-xl text-sm font-bold transition-all shadow-md ${!isPreview ? 'opacity-50 cursor-not-allowed' : 'hover:shadow-blue-500/10 hover:border-white/10'} ${badgeClass}`}
                            >
                                {cSending ? "Sending…" : "Send Message"}
                            </motion.button>
                        </motion.form>
                    </div>
                </div>
            )}
            {/* 6. WORK EXPERIENCE SECTION */}
            {currentType === 'experience' && (
                <div className={`${sectionPaddingTall} px-2 sm:px-4 ${sectionTextAlignClass}`}>
                    <motion.div {...fadeUpConfig} className={`${innerWidthDefault4xl} space-y-8 sm:space-y-12`}>
                        <motion.div 
                            initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false }}
                            className={`flex items-center ${headingRowAlignClass} gap-3 sm:gap-4 w-full mb-8 sm:mb-12`}
                        >
                            {!isLeftAlign && <span className="h-px w-8 sm:w-16 bg-blue-500/50 hidden sm:block"></span>}
                            <h2 className={`text-2xl sm:text-3xl md:text-4xl uppercase font-display ${headingWeightOverride} tracking-widest ${headingTextAlignClass} ${textPrimary}`}>
                                <TextElement 
                                    value={data.title || "Work Experience"}
                                    placeholder="Work Experience"
                                    onCommit={(v) => updateScalar("title", v)}
                                />
                            </h2>
                            <span className={`h-px w-8 sm:w-16 bg-blue-500/50 hidden sm:block`}></span>
                        </motion.div>
                        <div className="relative border-l-2 ml-3 sm:ml-6 md:ml-8 space-y-6 sm:space-y-8" style={{ borderColor: 'rgba(59,130,246,0.2)' }}>
                            {(data.items || []).length === 0 && isPreview && (
                                <div className={`p-8 sm:p-12 flex flex-col items-center justify-center text-center rounded-2xl sm:rounded-3xl border ${borderClass} ${cardBg} w-full max-w-2xl mx-auto my-6 sm:my-8 shadow-sm`}>
                                    <div className="w-14 h-14 sm:w-16 sm:h-16 mb-4 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500/50">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="14" x="2" y="7" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
                                    </div>
                                    <h3 className={`text-base sm:text-lg font-bold mb-2 ${textPrimary}`}>No Experience Listed</h3>
                                    <p className={`text-xs sm:text-sm max-w-sm mx-auto ${textSecondary}`}>This section is currently empty. Check back later for updates.</p>
                                </div>
                            )}
                            {(data.items || []).map((item, idx) => (
                                <motion.div key={idx} variants={staggerItem} className="relative pl-5 sm:pl-8 md:pl-10">
                                    <div className={`absolute left-0 top-7 -translate-x-1/2 w-3.5 h-3.5 sm:w-4 sm:h-4 bg-blue-500 rounded-full border-2 ${borderClass} shadow-[0_0_15px_rgba(59,130,246,0.5)]`} />
                                    <div className={"relative group p-4 sm:p-6 rounded-2xl border backdrop-blur-md shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg " + cardBg + " " + borderClass}>
                                        {!isPreview && (
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); removeArrayItem('items', idx); }}
                                                className="absolute -top-2.5 -right-2.5 w-7 h-7 flex items-center justify-center text-white opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all rounded-full bg-red-500 hover:bg-red-600 shadow-lg z-30 text-xs font-bold cursor-pointer active:scale-95"
                                                title="Remove Position"
                                                aria-label="Remove Position"
                                            >
                                                <X className="w-3.5 h-3.5 text-white" />
                                            </button>
                                        )}
                                        <h3 className={"text-lg sm:text-xl font-bold mb-1.5 break-words " + textPrimary}>
                                            <TextElement value={item.title} placeholder="Job Title" onCommit={(v) => updateArrayItem('items', idx, 'title', v)} />
                                        </h3>
                                        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-semibold mb-3 text-blue-400">
                                            <span className="font-bold">
                                                <TextElement value={item.company} placeholder="Company Name" onCommit={(v) => updateArrayItem('items', idx, 'company', v)} />
                                            </span>
                                            <span className="opacity-50">•</span>
                                            <span className={`px-2.5 py-0.5 rounded-md font-mono text-[11px] sm:text-xs ${badgeClass}`}>
                                                <TextElement value={item.dates} placeholder="Dates (e.g. 2021 - Present)" onCommit={(v) => updateArrayItem('items', idx, 'dates', v)} />
                                            </span>
                                        </div>
                                        <div className={"text-xs sm:text-sm leading-relaxed break-words " + textSecondary}>
                                            <TextElement multiline value={item.description} placeholder="Description of responsibilities and achievements." onCommit={(v) => updateArrayItem('items', idx, 'description', v)} />
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                        {!isPreview && (
                            <div className="pt-6 sm:pt-10 w-full px-2">
                                <button 
                                    onClick={(e) => { e.stopPropagation(); addArrayItem('items', { title: "New Position", company: "Company", dates: "YYYY - Present", description: "Brief description of responsibilities." }); }}
                                    className={`w-full max-w-5xl mx-auto py-4 sm:py-5 rounded-xl border border-dashed text-sm sm:text-base font-bold opacity-60 hover:opacity-100 transition-all hover:bg-white/5 flex flex-col justify-center items-center ${textPrimary} ${borderClass}`}
                                >
                                    + Add Another Experience
                                </button>
                            </div>
                        )}
                    </motion.div>
                </div>
            )}

            {/* 7. SERVICES SECTION */}
            {currentType === 'services' && (
                <div className={`${sectionPaddingTall} px-3 sm:px-6 ${sectionTextAlignClass}`}>
                    <motion.div {...fadeUpConfig} className={`${innerWidthDefault6xl} space-y-8 sm:space-y-12`}>
                        <motion.div 
                            initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false }}
                            className={`flex items-center ${headingRowAlignClass} gap-3 sm:gap-4 w-full mb-8 sm:mb-12`}
                        >
                            {!isLeftAlign && <span className="h-px w-8 sm:w-16 bg-blue-500/50 hidden sm:block"></span>}
                            <h2 className={`text-2xl sm:text-3xl md:text-4xl uppercase font-display ${headingWeightOverride} tracking-widest ${headingTextAlignClass} ${textPrimary}`}>
                                <TextElement 
                                    value={data.title || "Services & Offerings"}
                                    placeholder="Services & Offerings"
                                    onCommit={(v) => updateScalar("title", v)}
                                />
                            </h2>
                            <span className={`h-px w-8 sm:w-16 bg-blue-500/50 hidden sm:block`}></span>
                        </motion.div>
                        <motion.div variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: false, amount: 0.1 }} data-mobile-cols={editorMeta.responsive?.mobileColumns || "1"} className={`grid ${buildGridColumnsClass(editorMeta.layout?.columns, editorMeta.responsive?.mobileColumns, "grid-cols-1 md:grid-cols-2 lg:grid-cols-3")} gap-4 sm:gap-6`}>
                            {(data.items || []).length === 0 && isPreview && (
                                <div className={`col-span-full p-8 sm:p-12 flex flex-col items-center justify-center text-center rounded-2xl sm:rounded-3xl border ${borderClass} ${cardBg} w-full shadow-sm`}>
                                    <div className="w-14 h-14 sm:w-16 sm:h-16 mb-4 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500/50">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                                    </div>
                                    <h3 className={`text-base sm:text-lg font-bold mb-2 ${textPrimary}`}>No Services Listed</h3>
                                    <p className={`text-xs sm:text-sm max-w-sm mx-auto ${textSecondary}`}>This section is currently empty. Check back later for updates.</p>
                                </div>
                            )}
                            {(data.items || []).map((item, idx) => (
                                <motion.div key={idx} variants={staggerItem} className={"relative group p-5 sm:p-8 rounded-2xl sm:rounded-3xl border shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl " + cardBg + " " + borderClass}>
                                    {!isPreview && (
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); removeArrayItem('items', idx); }}
                                            className="absolute top-3 right-3 sm:top-4 sm:right-4 w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center text-white opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all rounded-full bg-red-500 hover:bg-red-600 shadow-lg z-30 text-xs font-bold cursor-pointer active:scale-95"
                                            title="Delete Service"
                                            aria-label="Delete Service"
                                        >
                                            <X className="w-3.5 h-3.5 text-white" />
                                        </button>
                                    )}
                                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-500/20 text-blue-400 rounded-xl flex items-center justify-center mb-4 sm:mb-6 text-xl sm:text-2xl">
                                        ⚡
                                    </div>
                                    <h3 className={"text-lg sm:text-xl font-bold mb-2 sm:mb-3 " + textPrimary}>
                                        <TextElement value={item.title} placeholder="Service Name" onCommit={(v) => updateArrayItem('items', idx, 'title', v)} />
                                    </h3>
                                    <p className={"text-xs sm:text-sm leading-relaxed " + textSecondary}>
                                        <TextElement multiline value={item.description} placeholder="Detailed description of what you offer." onCommit={(v) => updateArrayItem('items', idx, 'description', v)} />
                                    </p>
                                </motion.div>
                            ))}
                        </motion.div>
                        {!isPreview && (
                            <div className="pt-8 sm:pt-10 w-full px-2">
                                <button 
                                    onClick={(e) => { e.stopPropagation(); addArrayItem('items', { title: "New Service", description: "Detailed description of what you offer." }); }}
                                    className={`w-full max-w-5xl mx-auto py-4 sm:py-5 rounded-xl border border-dashed text-sm sm:text-base font-bold opacity-50 hover:opacity-100 transition-all hover:bg-white/5 flex flex-col justify-center items-center ${textPrimary} ${borderClass}`}
                                >
                                    + Add Another Service
                                </button>
                            </div>
                        )}
                    </motion.div>
                </div>
            )}

            {/* 8. TESTIMONIALS SECTION */}
            {currentType === 'testimonials' && (
                <div className={`${sectionPaddingTall} px-3 sm:px-6 ${sectionTextAlignClass}`}>
                    <motion.div {...fadeUpConfig} className={`${innerWidthDefault6xl} space-y-8 sm:space-y-12`}>
                        <motion.div 
                            initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false }}
                            className={`flex items-center ${headingRowAlignClass} gap-3 sm:gap-4 w-full mb-8 sm:mb-12`}
                        >
                            {!isLeftAlign && <span className="h-px w-8 sm:w-16 bg-blue-500/50 hidden sm:block"></span>}
                            <h2 className={`text-2xl sm:text-3xl md:text-4xl uppercase font-display ${headingWeightOverride} tracking-widest ${headingTextAlignClass} ${textPrimary}`}>
                                <TextElement 
                                    value={data.title || "Client Testimonials"}
                                    placeholder="Client Testimonials"
                                    onCommit={(v) => updateScalar("title", v)}
                                />
                            </h2>
                            <span className={`h-px w-8 sm:w-16 bg-blue-500/50 hidden sm:block`}></span>
                        </motion.div>
                        <motion.div variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: false, amount: 0.1 }} data-mobile-cols={editorMeta.responsive?.mobileColumns || "1"} className={`grid ${buildGridColumnsClass(editorMeta.layout?.columns, editorMeta.responsive?.mobileColumns, "grid-cols-1 md:grid-cols-2")} gap-4 sm:gap-8`}>
                            {(data.items || []).length === 0 && isPreview && (
                                <div className={`col-span-full p-8 sm:p-12 flex flex-col items-center justify-center text-center rounded-2xl sm:rounded-3xl border ${borderClass} ${cardBg} w-full shadow-sm`}>
                                    <div className="w-14 h-14 sm:w-16 sm:h-16 mb-4 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500/50">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                                    </div>
                                    <h3 className={`text-base sm:text-lg font-bold mb-2 ${textPrimary}`}>No Testimonials</h3>
                                    <p className={`text-xs sm:text-sm max-w-sm mx-auto ${textSecondary}`}>This section is currently empty. Check back later for updates.</p>
                                </div>
                            )}
                            {(data.items || []).map((item, idx) => (
                                <motion.div key={idx} variants={staggerItem} className={"p-5 sm:p-8 rounded-2xl sm:rounded-3xl border shadow-sm relative group " + cardBg + " " + borderClass}>
                                    {!isPreview && (
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); removeArrayItem('items', idx); }}
                                            className="absolute top-3 right-3 sm:top-4 sm:right-4 w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center text-white opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all rounded-full bg-red-500 hover:bg-red-600 shadow-lg z-30 text-xs font-bold cursor-pointer active:scale-95"
                                            title="Delete Testimonial"
                                            aria-label="Delete Testimonial"
                                        >
                                            <X className="w-3.5 h-3.5 text-white" />
                                        </button>
                                    )}
                                    <div className="absolute top-4 right-4 sm:top-6 sm:right-6 text-4xl sm:text-6xl text-blue-500/20 font-serif leading-none select-none pointer-events-none">
                                        &quot;
                                    </div>
                                    <p className={"text-base sm:text-lg md:text-xl italic leading-relaxed mb-6 sm:mb-8 relative z-10 " + textSecondary}>
                                        <TextElement multiline value={item.quote} placeholder="A glowing recommendation from a client or colleague." onCommit={(v) => updateArrayItem('items', idx, 'quote', v)} />
                                    </p>
                                    <div className="flex items-center gap-3 sm:gap-4">
                                        <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-500 shadow-inner flex items-center justify-center text-white font-bold text-base sm:text-lg shrink-0">
                                            {(item.name || 'U').charAt(0).toUpperCase()}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <h4 className={"font-bold text-sm sm:text-base " + textPrimary}>
                                                <TextElement value={item.name} placeholder="Person Name" onCommit={(v) => updateArrayItem('items', idx, 'name', v)} />
                                            </h4>
                                            <p style={accentTextStyle} className={"text-xs font-medium " + accentText}>
                                                <TextElement value={item.role} placeholder="Role & Company" onCommit={(v) => updateArrayItem('items', idx, 'role', v)} />
                                            </p>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </motion.div>
                        {!isPreview && (
                            <div className="pt-8 sm:pt-10 w-full px-2">
                                <button 
                                    onClick={(e) => { e.stopPropagation(); addArrayItem('items', { quote: "A glowing recommendation.", name: "Client Name", role: "Role & Company" }); }}
                                    className={`w-full max-w-5xl mx-auto py-4 sm:py-5 rounded-xl border border-dashed text-sm sm:text-base font-bold opacity-50 hover:opacity-100 transition-all hover:bg-white/5 flex flex-col justify-center items-center ${textPrimary} ${borderClass}`}
                                >
                                    + Add Another Testimonial
                                </button>
                            </div>
                        )}
                    </motion.div>
                </div>
            )}

            {/* 9. CERTIFICATIONS & ACHIEVEMENTS SECTION */}
            {(currentType === 'certifications' || currentType === 'achievements') && (
                <div className={`${sectionPaddingTall} px-3 sm:px-6 ${sectionTextAlignClass}`}>
                    <motion.div {...fadeUpConfig} className={`${innerWidthDefault4xl} space-y-8 sm:space-y-12`}>
                        <motion.div 
                            initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false }}
                            className={`flex items-center ${headingRowAlignClass} gap-3 sm:gap-4 w-full mb-8 sm:mb-12`}
                        >
                            {!isLeftAlign && <span className="h-px w-8 sm:w-16 bg-blue-500/50 hidden sm:block"></span>}
                            <h2 className={`text-2xl sm:text-3xl md:text-4xl uppercase font-display ${headingWeightOverride} tracking-widest ${headingTextAlignClass} ${textPrimary}`}>
                                <TextElement 
                                    value={data.title || (currentType === 'achievements' ? "Achievements & Honors" : "Certifications & Awards")}
                                    placeholder={currentType === 'achievements' ? "Achievements & Honors" : "Certifications & Awards"}
                                    onCommit={(v) => updateScalar("title", v)}
                                />
                            </h2>
                            <span className={`h-px w-8 sm:w-16 bg-blue-500/50 hidden sm:block`}></span>
                        </motion.div>
                        <motion.div variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: false, amount: 0.1 }} className="flex flex-col gap-3 sm:gap-4">
                            {(data.items || []).length === 0 && isPreview && (
                                <div className={`p-8 sm:p-12 flex flex-col items-center justify-center text-center rounded-2xl sm:rounded-3xl border ${borderClass} ${cardBg} w-full shadow-sm`}>
                                    <div className="w-14 h-14 sm:w-16 sm:h-16 mb-4 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500/50">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></svg>
                                    </div>
                                    <h3 className={`text-base sm:text-lg font-bold mb-2 ${textPrimary}`}>
                                        {currentType === 'achievements' ? 'No Achievements Listed' : 'No Certifications'}
                                    </h3>
                                    <p className={`text-xs sm:text-sm max-w-sm mx-auto ${textSecondary}`}>This section is currently empty. Check back later for updates.</p>
                                </div>
                            )}
                            {(data.items || []).map((item, idx) => (
                                <motion.div key={idx} variants={staggerItem} className={"relative group flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-6 rounded-2xl border transition-colors hover:bg-white/5 " + cardBg + " " + borderClass}>
                                    {!isPreview && (
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); removeArrayItem('items', idx); }}
                                            className="absolute top-3 right-3 sm:top-4 sm:right-4 w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center text-white opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all rounded-full bg-red-500 hover:bg-red-600 shadow-lg z-30 text-xs font-bold cursor-pointer active:scale-95"
                                            title="Delete Item"
                                            aria-label="Delete Item"
                                        >
                                            <X className="w-3.5 h-3.5 text-white" />
                                        </button>
                                    )}
                                    <div className="flex items-center gap-3 sm:gap-4 mb-3 sm:mb-0 min-w-0 pr-8 sm:pr-0">
                                        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-amber-500/20 text-amber-500 flex items-center justify-center text-lg sm:text-xl shrink-0">
                                            🏆
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <h3 className={"text-base sm:text-lg font-bold " + textPrimary}>
                                                <TextElement value={item.name || item.title} placeholder={currentType === 'achievements' ? "Achievement / Honor" : "Certification Name"} onCommit={(v) => updateArrayItem('items', idx, item.title !== undefined && item.name === undefined ? 'title' : 'name', v)} />
                                            </h3>
                                            <p className={"text-xs sm:text-sm " + textSecondary}>
                                                <TextElement value={item.issuer} placeholder="Issuing Organization" onCommit={(v) => updateArrayItem('items', idx, 'issuer', v)} />
                                            </p>
                                        </div>
                                    </div>
                                    <div style={accentTextStyle} className={"text-xs sm:text-sm font-semibold sm:text-right shrink-0 " + accentText}>
                                        <TextElement value={item.date} placeholder="Year/Date" onCommit={(v) => updateArrayItem('items', idx, 'date', v)} />
                                    </div>
                                </motion.div>
                            ))}
                        </motion.div>
                        {!isPreview && (
                            <div className="pt-8 sm:pt-10 w-full px-2">
                                <button 
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        addArrayItem(
                                            'items',
                                            currentType === 'achievements'
                                                ? { title: "New Achievement", issuer: "Organization", date: "Year/Date" }
                                                : { name: "New Certification", issuer: "Issuing Organization", date: "Year/Date" }
                                        );
                                    }}
                                    className={`w-full max-w-5xl mx-auto py-4 sm:py-5 rounded-xl border border-dashed text-sm sm:text-base font-bold opacity-50 hover:opacity-100 transition-all hover:bg-white/5 flex flex-col justify-center items-center ${textPrimary} ${borderClass}`}
                                >
                                    + Add Another {currentType === 'achievements' ? 'Achievement' : 'Certification'}
                                </button>
                            </div>
                        )}
                    </motion.div>
                </div>
            )}

            {/* 10. STATS SECTION */}
            {currentType === 'stats' && (
                <div className={`${sectionPaddingStd} px-3 sm:px-6 ${sectionTextAlignClass}`}>
                    <motion.div {...fadeUpConfig} className={`${innerWidthDefault6xl} space-y-8 sm:space-y-12`}>
                        <motion.div 
                            initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false }}
                            className={`flex items-center ${headingRowAlignClass} gap-3 sm:gap-4 w-full mb-8 sm:mb-12`}
                        >
                            {!isLeftAlign && <span className="h-px w-8 sm:w-16 bg-blue-500/50 hidden sm:block"></span>}
                            <h2 className={`text-2xl sm:text-3xl md:text-4xl uppercase font-display ${headingWeightOverride} tracking-widest ${headingTextAlignClass} ${textPrimary}`}>
                                <TextElement 
                                    value={data.title || "By the Numbers"}
                                    placeholder="By the Numbers"
                                    onCommit={(v) => updateScalar("title", v)}
                                />
                            </h2>
                            <span className={`h-px w-8 sm:w-16 bg-blue-500/50 hidden sm:block`}></span>
                        </motion.div>
                        <motion.div data-mobile-cols={editorMeta.responsive?.mobileColumns || "1"} variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: false, amount: 0.1 }} className={`grid ${buildGridColumnsClass(editorMeta.layout?.columns, editorMeta.responsive?.mobileColumns, "grid-cols-2 md:grid-cols-4")} gap-3 sm:gap-6`}>
                            {(data.items || []).length === 0 && isPreview && (
                                <div className={`col-span-full p-8 sm:p-12 flex flex-col items-center justify-center text-center rounded-2xl sm:rounded-3xl border ${borderClass} ${cardBg} w-full shadow-sm`}>
                                    <div className="w-14 h-14 sm:w-16 sm:h-16 mb-4 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500/50">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
                                    </div>
                                    <h3 className={`text-base sm:text-lg font-bold mb-2 ${textPrimary}`}>No Stats Available</h3>
                                    <p className={`text-xs sm:text-sm max-w-sm mx-auto ${textSecondary}`}>This section is currently empty. Check back later for updates.</p>
                                </div>
                            )}
                            {(data.items || []).map((item, idx) => (
                                <motion.div key={idx} variants={staggerItem} className={`relative group ${isLeftAlign ? 'text-left' : 'text-center'} p-4 sm:p-8 rounded-2xl sm:rounded-3xl border ${cardBg} ${borderClass}`}>
                                    {!isPreview && (
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); removeArrayItem('items', idx); }}
                                            className="absolute top-2 right-2 sm:top-3 sm:right-3 w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center text-white opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all rounded-full bg-red-500 hover:bg-red-600 shadow-lg z-30 text-xs font-bold cursor-pointer active:scale-95"
                                            title="Delete Stat"
                                            aria-label="Delete Stat"
                                        >
                                            <X className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white" />
                                        </button>
                                    )}
                                    <div style={accentTextStyle} className={"text-2xl sm:text-4xl md:text-5xl font-black mb-1 sm:mb-2 " + accentText}>
                                        <TextElement value={item.metric} placeholder="50+" onCommit={(v) => updateArrayItem('items', idx, 'metric', v)} />
                                    </div>
                                    <div className={"text-[10px] sm:text-xs md:text-sm font-bold uppercase tracking-wider sm:tracking-widest " + textSecondary}>
                                        <TextElement value={item.label} placeholder="Projects" onCommit={(v) => updateArrayItem('items', idx, 'label', v)} />
                                    </div>
                                </motion.div>
                            ))}
                        </motion.div>
                        {!isPreview && (
                            <div className="pt-8 sm:pt-10 w-full px-2">
                                <button 
                                    onClick={(e) => { e.stopPropagation(); addArrayItem('items', { metric: "50+", label: "Projects" }); }}
                                    className={`w-full max-w-5xl mx-auto py-4 sm:py-5 rounded-xl border border-dashed text-sm sm:text-base font-bold opacity-50 hover:opacity-100 transition-all hover:bg-white/5 flex flex-col justify-center items-center ${textPrimary} ${borderClass}`}
                                >
                                    + Add Another Stat
                                </button>
                            </div>
                        )}
                    </motion.div>
                </div>
            )}

            {/* 11. BLOG / ARTICLES SECTION */}
            {(currentType === 'blog' || currentType === 'articles') && (
                <div className={`${sectionPaddingTall} px-3 sm:px-6 ${sectionTextAlignClass}`}>
                    <motion.div {...fadeUpConfig} className={`${innerWidthDefault6xl} space-y-8 sm:space-y-12`}>
                        <motion.div 
                            initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false }}
                            className={`flex items-center ${headingRowAlignClass} gap-3 sm:gap-4 w-full mb-8 sm:mb-12`}
                        >
                            {!isLeftAlign && <span className="h-px w-8 sm:w-16 bg-blue-500/50 hidden sm:block"></span>}
                            <h2 className={`text-2xl sm:text-3xl md:text-4xl uppercase font-display ${headingWeightOverride} tracking-widest ${headingTextAlignClass} ${textPrimary}`}>
                                <TextElement 
                                    value={data.title || "Publications & Articles"}
                                    placeholder="Publications & Articles"
                                    onCommit={(v) => updateScalar("title", v)}
                                />
                            </h2>
                            <span className={`h-px w-8 sm:w-16 bg-blue-500/50 hidden sm:block`}></span>
                        </motion.div>
                        <motion.div variants={staggerContainer} initial="hidden" whileInView="show" viewport={{ once: false, amount: 0.1 }} data-mobile-cols={editorMeta.responsive?.mobileColumns || "1"} className={`grid ${buildGridColumnsClass(editorMeta.layout?.columns, editorMeta.responsive?.mobileColumns, "grid-cols-1 md:grid-cols-2 lg:grid-cols-3")} gap-4 sm:gap-6`}>
                            {(data.articles || []).length === 0 && isPreview && (
                                <div className={`col-span-full p-8 sm:p-12 flex flex-col items-center justify-center text-center rounded-2xl sm:rounded-3xl border ${borderClass} ${cardBg} w-full shadow-sm`}>
                                    <div className="w-14 h-14 sm:w-16 sm:h-16 mb-4 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500/50">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
                                    </div>
                                    <h3 className={`text-base sm:text-lg font-bold mb-2 ${textPrimary}`}>No Articles Yet</h3>
                                    <p className={`text-xs sm:text-sm max-w-sm mx-auto ${textSecondary}`}>This section is currently empty. Check back later for updates.</p>
                                </div>
                            )}
                            {(data.articles || []).map((item, idx) => {
                                const CardComponent = isPreview ? motion.a : motion.div;
                                const linkProps = isPreview ? {
                                    href: item.link ? (item.link.startsWith('http') ? item.link : 'https://' + item.link) : '#',
                                    target: "_blank",
                                    rel: "noopener noreferrer"
                                } : {};

                                return (
                                <CardComponent 
                                    key={idx} 
                                    variants={staggerItem} 
                                    {...linkProps}
                                    className={"relative group block p-5 sm:p-8 rounded-2xl sm:rounded-3xl border shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl " + cardBg + " " + borderClass}
                                >
                                    {!isPreview && (
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); removeArrayItem('articles', idx); }}
                                            className="absolute top-3 right-3 sm:top-4 sm:right-4 w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center text-white opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all rounded-full bg-red-500 hover:bg-red-600 shadow-lg z-30 text-xs font-bold cursor-pointer active:scale-95"
                                            title="Delete Article"
                                            aria-label="Delete Article"
                                        >
                                            <X className="w-3.5 h-3.5 text-white" />
                                        </button>
                                    )}
                                    <div style={accentTextStyle} className={"text-[10px] sm:text-xs font-bold uppercase tracking-wider mb-2 sm:mb-3 flex items-center justify-between " + accentText}>
                                        <span><TextElement value={item.publisher} placeholder="Publisher" onCommit={(v) => updateArrayItem('articles', idx, 'publisher', v)} /></span>
                                        <span><TextElement value={item.date} placeholder="Date" onCommit={(v) => updateArrayItem('articles', idx, 'date', v)} /></span>
                                    </div>
                                    <h3 className={"text-lg sm:text-xl font-bold mb-3 sm:mb-4 group-hover:text-blue-400 transition-colors " + textPrimary}>
                                        <TextElement value={item.title} placeholder="Article Title" onCommit={(v) => updateArrayItem('articles', idx, 'title', v)} />
                                    </h3>
                                    {!isPreview ? (
                                        <div className={`mt-2 text-xs font-mono flex items-center gap-2 p-2 rounded-lg ${trackBgLight} border ${borderClass}`}>
                                            <span className="shrink-0 font-bold opacity-60">🔗</span>
                                            <div className="flex-1 truncate">
                                                <TextElement 
                                                    value={item.link || ""} 
                                                    placeholder="Paste Article Link URL" 
                                                    onCommit={(v) => updateArrayItem('articles', idx, 'link', v)} 
                                                />
                                            </div>
                                        </div>
                                    ) : (
                                        <div className={"text-xs sm:text-sm font-bold flex items-center gap-2 " + textSecondary}>
                                            Read Article <span>→</span>
                                        </div>
                                    )}
                                </CardComponent>
                            );})}
                        </motion.div>
                        {!isPreview && (
                            <div className="pt-8 sm:pt-10 w-full px-2">
                                <button 
                                    onClick={(e) => { e.stopPropagation(); addArrayItem('articles', { publisher: "Publisher", date: "Date", title: "Article Title", link: "" }); }}
                                    className={`w-full max-w-5xl mx-auto py-4 sm:py-5 rounded-xl border border-dashed text-sm sm:text-base font-bold opacity-50 hover:opacity-100 transition-all hover:bg-white/5 flex flex-col justify-center items-center ${textPrimary} ${borderClass}`}
                                >
                                    + Add Another Article
                                </button>
                            </div>
                        )}
                    </motion.div>
                </div>
            )}

            {/* GITHUB ACTIVITY STANDALONE BLOCK */}
            {currentType === 'github_activity' && (
                <div className={`${sectionPaddingStd} px-3 sm:px-6 ${sectionTextAlignClass}`}>
                    <motion.div {...fadeUpConfig} className={`${innerWidthDefault5xl} space-y-8 sm:space-y-12`}>
                        <motion.div 
                            initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: false }}
                            className={`flex items-center ${headingRowAlignClass} gap-3 sm:gap-4 w-full mb-8 sm:mb-12`}
                        >
                            {!isLeftAlign && <span className="h-px w-8 sm:w-16 bg-blue-500/50 hidden sm:block"></span>}
                            <h2 className={`text-2xl sm:text-3xl md:text-4xl uppercase font-display ${headingWeightOverride} tracking-widest ${headingTextAlignClass} ${textPrimary}`}>
                                <TextElement 
                                    value={data.title || "Open Source Activity"}
                                    placeholder="Open Source Activity"
                                    onCommit={(v) => updateScalar("title", v)}
                                />
                            </h2>
                            <span className={`h-px w-8 sm:w-16 bg-blue-500/50 hidden sm:block`}></span>
                        </motion.div>
                        <div className={`p-4 sm:p-8 rounded-2xl sm:rounded-3xl border shadow-lg overflow-hidden ${cardBg} ${borderClass}`}>
                            <div className={`w-full overflow-x-auto custom-scrollbar pb-4 ${textPrimary}`}>
                                <div className="w-max mx-auto px-2" style={{ color: 'inherit' }}>
                                    <GitHubCalendar 
                                        username={(data.githubUsername || "torvalds").trim()} 
                                        colorScheme={isLightCanvas ? 'light' : 'dark'}
                                        blockSize={12}
                                        blockMargin={4}
                                        fontSize={12}
                                    />
                                </div>
                            </div>
                        </div>
                        {!isPreview && (
                            <div className={`text-sm font-mono w-full ${textSecondary} flex items-center gap-3 p-3 rounded-xl ${trackBgLight} border ${borderClass} max-w-md mx-auto`}>
                                <span className="text-xl shrink-0">🐙</span>
                                <div className="flex-1 truncate w-full">
                                    <TextElement 
                                        value={data.githubUsername || ""}
                                        placeholder="Enter GitHub Username (e.g. torvalds)"
                                        onCommit={(v) => updateScalar("githubUsername", v)}
                                    />
                                </div>
                            </div>
                        )}
                    </motion.div>
                </div>
            )}

            {/* DEFAULT FALLBACK FOR UNKNOWN BLOCKS */}
            {!["hero", "about", "education", "skills", "projects_grid", "github_activity", "contact", "experience", "services", "testimonials", "certifications", "achievements", "stats", "blog", "articles"].includes(currentType) && (
                <motion.div variants={staggerItem} className={`p-12 border ${borderClass} rounded-3xl ${cardBg} text-center`}>
                    <p className={`text-sm ${textSecondary} mb-4 uppercase tracking-widest font-bold`}>[Empty {currentType} Block]</p>
                    <p className={`text-xs ${textSecondary}`}>Select this block and use the Right Sidebar tools to populate data.</p>
                </motion.div>
            )}
        </div>
        </PortfolioRenderContext.Provider>
    );
}