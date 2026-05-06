import axios from "axios";
import { API_BASE, ENDPOINTS } from "../api/client";

const PASSWORD_RESET_TIMEOUT_MS = 90000;

export async function requestPasswordReset(email) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  if (!normalizedEmail) return;

  await axios.post(
    `${API_BASE}${ENDPOINTS.FORGOT_PASSWORD}`,
    { email: normalizedEmail },
    { timeout: PASSWORD_RESET_TIMEOUT_MS },
  );
}

export function getPasswordResetErrorMessage(error) {
  if (error?.code === "ECONNABORTED" || /timeout/i.test(error?.message || "")) {
    return "The reset email is taking longer than expected. Please try again in a moment.";
  }

  if (error?.response?.data?.error) return error.response.data.error;
  if (error?.response?.data?.message) return error.response.data.message;

  if (!error?.response) {
    return "Could not reach the authentication server. Please try again.";
  }

  return error.message || "Password reset request failed.";
}
