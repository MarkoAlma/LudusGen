import axios from "axios";
import { sendPasswordResetEmail } from "firebase/auth";
import { API_BASE, ENDPOINTS } from "../api/client";
import { auth } from "../firebase/firebaseApp";

const FIREBASE_PASSWORD_RESET_TIMEOUT_MS = 15000;
const BACKEND_PASSWORD_RESET_TIMEOUT_MS = 60000;

const NON_DISCLOSING_SUCCESS_CODES = new Set([
  "auth/user-not-found",
]);

const BACKEND_FALLBACK_CODES = new Set([
  "auth/internal-error",
  "auth/network-request-failed",
  "auth/unauthorized-domain",
  "auth/invalid-continue-uri",
  "auth/missing-continue-uri",
  "password-reset-timeout",
]);

function withTimeout(promise, timeoutMs, code) {
  let timeoutId;
  const timeout = new Promise((_, reject) => {
    timeoutId = globalThis.setTimeout(() => {
      const error = new Error("Password reset request timed out");
      error.code = code;
      reject(error);
    }, timeoutMs);
  });

  return Promise.race([promise, timeout]).finally(() => {
    globalThis.clearTimeout(timeoutId);
  });
}

function getActionCodeSettings() {
  if (typeof window === "undefined") return undefined;

  return {
    url: window.location.origin,
    handleCodeInApp: false,
  };
}

async function requestFirebasePasswordReset(email) {
  await withTimeout(
    sendPasswordResetEmail(auth, email, getActionCodeSettings()),
    FIREBASE_PASSWORD_RESET_TIMEOUT_MS,
    "password-reset-timeout",
  );
}

async function requestBackendPasswordReset(email) {
  await axios.post(
    `${API_BASE}${ENDPOINTS.FORGOT_PASSWORD}`,
    { email },
    { timeout: BACKEND_PASSWORD_RESET_TIMEOUT_MS },
  );
}

export async function requestPasswordReset(email) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (!normalizedEmail) return;

  try {
    await requestFirebasePasswordReset(normalizedEmail);
    return;
  } catch (firebaseError) {
    if (NON_DISCLOSING_SUCCESS_CODES.has(firebaseError?.code)) return;

    if (!BACKEND_FALLBACK_CODES.has(firebaseError?.code)) {
      throw firebaseError;
    }

    try {
      await requestBackendPasswordReset(normalizedEmail);
    } catch (backendError) {
      backendError.firebaseError = firebaseError;
      throw backendError;
    }
  }
}

export function getPasswordResetErrorMessage(error) {
  const firebaseError = error?.firebaseError;

  if (firebaseError?.code === "auth/unauthorized-domain") {
    return "This published domain is not authorized in Firebase Authentication.";
  }

  if (error?.code === "auth/too-many-requests") {
    return "Too many reset attempts. Please wait a bit and try again.";
  }

  if (error?.code === "auth/invalid-email") {
    return "Invalid email address.";
  }

  if (error?.code === "ECONNABORTED" || /timeout/i.test(error?.message || "")) {
    return "The reset request timed out. Please try again in a moment.";
  }

  if (error?.response?.data?.error) return error.response.data.error;
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.code === "auth/network-request-failed") {
    return "Could not reach Firebase Authentication. Please try again.";
  }

  if (!error?.response && error?.message) return error.message;

  return "Password reset request failed.";
}
