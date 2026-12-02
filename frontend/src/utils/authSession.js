export const AUTH_STATES = {
  CHECKING: 'checking',
  AUTHENTICATED: 'authenticated',
  UNAUTHENTICATED: 'unauthenticated',
  TEMPORARILY_UNAVAILABLE: 'temporarily_unavailable',
};

export function isUnauthorizedAuthError(err) {
  const statusCode = err?.response?.status;
  return statusCode === 401 || statusCode === 403;
}

export function isTransientAuthError(err) {
  if (!err) return false;
  if (!err.response) return true;
  const statusCode = err.response.status;
  return statusCode >= 500 || statusCode === 408 || statusCode === 429;
}

export function deriveAuthStateFromMeResult({
  hasSessionHint = false,
  responseData = null,
  error = null,
} = {}) {
  if (responseData && (responseData.id || responseData.email || responseData.name)) {
    return AUTH_STATES.AUTHENTICATED;
  }
  if (!error) {
    return AUTH_STATES.UNAUTHENTICATED;
  }
  if (isUnauthorizedAuthError(error)) {
    return AUTH_STATES.UNAUTHENTICATED;
  }
  if (isTransientAuthError(error) && hasSessionHint) {
    return AUTH_STATES.TEMPORARILY_UNAVAILABLE;
  }
  return AUTH_STATES.UNAUTHENTICATED;
}
