const LEGACY_CACHE_PREFIXES = [
  'aurabuild_cached_',
  'aurabuild_bg_',
  'aurabuild_font_',
  'aurabuild_frontpage_',
  'aurabuild_fontsize_',
  'aurabuild_accent_',
];

const SCOPED_CACHE_PREFIXES = [
  'aurabuild_v2_pages_',
  'aurabuild_v2_sections_',
  'aurabuild_v2_bg_',
  'aurabuild_v2_font_',
  'aurabuild_v2_fontsize_',
  'aurabuild_v2_accent_',
  'aurabuild_v2_frontpage_',
];

function getUserSegment(userId, email = '') {
  if (userId !== null && userId !== undefined && String(userId).trim() !== '') {
    const cleanId = String(userId).trim().replace(/[^a-zA-Z0-9_-]/g, '');
    if (cleanId) return `id_${cleanId}`;
  }
  const normalizedEmail = String(email || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
  if (normalizedEmail) {
    return `em_${normalizedEmail}`;
  }
  return null;
}

export function buildWorkspaceCacheScope({
  userId = null,
  email = '',
  portfolioId = null,
  isPublicPreview = false,
} = {}) {
  if (isPublicPreview) return null;
  const userSegment = getUserSegment(userId, email);
  if (!userSegment) return null;

  const portfolioSegment = portfolioId !== null && portfolioId !== undefined && String(portfolioId).trim() !== ''
    ? `p_${String(portfolioId).trim().replace(/[^a-zA-Z0-9_-]/g, '')}`
    : 'p_active';

  return `${userSegment}__${portfolioSegment}`;
}

export function getWorkspaceCacheKeys(scope) {
  if (!scope) return null;
  return {
    pages: `aurabuild_v2_pages_${scope}`,
    sections: `aurabuild_v2_sections_${scope}`,
    bg: `aurabuild_v2_bg_${scope}`,
    font: `aurabuild_v2_font_${scope}`,
    fontSize: `aurabuild_v2_fontsize_${scope}`,
    accent: `aurabuild_v2_accent_${scope}`,
    frontpage: `aurabuild_v2_frontpage_${scope}`,
  };
}

function resolveStorage(storage) {
  if (storage) return storage;
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function listStorageKeys(store) {
  if (!store) return [];
  try {
    if (typeof store.length === 'number' && typeof store.key === 'function') {
      const keys = [];
      for (let i = 0; i < store.length; i += 1) {
        const k = store.key(i);
        if (k) keys.push(k);
      }
      return keys;
    }
    return Object.keys(store);
  } catch {
    return [];
  }
}

export function readScopedWorkspaceCache(scope, field, { parseJson = false, storage = null } = {}) {
  const keys = getWorkspaceCacheKeys(scope);
  const store = resolveStorage(storage);
  if (!keys || !keys[field] || !store) return null;

  try {
    const raw = store.getItem(keys[field]);
    if (raw === null || raw === undefined) return null;
    if (!parseJson) return raw;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function writeScopedWorkspaceCache(scope, field, value, { stringifyJson = false, storage = null } = {}) {
  const keys = getWorkspaceCacheKeys(scope);
  const store = resolveStorage(storage);
  if (!keys || !keys[field] || !store) return false;

  try {
    if (value === null || value === undefined || value === '') {
      store.removeItem(keys[field]);
      return true;
    }
    const serialized = stringifyJson ? JSON.stringify(value) : String(value);
    store.setItem(keys[field], serialized);
    return true;
  } catch {
    return false;
  }
}

export function clearAllWorkspaceCaches(storage = null) {
  const store = resolveStorage(storage);
  if (!store) return;

  for (const key of listStorageKeys(store)) {
    if (
      key === 'aurabuild_user' ||
      LEGACY_CACHE_PREFIXES.some((prefix) => key.startsWith(prefix)) ||
      SCOPED_CACHE_PREFIXES.some((prefix) => key.startsWith(prefix))
    ) {
      try { store.removeItem(key); } catch { /* ignore */ }
    }
  }
}

export function purgeOtherAccountWorkspaceCaches({ userId = null, email = '', storage = null } = {}) {
  const store = resolveStorage(storage);
  if (!store) return;

  const activeSegment = getUserSegment(userId, email);
  for (const key of listStorageKeys(store)) {
    if (LEGACY_CACHE_PREFIXES.some((prefix) => key.startsWith(prefix))) {
      try { store.removeItem(key); } catch { /* ignore */ }
      continue;
    }
    if (SCOPED_CACHE_PREFIXES.some((prefix) => key.startsWith(prefix))) {
      if (!activeSegment || !key.includes(`_${activeSegment}__`)) {
        try { store.removeItem(key); } catch { /* ignore */ }
      }
    }
  }
}
