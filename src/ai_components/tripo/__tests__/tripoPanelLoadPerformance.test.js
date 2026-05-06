import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const aiChatSource = readFileSync(resolve(__dirname, "../../AiChat.jsx"), "utf8");
const tripoPanelSource = readFileSync(resolve(__dirname, "../TripoPanel.jsx"), "utf8");
const tripoRigSource = readFileSync(resolve(__dirname, "../useTripoRig.js"), "utf8");

assert(
  aiChatSource.includes("const loadTripoPanel = () => import(\"./tripo/TripoPanel\")") &&
    aiChatSource.includes("const TripoPanel = lazy(loadTripoPanel)"),
  "AIChat should lazy-load the heavy Tripo panel only after the user selects it",
);

assert.equal(
  aiChatSource.includes("import TripoPanel from \"./tripo/TripoPanel\""),
  false,
  "AIChat should not statically import TripoPanel into the initial AI Studio bundle",
);

assert(
  aiChatSource.includes("preloadStudioPanel") && aiChatSource.includes("requestIdleCallback"),
  "AIChat should warm up heavy studio panel chunks before the first 3D click",
);

assert(
  aiChatSource.includes("<Suspense"),
  "AIChat should render lazy studio panels behind Suspense",
);

assert(
  aiChatSource.includes("<Suspense fallback={null}>"),
  "AIChat should not render a visible placeholder while lazy studio panels load",
);

assert.equal(
  aiChatSource.includes("StudioPanelFallback"),
  false,
  "AIChat should not include the old purple/cyan panel loading placeholder",
);

assert(
  tripoPanelSource.includes("lazy(() => import(\"../meshy/viewer/ThreeViewer\"))"),
  "TripoPanel should lazy-load the WebGL viewer so sidebar animation is not blocked by Three.js",
);

assert.equal(
  tripoPanelSource.includes("import ThreeViewer from \"../meshy/viewer/ThreeViewer\""),
  false,
  "TripoPanel should not statically import the WebGL viewer into the panel shell",
);

assert.equal(
  /from\s+["']\.\.\/meshy\/viewer\/threeHelpers["']/.test(tripoPanelSource),
  false,
  "TripoPanel should not statically import Three.js helpers into the panel shell",
);

assert(
  tripoPanelSource.includes('import("../meshy/viewer/threeHelpers")'),
  "TripoPanel should defer Three.js helper code until viewer controls are used",
);

assert.equal(
  /from\s+["']\.\.\/trellis\/Glbthumbnail["']/.test(tripoPanelSource),
  false,
  "TripoPanel should not statically import GLB thumbnail rendering because it pulls Three.js into panel startup",
);

assert.equal(
  /from\s+["']\.\.\/trellis\/\.["']/.test(tripoPanelSource),
  false,
  "TripoPanel should not import the Trellis barrel because it can pull thumbnail/viewer code into panel startup",
);

assert.equal(
  /from\s+["']\.\/tripoImageHistoryUtils["']/.test(tripoPanelSource),
  false,
  "TripoPanel should not statically import image thumbnail/zip helpers into the panel shell",
);

assert(
  tripoPanelSource.includes('import("../trellis/Glbthumbnail")'),
  "TripoPanel should defer GLB thumbnail rendering until a thumbnail is actually needed",
);

assert(
  tripoPanelSource.includes('import("./tripoImageHistoryUtils")'),
  "TripoPanel should defer image thumbnail/zip helpers until a thumbnail or download is actually needed",
);

assert.equal(
  /from\s+["']\.\.\/trellis\/Glbthumbnail["']/.test(tripoRigSource),
  false,
  "useTripoRig should not statically import GLB thumbnail rendering into Tripo startup",
);

assert.equal(
  tripoPanelSource.includes('style={mode !== "generate" ? { display: "none" } : undefined}'),
  false,
  "TripoPanel should not mount hidden Generate workflow content with display:none",
);

assert.equal(
  tripoPanelSource.includes('style={mode !== "views" ? { display: "none" } : undefined}'),
  false,
  "TripoPanel should not mount hidden Images workflow content with display:none",
);

assert.equal(
  tripoPanelSource.includes('style={mode !== "texture" ? { display: "none" } : undefined}'),
  false,
  "TripoPanel should not mount hidden Texture workflow content with display:none",
);

[
  'mode === "generate" &&',
  'mode === "views" &&',
  'mode === "segment" &&',
  'mode === "retopo" &&',
  'mode === "texture" &&',
  'mode === "animate" &&',
].forEach((conditionalRender) => {
  assert(
    tripoPanelSource.includes(conditionalRender),
    `TripoPanel should conditionally render ${conditionalRender} workflow content`,
  );
});

console.log("tripoPanelLoadPerformance assertions passed");
