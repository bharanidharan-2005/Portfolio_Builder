/* eslint-disable react-refresh/only-export-components */
import { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { API, clearAuthTokens, setAuthTokens, setCsrfToken } from '../api';
import {
    clearSessionKey,
    getOrCreateSessionKey,
    sendSessionHeartbeat,
} from '../utils/activityTracker';
import {
    AUTH_STATES,
    deriveAuthStateFromMeResult,
    isUnauthorizedAuthError,
} from '../utils/authSession';
import {
    clearAllWorkspaceCaches,
    purgeOtherAccountWorkspaceCaches,
} from '../utils/workspaceCache';

const AppContext = createContext();

const DEFAULT_USER_STATE = {
    id: null,
    name: "Developer",
    email: "",
    avatar: "👨‍💻",
    theme: "modern_glass",
    plan: "free",
    aiCreditsUsed: 0,
    isStaff: false,
};

function hasStoredSessionHint() {
    if (typeof window === 'undefined') return false;
    const hasLoginFlag = Boolean(localStorage.getItem("aurabuild_is_logged_in"));
    let hasAccessToken = false;
    try { hasAccessToken = Boolean(sessionStorage.getItem('aurabuild_access_token')); } catch { /* ignore */ }
    const pathname = window.location?.pathname || '/';
    const onProtectedRoute = ['/dashboard', '/workspace', '/admin'].some((p) => pathname.startsWith(p));
    return hasLoginFlag || hasAccessToken || onProtectedRoute;
}

function resolveEffectiveTheme(setting) {
    if (setting === 'light' || setting === 'dark' || setting === 'system') return setting;
    return 'dark';
}

export function AppProvider({ children }) {
    const [authStatus, setAuthStatus] = useState(() => (
        hasStoredSessionHint() ? AUTH_STATES.CHECKING : AUTH_STATES.UNAUTHENTICATED
    ));
    const [authSessionError, setAuthSessionError] = useState('');

    const isAuthenticated = authStatus === AUTH_STATES.AUTHENTICATED;
    const isAuthLoading = authStatus === AUTH_STATES.CHECKING;

    const [themeSetting, setThemeSetting] = useState(() => {
        return localStorage.getItem("aurabuild_workspace_theme") || "dark";
    });
    const themeMode = resolveEffectiveTheme(themeSetting);

    const [userData, setUserData] = useState(() => {
        const saved = localStorage.getItem("aurabuild_user");
        if (saved) {
            try { return { ...DEFAULT_USER_STATE, ...JSON.parse(saved) }; } catch { /* ignore */ }
        }
        return { ...DEFAULT_USER_STATE };
    });

    const verifySession = useCallback(async ({ forceCheck = false, skipInitialChecking = false } = {}) => {
        const hasHint = hasStoredSessionHint();
        if (!forceCheck && !hasHint) {
            setAuthStatus(AUTH_STATES.UNAUTHENTICATED);
            setAuthSessionError('');
            return AUTH_STATES.UNAUTHENTICATED;
        }
        if (!skipInitialChecking) {
            setAuthStatus(AUTH_STATES.CHECKING);
            setAuthSessionError('');
        }
        try {
            const res = await API.get('auth/me/');
            const nextState = deriveAuthStateFromMeResult({
                hasSessionHint: hasHint,
                responseData: res.data,
                error: null,
            });
            if (nextState === AUTH_STATES.AUTHENTICATED) {
                if (res.data?.csrf_token) setCsrfToken(res.data.csrf_token);
                purgeOtherAccountWorkspaceCaches({
                    userId: res.data.id,
                    email: res.data.email,
                });
                setUserData(prev => ({
                    ...prev,
                    id: res.data.id ?? prev.id ?? null,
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
                setAuthStatus(AUTH_STATES.AUTHENTICATED);
                return AUTH_STATES.AUTHENTICATED;
            }
            clearAuthTokens();
            clearSessionKey();
            clearAllWorkspaceCaches();
            setUserData({ ...DEFAULT_USER_STATE });
            setAuthStatus(AUTH_STATES.UNAUTHENTICATED);
            return AUTH_STATES.UNAUTHENTICATED;
        } catch (err) {
            const nextState = deriveAuthStateFromMeResult({
                hasSessionHint: hasHint,
                responseData: null,
                error: err,
            });
            if (nextState === AUTH_STATES.UNAUTHENTICATED || isUnauthorizedAuthError(err)) {
                clearAuthTokens();
                clearSessionKey();
                clearAllWorkspaceCaches();
                setUserData({ ...DEFAULT_USER_STATE });
                setAuthStatus(AUTH_STATES.UNAUTHENTICATED);
                return AUTH_STATES.UNAUTHENTICATED;
            }
            setAuthSessionError(
                err?.response?.data?.error ||
                'Unable to reach the authentication server right now. Check your connection and retry.'
            );
            setAuthStatus(AUTH_STATES.TEMPORARILY_UNAVAILABLE);
            return AUTH_STATES.TEMPORARILY_UNAVAILABLE;
        }
    }, []);

    // Session validation on app startup — never trust localStorage or tokens alone
    useEffect(() => {
        if (!hasStoredSessionHint()) return undefined;
        let active = true;
        Promise.resolve().then(() => {
            if (active) verifySession({ skipInitialChecking: true });
        });
        return () => { active = false; };
    }, [verifySession]);

    // Transition immediately to unauthenticated if background token refresh fails with 401/403
    useEffect(() => {
        const handleExpired = () => {
            clearAuthTokens();
            clearSessionKey();
            clearAllWorkspaceCaches();
            setUserData({ ...DEFAULT_USER_STATE });
            setAuthStatus(AUTH_STATES.UNAUTHENTICATED);
        };
        window.addEventListener('aurabuild-auth-expired', handleExpired);
        return () => window.removeEventListener('aurabuild-auth-expired', handleExpired);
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
        const isSwitchingUser = Boolean(
            (userData?.id && data?.id && String(userData.id) !== String(data.id)) ||
            (userData?.email && data?.email && userData.email.toLowerCase() !== data.email.toLowerCase())
        );
        if (isSwitchingUser) {
            clearSessionKey();
        }
        purgeOtherAccountWorkspaceCaches({ userId: data?.id, email: data?.email });
        setUserData({ ...DEFAULT_USER_STATE, ...data });
        localStorage.setItem("aurabuild_is_logged_in", "true");
        setAuthSessionError('');
        setAuthStatus(AUTH_STATES.AUTHENTICATED);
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
        clearAllWorkspaceCaches();
        setAuthStatus(AUTH_STATES.UNAUTHENTICATED);
        setAuthSessionError('');
        setUserData({ ...DEFAULT_USER_STATE });

        window.location.href = "/";
    };


    const socialLogin = (nextUserData, accessToken, refreshToken) => {
        const isSwitchingUser = Boolean(
            (userData?.id && nextUserData?.id && String(userData.id) !== String(nextUserData.id)) ||
            (userData?.email && nextUserData?.email && userData.email.toLowerCase() !== nextUserData.email.toLowerCase())
        );
        if (isSwitchingUser) {
            clearSessionKey();
        }
        setAuthTokens(accessToken, refreshToken);
        purgeOtherAccountWorkspaceCaches({ userId: nextUserData?.id, email: nextUserData?.email });
        setUserData({ ...DEFAULT_USER_STATE, ...nextUserData });
        localStorage.setItem("aurabuild_is_logged_in", "true");
        setAuthSessionError('');
        setAuthStatus(AUTH_STATES.AUTHENTICATED);
    };

    const retrySessionCheck = useCallback(() => verifySession({ forceCheck: true }), [verifySession]);

    const value = {
        authStatus,
        authSessionError,
        retrySessionCheck,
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
