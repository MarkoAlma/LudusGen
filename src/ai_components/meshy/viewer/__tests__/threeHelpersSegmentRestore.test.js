import assert from "node:assert/strict";
import * as THREE from "three";
import { applySegmentHighlight, applyViewMode, applyWireframeOverlay } from "../threeHelpers.js";

function createSegmentState() {
  const scene = new THREE.Scene();
  const originalMaterial = new THREE.MeshStandardMaterial({
    color: 0x88aaff,
    transparent: false,
    opacity: 1,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), originalMaterial);
  scene.add(mesh);

  return {
    THREE,
    scene,
    model: mesh,
    placeholder: null,
    mesh,
    originalMaterial,
    origMaterials: new Map([[mesh.uuid, originalMaterial]]),
    _segEdgeCache: new Map(),
    dirtyCount: 0,
    markDirty() {
      this.dirtyCount += 1;
    },
  };
}

function firstMaterial(material) {
  return Array.isArray(material) ? material[0] : material;
}

{
  const state = createSegmentState();

  applyViewMode(state, "normal");
  applyViewMode(state, "segment");
  applySegmentHighlight(state, true, 0x2f8cff);

  assert.notEqual(state.mesh.material, state.originalMaterial, "Segment view should swap in a highlight material");
  assert.equal(firstMaterial(state.mesh.material).transparent, true, "Segment highlight material should be transparent");

  applySegmentHighlight(state, false, 0x2f8cff);

  assert.equal(
    state.mesh.material,
    state.originalMaterial,
    "Leaving segment view should restore the last non-segment material mode even if current mode is still segment",
  );
  assert.equal(firstMaterial(state.mesh.material).transparent, false, "Restored material should be opaque");
  assert.equal(firstMaterial(state.mesh.material).opacity, 1, "Restored material should not remain faded");
  assert.equal(state.mesh.children.some((child) => child.userData.isSegEdge), false, "Segment edge overlays should be removed");
  assert.equal(state._segmentMats?.size ?? 0, 0, "Transparent segment material cache should be cleared after restore");
}

{
  const state = {
    THREE,
    scene: new THREE.Scene(),
    model: null,
    origMaterials: new Map(),
    _segEdgeCache: new Map(),
    dirtyCount: 0,
    markDirty() {
      this.dirtyCount += 1;
    },
  };

  applyViewMode(state, "segment");
  const dirtyAfterViewMode = state.dirtyCount;
  applySegmentHighlight(state, true, 0x2f8cff);
  applySegmentHighlight(state, false, 0x2f8cff);

  assert.equal(state.dirtyCount, dirtyAfterViewMode, "Segment highlight should be a no-op when no real model is mounted");
  assert.equal(state._segmentMats?.size ?? 0, 0, "No placeholder segment material cache should be created");
}

{
  const state = createSegmentState();
  const warnings = [];
  const originalWarn = console.warn;
  console.warn = (...args) => warnings.push(args.join(" "));

  try {
    applyWireframeOverlay(state, true, 0.22, "0xbd8f8f");
  } finally {
    console.warn = originalWarn;
  }

  const overlay = state.mesh.children.find((child) => child.userData.isWireframeOverlay);
  assert.ok(overlay, "Wireframe overlay should be created");
  assert.equal(overlay.material.color.getHex(), 0xbd8f8f, "0x-prefixed color strings should be applied as hex colors");
  assert.equal(
    warnings.some((message) => message.includes("THREE.Color: Unknown color")),
    false,
    "0x-prefixed color strings should not trigger THREE.Color unknown color warnings",
  );
}
