import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const widgetSource = readFileSync(resolve(__dirname, "../JobQueueWidget.jsx"), "utf8");
const jobsSource = readFileSync(resolve(__dirname, "../../../context/JobsContext.jsx"), "utf8");

assert.match(
  widgetSource,
  /trellis:\s*\{[^}]*label:\s*'Trellis'[^}]*color:\s*'#a78bfa'/s,
  "JobQueueWidget should use the Trellis purple palette for Trellis jobs",
);

assert(
  widgetSource.includes("AUTO_SEEN_PANELS") && widgetSource.includes("'trellis'"),
  "Completed Trellis jobs should be treated like foreground media jobs in the global task widget",
);

assert(
  jobsSource.includes("job?.panelType === 'trellis'") && jobsSource.includes("/api/cancel-job"),
  "JobsContext should send Trellis cancellations to the generic backend job cancel endpoint",
);

assert(
  jobsSource.includes("Timed out (stalled task)"),
  "Global job timeout errors should be English",
);

console.log("job queue Trellis integration assertions passed");
