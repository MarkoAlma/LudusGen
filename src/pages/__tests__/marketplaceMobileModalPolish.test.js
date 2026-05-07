import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const marketplaceSource = readFileSync(resolve(__dirname, "../Marketplace.jsx"), "utf8");
const appCss = readFileSync(resolve(__dirname, "../../App.css"), "utf8");
const reportModalSource = marketplaceSource.slice(
  marketplaceSource.indexOf("function ReportAssetModal"),
  marketplaceSource.indexOf("function formatFileSize"),
);
const deleteModalSource = marketplaceSource.slice(
  marketplaceSource.indexOf("function DeleteAssetConfirmModal"),
  marketplaceSource.indexOf("function ReportAssetModal"),
);

assert(
  marketplaceSource.includes("setShowNavbar={setShowNavbar}"),
  "Marketplace product detail modal should receive navbar visibility control",
);

assert(
  marketplaceSource.includes("if (!isOpen || !stableMobileModal) return undefined;") &&
    marketplaceSource.includes("setShowNavbar?.(false);") &&
    marketplaceSource.includes("setShowNavbar?.(true);"),
  "Marketplace product detail modal should hide the navbar only while open on mobile",
);

assert(
  reportModalSource.includes("marketplace-report-modal-backdrop") &&
    reportModalSource.includes("marketplace-report-modal-panel"),
  "Report asset modal should expose dedicated classes for mobile background overrides",
);

assert(
  !deleteModalSource.includes("marketplace-report-modal-backdrop") &&
    !deleteModalSource.includes("marketplace-report-modal-panel"),
  "Report-specific modal classes should stay scoped to the report asset modal",
);

assert(
  appCss.includes(".marketplace-mobile-composite .marketplace-report-modal-backdrop") &&
    appCss.includes("background: #020104 !important;"),
  "Report asset modal backdrop should be opaque on mobile",
);

assert(
  appCss.includes(".marketplace-mobile-composite .marketplace-report-modal-panel") &&
    appCss.includes("background: #08040c !important;"),
  "Report asset modal panel should be opaque on mobile",
);
