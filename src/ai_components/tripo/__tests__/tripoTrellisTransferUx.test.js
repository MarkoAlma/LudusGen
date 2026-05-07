import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const tripoPanelSource = readFileSync(resolve(__dirname, "../TripoPanel.jsx"), "utf8").replace(/\r\n/g, "\n");
const apiClientSource = readFileSync(resolve(__dirname, "../../../api/client.js"), "utf8").replace(/\r\n/g, "\n");
const assetControllerSource = readFileSync(
  resolve(__dirname, "../../../../../LudusGen_backend/src/controllers/assetController.js"),
  "utf8",
).replace(/\r\n/g, "\n");

assert(
  tripoPanelSource.includes("const [trellisTransferActive, setTrellisTransferActive] = useState(false);"),
  "TripoPanel should track the silent Trellis-to-Tripo transfer as visible UI state",
);

const wrapperCallStart = tripoPanelSource.indexOf("<TripoWorkspaceWrapper");
assert.notEqual(wrapperCallStart, -1, "TripoPanel should render TripoWorkspaceWrapper");
const wrapperCallEnd = tripoPanelSource.indexOf("/>", wrapperCallStart);
const wrapperCall = tripoPanelSource.slice(wrapperCallStart, wrapperCallEnd);
const wrapperDefStart = tripoPanelSource.indexOf("function TripoWorkspaceWrapper({");
assert.notEqual(wrapperDefStart, -1, "TripoWorkspaceWrapper should be defined with destructured props");
const wrapperDefEnd = tripoPanelSource.indexOf("}) {", wrapperDefStart);
const wrapperProps = tripoPanelSource.slice(wrapperDefStart, wrapperDefEnd);

assert(
  wrapperCall.includes("trellisTransferActive={trellisTransferActive}") &&
    wrapperCall.includes("statusMsg={statusMsg}") &&
    wrapperCall.includes("progress={progress}") &&
    wrapperProps.includes("trellisTransferActive") &&
    wrapperProps.includes("statusMsg") &&
    wrapperProps.includes("progress"),
  "The Trellis transfer overlay state should be passed into TripoWorkspaceWrapper instead of reading out-of-scope variables",
);

assert(
  tripoPanelSource.includes("setTrellisTransferActive(true);") &&
    tripoPanelSource.includes("setTrellisTransferActive(false);"),
  "The Trellis import bridge should enable and clear transfer UI state",
);

assert(
  tripoPanelSource.includes("isRunning || trellisTransferActive"),
  "The action dock should show the running/progress UI while a Trellis model is being transferred",
);

assert(
  tripoPanelSource.includes('statusMsg || "Transferring model to Tripo..."'),
  "The transfer UI should render the live status message instead of looking idle",
);

assert(
  tripoPanelSource.includes("trellisTransferActive &&") &&
    tripoPanelSource.includes("Model Transfer"),
  "The viewport should display a visible overlay while a stored model is being transferred to Tripo",
);

assert(
  tripoPanelSource.includes("let handedToViewer = false;") &&
    tripoPanelSource.includes("setViewerLoading(true);") &&
    tripoPanelSource.includes("if (!handedToViewer) setViewerLoading(false);"),
  "Model switching should mark the viewer as loading while the new model blob is fetched",
);

assert(
  tripoPanelSource.includes("await uploadTripoAsset(file, getIdToken, {") &&
    tripoPanelSource.includes("const sourceDisplayName = String(") &&
    tripoPanelSource.includes("displayName: sourceDisplayName,") &&
    !tripoPanelSource.includes("Trellis Import / ${") &&
    tripoPanelSource.includes("sourceKind: bridgeSourceKind"),
  "Auto-imported Trellis/stored assets should send the exact source display name to the Tripo upload endpoint",
);

assert(
  apiClientSource.includes("export async function uploadAsset(file, getIdTokenOrToken, options = {})") &&
    apiClientSource.includes("form.append('displayName', options.displayName);") &&
    apiClientSource.includes("form.append('sourceKind', options.sourceKind);") &&
    apiClientSource.includes("form.append('sourceTaskId', options.sourceTaskId);"),
  "The frontend upload client should support optional display/source metadata",
);

assert(
    assetControllerSource.includes("const displayName = sanitizeUploadDisplayName(req.body?.displayName) || file.originalname;") &&
    assetControllerSource.includes("prompt: displayName,") &&
    assetControllerSource.includes("name: displayName,") &&
    assetControllerSource.includes("source_kind: sourceKind"),
  "The backend Tripo asset upload history row should use display metadata instead of exposing the GLB filename as the card title",
);

console.log("tripoTrellisTransferUx assertions passed");
