// Static Material Mesh Batcher
// Walks a static Group (e.g. Greenhollow buildings, bridges, stalls, fences, ruins),
// groups non-animated single-material Meshes by (material, castShadow, receiveShadow),
// bakes each mesh's local-to-root matrix directly into BufferGeometry, and merges them
// into ONE draw call per material! Preserves dynamic objects tagged with userData.dynamic = true.

import * as THREE from 'three';

function normalizeAndMerge(geoms) {
  let totalVerts = 0;
  let totalIdx = 0;
  let hasUv = true;
  for (let i = 0; i < geoms.length; i++) {
    const g = geoms[i];
    if (!g.attributes.uv) hasUv = false;
    totalVerts += g.attributes.position.count;
    totalIdx += g.index ? g.index.count : g.attributes.position.count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = hasUv ? new Float32Array(totalVerts * 2) : null;
  const indices = new Uint32Array(totalIdx);

  let vOff = 0;
  let iOff = 0;
  for (let gi = 0; gi < geoms.length; gi++) {
    const g = geoms[gi];
    const pos = g.attributes.position;
    let norm = g.attributes.normal;
    if (!norm) {
      g.computeVertexNormals();
      norm = g.attributes.normal;
    }
    positions.set(pos.array, vOff * 3);
    normals.set(norm.array, vOff * 3);
    if (uvs) uvs.set(g.attributes.uv.array, vOff * 2);

    if (g.index) {
      const idx = g.index.array;
      for (let k = 0; k < idx.length; k++) {
        indices[iOff + k] = idx[k] + vOff;
      }
      iOff += idx.length;
    } else {
      for (let k = 0; k < pos.count; k++) {
        indices[iOff + k] = vOff + k;
      }
      iOff += pos.count;
    }
    vOff += pos.count;
    g.dispose();
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  if (uvs) out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  out.setIndex(new THREE.BufferAttribute(indices, 1));
  out.computeBoundingSphere();
  return out;
}

/**
 * Merges static Meshes inside `root` into one mesh per (material, castShadow, receiveShadow).
 * Any Object3D with `userData.dynamic = true` (plus its subtree) is left untouched!
 * NOTE: Do NOT run on Groups containing child sub-LOD Groups unless you pass those sub-Groups directly.
 */
export function batchStaticMeshes(root, skipSet = null) {
  root.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map();
  const toRemove = [];
  const matCache = new Map();
  let matSeq = 1;

  const getMatId = (m) => {
    let id = matCache.get(m);
    if (!id) {
      id = matSeq++;
      matCache.set(m, id);
    }
    return id;
  };

  const walk = (node) => {
    if (node.userData?.dynamic) return;
    if (skipSet && skipSet.has(node)) return;

    if (node.isMesh && !node.isInstancedMesh && !Array.isArray(node.material) && node.geometry?.attributes?.position) {
      const mat = node.material;
      const key = `${getMatId(mat)}_${node.castShadow ? 1 : 0}_${node.receiveShadow ? 1 : 0}`;
      let list = buckets.get(key);
      if (!list) {
        list = { mat, castShadow: node.castShadow, receiveShadow: node.receiveShadow, geoms: [] };
        buckets.set(key, list);
      }
      const g = node.geometry.clone();
      const rel = new THREE.Matrix4().multiplyMatrices(rootInv, node.matrixWorld);
      g.applyMatrix4(rel);
      if (!g.attributes.normal) g.computeVertexNormals();
      // Remove unused attributes so layout stays clean & uniform
      for (const attr of Object.keys(g.attributes)) {
        if (attr !== 'position' && attr !== 'normal' && attr !== 'uv') {
          g.deleteAttribute(attr);
        }
      }
      list.geoms.push(g);
      toRemove.push(node);
      return;
    }

    const children = node.children.slice();
    for (let i = 0; i < children.length; i++) {
      walk(children[i]);
    }
  };

  walk(root);

  if (toRemove.length < 4) return 0; // Nothing meaningful to merge

  for (let i = 0; i < toRemove.length; i++) {
    const m = toRemove[i];
    if (m.parent) m.parent.remove(m);
  }

  let mergedCount = 0;
  for (const b of buckets.values()) {
    if (b.geoms.length === 0) continue;
    const mergedGeo = normalizeAndMerge(b.geoms);
    const mesh = new THREE.Mesh(mergedGeo, b.mat);
    mesh.castShadow = b.castShadow;
    mesh.receiveShadow = b.receiveShadow;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    root.add(mesh);
    mergedCount++;
  }

  return toRemove.length - mergedCount;
}
