/* eslint-disable react-refresh/only-export-components */
import { createContext, useState, useEffect, useContext } from 'react';
import { API, clearAuthTokens, setAuthTokens } from '../api';
import {
    clearSessionKey,
    getOrCreateSessionKey,
    sendSessionHeartbeat,
} from '../utils/activityTracker';

const AppContext = createContext();

function resolveEffectiveTheme(setting) {
    if (setting === 'light' || setting === 'dark' || setting === 'system') return setting;
    return 'dark';
}

export function AppProvider({ children }) {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [isAuthLoading, setIsAuthLoading] = useState(() => {
        return Boolean(localStorage.getItem("aurabuild_is_logged_in"));
    });

    const [themeSetting, setThemeSetting] = useState(() => {
        return localStorage.getItem("aurabuild_workspace_theme") || "dark";
    });
    const themeMode = resolveEffectiveTheme(themeSetting);

    const [userData, setUserData] = useState(() => {
        const saved = localStorage.getItem("aurabuild_user");
        if (saved) {
            try { return JSON.parse(saved); } catch { /* ignore */ }
        }
        return {
            name: "Developer",
            email: "",
            avatar: "👨‍💻",
            theme: "modern_glass"
        };
    });

    // Session validation on app startup — never trust localStorage alone
    useEffect(() => {
        const verifySession = async () => {
            const isLoggedIn = localStorage.getItem("aurabuild_is_logged_in");
            if (!isLoggedIn) {
                setIsAuthenticated(false);
                setIsAuthLoading(false);
                return;
            }
            try {
                const res = await API.get('auth/me/');
                if (res.data && (res.data.email || res.data.name)) {
                    setUserData(prev => ({
                        ...prev,
                        name: res.data.name || prev.name,
                        email: res.data.email || prev.email,
                        code: res.data.workspace_code || prev.code,
                        avatar: res.data.avatar || prev.avatar || '👨‍💻',
                        plan: res.data.plan || 'free',
                        planLimits: res.data.plan_limits || prev.planLimits || null,
                        aiCreditsUsed: res.data.ai_credits_used ?? 0,
                        monthlyAiCreditsUsed: res.data.monthly_ai_credits_used ?? 0,
                        careerStage: res.data.career_stage || '',
                        targetRole: res.data.target_role || '',
                        careerProfile: res.data.career_profile || {},
                        onboardingCompleted: Boolean(res.data.onboarding_completed),
                        onboardingSkipped: Boolean(res.data.onboarding_skipped),
                        isStaff: Boolean(res.data.is_staff),
                    }));
                    setIsAuthenticated(true);
                } else {
                    clearAuthTokens();
        clearSessionKey();
                    setIsAuthenticated(false);
                }
            } catch (err) {
                if (err.response && (err.response.status === 401 || err.response.status === 403)) {
                    clearAuthTokens();
        clearSessionKey();
                    localStorage.removeItem("aurabuild_user");
                    setIsAuthenticated(false);
                } else {
                    let hasToken = false;
                    try { hasToken = Boolean(sessionStorage.getItem('aurabuild_access_token')); } catch { /* ignore */ }
                    setIsAuthenticated(hasToken);
                }
            } finally {
                setIsAuthLoading(false);
            }
        };
        verifySession();
    }, []);

    useEffect(() => {
        localStorage.setItem("aurabuild_workspace_theme", themeSetting);
        document.documentElement.classList.remove('theme-light', 'theme-system');
        if (themeMode === 'light') {
            document.documentElement.classList.add('theme-light');
        } else if (themeMode === 'system') {
            document.documentElement.classList.add('theme-system');
        }
    }, [themeSetting, themeMode]);

    useEffect(() => {
        localStorage.setItem("aurabuild_user", JSON.stringify(userData));
    }, [userData]);

    // Honest visibility-aware usage duration heartbeat while authenticated
    useEffect(() => {
        if (!isAuthenticated) return undefined;

        const sessionKey = getOrCreateSessionKey();
        if (!sessionKey) return undefined;

        let visibleStartMs = document.visibilityState === "visible" ? Date.now() : null;
        let accumulatedMs = 0;

        const flushHeartbeat = (keepalive = false) => {
            if (visibleStartMs !== null) {
                accumulatedMs += Math.max(0, Date.now() - visibleStartMs);
                visibleStartMs = document.visibilityState === "visible" ? Date.now() : null;
            }
            const activeSeconds = Math.floor(accumulatedMs / 1000);
            accumulatedMs = accumulatedMs % 1000;
            sendSessionHeartbeat({
                sessionKey,
                activeSeconds,
                pagePath: window.location.pathname,
                keepalive,
            });
        };

        // Open session immediately
        sendSessionHeartbeat({
            sessionKey,
            activeSeconds: 0,
            pagePath: window.location.pathname,
        });

        const intervalId = window.setInterval(() => {
            if (document.visibilityState === "visible") {
                flushHeartbeat(false);
            }
        }, 30000);

        const handleVisibilityChange = () => {
            if (document.visibilityState === "hidden") {
                flushHeartbeat(true);
            } else if (visibleStartMs === null) {
                visibleStartMs = Date.now();
            }
        };

        const handlePageHide = () => {
            flushHeartbeat(true);
        };

        document.addEventListener("visibilitychange", handleVisibilityChange);
        window.addEventListener("pagehide", handlePageHide);

        return () => {
            window.clearInterval(intervalId);
            document.removeEventListener("visibilitychange", handleVisibilityChange);
            window.removeEventListener("pagehide", handlePageHide);
        };
    }, [isAuthenticated]);

    const toggleTheme = () => {
        setThemeSetting(prev => {
            const cur = resolveEffectiveTheme(prev);
            if (cur === "light") return "dark";
            if (cur === "dark") return "system";
            return "light";
        });
    };

    const login = (data) => {
        setUserData(prev => ({ ...prev, ...data }));
        localStorage.setItem("aurabuild_is_logged_in", "true");
        setIsAuthenticated(true);
        setIsAuthLoading(false);
    };

    const logout = async () => {
        let storedRefresh = null;
        try { storedRefresh = sessionStorage.getItem('aurabuild_refresh_token'); } catch { /* ignore */ }
        try {
            await API.post('auth/logout/', storedRefresh ? { refresh: storedRefresh } : {});
        } catch (error) {
            console.error("Failed to connect to logout endpoint", error);
        }

        clearAuthTokens();
        clearSessionKey();
        try {
            Object.keys(localStorage).forEach((key) => {
                if (
                    key === "aurabuild_user" ||
                    key.startsWith("aurabuild_cached_") ||
                    key.startsWith("aurabuild_bg_") ||
                    key.startsWith("aurabuild_font_") ||
                    key.startsWith("aurabuild_frontpage_") ||
                    key.startsWith("aurabuild_fontsize_") ||
                    key.startsWith("aurabuild_accent_")
                ) {
                    localStorage.removeItem(key);
                }
            });
        } catch {
            localStorage.removeItem("aurabuild_user");
        }
        setIsAuthenticated(false);
        setIsAuthLoading(false);
        setUserData({
            name: "Developer",
            email: "",
            avatar: "👨‍💻",
            theme: "modern_glass",
            plan: "free",
            aiCreditsUsed: 0,
            isStaff: false,
        });

        window.location.href = "/";
    };


    const socialLogin = (nextUserData, accessToken, refreshToken) => {
        setAuthTokens(accessToken, refreshToken);
        setUserData(prev => ({ ...prev, ...nextUserData }));
        localStorage.setItem("aurabuild_is_logged_in", "true");
        setIsAuthenticated(true);
        setIsAuthLoading(false);
    };

    const value = {
        isAuthenticated,
        isAuthLoading,
        themeMode,
        themeSetting,
        setThemeSetting,
        userData,
        setUserData,
        toggleTheme,
        login,
        socialLogin,
        logout
    };

    return (
        <AppContext.Provider value={value}>
            {children}
        </AppContext.Provider>
    );
}

export function useAppContext() {
    return useContext(AppContext);
}
