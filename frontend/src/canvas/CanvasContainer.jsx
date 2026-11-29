import { memo, useState, useEffect, useMemo } from 'react';
import { DndContext, PointerSensor, closestCenter, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy, horizontalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
    Sparkles, Menu, X, FileUp, Plus, GripVertical, Copy, Trash2,
    Eye, EyeOff, Lock, Unlock, ChevronUp, ChevronDown
} from 'lucide-react';
import RenderPageContent from './RenderPageContent';
import { PORTFOLIO_THEMES, PORTFOLIO_FONTS } from './themes';
import { downloadPortfolioPdf } from '../utils/downloadResumePdf';
import { notify } from '../toast';
import PortfolioSkeleton from '../components/portfolio/PortfolioSkeleton';
import {
    getDeviceHiddenSummary,
    getSectionDisplayName,
    getSectionEditorMeta,
} from '../utils/editorConfig';


function SortableSection({ section, children }) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id });
    return ( 
        <div 
            ref={setNodeRef} 
            style={{ 
                transform: CSS.Transform.toString(transform), 
                transition, 
                zIndex: isDragging ? 50 : 1 
            }}
            className={`transition-opacity duration-300 ${isDragging ? 'opacity-80 scale-[1.02] shadow-2xl' : 'opacity-100'}`}
        > 
            {children({ listeners, attributes, isDragging })} 
        </div>
    );
}

function SortableNavItem({ item, onClick, currentTheme, isActive, isLightCanvas }) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
    return (
        <button
            ref={setNodeRef}
            type="button"
            onClick={() => onClick(item.label)}
            {...attributes}
            {...listeners}
            className={`relative px-3 py-1.5 rounded-lg text-sm font-bold transition-all duration-300 whitespace-nowrap cursor-pointer ${
                isDragging ? 'cursor-grabbing opacity-50 scale-105 z-50' : 'cursor-grab'
            } ${
                isActive 
                    ? `${currentTheme.accentText || 'text-blue-400'} ${isLightCanvas ? 'bg-slate-900/10' : 'bg-white/10'} shadow-xs` 
                    : `${currentTheme.textSecondary || 'text-slate-400'} ${isLightCanvas ? 'hover:bg-slate-900/5 hover:text-slate-900' : 'hover:bg-white/5 hover:text-white'}`
            }`}
            style={{
                transform: CSS.Transform.toString(transform),
                transition
            }}
        >
            <span className={`transition-opacity ${isActive ? (currentTheme.accentText || 'text-blue-400') : (currentTheme.textPrimary || (isLightCanvas ? 'text-slate-900' : 'text-white'))}`}>
                {item.label}
            </span>
            {isActive && (
                <span className={`absolute bottom-0 left-2.5 right-2.5 h-[2px] rounded-full ${currentTheme.accentBg || 'bg-blue-500'}`} />
            )}
        </button>
    );
}

function EmptyCanvasState({ onAddSection, isLightCanvas }) {
    const handleTriggerResume = () => {
        const fileInput = document.querySelector('input[type="file"][accept*=".pdf"]');
        if (fileInput) {
            fileInput.click();
        } else {
            notify("Select 'Upload Resume' from the Left Sidebar", "info");
        }
    };

    const handleTriggerStructure = () => {
        if (onAddSection) {
            onAddSection('hero');
        } else {
            notify("Choose a module from the Right Sidebar", "info");
        }
    };

    return (
        <div className={`w-full max-w-xl mx-auto my-12 border rounded-2xl p-8 sm:p-10 flex flex-col items-center justify-center text-center transition-all duration-300 backdrop-blur-xl relative z-10 shadow-2xl ${
            isLightCanvas
                ? 'border-slate-200 bg-white/95 text-slate-900'
                : 'border-slate-800/80 bg-slate-900/60 text-white'
        }`}>
            {/* Subtle glow badge */}
            <div className="relative mb-5">
                <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shadow-[0_0_24px_rgba(37,99,235,0.25)]">
                    <Sparkles className="w-6 h-6 text-blue-400" />
                </div>
            </div>
            
            <h3 className={`text-lg sm:text-xl font-bold mb-2 tracking-tight font-sora ${isLightCanvas ? 'text-slate-900' : 'text-white'}`}>
                Start Building Your Portfolio
            </h3>
            <p className={`text-xs sm:text-sm max-w-md mb-8 leading-relaxed ${isLightCanvas ? 'text-slate-600' : 'text-slate-400'}`}>
                Let AI auto-generate your complete portfolio layout from your resume, or build it block by block using structural modules.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full max-w-md">
                <button
                    type="button"
                    onClick={handleTriggerResume}
                    className="w-full sm:flex-1 px-4 py-2.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-md shadow-blue-600/25 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
                >
                    <FileUp className="w-4 h-4" />
                    <span>Generate from Resume</span>
                </button>
                <button
                    type="button"
                    onClick={handleTriggerStructure}
                    className={`w-full sm:flex-1 px-4 py-2.5 rounded-lg text-xs font-semibold border transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] ${
                        isLightCanvas
                            ? 'bg-slate-100 hover:bg-slate-200 text-slate-900 border-slate-300'
                            : 'bg-slate-800/90 hover:bg-slate-700/90 text-slate-200 border-slate-700/80'
                    }`}
                >
                    <Plus className="w-4 h-4 text-blue-500" />
                    <span>Add Hero Block</span>
                </button>
            </div>
        </div>
    );
}

function CanvasContainer({
    activePage,
    sections,
    activeSectionId,
    setActiveSectionId,
    portfolioTheme,
    globalBgImage,
    onDropSection,
    onMoveSection,
    onDuplicateSection,
    onDeleteSection,
    onToggleHidden,
    onToggleLocked,
    onInlineEdit,
    themeMode,
    isPreview = false,
    globalFont = 'font-inter',
    activeHighlightSection,
    aiSuggestionPreview,
    onAddSection,
    isLoading = false,
    canvasViewport = 'desktop',
    canvasZoom = 1,
}) {
    const currentTheme = PORTFOLIO_THEMES[portfolioTheme] || {};
    const currentFontObj = PORTFOLIO_FONTS.find(f => f.id === globalFont) || PORTFOLIO_FONTS[0];
    const displaySections = useMemo(() => sections || [], [sections]);
    const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

    const handleDownloadResume = async () => {
        setIsDownloadingPdf(true);
        try {
            await downloadPortfolioPdf(sections, 'Portfolio_Resume.pdf');
        } catch (err) {
            console.error(err);
            notify('Failed to generate PDF resume.', 'error');
        } finally {
            setIsDownloadingPdf(false);
        }
    };

    const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [activeNavSection, setActiveNavSection] = useState('Home');

    // Derive dynamic nav items from displaySections (exclude hidden blocks in preview)
    const dynamicNavItems = useMemo(() => {
        if (!displaySections || displaySections.length === 0) return [];
        const ignoredTypes = ['footer', 'resume', 'banner'];
        const visiblePool = isPreview
            ? displaySections.filter(s => !getSectionEditorMeta(s).hidden)
            : displaySections;

        const items = [];
        const seenLabels = new Set();

        const heroSection = visiblePool.find(s => (s.section_type || '').toLowerCase().trim() === 'hero');
        if (heroSection) {
            const heroLabel = heroSection?.content_data?._editor?.customLabel?.trim() || 'Home';
            seenLabels.add('home');
            items.push({
                id: `nav-${heroSection.id}`,
                sectionId: heroSection.id,
                label: heroLabel,
                type: 'hero'
            });
        }

        visiblePool.forEach(s => {
            const rawType = (s.section_type || '').toLowerCase().trim();
            if (rawType && !ignoredTypes.includes(rawType) && rawType !== 'hero') {
                let label = s?.content_data?._editor?.customLabel?.trim() || rawType;
                if (label === 'projects_grid') label = 'projects';

                const formattedLabel = label.charAt(0).toUpperCase() + label.slice(1);
                const key = formattedLabel.toLowerCase();
                if (!seenLabels.has(key)) {
                    seenLabels.add(key);
                    items.push({
                        id: `nav-${s.id}`,
                        sectionId: s.id,
                        label: formattedLabel,
                        type: rawType
                    });
                }
            }
        });

        return items;
    }, [displaySections, isPreview]);

    // Handle Nav link click with smooth scroll offset and reduced motion check
    const handleNavClick = (navLabel) => {
        if (!displaySections.length) return;
        setActiveNavSection(navLabel);

        let targetType = navLabel.toLowerCase().trim();
        if (targetType === 'home') targetType = 'hero';
        if (targetType === 'projects') targetType = 'projects_grid';

        const foundSection = displaySections.find(s => {
            const stype = (s.section_type || '').toLowerCase().trim();
            return stype === targetType || 
                   (targetType === 'projects_grid' && stype === 'projects') ||
                   (targetType === 'projects' && stype === 'projects_grid') ||
                   (targetType === 'hero' && stype === 'home');
        });

        if (foundSection) {
            if (!isPreview && setActiveSectionId) {
                setActiveSectionId(foundSection.id);
            }
            setTimeout(() => {
                const targetId = isPreview ? `preview-node-block-${foundSection.id}` : `live-node-block-${foundSection.id}`;
                const targetElement = document.getElementById(targetId);
                
                if (targetElement) {
                    const previewContainer = document.getElementById('preview-scroll-container');
                    const workspaceContainer = document.getElementById('workspace-scroll-container');
                    const prefersReducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                    const scrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';
                    
                    if (isPreview && previewContainer) {
                        const containerRect = previewContainer.getBoundingClientRect();
                        const targetRect = targetElement.getBoundingClientRect();
                        previewContainer.scrollTo({
                            top: previewContainer.scrollTop + (targetRect.top - containerRect.top) - 80,
                            behavior: scrollBehavior
                        });
                    } else if (workspaceContainer) {
                        const containerRect = workspaceContainer.getBoundingClientRect();
                        const targetRect = targetElement.getBoundingClientRect();
                        workspaceContainer.scrollTo({
                            top: workspaceContainer.scrollTop + (targetRect.top - containerRect.top) - 80,
                            behavior: scrollBehavior
                        });
                    } else {
                        const topPos = targetElement.getBoundingClientRect().top + window.scrollY;
                        window.scrollTo({
                            top: topPos - 80,
                            behavior: scrollBehavior
                        });
                    }
                }
            }, 50);
        }
    };

    // Scroll-Spy: Automatically highlight active section on manual scrolling
    useEffect(() => {
        const handleScroll = () => {
            if (!displaySections || displaySections.length === 0 || dynamicNavItems.length === 0) return;

            const previewContainer = document.getElementById('preview-scroll-container');
            const workspaceContainer = document.getElementById('workspace-scroll-container');
            const container = isPreview 
                ? (previewContainer || window) 
                : (workspaceContainer || window);

            const isWin = container === window;
            const scrollTop = isWin ? window.scrollY : container.scrollTop;
            const scrollHeight = isWin ? document.documentElement.scrollHeight : container.scrollHeight;
            const clientHeight = isWin ? window.innerHeight : container.clientHeight;

            // If at the very top, activate Home or the first item
            if (scrollTop < 80) {
                const firstItem = dynamicNavItems[0];
                if (firstItem && activeNavSection !== firstItem.label) {
                    setActiveNavSection(firstItem.label);
                }
                return;
            }

            // If at the very bottom, activate the last item
            if (scrollTop + clientHeight >= scrollHeight - 60) {
                const lastItem = dynamicNavItems[dynamicNavItems.length - 1];
                if (lastItem && activeNavSection !== lastItem.label) {
                    setActiveNavSection(lastItem.label);
                }
                return;
            }

            // Find the active section based on top offset
            let currentActive = null;
            for (const navItem of dynamicNavItems) {
                const targetId = isPreview 
                    ? `preview-node-block-${navItem.sectionId}` 
                    : `live-node-block-${navItem.sectionId}`;
                const el = document.getElementById(targetId);
                if (el) {
                    const rect = el.getBoundingClientRect();
                    const containerTop = isWin ? 0 : container.getBoundingClientRect().top;
                    const relativeTop = rect.top - containerTop;
                    
                    if (relativeTop <= 160 && rect.bottom - containerTop > 100) {
                        currentActive = navItem.label;
                    }
                }
            }

            if (currentActive && currentActive !== activeNavSection) {
                setActiveNavSection(currentActive);
            }
        };

        const previewContainer = document.getElementById('preview-scroll-container');
        const workspaceContainer = document.getElementById('workspace-scroll-container');

        window.addEventListener('scroll', handleScroll, { passive: true });
        if (previewContainer) previewContainer.addEventListener('scroll', handleScroll, { passive: true });
        if (workspaceContainer) workspaceContainer.addEventListener('scroll', handleScroll, { passive: true });

        return () => {
            window.removeEventListener('scroll', handleScroll);
            if (previewContainer) previewContainer.removeEventListener('scroll', handleScroll);
            if (workspaceContainer) workspaceContainer.removeEventListener('scroll', handleScroll);
        };
    }, [displaySections, dynamicNavItems, isPreview, activeNavSection]);

    // Close mobile menu on Escape key
    useEffect(() => {
        if (!isMobileMenuOpen) return;
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                setIsMobileMenuOpen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isMobileMenuOpen]);

    // Auto-scroll when activeHighlightSection changes
    useEffect(() => {
        if (!activeHighlightSection) return undefined;
        const t = setTimeout(() => {
            const targetId = isPreview ? `preview-node-block-${activeHighlightSection}` : `live-node-block-${activeHighlightSection}`;
            const el = document.getElementById(targetId);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 50);
        return () => clearTimeout(t);
    }, [activeHighlightSection, isPreview]);

    const handleDragEnd = ({ active, over }) => {
        if (over && active.id !== over.id && onDropSection) {
            onDropSection(active.id, over.id);
        }
    };

    const handleNavDragEnd = ({ active, over }) => {
        if (over && active.id !== over.id && onDropSection) {
            const activeId = String(active.id).replace('nav-', '');
            const overId = String(over.id).replace('nav-', '');
            onDropSection(activeId, overId);
        }
    };

    const heroSectionData = displaySections.find(s => (s.section_type || '').toLowerCase().trim() === 'hero');
    const heroName = heroSectionData?.content_data?.heading || 'BHARANIDHARAN MARIAPPAN';
    const initials = heroName.split(' ').filter(Boolean).map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'BM';
    const isLightCanvas = Boolean(currentTheme.isLight) && !globalBgImage;
    const canvasSurfaceClass = globalBgImage
        ? 'bg-slate-950 text-slate-50'
        : `${currentTheme.bodyBg || 'bg-[#080D1C]'} ${currentTheme.textPrimary || 'text-slate-50'}`;

    const viewportFrameClass = isPreview && canvasViewport === 'desktop'
        ? 'w-full min-h-screen overflow-visible'
        : canvasViewport === 'mobile'
            ? 'w-[390px] max-w-full rounded-[2.25rem] ring-8 ring-slate-800/80 shadow-2xl border'
            : canvasViewport === 'tablet'
                ? 'w-[768px] max-w-full rounded-[2rem] ring-4 ring-slate-700/60 shadow-2xl border'
                : `w-full max-w-[1360px] shadow-2xl rounded-[1.75rem] border`;

    const isCompactFrame = canvasViewport !== 'desktop';
    const isMobileFrame = canvasViewport === 'mobile';

    const visiblePreviewSections = useMemo(
        () => (isPreview ? displaySections.filter(s => !getSectionEditorMeta(s).hidden) : displaySections),
        [displaySections, isPreview]
    );

    return ( 
        <div
            className="w-full min-w-0 max-w-full flex flex-col items-center relative animate-in fade-in duration-500"
            onClick={() => {
                if (!isPreview && setActiveSectionId) setActiveSectionId(null);
            }}
        > 

            {/* Main Outer Container: isolated via .aurabuild-canvas so app chrome theme never breaks canvas contrast */}
            <div
                data-viewport={canvasViewport}
                className={`aurabuild-canvas ${isLightCanvas ? 'aurabuild-canvas-light' : 'aurabuild-canvas-dark dark'} relative min-w-0 min-h-[700px] transition-all duration-300 ease-out ${viewportFrameClass} ${
                    !isPreview ? (currentTheme.border || 'border-slate-800/80') : ''
                } ${canvasSurfaceClass} [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]`}
                style={{
                    ...currentFontObj.style,
                    ...(!isPreview && canvasZoom !== 1 ? { zoom: canvasZoom } : {}),
                    ...(globalBgImage ? {
                        backgroundImage: `url(${globalBgImage})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        backgroundAttachment: 'fixed',
                    } : {})
                }}
            >
                
                {/* --- PREMIUM GLOBAL BACKGROUND / CONTRAST SCRIM --- */}
                {globalBgImage ? (
                    <div className={`absolute inset-0 pointer-events-none z-0 bg-black/60 backdrop-blur-[4px] ${!isPreview ? 'rounded-[2rem]' : ''}`} />
                ) : !isLightCanvas ? (
                    <div className={`absolute inset-0 pointer-events-none z-0 overflow-hidden ${!isPreview ? 'rounded-[2rem]' : ''}`}>
                        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-900/20 blur-[120px]"></div>
                        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-violet-900/20 blur-[120px]"></div>
                        <div className="absolute top-[40%] right-[20%] w-[30%] h-[30%] rounded-full bg-indigo-900/10 blur-[100px]"></div>
                    </div>
                ) : null}

                {/* --- FULL WIDTH NAVIGATION NAVBAR (Persistent Sticky on Desktop and Mobile) --- */}
                <div className={`sticky top-0 z-50 w-full backdrop-blur-2xl ${globalBgImage ? 'bg-slate-950/75 border-white/10' : (currentTheme.cardBg || 'bg-black/40')} border-b ${currentTheme.border || 'border-slate-700/30'} shadow-lg transition-all duration-300 ${!isPreview ? 'rounded-t-[2rem]' : ''}`}>
                    <div className={`w-full ${isMobileFrame ? 'px-3 py-2.5' : 'px-3 sm:px-6 py-2.5 sm:py-4'} flex items-center justify-between gap-2 sm:gap-3`}>
                        {/* Logo / Initials */}
                        <div className="flex items-center gap-2 sm:gap-3 shrink-0 cursor-pointer" onClick={() => handleNavClick('Home')}>
                            <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center font-black text-sm sm:text-lg shadow-inner ${currentTheme.accentBg || 'bg-blue-600'} text-white`}>
                                {initials}
                            </div>
                            <span className={`font-black tracking-widest uppercase ${isMobileFrame ? 'hidden' : 'hidden sm:block'} text-sm md:text-base leading-none translate-y-[1px] ${globalBgImage ? 'text-white' : (currentTheme.accentText || 'text-blue-400')}`}> 
                                {heroName.split(' ')[0]} 
                            </span> 
                        </div>

                        {/* Navigation Links */}
                        <div className={`${isCompactFrame ? 'hidden' : 'hidden xl:flex'} items-center justify-center gap-1 xl:gap-2.5 opacity-90 overflow-x-auto custom-scrollbar`}> 
                            {!isPreview ? (
                                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleNavDragEnd}>
                                    <SortableContext items={dynamicNavItems.map(item => item.id)} strategy={horizontalListSortingStrategy}>
                                        {dynamicNavItems.map((navItem) => {
                                            const isActive = activeNavSection.toLowerCase() === navItem.label.toLowerCase();
                                            return (
                                                <SortableNavItem 
                                                    key={navItem.id} 
                                                    item={navItem} 
                                                    onClick={handleNavClick} 
                                                    currentTheme={currentTheme}
                                                    isActive={isActive}
                                                    isLightCanvas={isLightCanvas}
                                                />
                                            );
                                        })}
                                    </SortableContext>
                                </DndContext>
                            ) : (
                                dynamicNavItems.map((navItem) => {
                                    const isActive = activeNavSection.toLowerCase() === navItem.label.toLowerCase();
                                    return ( 
                                        <button 
                                            key={navItem.id} 
                                            type="button" 
                                            onClick={() => handleNavClick(navItem.label)} 
                                            className={`relative px-3 py-1.5 rounded-lg text-xs xl:text-sm font-bold transition-all duration-300 whitespace-nowrap cursor-pointer ${
                                                isActive 
                                                    ? `${currentTheme.accentText || 'text-blue-400'} ${isLightCanvas ? 'bg-slate-900/10' : 'bg-white/10'} shadow-xs` 
                                                    : `${currentTheme.textSecondary || 'text-slate-400'} ${isLightCanvas ? 'hover:bg-slate-900/5 hover:text-slate-900' : 'hover:bg-white/5 hover:text-white'}`
                                            }`}
                                        > 
                                            <span className={`transition-opacity ${isActive ? (currentTheme.accentText || 'text-blue-400') : (currentTheme.textPrimary || (isLightCanvas ? 'text-slate-900' : 'text-white'))}`}>
                                                {navItem.label}
                                            </span>
                                            {isActive && (
                                                <span className={`absolute bottom-0 left-2.5 right-2.5 h-[2px] rounded-full ${currentTheme.accentBg || 'bg-blue-500'}`} />
                                            )}
                                        </button>
                                    );
                                })
                            )}
                        </div>

                        {/* Right Side - Resume & Mobile Toggle */}
                        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
                            {isPreview ? (
                                <button
                                    type="button"
                                    disabled={isDownloadingPdf}
                                    onClick={handleDownloadResume}
                                    className={`px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs font-bold transition-all shadow-md hover:shadow-lg ${currentTheme.accentBg || 'bg-blue-600'} text-white flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60`}
                                >
                                    {isDownloadingPdf ? 'Preparing...' : <><span className="hidden sm:inline">Download </span>Resume</>}
                                </button>
                            ) : (
                                <button 
                                    type="button"
                                    onClick={() => notify("Please test Resume Download in the Live Preview.", "info")}
                                    className={`px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs font-bold transition-all shadow-md hover:shadow-lg ${currentTheme.accentBg || 'bg-blue-600'} text-white flex items-center gap-1.5 whitespace-nowrap cursor-pointer`}
                                >
                                    <span className="hidden sm:inline">Download </span>Resume
                                </button>
                            )}

                            {/* Mobile / Compact Menu Toggle Button */}
                            <button 
                                className={`${isCompactFrame ? 'flex' : 'xl:hidden flex'} p-2 transition-colors cursor-pointer rounded-lg min-w-[38px] min-h-[38px] items-center justify-center ${
                                    isLightCanvas
                                        ? 'text-slate-700 hover:text-slate-900 hover:bg-slate-900/10'
                                        : 'text-slate-300 hover:text-white hover:bg-white/10'
                                }`}
                                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                                aria-label="Toggle navigation menu"
                                aria-expanded={isMobileMenuOpen}
                            >
                                {isMobileMenuOpen ? <X className="w-5 h-5 sm:w-6 sm:h-6" /> : <Menu className="w-5 h-5 sm:w-6 sm:h-6" />}
                            </button>
                        </div>
                    </div>

                    {/* Mobile Dropdown Menu with Accessible Backdrop & Auto-Close */}
                    {isMobileMenuOpen && (
                        <>
                            <div 
                                className={`fixed inset-0 bg-black/60 backdrop-blur-xs z-40 ${isCompactFrame ? '' : 'xl:hidden'}`}
                                onClick={() => setIsMobileMenuOpen(false)}
                                aria-hidden="true"
                            />
                            <div className={`${isCompactFrame ? '' : 'xl:hidden'} absolute top-full left-0 w-full border-b ${currentTheme.border || 'border-slate-800/80'} ${isLightCanvas ? 'bg-white/95' : (currentTheme.cardBg || 'bg-slate-950/98')} backdrop-blur-3xl shadow-2xl overflow-y-auto max-h-[75vh] animate-in slide-in-from-top-2 duration-300 z-50 custom-scrollbar`}>
                                <div className="flex flex-col py-3 px-4 sm:px-6 gap-1.5">
                                    {dynamicNavItems.map((navItem) => {
                                        const isActive = activeNavSection.toLowerCase() === navItem.label.toLowerCase();
                                        return (
                                            <button
                                                key={`mobile-${navItem.id}`}
                                                type="button"
                                                onClick={() => {
                                                    handleNavClick(navItem.label);
                                                    setIsMobileMenuOpen(false);
                                                }}
                                                className={`w-full text-left px-4 py-3 rounded-xl font-bold transition-all flex items-center justify-between cursor-pointer ${
                                                    isActive 
                                                        ? `${currentTheme.accentText || 'text-blue-400'} ${isLightCanvas ? 'bg-slate-900/10' : 'bg-white/15'} shadow-xs` 
                                                        : `${currentTheme.textPrimary || (isLightCanvas ? 'text-slate-900' : 'text-white')} ${isLightCanvas ? 'hover:bg-slate-900/5 active:bg-slate-900/10' : 'hover:bg-white/10 active:bg-white/20'}`
                                                }`}
                                            >
                                                <span>{navItem.label}</span>
                                                {isActive && <div className={`w-2 h-2 rounded-full ${currentTheme.accentBg || 'bg-blue-500'}`} />}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </>
                    )}
                </div>

                {/* --- MAIN CONTENT WRAPPER --- */}
                <div className={`relative z-10 w-full min-w-0 max-w-full ${isMobileFrame ? 'p-2.5' : 'p-2 sm:p-5 md:p-8'} flex flex-col ${isPreview && canvasViewport === 'desktop' ? 'max-w-7xl mx-auto' : ''}`}>

                    {isPreview ? (
                        <div key={activePage} className="space-y-12 sm:space-y-16 w-full animate-in slide-in-from-bottom-4 duration-700 ease-out">
                            {visiblePreviewSections.length > 0 ? (
                                visiblePreviewSections.map((section, idx) => (
                                    <div 
                                        key={section.id} 
                                        id={`preview-node-block-${section.id}`} 
                                        className="w-full overflow-visible scroll-mt-24 relative hover:z-[75] focus-within:z-[75]"
                                        style={{ zIndex: visiblePreviewSections.length - idx }}
                                    >
                                        <RenderPageContent 
                                            section={section} 
                                            portfolioTheme={portfolioTheme} 
                                            sections={visiblePreviewSections} 
                                            isPreview={true}
                                        />
                                    </div>
                                ))
                            ) : isLoading ? (
                                <PortfolioSkeleton isPreview={true} themeMode={themeMode} />
                            ) : (
                                <div className={`w-full max-w-xl mx-auto my-12 border rounded-2xl p-8 sm:p-10 text-center backdrop-blur-xl shadow-2xl ${
                                    isLightCanvas
                                        ? 'border-slate-200 bg-white/95 text-slate-900'
                                        : 'border-slate-800/80 bg-slate-900/60 text-white'
                                }`}>
                                    <h3 className={`text-lg sm:text-xl font-bold mb-2 font-sora ${isLightCanvas ? 'text-slate-900' : 'text-white'}`}>
                                        Live Portfolio Updating
                                    </h3>
                                    <p className={`text-xs sm:text-sm leading-relaxed ${isLightCanvas ? 'text-slate-600' : 'text-slate-400'}`}>
                                        The portfolio owner is currently curating their showcase. Please check back shortly.
                                    </p>
                                </div>
                            )}
                        </div>
                    ) : (
                        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                            <SortableContext items={displaySections.map(s => s.id)} strategy={verticalListSortingStrategy}>
                                <div key={activePage} className="space-y-4 sm:space-y-6 w-full pb-20"> 
                                    {displaySections.length > 0 ? (
                                        displaySections.map((section, idx) => {
                                            const isActive = String(section.id) === String(activeSectionId);
                                            const meta = getSectionEditorMeta(section);
                                            const blockLabel = getSectionDisplayName(section);
                                            const hiddenDevices = getDeviceHiddenSummary(meta.responsive);
                                            return ( 
                                                <SortableSection key={section.id} section={section}> 
                                                    {({ listeners, attributes, isDragging }) => {
                                                        const isHighlighted = activeHighlightSection && (String(section.id) === String(activeHighlightSection) || section.section_type === activeHighlightSection);
                                                        const isDimmed = activeHighlightSection && !isHighlighted;
                                                        
                                                        return (
                                                        <div 
                                                            id={`live-node-block-${section.id}`} 
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                if (setActiveSectionId) setActiveSectionId(section.id);
                                                            }} 
                                                            style={{ zIndex: isActive ? 60 : (displaySections.length - idx) }}
                                                            className={`relative group hover:z-[75] focus-within:z-[75] rounded-2xl sm:rounded-3xl border ${isMobileFrame ? 'p-2.5' : 'p-2.5 sm:p-4 md:p-6'} transition-all duration-200 cursor-pointer w-full overflow-visible scroll-mt-24 ${
                                                                isActive
                                                                    ? 'border-indigo-500 bg-indigo-500/[0.04] shadow-[0_0_28px_rgba(99,102,241,0.18)] ring-2 ring-indigo-500/30'
                                                                    : globalBgImage
                                                                        ? 'border-white/10 bg-black/25 hover:bg-black/35 backdrop-blur-sm'
                                                                        : isLightCanvas
                                                                            ? 'border-transparent hover:border-indigo-300/70 bg-slate-900/[0.015] hover:bg-slate-900/[0.03]'
                                                                            : 'border-transparent hover:border-slate-700/70 bg-slate-900/20 hover:bg-slate-900/45'
                                                            } ${isDragging ? 'border-dashed border-indigo-400 bg-indigo-900/20' : ''} ${meta.hidden ? 'opacity-50' : ''} ${isDimmed ? 'opacity-30 scale-[0.98] grayscale-[30%]' : ''} ${isHighlighted ? 'ring-2 ring-indigo-500/60 shadow-[0_0_40px_rgba(99,102,241,0.22)]' : ''}`}
                                                        >
                                                            {/* Top-left Block Identity & Status Pill */}
                                                            <div className={`absolute -top-3 left-3 sm:left-6 z-20 flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-[10px] font-bold tracking-wide transition-all duration-200 border shadow-md ${
                                                                isActive
                                                                    ? 'opacity-100 bg-indigo-600 text-white border-indigo-400/60'
                                                                    : 'opacity-0 group-hover:opacity-100 bg-slate-900/90 text-slate-200 border-slate-700'
                                                            }`}>
                                                                <span className="truncate max-w-[140px]">{blockLabel}</span>
                                                                {meta.locked && <Lock className="w-3 h-3 text-amber-300" title="Locked" />}
                                                                {meta.hidden && <span className="px-1.5 py-0.2 rounded bg-amber-500/25 text-amber-200">Hidden</span>}
                                                                {hiddenDevices.length > 0 && !meta.hidden && (
                                                                    <span className="px-1.5 py-0.2 rounded bg-slate-700/80 text-slate-300">
                                                                        Off: {hiddenDevices.join('/')}
                                                                    </span>
                                                                )}
                                                            </div>

                                                            {/* Top-right Contextual Editing Controls */}
                                                            <div 
                                                                className={`absolute -top-3 right-3 sm:right-6 z-20 flex items-center gap-0.5 rounded-xl shadow-2xl p-1 text-[11px] font-bold transition-all duration-200 bg-slate-900/95 backdrop-blur-md border border-slate-700 text-slate-300 ${
                                                                    isActive ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0'
                                                                }`} 
                                                                onClick={(e) => e.stopPropagation()}
                                                            >
                                                                {!meta.locked && (
                                                                    <button type="button" {...listeners} {...attributes} className="cursor-grab hover:bg-slate-700/80 p-1.5 rounded-lg transition-colors hover:text-white" title="Drag to reorder">
                                                                        <GripVertical className="w-3.5 h-3.5" />
                                                                    </button>
                                                                )}
                                                                {onMoveSection && !meta.locked && (
                                                                    <>
                                                                        <button
                                                                            type="button"
                                                                            disabled={idx === 0}
                                                                            onClick={() => onMoveSection(section.id, 'up')}
                                                                            className="p-1.5 rounded-lg hover:bg-slate-700/80 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                                                                            title="Move section up"
                                                                        >
                                                                            <ChevronUp className="w-3.5 h-3.5" />
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            disabled={idx === displaySections.length - 1}
                                                                            onClick={() => onMoveSection(section.id, 'down')}
                                                                            className="p-1.5 rounded-lg hover:bg-slate-700/80 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                                                                            title="Move section down"
                                                                        >
                                                                            <ChevronDown className="w-3.5 h-3.5" />
                                                                        </button>
                                                                    </>
                                                                )}
                                                                <div className="w-px h-3 bg-slate-700 mx-0.5"></div>
                                                                {onToggleHidden && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => onToggleHidden(section.id)}
                                                                        className={`p-1.5 rounded-lg hover:bg-slate-700/80 cursor-pointer ${meta.hidden ? 'text-amber-400' : 'hover:text-white'}`}
                                                                        title={meta.hidden ? "Show section on live site" : "Hide section on live site"}
                                                                    >
                                                                        {meta.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                                                    </button>
                                                                )}
                                                                {onToggleLocked && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => onToggleLocked(section.id)}
                                                                        className={`p-1.5 rounded-lg hover:bg-slate-700/80 cursor-pointer ${meta.locked ? 'text-amber-400' : 'hover:text-white'}`}
                                                                        title={meta.locked ? "Unlock section" : "Lock section"}
                                                                    >
                                                                        {meta.locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                                                                    </button>
                                                                )}
                                                                <button
                                                                    type="button"
                                                                    onClick={() => onDuplicateSection && onDuplicateSection(section.id)}
                                                                    className="cursor-pointer hover:bg-slate-700/80 p-1.5 rounded-lg transition-colors hover:text-indigo-300"
                                                                    title="Duplicate Block"
                                                                >
                                                                    <Copy className="w-3.5 h-3.5" />
                                                                </button>
                                                                {!meta.locked && (
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => onDeleteSection && onDeleteSection(section.id, blockLabel)}
                                                                        className="cursor-pointer hover:bg-rose-500/20 p-1.5 rounded-lg transition-colors hover:text-rose-400"
                                                                        title="Delete Block"
                                                                    >
                                                                        <Trash2 className="w-3.5 h-3.5" />
                                                                    </button>
                                                                )}
                                                            </div>

                                                            <div className="w-full">
                                                                <RenderPageContent 
                                                                    section={section} 
                                                                    portfolioTheme={portfolioTheme} 
                                                                    sections={displaySections} 
                                                                    onInlineEdit={onInlineEdit} 
                                                                    isPreview={false}
                                                                    aiSuggestionPreview={aiSuggestionPreview}
                                                                /> 
                                                            </div>
                                                        </div>
                                                    )}} 
                                                </SortableSection>
                                            );
                                        })
                                    ) : isLoading ? (
                                        <PortfolioSkeleton isPreview={false} themeMode={themeMode} />
                                    ) : ( 
                                        <EmptyCanvasState onAddSection={onAddSection} isLightCanvas={isLightCanvas} />
                                    )}  
                                </div> 
                            </SortableContext> 
                        </DndContext>
                    )}
                </div>
            </div> 
        </div>
    );
}

export default memo(CanvasContainer);