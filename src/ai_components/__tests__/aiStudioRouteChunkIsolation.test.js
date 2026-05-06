import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const appSource = readFileSync(resolve(__dirname, "../../App.jsx"), "utf8");

assert(
  appSource.includes("const Marketplace = lazy(() => import('./pages/Marketplace'))"),
  "Marketplace should be route-lazy so its 3D viewer imports do not block AI Studio startup",
);

assert.equal(
  appSource.includes("import Marketplace from './pages/Marketplace'"),
  false,
  "App should not statically import Marketplace into the main bundle",
);

console.log("aiStudio route chunk isolation assertions passed");
