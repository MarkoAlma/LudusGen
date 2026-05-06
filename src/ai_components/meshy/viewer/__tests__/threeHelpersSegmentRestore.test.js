import assert from "node:assert/strict";
import * as THREE from "three";
import { applySegmentHighlight, applyViewMode } from "../threeHelpers.js";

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
  const scene = new THREE.Scene();
  const placeholderMaterial = new THREE.MeshStandardMaterial({
    color: 0x7c3aed,
    transparent: false,
    opacity: 1,
  });
  const placeholder = new THREE.Mesh(new THREE.TorusKnotGeometry(0.7, 0.26, 24, 8), placeholderMaterial);
  scene.add(placeholder);

  const state = {
    THREE,
    scene,
    model: null,
    placeholder,
    origMaterials: new Map(),
    _segEdgeCache: new Map(),
    dirtyCount: 0,
    markDirty() {
      this.dirtyCount += 1;
    },
  };

  applyViewMode(state, "segment");
  applySegmentHighlight(state, true, 0x2f8cff);
  assert.equal(firstMaterial(placeholder.material).transparent, true, "Segment highlight should make placeholder translucent");

  applySegmentHighlight(state, false, 0x2f8cff);
  assert.equal(
    placeholder.material,
    placeholderMaterial,
    "Placeholder should restore its original material after leaving segment view",
  );
  assert.equal(firstMaterial(placeholder.material).transparent, false, "Restored placeholder should not remain transparent");
  assert.equal(firstMaterial(placeholder.material).opacity, 1, "Restored placeholder should recover full opacity");
}

console.log("threeHelpers segment restore assertions passed");
