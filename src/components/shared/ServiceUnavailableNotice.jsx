import React from "react";
import { AlertTriangle } from "lucide-react";

export const SERVICE_TEMPORARILY_UNAVAILABLE_MESSAGE = "Service temporarily unavailable";
export const API_NO_BALANCE_MESSAGE = "Currently no balance on API";

export default function ServiceUnavailableNotice({
  message = SERVICE_TEMPORARILY_UNAVAILABLE_MESSAGE,
  detail = "",
  className = "",
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-xl bg-white/[0.03] px-3 py-2.5 text-amber-50/95 backdrop-blur-md shadow-[0_0_30px_rgba(255,166,0,0.12)] ${className}`}
    >
      <div className="flex items-start gap-2">
        <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-amber-300/[0.12] text-amber-200">
          <AlertTriangle className="h-3.5 w-3.5" />
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-amber-100/95">
            {message}
          </p>
          {detail ? (
            <p className="mt-1 text-[10px] font-bold leading-snug text-amber-100/65">
              {detail}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
