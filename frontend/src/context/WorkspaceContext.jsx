/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';

const fastClone = (obj) => {
    if (!obj) return obj;
    try {
        return typeof structuredClone === 'function' ? structuredClone(obj) : JSON.parse(JSON.stringify(obj));
    } catch {
        return JSON.parse(JSON.stringify(obj));
    }
};
import { API } from '../api';
import { useAppContext } from './AppContext';
import { DEFAULT_BLOCK_DATA, SECTION_ORDER_WEIGHTS } from '../utils/constants';
import { ensureGoogleFontLoaded } from '../utils/fontLoader';
import {
    buildWorkspaceCacheScope,
    purgeOtherAccountWorkspaceCaches,
    readScopedWorkspaceCache,
    writeScopedWorkspaceCache,
} from '../utils/workspaceCache';
import {
    convertExperienceItemToProject,
    sanitizeAndSortSections,
} from '../utils/sectionSanitizer';
import { notify } from '../toast';

const FONT_CLASS_TO_FAMILY = {
    'font-craletto': 'Cormorant Garamond',
    'font-bodoni': 'Bodoni Moda',
    'font-cormorant': 'Cormorant Garamond',
    'font-inter': 'Inter',
    'font-sora': 'Sora',
    'font-space-grotesk': 'Space Grotesk',
    'font-manrope': 'Manrope',
    'font-plus-jakarta': 'Plus Jakarta Sans',
    'font-dm-sans': 'DM Sans',
    'font-outfit': 'Outfit',
    'font-poppins': 'Poppins',
    'font-geist': 'Geist',
    'font-urbanist': 'Urbanist',
    'font-syne': 'Syne',
    'font-archivo': 'Archivo',
    'font-ibm-plex': 'IBM Plex Sans',
    'font-space-mono': 'Space Mono',
    'font-jetbrains': 'JetBrains Mono',
    'font-fira': 'Fira Code',
    'font-roboto': 'Roboto',
    'font-montserrat': 'Montserrat',
    'font-raleway': 'Raleway',
    'font-bebas': 'Bebas Neue',
    'font-oswald': 'Oswald',
    'font-playfair': 'Playfair Display',
    'font-lora': 'Lora',
};

export const WorkspaceContext = createContext(null);

export const useWorkspace = () => {
    const context = useContext(WorkspaceContext);
    if (!context) {
        throw new Error('useWorkspace must be used within a WorkspaceProvider');
    }
    return context;
};

export const WorkspaceProvider = ({ children, isPublicPreview = false, previewUserData = null, portfolioId = null }) => {
    const appContext = useAppContext();

    // For public previews, we override the user data with reactive local state
    const [publicUserData, setPublicUserData] = useState(previewUserData || {});
    const userData = isPublicPreview ? publicUserData : appContext.userData;
    const setUserData = isPublicPreview ? setPublicUserData : appContext.setUserData;
    const themeMode = appContext.themeMode;

    // --- Loading & Sync States ---
    const [isSectionsLoading, setIsSectionsLoading] = useState(true);
    const [publicNotFound, setPublicNotFound] = useState(false);
    const [saveStatus, setSaveStatus] = useState('saved'); // 'saved' | 'saving' | 'dirty' | 'error'
    const [saveError, setSaveError] = useState('');
    const [isPublishing, setIsPublishing] = useState(false);
    const [lastSavedAt, setLastSavedAt] = useState(null);
    const [portfolioMeta, setPortfolioMeta] = useState({
        id: portfolioId || null,
        title: 'My Portfolio',
        slug: '',
        isPublished: false,
        seoTitle: '',
        seoDescription: '',
        publishedUrl: '',
        careerTrack: 'software_developer',
    });

    // Cache scope strictly isolated per authenticated user ID and portfolio ID.
    // Returns null for public previews or unauthenticated state so private caches are never read/written.
    const loadCacheScope = buildWorkspaceCacheScope({
        userId: userData?.id,
        email: userData?.email,
        portfolioId: portfolioId || null,
        isPublicPreview,
    });
    const cacheScope = buildWorkspaceCacheScope({
        userId: userData?.id,
        email: userData?.email,
        portfolioId: portfolioMeta?.id || portfolioId || null,
        isPublicPreview,
    });
    const hasLoadedInitialSettingsRef = useRef(false);
    const syncedSettingsRef = useRef({
        globalBg: undefined,
        globalFont: undefined,
        theme: undefined,
        frontpageTemplate: undefined,
        themeConfig: undefined,
    });
    const pendingPatchTimersRef = useRef({});
    const pendingPatchPayloadsRef = useRef({});
    const patchRevisionRef = useRef({});
    const lastActiveScopeRef = useRef(loadCacheScope);

    // --- Centralized Backend State (Account & Portfolio Isolated) ---
    const [pages, setPages] = useState(() => {
        if (isPublicPreview || !loadCacheScope) return [];
        const cached = readScopedWorkspaceCache(loadCacheScope, 'pages', { parseJson: true });
        return Array.isArray(cached) && cached.length > 0 ? cached : [];
    });

    const [activePageState, setActivePageState] = useState("Home");
    const activePage = activePageState;

    const [sections, setSections] = useState(() => {
        if (isPublicPreview || !loadCacheScope) return [];
        const cached = readScopedWorkspaceCache(loadCacheScope, 'sections', { parseJson: true });
        return Array.isArray(cached) && cached.length > 0 ? sanitizeAndSortSections(cached) : [];
    });

    const sectionsRef = useRef(sections);


    // --- AI Context State ---
    const [activeHighlightSection, setActiveHighlightSection] = useState(null);
    const [aiSuggestionPreview, setAiSuggestionPreview] = useState(null);
    const [resumeReviewData, setResumeReviewData] = useState(null);
    const [selectedSection] = useState(null);
    const [localContent] = useState({});

    // --- GLOBAL BACKGROUND & FONT STATE ---
    const [globalBg, setGlobalBg] = useState(() => {
        if (isPublicPreview || !loadCacheScope) return null;
        return readScopedWorkspaceCache(loadCacheScope, 'bg') || null;
    });

    const [globalFont, setGlobalFont] = useState(() => {
        if (isPublicPreview || !loadCacheScope) return 'font-inter';
        return readScopedWorkspaceCache(loadCacheScope, 'font') || 'font-inter';
    });

    const [customFontSize, setCustomFontSize] = useState(() => {
        if (isPublicPreview || !loadCacheScope) return "base";
        return readScopedWorkspaceCache(loadCacheScope, 'fontSize') || "base";
    }); // sm, base, lg, xl
    const [customAccentColor, setCustomAccentColor] = useState(() => {
        if (isPublicPreview || !loadCacheScope) return null;
        return readScopedWorkspaceCache(loadCacheScope, 'accent') || null;
    });
    const [buttonStyle, setButtonStyle] = useState("rounded"); // rounded | pill | sharp
    const [sectionSpacing, setSectionSpacing] = useState("normal"); // compact | normal | relaxed

    useEffect(() => {
        if (isPublicPreview || !cacheScope) return;
        writeScopedWorkspaceCache(cacheScope, 'fontSize', customFontSize || "base");
    }, [customFontSize, cacheScope, isPublicPreview]);

    useEffect(() => {
        if (isPublicPreview || !cacheScope) return;
        writeScopedWorkspaceCache(cacheScope, 'accent', customAccentColor || null);
    }, [customAccentColor, cacheScope, isPublicPreview]);

    const updatePortfolioSettings = useCallback(async (patch) => {
        if (isPublicPreview) return;
        const pid = portfolioMeta?.id || portfolioId;
        const qs = pid ? `?portfolio_id=${pid}` : '';
        setSaveStatus('saving');
        setSaveError('');
        try {
            const res = await API.patch(`portfolio-settings/${qs}`, {
                ...patch,
                ...(pid ? { portfolio_id: pid } : {}),
            });
            if (Object.keys(pendingPatchPayloadsRef.current).length === 0) {
                setSaveStatus('saved');
            }
            setLastSavedAt(Date.now());
            if (res.data) {
                setPortfolioMeta(prev => ({
                    ...prev,
                    id: res.data.id || prev.id,
                    title: res.data.title ?? prev.title,
                    slug: res.data.slug ?? prev.slug,
                    isPublished: res.data.isPublished ?? prev.isPublished,
                    seoTitle: res.data.seoTitle ?? prev.seoTitle,
                    seoDescription: res.data.seoDescription ?? prev.seoDescription,
                    publishedUrl: res.data.publishedUrl ?? prev.publishedUrl,
                    careerTrack: res.data.careerTrack ?? prev.careerTrack,
                }));
            }
            return res.data;
        } catch (err) {
            setSaveStatus('error');
            setSaveError(err.response?.data?.error || 'Failed to sync portfolio settings.');
            throw err;
        }
    }, [isPublicPreview, portfolioMeta?.id, portfolioId]);

    useEffect(() => {
        const themeCfgPayload = JSON.stringify({
            baseFontSize: customFontSize || "base",
            accentColor: customAccentColor || null,
            buttonStyle: buttonStyle || "rounded",
            sectionSpacing: sectionSpacing || "normal",
        });
        if (!isPublicPreview && hasLoadedInitialSettingsRef.current && syncedSettingsRef.current.themeConfig !== themeCfgPayload) {
            syncedSettingsRef.current.themeConfig = themeCfgPayload;
            updatePortfolioSettings({
                themeConfig: {
                    baseFontSize: customFontSize || "base",
                    accentColor: customAccentColor || null,
                    buttonStyle: buttonStyle || "rounded",
                    sectionSpacing: sectionSpacing || "normal",
                },
            }).catch(() => { });
        }
    }, [customFontSize, customAccentColor, buttonStyle, sectionSpacing, isPublicPreview, updatePortfolioSettings]);

    useEffect(() => {
        if (!isPublicPreview && cacheScope) {
            writeScopedWorkspaceCache(cacheScope, 'bg', globalBg || null);
        }
        if (globalBg) {
            if (setUserData) setUserData(prev => ({ ...prev, globalBg }));
        }
        const normalizedBg = globalBg || "";
        if (!isPublicPreview && hasLoadedInitialSettingsRef.current && syncedSettingsRef.current.globalBg !== normalizedBg) {
            syncedSettingsRef.current.globalBg = normalizedBg;
            updatePortfolioSettings({ globalBg: normalizedBg }).catch(() => { });
        }
    }, [globalBg, cacheScope, setUserData, isPublicPreview, updatePortfolioSettings]);

    useEffect(() => {
        if (globalFont) {
            ensureGoogleFontLoaded(FONT_CLASS_TO_FAMILY[globalFont] || globalFont);
            if (!isPublicPreview && cacheScope) {
                writeScopedWorkspaceCache(cacheScope, 'font', globalFont);
            }
            if (setUserData) setUserData(prev => ({ ...prev, globalFont }));
        }
        if (!isPublicPreview && hasLoadedInitialSettingsRef.current && syncedSettingsRef.current.globalFont !== globalFont) {
            syncedSettingsRef.current.globalFont = globalFont;
            updatePortfolioSettings({ globalFont }).catch(() => { });
        }
    }, [globalFont, cacheScope, setUserData, isPublicPreview, updatePortfolioSettings]);

    // --- Sync Theme to Backend ---
    useEffect(() => {
        if (userData?.theme && !isPublicPreview && hasLoadedInitialSettingsRef.current && syncedSettingsRef.current.theme !== userData.theme) {
            syncedSettingsRef.current.theme = userData.theme;
            updatePortfolioSettings({ theme: userData.theme }).catch(() => { });
        }
    }, [userData?.theme, isPublicPreview, updatePortfolioSettings]);

    // --- Sync Frontpage Template to Backend & Scoped LocalStorage ---
    useEffect(() => {
        if (userData?.frontpageTemplate) {
            if (!isPublicPreview && cacheScope) {
                writeScopedWorkspaceCache(cacheScope, 'frontpage', userData.frontpageTemplate);
            }
            if (!isPublicPreview && hasLoadedInitialSettingsRef.current && syncedSettingsRef.current.frontpageTemplate !== userData.frontpageTemplate) {
                syncedSettingsRef.current.frontpageTemplate = userData.frontpageTemplate;
                updatePortfolioSettings({ frontpageTemplate: userData.frontpageTemplate }).catch(() => { });
            }
        }
    }, [userData?.frontpageTemplate, cacheScope, isPublicPreview, updatePortfolioSettings]);

    // Derive active theme cleanly
    const currentTheme = (userData && userData.theme) || 'modern_glass';

    // --- Terminal & History State ---
    const [terminalLogsState, setTerminalLogsState] = useState([
        { type: "system", text: "// Studio Pipeline Activity Log", timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
        { type: "status", text: "Connecting to secure backend...", timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
    ]);

    const setTerminalLogs = (updater) => {
        setTerminalLogsState(prev => {
            const newLogs = typeof updater === 'function' ? updater(prev) : updater;
            return newLogs.map(log => log.timestamp ? log : { ...log, timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
        });
    };

    const terminalLogs = terminalLogsState;

    const [history, setHistory] = useState({ past: [], future: [] });
    const lastLoadedPage = useRef(null);


    useEffect(() => {
        sectionsRef.current = sections;
    }, [sections]);

    const flushPendingSavesRef = useRef(null);

    // BOOT SEQUENCE
    useEffect(() => {
        let cancelled = false;
        const scopeChanged = lastActiveScopeRef.current !== loadCacheScope;
        lastActiveScopeRef.current = loadCacheScope;

        if (!isPublicPreview && (userData?.id || userData?.email)) {
            purgeOtherAccountWorkspaceCaches({ userId: userData?.id, email: userData?.email });
        }

        if (scopeChanged) {
            Object.keys(pendingPatchTimersRef.current).forEach((secId) => {
                clearTimeout(pendingPatchTimersRef.current[secId]);
                delete pendingPatchTimersRef.current[secId];
            });
            pendingPatchPayloadsRef.current = {};
            patchRevisionRef.current = {};
            hasLoadedInitialSettingsRef.current = false;
            syncedSettingsRef.current = {
                globalBg: undefined,
                globalFont: undefined,
                theme: undefined,
                frontpageTemplate: undefined,
                themeConfig: undefined,
            };
            setHistory({ past: [], future: [] });
            const nextCachedPages = (!isPublicPreview && loadCacheScope)
                ? readScopedWorkspaceCache(loadCacheScope, 'pages', { parseJson: true })
                : null;
            const nextCachedSections = (!isPublicPreview && loadCacheScope)
                ? readScopedWorkspaceCache(loadCacheScope, 'sections', { parseJson: true })
                : null;
            setPages(Array.isArray(nextCachedPages) && nextCachedPages.length > 0 ? nextCachedPages : []);
            const restoredSections = Array.isArray(nextCachedSections) && nextCachedSections.length > 0
                ? sanitizeAndSortSections(nextCachedSections)
                : [];
            sectionsRef.current = restoredSections;
            setSections(restoredSections);
            setGlobalBg((!isPublicPreview && loadCacheScope) ? (readScopedWorkspaceCache(loadCacheScope, 'bg') || null) : null);
            setGlobalFont((!isPublicPreview && loadCacheScope) ? (readScopedWorkspaceCache(loadCacheScope, 'font') || 'font-inter') : 'font-inter');
            setCustomFontSize((!isPublicPreview && loadCacheScope) ? (readScopedWorkspaceCache(loadCacheScope, 'fontSize') || 'base') : 'base');
            setCustomAccentColor((!isPublicPreview && loadCacheScope) ? (readScopedWorkspaceCache(loadCacheScope, 'accent') || null) : null);
        }

        const loadWorkspace = async () => {
            setIsSectionsLoading(true);
            setPublicNotFound(false);
            try {
                let pagesData = [];
                let resolvedPortfolioId = portfolioId || null;
                if (isPublicPreview && userData?.name) {
                    const cleanUsername = userData.name.toLowerCase().replace(/[^a-z0-9]/g, '');
                    const urlParams = new URLSearchParams(window.location.search);
                    const slugParam = urlParams.get('portfolio');
                    const query = slugParam ? `?portfolio=${encodeURIComponent(slugParam)}` : '';
                    const res = await API.get(`public-portfolio/${cleanUsername}/${query}`);
                    if (cancelled) return;
                    pagesData = res.data.pages || res.data;
                    if (res.data.settings) {
                        setGlobalBg(res.data.settings.globalBg || null);
                        setGlobalFont(res.data.settings.globalFont || 'font-inter');
                        const tCfg = res.data.settings.themeConfig || {};
                        if (tCfg.baseFontSize) setCustomFontSize(tCfg.baseFontSize);
                        if (tCfg.accentColor !== undefined) setCustomAccentColor(tCfg.accentColor || null);
                        if (tCfg.buttonStyle) setButtonStyle(tCfg.buttonStyle);
                        if (tCfg.sectionSpacing) setSectionSpacing(tCfg.sectionSpacing);
                        const fpTpl = res.data.settings.frontpageTemplate || 'template1';
                        if (setUserData) {
                            setUserData(prev => ({
                                ...prev,
                                frontpageTemplate: fpTpl,
                                ...(res.data.settings.theme ? { theme: res.data.settings.theme } : {}),
                                ...(res.data.owner_name ? { name: res.data.owner_name } : {})
                            }));
                        }
                        setPortfolioMeta(prev => ({
                            ...prev,
                            title: res.data.title || prev.title,
                            slug: res.data.slug || prev.slug,
                            isPublished: true,
                            seoTitle: res.data.settings.seoTitle || '',
                            seoDescription: res.data.settings.seoDescription || '',
                        }));
                    }
                } else {
                    const pidParam = portfolioId ? { portfolio_id: portfolioId } : {};
                    if (portfolioId) {
                        await API.patch(`portfolios/${portfolioId}/`, { is_active: true }).catch(() => { });
                    }
                    const res = await API.get('pages/', { params: pidParam });
                    if (cancelled) return;
                    pagesData = res.data;
                    try {
                        const settingsRes = await API.get('portfolio-settings/', { params: pidParam });
                        if (cancelled) return;
                        if (settingsRes.data) {
                            resolvedPortfolioId = settingsRes.data.id || portfolioId || null;
                            const loadedBg = settingsRes.data.globalBg || null;
                            const loadedFont = settingsRes.data.globalFont || 'font-inter';
                            const fpTpl = settingsRes.data.frontpageTemplate || 'template1';
                            const loadedTheme = settingsRes.data.theme || userData?.theme;
                            const loadedCfg = settingsRes.data.themeConfig || {};
                            const normalizedCfg = {
                                baseFontSize: loadedCfg.baseFontSize || "base",
                                accentColor: loadedCfg.accentColor !== undefined ? loadedCfg.accentColor : null,
                                buttonStyle: loadedCfg.buttonStyle || "rounded",
                                sectionSpacing: loadedCfg.sectionSpacing || "normal",
                            };
                            syncedSettingsRef.current = {
                                globalBg: loadedBg || "",
                                globalFont: loadedFont,
                                theme: loadedTheme,
                                frontpageTemplate: fpTpl,
                                themeConfig: JSON.stringify(normalizedCfg),
                            };
                            setGlobalBg(loadedBg);
                            setGlobalFont(loadedFont);
                            setCustomFontSize(normalizedCfg.baseFontSize);
                            setCustomAccentColor(normalizedCfg.accentColor);
                            setButtonStyle(normalizedCfg.buttonStyle);
                            setSectionSpacing(normalizedCfg.sectionSpacing);
                            if (setUserData) {
                                setUserData(prev => ({
                                    ...prev,
                                    frontpageTemplate: fpTpl,
                                    ...(settingsRes.data.theme ? { theme: settingsRes.data.theme } : {})
                                }));
                            }
                            setPortfolioMeta(prev => ({
                                ...prev,
                                id: resolvedPortfolioId || prev.id,
                                title: settingsRes.data.title || prev.title,
                                slug: settingsRes.data.slug || prev.slug,
                                isPublished: Boolean(settingsRes.data.isPublished),
                                seoTitle: settingsRes.data.seoTitle || '',
                                seoDescription: settingsRes.data.seoDescription || '',
                                publishedUrl: settingsRes.data.publishedUrl || '',
                                careerTrack: settingsRes.data.careerTrack || 'software_developer',
                            }));
                        }
                    } catch { /* ignore */ }
                    hasLoadedInitialSettingsRef.current = true;
                }

                if (pagesData && pagesData.length > 0) {
                    setPages(pagesData);
                    const firstPage = pagesData[0];
                    setActivePageState(firstPage.name);
                    const sorted = sanitizeAndSortSections(firstPage.sections || []);
                    sectionsRef.current = sorted;
                    setSections(sorted);
                    lastLoadedPage.current = firstPage.name;
                    setSaveStatus('saved');
                    setLastSavedAt(Date.now());

                    const writeScope = buildWorkspaceCacheScope({
                        userId: userData?.id,
                        email: userData?.email,
                        portfolioId: resolvedPortfolioId,
                        isPublicPreview,
                    });
                    if (!isPublicPreview && writeScope) {
                        writeScopedWorkspaceCache(writeScope, 'sections', sorted, { stringifyJson: true });
                        writeScopedWorkspaceCache(writeScope, 'pages', pagesData, { stringifyJson: true });
                    }

                    setTerminalLogs(prev => [...prev, { type: "success", text: "[SUCCESS] Workspace synchronized with backend database." }]);
                } else if (!isPublicPreview) {
                    try {
                        const pid = resolvedPortfolioId || portfolioId;
                        const createRes = await API.post('pages/create/', {
                            name: 'Home',
                            ...(pid ? { portfolio_id: pid } : {}),
                        });
                        if (cancelled) return;
                        setPages([createRes.data]);
                        setActivePageState(createRes.data.name || 'Home');
                        const initialSections = sanitizeAndSortSections(createRes.data.sections || []);
                        sectionsRef.current = initialSections;
                        setSections(initialSections);
                        lastLoadedPage.current = createRes.data.name || 'Home';
                    } catch { /* ignore */ }
                }
            } catch {
                if (cancelled) return;
                if (isPublicPreview) {
                    setPublicNotFound(true);
                    setSections([]);
                }
                setTerminalLogs(prev => [...prev, { type: "error", text: "[ERROR] Failed to load workspace from server." }]);
            } finally {
                if (!cancelled) {
                    setIsSectionsLoading(false);
                }
            }
        };
        loadWorkspace();
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isPublicPreview, previewUserData?.name, portfolioId, loadCacheScope]);

    // Keep active workspace sections persisted to localStorage on every change (account & portfolio scoped)
    useEffect(() => {
        if (sections && sections.length > 0 && !isPublicPreview && cacheScope) {
            writeScopedWorkspaceCache(cacheScope, 'sections', sections, { stringifyJson: true });
        }
    }, [sections, cacheScope, isPublicPreview]);

    const setActivePage = useCallback((nextPageName) => {
        if (!isPublicPreview && flushPendingSavesRef.current) {
            flushPendingSavesRef.current();
        }
        setActivePageState(nextPageName);
        if (lastLoadedPage.current !== nextPageName) {
            const pageObj = pages.find(p => p.name === nextPageName);
            if (pageObj) {
                const nextSections = sanitizeAndSortSections(pageObj.sections || []);
                sectionsRef.current = nextSections;
                setSections(nextSections);
                setHistory({ past: [], future: [] });
                lastLoadedPage.current = nextPageName;
            }
        }
    }, [pages, isPublicPreview]);

    // Note: Keep workspace routes clean without leaking secret access codes into browser history.

    // --- BULLETPROOF HISTORY RECORDER (Sections + Theme Settings) ---
    const captureThemeSnapshot = () => ({
        theme: (userData && userData.theme) || 'modern_glass',
        globalFont: globalFont || 'font-inter',
        globalBg: globalBg || null,
        frontpageTemplate: (userData && userData.frontpageTemplate) || 'template1',
        customFontSize: customFontSize || 'base',
        customAccentColor: customAccentColor || null,
        buttonStyle: buttonStyle || 'rounded',
        sectionSpacing: sectionSpacing || 'normal',
    });

    const applyThemeSnapshot = (themeSnap) => {
        if (!themeSnap) return;
        if (themeSnap.theme !== undefined && setUserData) {
            setUserData(prev => ({
                ...prev,
                theme: themeSnap.theme,
                ...(themeSnap.frontpageTemplate ? { frontpageTemplate: themeSnap.frontpageTemplate } : {}),
            }));
        }
        if (themeSnap.globalFont !== undefined) setGlobalFont(themeSnap.globalFont);
        if (themeSnap.globalBg !== undefined) setGlobalBg(themeSnap.globalBg);
        if (themeSnap.customFontSize !== undefined) setCustomFontSize(themeSnap.customFontSize);
        if (themeSnap.customAccentColor !== undefined) setCustomAccentColor(themeSnap.customAccentColor);
        if (themeSnap.buttonStyle !== undefined) setButtonStyle(themeSnap.buttonStyle);
        if (themeSnap.sectionSpacing !== undefined) setSectionSpacing(themeSnap.sectionSpacing);
    };

    const commitHistory = (newSections, oldSections, oldThemeSnapshot = null) => {
        const snapshot = {
            sections: fastClone(oldSections),
            themeSettings: oldThemeSnapshot || captureThemeSnapshot(),
        };
        setHistory(prev => ({
            past: [...prev.past, snapshot].slice(-30),
            future: [],
        }));

        if (newSections) {
            setSections(newSections);
            setPages(prevPages => prevPages.map(p => (p.name === activePage ? { ...p, sections: newSections } : p)));
        }
    };

    const recordThemeHistory = (nextPatch = {}) => {
        const prevSnap = captureThemeSnapshot();
        commitHistory(null, sectionsRef.current, prevSnap);
        applyThemeSnapshot(nextPatch);
    };

    const syncHistoryDeltaToBackend = async (prevList, nextList) => {
        if (isPublicPreview) return;
        const activePageObj = pages.find(p => p.name === activePage);
        const pageId = activePageObj && /^\d+$/.test(String(activePageObj.id)) ? activePageObj.id : null;
        const prevMap = new Map((prevList || []).map(s => [String(s.id), s]));
        const nextMap = new Map((nextList || []).map(s => [String(s.id), s]));

        // Cancel pending debounce timers since history state supersedes them
        Object.keys(pendingPatchTimersRef.current).forEach((secId) => {
            clearTimeout(pendingPatchTimersRef.current[secId]);
            delete pendingPatchTimersRef.current[secId];
            delete pendingPatchPayloadsRef.current[secId];
        });

        setSaveStatus('saving');
        setSaveError('');
        let resolvedNext = [...(nextList || [])];
        let hadError = false;

        try {
            // 1. Delete sections that were in prevList but removed in nextList
            for (const prevSec of (prevList || [])) {
                const sid = String(prevSec.id);
                if (!nextMap.has(sid) && /^\d+$/.test(sid)) {
                    await API.delete(`sections/${sid}/`);
                }
            }

            // 2. Re-create missing deleted sections or patch modified sections
            for (let i = 0; i < resolvedNext.length; i++) {
                const nextSec = resolvedNext[i];
                const sid = String(nextSec.id);
                const prevSec = prevMap.get(sid);
                if (!prevSec && pageId) {
                    const createRes = await API.post('sections/', {
                        page_id: pageId,
                        page: pageId,
                        section_type: nextSec.section_type,
                        order: i,
                        content_data: nextSec.content_data || {},
                    });
                    if (createRes?.data?.id) {
                        const created = createRes.data;
                        const oldId = nextSec.id;
                        resolvedNext[i] = created;
                        setSections(curr => curr.map(s => (String(s.id) === String(oldId) ? created : s)));
                        setPages(curr => curr.map(p => (
                            p.name === activePage
                                ? { ...p, sections: (p.sections || []).map(s => (String(s.id) === String(oldId) ? created : s)) }
                                : p
                        )));
                    }
                } else if (prevSec && /^\d+$/.test(sid)) {
                    if (JSON.stringify(prevSec.content_data) !== JSON.stringify(nextSec.content_data)) {
                        await API.patch(`sections/${sid}/`, { content_data: nextSec.content_data });
                    }
                }
            }

            // 3. Persist ordering if all sections have numeric IDs
            if (pageId && resolvedNext.length > 0 && resolvedNext.every(s => /^\d+$/.test(String(s.id)))) {
                const prevOrder = (prevList || []).map(s => String(s.id)).join(',');
                const nextOrder = resolvedNext.map(s => String(s.id)).join(',');
                if (prevOrder !== nextOrder) {
                    await API.post('sections/reorder/', {
                        page_id: pageId,
                        ordered_ids: resolvedNext.map(s => Number(s.id)),
                    });
                }
            }
        } catch (err) {
            hadError = true;
            setSaveStatus('error');
            setSaveError(err.response?.data?.error || 'Undo/Redo failed to sync to backend.');
        }

        if (!hadError) {
            setSaveStatus('saved');
            setLastSavedAt(Date.now());
        }
    };

    const handleUndo = () => {
        if (history.past.length === 0) return;
        const rawEntry = history.past[history.past.length - 1];
        const prevSections = Array.isArray(rawEntry) ? rawEntry : (rawEntry.sections || []);
        const prevTheme = Array.isArray(rawEntry) ? null : rawEntry.themeSettings;

        const newPast = history.past.slice(0, -1);
        const currentSections = fastClone(sectionsRef.current);
        const currentSnapshot = {
            sections: currentSections,
            themeSettings: captureThemeSnapshot(),
        };

        setHistory({ past: newPast, future: [currentSnapshot, ...history.future] });
        sectionsRef.current = prevSections;
        setSections(prevSections);
        setPages(prev => prev.map(p => (p.name === activePage ? { ...p, sections: prevSections } : p)));
        if (prevTheme) applyThemeSnapshot(prevTheme);
        syncHistoryDeltaToBackend(currentSections, prevSections);
        setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Action undone.` }]);
    };

    const handleRedo = () => {
        if (history.future.length === 0) return;
        const rawEntry = history.future[0];
        const nextSections = Array.isArray(rawEntry) ? rawEntry : (rawEntry.sections || []);
        const nextTheme = Array.isArray(rawEntry) ? null : rawEntry.themeSettings;

        const newFuture = history.future.slice(1);
        const currentSections = fastClone(sectionsRef.current);
        const currentSnapshot = {
            sections: currentSections,
            themeSettings: captureThemeSnapshot(),
        };

        setHistory({ past: [...history.past, currentSnapshot], future: newFuture });
        sectionsRef.current = nextSections;
        setSections(nextSections);
        setPages(prev => prev.map(p => (p.name === activePage ? { ...p, sections: nextSections } : p)));
        if (nextTheme) applyThemeSnapshot(nextTheme);
        syncHistoryDeltaToBackend(currentSections, nextSections);
        setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Action redone.` }]);
    };

    // --- Backend-Synced Data Handlers ---
    const handleAddPage = async (pageName = "New Page") => {
        setSaveStatus('saving');
        setSaveError('');
        try {
            const pid = portfolioMeta?.id || portfolioId;
            const res = await API.post('pages/create/', {
                name: pageName,
                ...(pid ? { portfolio_id: pid } : {}),
            });
            setPages(prev => [...prev, res.data]);
            setActivePage(res.data.name);
            setSaveStatus('saved');
            setLastSavedAt(Date.now());
            setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Created new backend page: ${res.data.name}` }]);
        } catch (err) {
            setSaveStatus('error');
            setSaveError(err.response?.data?.error || 'Failed to create page.');
            setTerminalLogs(prev => [...prev, { type: "error", text: `[ERROR] Failed to create page.` }]);
        }
    };

    const handleRenamePage = async (pageId, newName) => {
        const cleanName = String(newName || '').trim();
        if (!pageId || !cleanName) return;
        const target = pages.find(p => p.id === pageId);
        setSaveStatus('saving');
        setSaveError('');
        try {
            const res = await API.patch(`pages/${pageId}/`, { name: cleanName });
            const resolvedName = res.data.name || cleanName;
            setPages(prev => prev.map(p => (p.id === pageId ? { ...p, name: resolvedName, slug: res.data.slug || p.slug } : p)));
            if (target && target.name === activePage) {
                setActivePageState(resolvedName);
                lastLoadedPage.current = resolvedName;
            }
            setSaveStatus('saved');
            setLastSavedAt(Date.now());
            notify(`Renamed page to "${resolvedName}".`, 'success');
        } catch (err) {
            setSaveStatus('error');
            setSaveError(err.response?.data?.error || 'Failed to rename page.');
            notify(err.response?.data?.error || 'Failed to rename page.', 'error');
        }
    };

    const handleDeletePage = async (pageNameToDelete, pageId) => {
        if (pages.length <= 1) {
            setTerminalLogs(prev => [...prev, { type: "error", text: `[ERROR] Cannot delete the last remaining page.` }]);
            return;
        }
        setSaveStatus('saving');
        setSaveError('');
        try {
            if (pageId) await API.delete(`pages/${pageId}/`);
            const newPages = pages.filter(p => p.id !== pageId);
            setPages(newPages);
            if (activePage === pageNameToDelete) setActivePage(newPages[0].name);
            setSaveStatus('saved');
            setLastSavedAt(Date.now());
            setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Deleted page: ${pageNameToDelete}` }]);
        } catch (err) {
            setSaveStatus('error');
            setSaveError(err.response?.data?.error || 'Failed to delete page.');
            setTerminalLogs(prev => [...prev, { type: "error", text: `[ERROR] Failed to delete page on server.` }]);
        }
    };

    const flushPendingSaves = async () => {
        const timers = pendingPatchTimersRef.current;
        const payloads = pendingPatchPayloadsRef.current;
        const keys = Object.keys(payloads);
        if (keys.length === 0) return true;
        setSaveStatus('saving');
        setSaveError('');
        for (const secId of keys) {
            if (timers[secId]) {
                clearTimeout(timers[secId]);
                delete timers[secId];
            }
            const contentData = payloads[secId];
            const revAtStart = patchRevisionRef.current[secId] || 0;
            try {
                await API.patch(`sections/${secId}/`, { content_data: contentData });
                if ((patchRevisionRef.current[secId] || 0) === revAtStart) {
                    delete payloads[secId];
                }
            } catch (err) {
                setSaveStatus('error');
                setSaveError(err.response?.data?.error || `Failed to save section #${secId}.`);
                return false;
            }
        }
        if (Object.keys(pendingPatchPayloadsRef.current).length === 0) {
            setSaveStatus('saved');
            setLastSavedAt(Date.now());
        }
        return true;
    };

    useEffect(() => {
        flushPendingSavesRef.current = flushPendingSaves;
    });

    // Automatically recover queued/failed saves when browser regains connectivity
    useEffect(() => {
        if (isPublicPreview) return undefined;
        const handleOnline = () => {
            if (Object.keys(pendingPatchPayloadsRef.current).length > 0) {
                flushPendingSavesRef.current?.();
            }
        };
        window.addEventListener('online', handleOnline);
        return () => window.removeEventListener('online', handleOnline);
    }, [isPublicPreview]);

    const handleUpdateSectionContent = (sectionId, key, value, options = {}) => {
        const currentSections = sectionsRef.current;
        const targetOriginal = currentSections.find(s => String(s.id) === String(sectionId));
        if (!targetOriginal) return;

        // Guard against accidental edits to locked sections unless explicitly modifying lock/unlock metadata
        const isLocked = Boolean(targetOriginal.content_data?._editor?.locked);
        if (isLocked && !options.allowLocked) {
            notify("Section is locked. Unlock it to make changes.", "info");
            return;
        }

        const patch = (typeof key === 'object' && key !== null) ? key : { [key]: value };
        const newSections = currentSections.map(sec => {
            if (String(sec.id) === String(sectionId)) {
                return { ...sec, content_data: { ...sec.content_data, ...patch } };
            }
            return sec;
        });

        sectionsRef.current = newSections;
        commitHistory(newSections, currentSections);

        const isNumericId = /^\d+$/.test(String(sectionId));
        if (isNumericId && !isPublicPreview) {
            const targetSec = newSections.find(s => String(s.id) === String(sectionId));
            if (targetSec) {
                const nextRev = (patchRevisionRef.current[sectionId] || 0) + 1;
                patchRevisionRef.current[sectionId] = nextRev;
                setSaveStatus('dirty');
                setSaveError('');
                pendingPatchPayloadsRef.current[sectionId] = targetSec.content_data;
                if (pendingPatchTimersRef.current[sectionId]) {
                    clearTimeout(pendingPatchTimersRef.current[sectionId]);
                }
                pendingPatchTimersRef.current[sectionId] = setTimeout(async () => {
                    const latestData = pendingPatchPayloadsRef.current[sectionId];
                    const revAtFire = patchRevisionRef.current[sectionId];
                    delete pendingPatchTimersRef.current[sectionId];
                    if (!latestData) return;
                    setSaveStatus('saving');
                    try {
                        await API.patch(`sections/${sectionId}/`, { content_data: latestData });
                        // Only clear dirty payload & mark saved if no newer edit landed in-flight
                        if (patchRevisionRef.current[sectionId] === revAtFire) {
                            delete pendingPatchPayloadsRef.current[sectionId];
                            if (Object.keys(pendingPatchPayloadsRef.current).length === 0) {
                                setSaveStatus('saved');
                                setLastSavedAt(Date.now());
                            }
                        }
                    } catch (err) {
                        setSaveStatus('error');
                        setSaveError(err.response?.data?.error || `Autosave failed for section #${sectionId}`);
                        setTerminalLogs(prev => [...prev, { type: "error", text: `[ERROR] Autosave failed for section #${sectionId}` }]);
                    }
                }, 450);
            }
        }
    };

    const handleUpdateSectionEditorMeta = (sectionId, patchOrSection, nestedPatch = null) => {
        const target = sectionsRef.current.find(s => String(s.id) === String(sectionId));
        if (!target) return;
        const currentMeta = target.content_data?._editor || {};
        const allowLocked =
            (typeof patchOrSection === 'object' && 'locked' in patchOrSection) ||
            patchOrSection === 'locked';

        let nextMeta;
        if (typeof patchOrSection === 'string' && nestedPatch && typeof nestedPatch === 'object') {
            nextMeta = {
                ...currentMeta,
                [patchOrSection]: {
                    ...(currentMeta[patchOrSection] || {}),
                    ...nestedPatch,
                },
            };
        } else if (typeof patchOrSection === 'object' && patchOrSection !== null) {
            nextMeta = {
                ...currentMeta,
                ...patchOrSection,
            };
        } else {
            return;
        }

        handleUpdateSectionContent(sectionId, '_editor', nextMeta, { allowLocked });
    };

    const handleToggleSectionHidden = (sectionId) => {
        const target = sectionsRef.current.find(s => String(s.id) === String(sectionId));
        if (!target) return;
        const nextHidden = !target.content_data?._editor?.hidden;
        handleUpdateSectionEditorMeta(sectionId, { hidden: nextHidden });
        notify(nextHidden ? "Section hidden from live preview." : "Section visible on live preview.", "info");
    };

    const handleToggleSectionLocked = (sectionId) => {
        const target = sectionsRef.current.find(s => String(s.id) === String(sectionId));
        if (!target) return;
        const nextLocked = !target.content_data?._editor?.locked;
        handleUpdateSectionEditorMeta(sectionId, { locked: nextLocked });
        notify(nextLocked ? "Section locked against accidental edits." : "Section unlocked.", "info");
    };

    const handleRenameSection = (sectionId, customLabel) => {
        handleUpdateSectionEditorMeta(sectionId, { customLabel: String(customLabel || '').trim().slice(0, 60) });
    };

    const markExperienceItemVerified = (sectionId, itemIndex) => {
        const target = sectionsRef.current.find(s => String(s.id) === String(sectionId));
        if (!target || !Array.isArray(target.content_data?.items)) return;
        const nextItems = target.content_data.items.map((item, idx) => (
            idx === itemIndex
                ? { ...item, entryType: 'experience', verifiedType: 'experience' }
                : item
        ));
        handleUpdateSectionContent(sectionId, 'items', nextItems);
        notify("Entry confirmed as Work Experience.", "success");
    };

    const moveExperienceItemToProjects = async (sectionId, itemIndex) => {
        const currentSections = sectionsRef.current;
        const expSec = currentSections.find(s => String(s.id) === String(sectionId));
        if (!expSec || !Array.isArray(expSec.content_data?.items)) return false;
        const rawItem = expSec.content_data.items[itemIndex];
        if (!rawItem) return false;
        if (expSec.content_data?._editor?.locked) {
            notify("Section is locked. Unlock it first to reorganize entries.", "info");
            return false;
        }

        const convertedProject = convertExperienceItemToProject(rawItem);
        if (!convertedProject) return false;

        const nextExpItems = expSec.content_data.items.filter((_, idx) => idx !== itemIndex);
        let projectsSec = currentSections.find(s => s.section_type === 'projects_grid');
        let nextSections = currentSections.map(sec => {
            if (String(sec.id) === String(sectionId)) {
                return { ...sec, content_data: { ...sec.content_data, items: nextExpItems } };
            }
            if (projectsSec && String(sec.id) === String(projectsSec.id)) {
                const existingProjects = Array.isArray(sec.content_data?.projects) ? sec.content_data.projects : [];
                return {
                    ...sec,
                    content_data: { ...sec.content_data, projects: [...existingProjects, convertedProject] },
                };
            }
            return sec;
        });

        const activePageObj = pages.find(p => p.name === activePage);
        if (!projectsSec) {
            const tempProjId = `sec-${Date.now()}`;
            const projOrder = (SECTION_ORDER_WEIGHTS.projects_grid ?? 60);
            const newProjSec = {
                id: tempProjId,
                section_type: 'projects_grid',
                order: projOrder,
                content_data: {
                    title: 'Showcase of Innovations',
                    projects: [convertedProject],
                },
            };
            projectsSec = newProjSec;
            nextSections = sanitizeAndSortSections([...nextSections, newProjSec]);
            if (!isPublicPreview && activePageObj && /^\d+$/.test(String(activePageObj.id))) {
                try {
                    const createdRes = await API.post('sections/', {
                        page_id: activePageObj.id,
                        page: activePageObj.id,
                        section_type: 'projects_grid',
                        order: projOrder,
                        content_data: newProjSec.content_data,
                    });
                    if (createdRes?.data?.id) {
                        nextSections = nextSections.map(s => (s.id === tempProjId ? createdRes.data : s));
                        projectsSec = createdRes.data;
                    }
                } catch {
                    notify("Failed to create Projects section for migration.", "error");
                    return false;
                }
            }
        }

        sectionsRef.current = nextSections;
        commitHistory(nextSections, currentSections);

        if (!isPublicPreview) {
            setSaveStatus('saving');
            try {
                if (/^\d+$/.test(String(sectionId))) {
                    const updatedExp = nextSections.find(s => String(s.id) === String(sectionId));
                    await API.patch(`sections/${sectionId}/`, { content_data: updatedExp.content_data });
                }
                if (projectsSec && /^\d+$/.test(String(projectsSec.id))) {
                    const updatedProj = nextSections.find(s => String(s.id) === String(projectsSec.id));
                    await API.patch(`sections/${projectsSec.id}/`, { content_data: updatedProj.content_data });
                }
                setSaveStatus('saved');
                setLastSavedAt(Date.now());
            } catch (err) {
                setSaveStatus('error');
                setSaveError(err.response?.data?.error || 'Failed to persist entry migration.');
            }
        }
        notify(`Moved "${convertedProject.title}" to Projects.`, "success");
        return true;
    };

    const handleDropSection = async (activeId, overId) => {
        const currentSections = sectionsRef.current;
        const oldIndex = currentSections.findIndex(s => String(s.id) === String(activeId));
        const newIndex = currentSections.findIndex(s => String(s.id) === String(overId));
        if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return;

        if (currentSections[oldIndex]?.content_data?._editor?.locked) {
            notify("Locked sections cannot be reordered until unlocked.", "info");
            return;
        }

        const reordered = [...currentSections];
        const [moved] = reordered.splice(oldIndex, 1);
        reordered.splice(newIndex, 0, moved);
        const newSections = reordered.map((sec, idx) => ({ ...sec, order: idx }));

        sectionsRef.current = newSections;
        commitHistory(newSections, currentSections);

        const activePageObj = pages.find(p => p.name === activePage);
        if (!isPublicPreview && activePageObj && /^\d+$/.test(String(activePageObj.id)) && newSections.every(s => /^\d+$/.test(String(s.id)))) {
            setSaveStatus('saving');
            setSaveError('');
            try {
                await API.post('sections/reorder/', {
                    page_id: activePageObj.id,
                    ordered_ids: newSections.map(s => Number(s.id)),
                });
                setSaveStatus('saved');
                setLastSavedAt(Date.now());
            } catch (err) {
                setSaveStatus('error');
                setSaveError(err.response?.data?.error || 'Layout reorder failed to save.');
                setTerminalLogs(prev => [...prev, { type: "error", text: `[ERROR] Layout reorder failed to save to database.` }]);
            }
        }
    };

    const handleMoveSection = (sectionId, direction) => {
        const currentSections = sectionsRef.current;
        const idx = currentSections.findIndex(s => String(s.id) === String(sectionId));
        if (idx === -1) return;
        const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= currentSections.length) return;
        handleDropSection(sectionId, currentSections[targetIdx].id);
    };

    const handleAddManualSection = async (type, insertAfterIndex = null) => {
        const tempId = `sec-${Date.now()}`;
        const defaultContent = fastClone(DEFAULT_BLOCK_DATA[type] || {});
        const currentSections = sectionsRef.current;

        let insertIndex = currentSections.length;
        if (typeof insertAfterIndex === 'number' && insertAfterIndex >= -1 && insertAfterIndex < currentSections.length) {
            insertIndex = insertAfterIndex + 1;
        } else {
            const targetWeight = SECTION_ORDER_WEIGHTS[type] || 999;
            for (let i = 0; i < currentSections.length; i++) {
                const currentWeight = SECTION_ORDER_WEIGHTS[currentSections[i].section_type] || 999;
                if (targetWeight < currentWeight) {
                    insertIndex = i;
                    break;
                }
            }
        }

        const newSection = { id: tempId, section_type: type, order: insertIndex, content_data: defaultContent };
        const newSections = [
            ...currentSections.slice(0, insertIndex),
            newSection,
            ...currentSections.slice(insertIndex),
        ].map((sec, idx) => ({ ...sec, order: idx }));

        sectionsRef.current = newSections;
        commitHistory(newSections, currentSections);

        const activePageObj = pages.find(p => p.name === activePage);
        if (!isPublicPreview && activePageObj && /^\d+$/.test(String(activePageObj.id))) {
            setSaveStatus('saving');
            setSaveError('');
            try {
                const res = await API.post('sections/', {
                    page_id: activePageObj.id,
                    page: activePageObj.id,
                    section_type: type,
                    order: insertIndex,
                    content_data: defaultContent,
                });
                const savedSec = res.data;
                const latestTempSec = sectionsRef.current.find(s => s.id === tempId);
                const hasConcurrentEdit = latestTempSec && JSON.stringify(latestTempSec.content_data) !== JSON.stringify(defaultContent);
                const resolvedContent = hasConcurrentEdit ? latestTempSec.content_data : savedSec.content_data;
                const mergedSaved = { ...savedSec, content_data: resolvedContent };
                setSections(prev => {
                    const updated = prev.map(s => (s.id === tempId ? { ...mergedSaved, order: s.order ?? mergedSaved.order } : s));
                    sectionsRef.current = updated;
                    return updated;
                });
                setPages(prevPages => prevPages.map(p => (
                    p.name === activePage
                        ? { ...p, sections: (p.sections || []).map(s => (s.id === tempId ? mergedSaved : s)) }
                        : p
                )));
                if (hasConcurrentEdit && savedSec?.id) {
                    await API.patch(`sections/${savedSec.id}/`, { content_data: resolvedContent }).catch(() => { });
                }
                // Persist exact sequential order across existing numeric sections
                const withSaved = sectionsRef.current.map(s => (s.id === tempId ? mergedSaved : s));
                if (withSaved.every(s => /^\d+$/.test(String(s.id)))) {
                    await API.post('sections/reorder/', {
                        page_id: activePageObj.id,
                        ordered_ids: withSaved.map(s => Number(s.id)),
                    }).catch(() => { });
                }
                setSaveStatus('saved');
                setLastSavedAt(Date.now());
                setTerminalLogs(prev => [...prev, { type: "success", text: `[SUCCESS] Added ${type} section and saved to database.` }]);
                return savedSec.id;
            } catch (err) {
                setSaveStatus('error');
                setSaveError(err.response?.data?.error || 'Failed to add section.');
            }
        }
        setTerminalLogs(prev => [...prev, { type: "success", text: `[SUCCESS] Added ${type} block to canvas.` }]);
        return tempId;
    };

    const handleDeleteSection = async (sectionId) => {
        const currentSections = sectionsRef.current;
        const target = currentSections.find(s => String(s.id) === String(sectionId));
        if (target?.content_data?._editor?.locked) {
            notify("Unlock this section before deleting it.", "info");
            return false;
        }
        // Cancel any pending debounced autosave for this section before deleting it
        const sidKey = String(sectionId);
        if (pendingPatchTimersRef.current[sidKey]) {
            clearTimeout(pendingPatchTimersRef.current[sidKey]);
            delete pendingPatchTimersRef.current[sidKey];
        }
        delete pendingPatchPayloadsRef.current[sidKey];
        delete patchRevisionRef.current[sidKey];
        const newSections = currentSections
            .filter(s => String(s.id) !== String(sectionId))
            .map((s, idx) => ({ ...s, order: idx }));

        sectionsRef.current = newSections;
        commitHistory(newSections, currentSections);

        const isNumericId = /^\d+$/.test(String(sectionId));
        if (isNumericId && !isPublicPreview) {
            setSaveStatus('saving');
            setSaveError('');
            try {
                await API.delete(`sections/${sectionId}/`);
                setSaveStatus('saved');
                setLastSavedAt(Date.now());
                setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Deleted section from database.` }]);
            } catch (err) {
                setSaveStatus('error');
                setSaveError(err.response?.data?.error || 'Failed to delete section.');
                setTerminalLogs(prev => [...prev, { type: "error", text: `[ERROR] Failed to delete section from database.` }]);
            }
        } else {
            setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Deleted local section.` }]);
        }
        return true;
    };

    const handleDuplicateSection = async (sectionId) => {
        const currentSections = sectionsRef.current;
        const sectionIndex = currentSections.findIndex(s => String(s.id) === String(sectionId));
        if (sectionIndex === -1) return null;

        const originalSection = currentSections[sectionIndex];
        const tempId = `sec-dup-${Date.now()}`;
        const clonedData = JSON.parse(JSON.stringify(originalSection.content_data || {}));
        if (clonedData._editor) {
            clonedData._editor = {
                ...clonedData._editor,
                locked: false,
                customLabel: clonedData._editor.customLabel ? `${clonedData._editor.customLabel} Copy` : '',
            };
        }

        const clonedSection = {
            id: tempId,
            section_type: originalSection.section_type,
            order: sectionIndex + 1,
            content_data: clonedData,
        };

        const newSections = [
            ...currentSections.slice(0, sectionIndex + 1),
            clonedSection,
            ...currentSections.slice(sectionIndex + 1),
        ].map((sec, idx) => ({ ...sec, order: idx }));

        sectionsRef.current = newSections;
        commitHistory(newSections, currentSections);

        const isNumericId = /^\d+$/.test(String(sectionId));
        if (!isPublicPreview) {
            setSaveStatus('saving');
            setSaveError('');
            try {
                let res;
                const activePageObj = pages.find(p => p.name === activePage);
                if (isNumericId) {
                    res = await API.post(`sections/${sectionId}/duplicate/`);
                } else if (activePageObj && /^\d+$/.test(String(activePageObj.id))) {
                    res = await API.post('sections/', {
                        page_id: activePageObj.id,
                        page: activePageObj.id,
                        section_type: originalSection.section_type,
                        order: sectionIndex + 1,
                        content_data: clonedData,
                    });
                }
                const savedClone = res?.data?.section || (res?.data?.id ? res.data : null);
                if (savedClone?.id) {
                    setSections(prev => {
                        const updated = prev.map(s => (s.id === tempId ? { ...savedClone, content_data: clonedData } : s));
                        sectionsRef.current = updated;
                        return updated;
                    });
                    setPages(prevPages => prevPages.map(p => (
                        p.name === activePage
                            ? { ...p, sections: (p.sections || []).map(s => (s.id === tempId ? { ...savedClone, content_data: clonedData } : s)) }
                            : p
                    )));
                    if (clonedData._editor) {
                        await API.patch(`sections/${savedClone.id}/`, { content_data: clonedData }).catch(() => { });
                    }
                    const withRealIds = newSections.map(s => (s.id === tempId ? savedClone : s));
                    if (activePageObj && /^\d+$/.test(String(activePageObj.id)) && withRealIds.every(s => /^\d+$/.test(String(s.id)))) {
                        await API.post('sections/reorder/', {
                            page_id: activePageObj.id,
                            ordered_ids: withRealIds.map(s => Number(s.id)),
                        }).catch(() => { });
                    }
                    setSaveStatus('saved');
                    setLastSavedAt(Date.now());
                    setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Duplicated section block.` }]);
                    return savedClone.id;
                }
            } catch (err) {
                setSaveStatus('error');
                setSaveError(err.response?.data?.error || 'Failed to duplicate section.');
            }
        }
        setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Duplicated section block.` }]);
        return tempId;
    };

    const handleResumeParsed = (resData) => {
        if (!resData || !resData.sections || resData.sections.length === 0) {
            setTerminalLogs(prev => [...prev, { type: "error", text: `[ERROR] No recognizable sections found in resume.` }]);
            return;
        }
        setResumeReviewData(resData);
    };

    const handleApplyResumeData = async (mode, editedSections = null) => {
        const candidateSections = Array.isArray(editedSections) && editedSections.length > 0
            ? editedSections
            : resumeReviewData?.sections;
        if (!candidateSections || candidateSections.length === 0) return;

        const cleanNew = sanitizeAndSortSections(candidateSections);
        const activePageObj = pages.find(p => p.name === activePage);
        const currentSections = sectionsRef.current;

        let targetSections = cleanNew;
        if (mode === 'append') {
            targetSections = sanitizeAndSortSections([...currentSections, ...cleanNew]);
        }

        // Persist reviewed sections to backend database
        if (!isPublicPreview && activePageObj && /^\d+$/.test(String(activePageObj.id))) {
            setSaveStatus('saving');
            try {
                if (mode === 'replace') {
                    for (const oldSec of currentSections) {
                        if (/^\d+$/.test(String(oldSec.id))) {
                            await API.delete(`sections/${oldSec.id}/`).catch(() => { });
                        }
                    }
                }
                const savedSections = [];
                for (let idx = 0; idx < cleanNew.length; idx++) {
                    const sec = cleanNew[idx];
                    const res = await API.post('sections/', {
                        page_id: activePageObj.id,
                        page: activePageObj.id,
                        section_type: sec.section_type,
                        order: mode === 'append' ? currentSections.length + idx : idx,
                        content_data: sec.content_data || {},
                    });
                    savedSections.push(res.data);
                }
                targetSections = mode === 'append'
                    ? sanitizeAndSortSections([...currentSections, ...savedSections])
                    : sanitizeAndSortSections(savedSections);
                setSaveStatus('saved');
                setLastSavedAt(Date.now());
            } catch {
                setSaveStatus('error');
                notify("Applied to canvas, though some sections failed to sync.", "error");
            }
        }

        sectionsRef.current = targetSections;
        if (mode === 'replace') {
            setHistory({ past: [], future: [] });
            setSections(targetSections);
            setPages(prev => prev.map(p => (p.name === activePage ? { ...p, sections: targetSections } : p)));
            setTerminalLogs(prev => [...prev, { type: "success", text: `[SUCCESS] Canvas replaced & saved with reviewed resume data.` }]);
        } else {
            commitHistory(targetSections, currentSections);
            setTerminalLogs(prev => [...prev, { type: "success", text: `[SUCCESS] Reviewed resume sections merged & saved.` }]);
        }
        setResumeReviewData(null);
    };

    const handleCancelResumeData = () => {
        setResumeReviewData(null);
        setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Resume extraction application cancelled.` }]);
    };

    const triggerDeployment = async () => {
        const flushed = await flushPendingSaves();
        if (flushed === false) {
            notify("Please resolve unsaved section errors before publishing.", "error");
            return;
        }
        const pid = portfolioMeta?.id || portfolioId;
        const qs = pid ? `?portfolio_id=${pid}` : '';

        setIsPublishing(true);
        setSaveStatus('saving');
        setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Syncing settings and publishing portfolio...` }]);
        notify("Publishing your portfolio...", "info");

        try {
            await updatePortfolioSettings({
                isPublished: true,
                ...(userData?.theme ? { theme: userData.theme } : {}),
                globalBg: globalBg || "",
                ...(globalFont ? { globalFont } : {}),
                ...(userData?.frontpageTemplate ? { frontpageTemplate: userData.frontpageTemplate } : {}),
                themeConfig: {
                    baseFontSize: customFontSize || "base",
                    accentColor: customAccentColor || null,
                    buttonStyle: buttonStyle || "rounded",
                    sectionSpacing: sectionSpacing || "normal",
                },
            });

            const ownerHandle = (userData?.email?.split('@')?.[0] || userData?.name || "developer").toLowerCase().replace(/[^a-z0-9._-]/g, '');
            const slugQuery = portfolioMeta?.slug ? `?portfolio=${encodeURIComponent(portfolioMeta.slug)}` : '';
            let liveUrl = `${window.location.origin}/preview/${encodeURIComponent(ownerHandle)}${slugQuery}`;

            try {
                const { buildPortfolioHtml } = await import('../utils/exportWebsiteHtml.js');
                const htmlContent = buildPortfolioHtml({
                    pages,
                    activePage,
                    selectedSection: null,
                    localContent: {},
                    userData: { ...userData, globalBg: globalBg || "", globalFont, theme: currentTheme },
                });
                const deployRes = await API.post(`deploy/${qs}`, {
                    portfolio_id: pid,
                    title: portfolioMeta?.title || `${userData?.name || 'Developer'} Portfolio`,
                    site_url: liveUrl,
                    ...(htmlContent ? { html_content: htmlContent } : {}),
                });
                if (deployRes.data?.url) {
                    liveUrl = deployRes.data.url;
                }
            } catch (deployErr) {
                // If deploy hook is not configured (e.g., no Vercel env hook), internal public preview URL is still live!
                if (deployErr.response?.status && deployErr.response.status >= 500 && !deployErr.response?.data?.fallback_preview) {
                    notify(deployErr.response?.data?.error || "External deploy hook unavailable; internal preview link published.", "info");
                }
            }

            setPortfolioMeta(prev => ({ ...prev, isPublished: true, publishedUrl: liveUrl }));
            await navigator.clipboard.writeText(liveUrl).catch(() => { });
            setTerminalLogs(prev => [...prev, { type: "success", text: `[SUCCESS] Portfolio is now live at: ${liveUrl}` }]);
            notify(`Published live! URL copied to clipboard.`, "success");
            window.open(liveUrl, '_blank', 'noopener,noreferrer');
        } catch (err) {
            setSaveStatus('error');
            const msg = err.response?.data?.error || "Failed to publish portfolio. Please check your connection.";
            setTerminalLogs(prev => [...prev, { type: "error", text: `[ERROR] ${msg}` }]);
            notify(msg, "error");
        } finally {
            setIsPublishing(false);
        }
    };

    const handleExportZip = async () => {
        setTerminalLogs(prev => [...prev, { type: "system", text: "[SYSTEM] Compiling source code for ZIP export..." }]);
        try {
            const { exportProjectToZip } = await import('../utils/exportEngine.js');
            await exportProjectToZip(pages, activePage, themeMode, currentTheme, globalBg);
            setTerminalLogs(prev => [...prev, { type: "success", text: "[SUCCESS] Source code downloaded successfully." }]);
        } catch (e) {
            console.error(e);
            setTerminalLogs(prev => [...prev, { type: "error", text: "[ERROR] Failed to compile source code ZIP." }]);
        }
    };

    const handleResetWorkspace = async () => {
        if (!window.confirm("Are you sure you want to clear the canvas? This action cannot be undone.")) return;
        Object.keys(pendingPatchTimersRef.current).forEach((secId) => {
            clearTimeout(pendingPatchTimersRef.current[secId]);
            delete pendingPatchTimersRef.current[secId];
        });
        pendingPatchPayloadsRef.current = {};
        patchRevisionRef.current = {};
        const currentSections = sectionsRef.current;
        sectionsRef.current = [];
        commitHistory([], currentSections);

        // Clear from database
        for (const sec of currentSections) {
            if (/^\d+$/.test(String(sec.id))) {
                try {
                    await API.delete(`sections/${sec.id}/`);
                } catch { /* ignore */ }
            }
        }
        setTerminalLogs(prev => [...prev, { type: "system", text: `[SYSTEM] Workspace canvas reset.` }]);
    };

    // Warn user before leaving/refreshing while unsaved edits are queued or failed
    useEffect(() => {
        if (isPublicPreview) return undefined;
        const hasPendingWork = saveStatus === 'dirty' || saveStatus === 'saving' || saveStatus === 'error';
        if (!hasPendingWork) return undefined;
        const handleBeforeUnload = (e) => {
            e.preventDefault();
            e.returnValue = '';
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [isPublicPreview, saveStatus]);

    const reloadWorkspace = async () => {
        if (isPublicPreview) return;
        const pidParam = portfolioId ? { portfolio_id: portfolioId } : {};
        const [pagesRes, settingsRes] = await Promise.all([
            API.get('pages/', { params: pidParam }),
            API.get('portfolio-settings/', { params: pidParam }),
        ]);
        if (settingsRes.data) {
            setGlobalBg(settingsRes.data.globalBg || null);
            setGlobalFont(settingsRes.data.globalFont || 'font-inter');
            const loadedCfg = settingsRes.data.themeConfig || {};
            if (loadedCfg.baseFontSize) setCustomFontSize(loadedCfg.baseFontSize);
            if (loadedCfg.accentColor !== undefined) setCustomAccentColor(loadedCfg.accentColor || null);
            if (loadedCfg.buttonStyle) setButtonStyle(loadedCfg.buttonStyle);
            if (loadedCfg.sectionSpacing) setSectionSpacing(loadedCfg.sectionSpacing);
            if (setUserData) {
                setUserData(prev => ({
                    ...prev,
                    frontpageTemplate: settingsRes.data.frontpageTemplate || 'template1',
                    ...(settingsRes.data.theme ? { theme: settingsRes.data.theme } : {}),
                }));
            }
            setPortfolioMeta(prev => ({
                ...prev,
                id: settingsRes.data.id || portfolioId || prev.id,
                title: settingsRes.data.title || prev.title,
                slug: settingsRes.data.slug || prev.slug,
                isPublished: Boolean(settingsRes.data.isPublished),
                seoTitle: settingsRes.data.seoTitle || '',
                seoDescription: settingsRes.data.seoDescription || '',
                publishedUrl: settingsRes.data.publishedUrl || '',
                careerTrack: settingsRes.data.careerTrack || 'software_developer',
            }));
        }
        if (Array.isArray(pagesRes.data) && pagesRes.data.length > 0) {
            Object.keys(pendingPatchTimersRef.current).forEach((secId) => {
                clearTimeout(pendingPatchTimersRef.current[secId]);
                delete pendingPatchTimersRef.current[secId];
            });
            pendingPatchPayloadsRef.current = {};
            patchRevisionRef.current = {};
            setPages(pagesRes.data);
            const firstPage = pagesRes.data[0];
            setActivePageState(firstPage.name);
            const sorted = sanitizeAndSortSections(firstPage.sections || []);
            sectionsRef.current = sorted;
            setSections(sorted);
            lastLoadedPage.current = firstPage.name;
            if (cacheScope) {
                writeScopedWorkspaceCache(cacheScope, 'sections', sorted, { stringifyJson: true });
                writeScopedWorkspaceCache(cacheScope, 'pages', pagesRes.data, { stringifyJson: true });
            }
            setSaveStatus('saved');
            setLastSavedAt(Date.now());
        }
    };

    const value = {
        isPublicPreview,
        userData,
        setUserData,
        themeMode,
        currentTheme,
        pages,
        activePage,
        setActivePage,
        sections,
        activeHighlightSection,
        setActiveHighlightSection,
        aiSuggestionPreview,
        setAiSuggestionPreview,
        globalBg,
        setGlobalBg,
        globalFont,
        setGlobalFont,
        customFontSize,
        setCustomFontSize,
        customAccentColor,
        setCustomAccentColor,
        buttonStyle,
        setButtonStyle,
        sectionSpacing,
        setSectionSpacing,
        terminalLogs,
        setTerminalLogs,
        history,
        recordThemeHistory,
        handleUndo,
        handleRedo,
        handleAddPage,
        handleRenamePage,
        handleDeletePage,
        handleUpdateSectionContent,
        handleUpdateSectionEditorMeta,
        handleToggleSectionHidden,
        handleToggleSectionLocked,
        handleRenameSection,
        markExperienceItemVerified,
        moveExperienceItemToProjects,
        flushPendingSaves,
        handleDropSection,
        handleMoveSection,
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
        selectedSection,
        localContent,
        isSectionsLoading,
        publicNotFound,
        saveStatus,
        saveError,
        isPublishing,
        lastSavedAt,
        portfolioMeta,
        setPortfolioMeta,
        updatePortfolioSettings,
        reloadWorkspace,
    };

    return (
        <WorkspaceContext.Provider value={value}>
            {children}
        </WorkspaceContext.Provider>
    );
};
