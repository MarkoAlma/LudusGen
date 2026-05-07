/**
 * Centralized configuration for LudusGen frontend.
 */

const DEFAULT_LOCAL_API_URL = 'http://localhost:3001';
const DEFAULT_PRODUCTION_API_URL = 'https://ludusgen-backend.onrender.com';
const DEFAULT_LOCAL_FRONTEND_URL = 'http://localhost:5173';

const isBrowser = typeof window !== 'undefined';

function isPrivateOrLocalHost(hostname) {
  return (
    hostname === 'localhost'
    || hostname === '127.0.0.1'
    || /^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname)
    || /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname)
    || /^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(hostname)
  );
}

function isPrivateOrLocalUrl(value) {
  try {
    return isPrivateOrLocalHost(new URL(value).hostname);
  } catch {
    return false;
  }
}

function resolveApiUrl() {
  const envApiUrl = import.meta.env?.VITE_API_URL;
  const isLocalPage = isBrowser && isPrivateOrLocalHost(window.location.hostname);

  if (envApiUrl && (!isBrowser || isLocalPage || !isPrivateOrLocalUrl(envApiUrl))) {
    return envApiUrl;
  }

  return isLocalPage ? DEFAULT_LOCAL_API_URL : DEFAULT_PRODUCTION_API_URL;
}

export const CONFIG = {
  // API URL for the backend
  API_URL: resolveApiUrl(),

  // Frontend URL (used for things like auth redirection)
  FRONTEND_URL: import.meta.env?.VITE_FRONTEND_URL || (isBrowser ? window.location.origin : DEFAULT_LOCAL_FRONTEND_URL),
};

export const API_BASE = CONFIG.API_URL;
