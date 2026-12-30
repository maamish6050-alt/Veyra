// Procedural PBR Texture Suite for VEYRA
// Synthesizes crisp tileable albedo, Sobel normal, roughness, and alpha-cutout textures
// so every surface (stone, plaster, wood, mossy slate, thatch, cliff rock, grass, snow,
// foliage boughs, carved ruins, runes, water ripples) looks grounded and photorealistic.

import * as THREE from 'three';
import { tileableFbm2D, tileableNoise2D, createSeededRandom } from '../utils/noise.js';
import { buildNormalCanvas, clamp, lerp } from '../utils/helpers.js';

function makeCanvas(size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return c;
}

function configureTex(canvas, repeatX = 1, repeatY = 1, isColor = true, anisotropy = 8) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.generateMipmaps = true;
  // Explicit Three.js r172 color-space management: sRGB ONLY for albedo/emissive, NoColorSpace for data maps!
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.channel = 0; // Share UV0 cleanly across all procedural geometries for aoMap / roughnessMap / metalnessMap!
  tex.needsUpdate = true;
  return tex;
}

// Computes genuine local crevice Ambient Occlusion directly from the physical height field!
// Concave seams, mortar joints, bark cracks, wood plank gaps & tile edges darken naturally.
function buildCreviceAOCanvas(height, size, strength = 1.6) {
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const mask = size - 1;
  const isPow2 = (size & mask) === 0;
  const idx = (x, y) => {
    const xx = isPow2 ? (x & mask) : ((x % size + size) % size);
    const yy = isPow2 ? (y & mask) : ((y % size + size) % size);
    return yy * size + xx;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const hc = height[y * size + x];
      // Multi-radius cavity horizon approximation (tileable!)
      const avg1 = (
        height[idx(x - 1, y)] + height[idx(x + 1, y)] +
        height[idx(x, y - 1)] + height[idx(x, y + 1)]
      ) * 0.25;
      const avg2 = (
        height[idx(x - 3, y - 3)] + height[idx(x + 3, y - 3)] +
        height[idx(x - 3, y + 3)] + height[idx(x + 3, y + 3)]
      ) * 0.25;
      const cavity = Math.max(0, (avg1 - hc) * 0.6 + (avg2 - hc) * 0.4);
      const ao = clamp(1.0 - cavity * strength - (1.0 - hc) * 0.16, 0.28, 1.0);
      const v = Math.round(ao * 255);
      const o = (y * size + x) * 4;
      d[o] = v; d[o + 1] = v; d[o + 2] = v; d[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

// Generates a COMPLETE physically accurate PBR map set:
// Albedo (sRGB), Normal (linear), Roughness (linear), real crevice AO (linear), and optional Metalness (linear)!
function buildPBRSet(size, pixelFn, normalStrength = 2.6, repeat = 1, hasMetal = false, aoStrength = 1.65) {
  const colCanvas = makeCanvas(size);
  const colCtx = colCanvas.getContext('2d');
  const colImg = colCtx.createImageData(size, size);
  const roughCanvas = makeCanvas(size);
  const roughCtx = roughCanvas.getContext('2d');
  const roughImg = roughCtx.createImageData(size, size);
  const metalCanvas = hasMetal ? makeCanvas(size) : null;
  const metalCtx = metalCanvas ? metalCanvas.getContext('2d') : null;
  const metalImg = metalCtx ? metalCtx.createImageData(size, size) : null;
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const [r, g, b, h, rough, metal] = pixelFn(u, v, x, y, size);
      const i = y * size + x;
      const o = i * 4;
      colImg.data[o] = clamp(Math.round(r), 0, 255);
      colImg.data[o + 1] = clamp(Math.round(g), 0, 255);
      colImg.data[o + 2] = clamp(Math.round(b), 0, 255);
      colImg.data[o + 3] = 255;

      const rv = clamp(Math.round((rough ?? 0.85) * 255), 0, 255);
      roughImg.data[o] = rv;
      roughImg.data[o + 1] = rv;
      roughImg.data[o + 2] = rv;
      roughImg.data[o + 3] = 255;

      if (metalImg) {
        const mv = clamp(Math.round((metal ?? 0.0) * 255), 0, 255);
        metalImg.data[o] = mv;
        metalImg.data[o + 1] = mv;
        metalImg.data[o + 2] = mv;
        metalImg.data[o + 3] = 255;
      }
      height[i] = h;
    }
  }
  colCtx.putImageData(colImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);
  if (metalCtx && metalImg) metalCtx.putImageData(metalImg, 0, 0);
  const normCanvas = buildNormalCanvas(height, size, normalStrength);
  const aoCanvas = buildCreviceAOCanvas(height, size, aoStrength);

  return {
    map: configureTex(colCanvas, repeat, repeat, true),
    normalMap: configureTex(normCanvas, repeat, repeat, false),
    roughnessMap: configureTex(roughCanvas, repeat, repeat, false),
    aoMap: configureTex(aoCanvas, repeat, repeat, false),
    metalnessMap: metalCanvas ? configureTex(metalCanvas, repeat, repeat, false) : null,
    colorCanvas: colCanvas
  };
}

// Call once after WebGLRenderer creation so every texture uses optimal hardware anisotropic filtering!
export function applyMaxAnisotropy(lib, renderer) {
  if (!lib || !renderer?.capabilities?.getMaxAnisotropy) return;
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const applyTex = (t) => {
    if (t && t.isTexture) {
      t.anisotropy = maxAniso;
      t.needsUpdate = true;
    }
  };
  for (const val of Object.values(lib)) {
    if (!val) continue;
    if (val.isTexture) applyTex(val);
    else if (typeof val === 'object') {
      applyTex(val.map);
      applyTex(val.normalMap);
      applyTex(val.roughnessMap);
      applyTex(val.aoMap);
      applyTex(val.metalnessMap);
    }
  }
}

function makeSoftParticleTex(size = 128) {
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.32, 'rgba(255,255,255,0.68)');
  g.addColorStop(0.7, 'rgba(255,255,255,0.18)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// High-detail alpha-cutout conifer/pine bough frond texture
function makePineBoughTex(size = 256) {
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  const rng = createSeededRandom(551);
  ctx.clearRect(0, 0, size, size);

  // Dark woody central twig
  ctx.strokeStyle = '#3f2f21';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(size * 0.5, size * 0.98);
  ctx.quadraticCurveTo(size * 0.49, size * 0.5, size * 0.5, size * 0.06);
  ctx.stroke();

  // Layered branching side twigs + dense pine needles
  for (let i = 0; i < 16; i++) {
    const t = i / 15;
    const baseY = lerp(size * 0.92, size * 0.12, t);
    const spread = lerp(size * 0.44, size * 0.08, Math.pow(t, 0.85));
    for (const side of [-1, 1]) {
      const tipX = size * 0.5 + side * spread * (0.85 + rng() * 0.25);
      const tipY = baseY - size * (0.06 + rng() * 0.05);
      ctx.strokeStyle = '#392e20';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(size * 0.5, baseY);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      // Clusters of needles along each sub-twig
      for (let n = 0; n < 38; n++) {
        const s = rng();
        const nx = lerp(size * 0.5, tipX, s);
        const ny = lerp(baseY, tipY, s);
        const ang = (side > 0 ? -0.4 : Math.PI + 0.4) + (rng() - 0.5) * 1.45;
        const len = 8 + rng() * 14 * (1 - t * 0.35);
        const green = Math.floor(62 + rng() * 44 + (1 - s) * -10 + s * 14);
        const red = Math.floor(green * 0.62 + rng() * 10);
        const blue = Math.floor(green * 0.46 + rng() * 8);
        ctx.strokeStyle = `rgb(${red},${green},${blue})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(nx, ny);
        ctx.lineTo(nx + Math.cos(ang) * len, ny + Math.sin(ang) * len);
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// High-detail alpha-cutout broadleaf oak/birch leaf cluster
function makeLeafClusterTex(size = 256) {
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  const rng = createSeededRandom(887);
  ctx.clearRect(0, 0, size, size);

  // Subtle dark center twigs
  ctx.strokeStyle = '#3f3020';
  ctx.lineWidth = 3.5;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size * 0.55);
    const a = (i / 6) * Math.PI * 2 + rng() * 0.4;
    ctx.lineTo(size * 0.5 + Math.cos(a) * size * 0.35, size * 0.5 + Math.sin(a) * size * 0.35);
    ctx.stroke();
  }

  // Painted organic individual leaves overlapping densely
  for (let i = 0; i < 165; i++) {
    const rad = Math.sqrt(rng()) * size * 0.41;
    const ang = rng() * Math.PI * 2;
    const lx = size * 0.5 + Math.cos(ang) * rad;
    const ly = size * 0.5 + Math.sin(ang) * rad;
    const lw = 10 + rng() * 14;
    const lh = 5 + rng() * 7;
    const rot = rng() * Math.PI * 2;
    const shade = 0.65 + (1 - rad / (size * 0.45)) * -0.15 + rng() * 0.42;
    const r = clamp(Math.floor(82 * shade + rng() * 18), 32, 165);
    const g = clamp(Math.floor(118 * shade + rng() * 24), 48, 195);
    const b = clamp(Math.floor(54 * shade + rng() * 12), 20, 100);
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, lw, lh, 0, 0, Math.PI * 2);
    ctx.fill();
    // Slight sunlit rim highlight
    ctx.fillStyle = `rgba(210,235,140,0.16)`;
    ctx.beginPath();
    ctx.ellipse(lw * 0.15, -lh * 0.2, lw * 0.55, lh * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Seamless water ripple normal map
function makeWaterNormalTex(size = 256) {
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const n1 = tileableFbm2D(u, v, 4, 4, 17);
      const wave =
        Math.sin((u * 3 + v * 2) * Math.PI * 2 + n1 * 4.2) * 0.25 +
        Math.cos((u * 5 - v * 4) * Math.PI * 2 + n1 * 3.0) * 0.18;
      height[y * size + x] = n1 * 0.65 + wave * 0.35;
    }
  }
  const canvas = buildNormalCanvas(height, size, 3.8);
  return configureTex(canvas, 1, 1, false);
}

// Glowing carved rune strip for Ancient Monoliths (ref 13!)
function makeRuneTex(width = 128, height = 512) {
  const c = makeCanvas(height);
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = '#6cf6ff';
  ctx.shadowColor = '#28d8ff';
  ctx.shadowBlur = 12;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const rng = createSeededRandom(1309);
  for (let row = 0; row < 9; row++) {
    const cx = width * 0.5;
    const cy = 40 + row * 50;
    const r = 16;
    ctx.beginPath();
    // Stylized original ancient geometric glyph
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + (rng() > 0.3 ? r * 0.8 : 0), cy - r * 0.1);
    ctx.lineTo(cx, cy + r);
    if (rng() > 0.35) {
      ctx.moveTo(cx - r * 0.85, cy - r * 0.25);
      ctx.lineTo(cx + r * 0.85, cy + r * 0.25);
    }
    if (rng() > 0.45) {
      ctx.moveTo(cx - r * 0.6, cy + r * 0.55);
      ctx.lineTo(cx - r * 0.6, cy - r * 0.65);
    }
    if (rng() > 0.5) {
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Tavern / Apothecary / Blacksmith painted medieval sign texture
function makeSignTex(title, subtitle, bg = '#3a2b1e', fg = '#f4deb1') {
  const c = makeCanvas(256);
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#9c7d48';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 240, 112);
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillText(title, 128, 56);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#d5c095';
  ctx.fillText(subtitle, 128, 90);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Clock face texture for Greenhollow bell tower (dial ONLY — real 3D hands animate live!)
function makeClockFaceTex() {
  const c = makeCanvas(256);
  const ctx = c.getContext('2d');
  // Subtle aged parchment radial dial gradient
  const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 124);
  grad.addColorStop(0.0, '#f4ebd6');
  grad.addColorStop(0.75, '#e7d9bc');
  grad.addColorStop(1.0, '#cfc09c');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(128, 128, 124, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3f3428';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.strokeStyle = '#9e7d3b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(128, 128, 113, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(128, 128, 86, 0, Math.PI * 2);
  ctx.stroke();
  // 60 fine minute ticks
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isHour = i % 5 === 0;
    ctx.strokeStyle = isHour ? '#241e18' : '#6c5d49';
    ctx.lineWidth = i % 15 === 0 ? 7 : isHour ? 4.5 : 1.5;
    const rIn = isHour ? 90 : 103;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * rIn, 128 + Math.sin(a) * rIn);
    ctx.lineTo(128 + Math.cos(a) * 110, 128 + Math.sin(a) * 110);
    ctx.stroke();
  }
  const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  ctx.fillStyle = '#241d15';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.fillText(numerals[i], 128 + Math.cos(a) * 70, 128 + Math.sin(a) * 70);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTextureLibrary() {
  const lib = {};

  // Builds a rich multi-layer 512×512 seamlessly tileable PBR texture via Canvas2D + real heightfield Sobel normal & crevice AO!
  const buildLayeredPBRSet = (size, basePixelFn, paintFn, normalStrength = 3.8, aoStrength = 1.85, repeat = 1) => {
    const colCanvas = makeCanvas(size);
    const colCtx = colCanvas.getContext('2d');
    const colImg = colCtx.createImageData(size, size);
    const hCanvas = makeCanvas(size);
    const hCtx = hCanvas.getContext('2d');
    const hImg = hCtx.createImageData(size, size);
    const rCanvas = makeCanvas(size);
    const rCtx = rCanvas.getContext('2d');
    const rImg = rCtx.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const [r, g, b, h, rough] = basePixelFn(u, v);
        const o = (y * size + x) * 4;
        colImg.data[o] = clamp(Math.round(r), 0, 255);
        colImg.data[o + 1] = clamp(Math.round(g), 0, 255);
        colImg.data[o + 2] = clamp(Math.round(b), 0, 255);
        colImg.data[o + 3] = 255;

        const hv = clamp(Math.round(h * 255), 0, 255);
        hImg.data[o] = hv; hImg.data[o + 1] = hv; hImg.data[o + 2] = hv; hImg.data[o + 3] = 255;

        const rv = clamp(Math.round((rough ?? 0.88) * 255), 0, 255);
        rImg.data[o] = rv; rImg.data[o + 1] = rv; rImg.data[o + 2] = rv; rImg.data[o + 3] = 255;
      }
    }
    colCtx.putImageData(colImg, 0, 0);
    hCtx.putImageData(hImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);

    paintFn(colCtx, hCtx, rCtx, size);

    const hFinal = hCtx.getImageData(0, 0, size, size).data;
    const height = new Float32Array(size * size);
    for (let i = 0; i < size * size; i++) {
      height[i] = hFinal[i * 4] / 255;
    }
    const normCanvas = buildNormalCanvas(height, size, normalStrength);
    const aoCanvas = buildCreviceAOCanvas(height, size, aoStrength);

    return {
      map: configureTex(colCanvas, repeat, repeat, true),
      normalMap: configureTex(normCanvas, repeat, repeat, false),
      roughnessMap: configureTex(rCanvas, repeat, repeat, false),
      aoMap: configureTex(aoCanvas, repeat, repeat, false),
      metalnessMap: null,
      colorCanvas: colCanvas
    };
  };

  // 1. Photorealistic Layered Living Meadow Turf (512×512: humus soil, dry straw, ~2,800 curved blades, clover & tiny grit!)
  lib.grass = buildLayeredPBRSet(
    512,
    (u, v) => {
      const n = tileableFbm2D(u, v, 5, 4, 13);
      const damp = tileableFbm2D(u, v, 4, 3, 19);
      const grit = tileableNoise2D(u, v, 64, 64, 29);
      // Rich dark mossy humus base underneath blades (peeks cleanly through crevices!)
      const soilMix = clamp((0.52 - n) * 2.1, 0, 1) * 0.62;
      const mossR = lerp(42, 74, n) + (grit - 0.5) * 18;
      const mossG = lerp(68, 108, n) + (grit - 0.5) * 20;
      const mossB = lerp(24, 42, n) + (grit - 0.5) * 10;
      const r = lerp(mossR, 56 + grit * 22, soilMix);
      const g = lerp(mossG, 48 + grit * 18, soilMix);
      const b = lerp(mossB, 30 + grit * 12, soilMix);
      const h = lerp(0.18, 0.42, n) - soilMix * 0.1 + (grit - 0.5) * 0.1;
      const rough = lerp(0.96, 0.86, damp * 0.6 + n * 0.4);
      return [r, g, b, h, rough];
    },
    (cCtx, hCtx, rCtx, size) => {
      const rng = createSeededRandom(4109);
      const drawAt = (x, y, margin, fn) => {
        for (let oy = -1; oy <= 1; oy++) {
          const py = y + oy * size;
          if (py < -margin || py > size + margin) continue;
          for (let ox = -1; ox <= 1; ox++) {
            const px = x + ox * size;
            if (px < -margin || px > size + margin) continue;
            fn(px, py);
          }
        }
      };

      // Subtle dark root-bed patches & soil crumbs
      for (let i = 0; i < 360; i++) {
        const x = rng() * size, y = rng() * size;
        const rad = 5 + rng() * 14;
        const isDark = rng() < 0.65;
        drawAt(x, y, rad + 2, (px, py) => {
          cCtx.fillStyle = isDark
            ? `rgba(38,44,20,${0.18 + rng() * 0.18})`
            : `rgba(88,108,42,${0.14 + rng() * 0.14})`;
          cCtx.beginPath();
          cCtx.ellipse(px, py, rad, rad * (0.65 + rng() * 0.45), rng() * Math.PI, 0, Math.PI * 2);
          cCtx.fill();

          hCtx.fillStyle = isDark ? 'rgba(42,42,42,0.22)' : 'rgba(115,115,115,0.20)';
          hCtx.beginPath();
          hCtx.arc(px, py, rad * 0.8, 0, Math.PI * 2);
          hCtx.fill();
        });
      }

      // Tiny embedded limestone/quartz grit pebbles peeking through the turf base
      for (let i = 0; i < 110; i++) {
        const x = rng() * size, y = rng() * size;
        const rx = 1.6 + rng() * 3.0, ry = rx * (0.65 + rng() * 0.4);
        const rot = rng() * Math.PI;
        const tone = 108 + Math.floor(rng() * 58);
        drawAt(x, y, 8, (px, py) => {
          cCtx.save(); cCtx.translate(px, py); cCtx.rotate(rot);
          cCtx.fillStyle = `rgb(${tone},${tone - 6},${tone - 16})`;
          cCtx.beginPath(); cCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); cCtx.fill();
          cCtx.restore();

          hCtx.save(); hCtx.translate(px, py); hCtx.rotate(rot);
          hCtx.fillStyle = 'rgb(168,168,168)';
          hCtx.beginPath(); hCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); hCtx.fill();
          hCtx.restore();

          rCtx.save(); rCtx.translate(px, py); rCtx.rotate(rot);
          rCtx.fillStyle = 'rgb(185,185,185)';
          rCtx.beginPath(); rCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); rCtx.fill();
          rCtx.restore();
        });
      }

      // Fallen dry golden straw / dead grass litter tucked under green turf
      cCtx.lineCap = 'round'; hCtx.lineCap = 'round'; rCtx.lineCap = 'round';
      for (let i = 0; i < 420; i++) {
        const x = rng() * size, y = rng() * size;
        const ang = rng() * Math.PI * 2;
        const len = 8 + rng() * 14;
        const bend = (rng() - 0.5) * 6;
        const sr = 122 + Math.floor(rng() * 44);
        const sg = 108 + Math.floor(rng() * 34);
        const sb = 52 + Math.floor(rng() * 20);
        const w = 1.0 + rng() * 1.1;
        drawAt(x, y, len + 8, (px, py) => {
          const ex = px + Math.cos(ang) * len;
          const ey = py + Math.sin(ang) * len;
          const cx = (px + ex) * 0.5 - Math.sin(ang) * bend;
          const cy = (py + ey) * 0.5 + Math.cos(ang) * bend;
          cCtx.strokeStyle = `rgba(${sr},${sg},${sb},0.72)`;
          cCtx.lineWidth = w;
          cCtx.beginPath(); cCtx.moveTo(px, py); cCtx.quadraticCurveTo(cx, cy, ex, ey); cCtx.stroke();

          hCtx.strokeStyle = 'rgba(138,138,138,0.55)';
          hCtx.lineWidth = w + 0.4;
          hCtx.beginPath(); hCtx.moveTo(px, py); hCtx.quadraticCurveTo(cx, cy, ex, ey); hCtx.stroke();
        });
      }

      // 2,800 crisp overlapping curved living grass blades (root AO -> rich olive/emerald -> sunlit warm tip!)
      for (let i = 0; i < 2800; i++) {
        const x = rng() * size, y = rng() * size;
        const ang = rng() * Math.PI * 2;
        const len = 7 + rng() * 15;
        const bend = (rng() - 0.5) * 8;
        const w = 1.15 + rng() * 1.65;
        const layerT = i / 2800;
        const warmTip = rng() < 0.24;
        const baseR = Math.floor(32 + layerT * 22 + rng() * 18);
        const baseG = Math.floor(54 + layerT * 28 + rng() * 22);
        const baseB = Math.floor(18 + layerT * 10 + rng() * 10);
        const tipR = warmTip ? Math.floor(124 + rng() * 38) : Math.floor(78 + layerT * 36 + rng() * 24);
        const tipG = warmTip ? Math.floor(144 + rng() * 34) : Math.floor(116 + layerT * 42 + rng() * 26);
        const tipB = warmTip ? Math.floor(46 + rng() * 18) : Math.floor(36 + layerT * 18 + rng() * 14);
        const hvTop = Math.floor(155 + layerT * 92);
        const hvBot = Math.floor(85 + layerT * 40);
        const rv = Math.floor(158 + (1 - layerT) * 50 + rng() * 22); // waxy blades catch soft sunlit grazing sheen!

        drawAt(x, y, len + 10, (px, py) => {
          const ex = px + Math.cos(ang) * len;
          const ey = py + Math.sin(ang) * len;
          const cx = (px + ex) * 0.5 - Math.sin(ang) * bend;
          const cy = (py + ey) * 0.5 + Math.cos(ang) * bend;

          const grd = cCtx.createLinearGradient(px, py, ex, ey);
          grd.addColorStop(0.0, `rgb(${baseR},${baseG},${baseB})`);
          grd.addColorStop(1.0, `rgb(${tipR},${tipG},${tipB})`);
          cCtx.strokeStyle = grd;
          cCtx.lineWidth = w;
          cCtx.beginPath(); cCtx.moveTo(px, py); cCtx.quadraticCurveTo(cx, cy, ex, ey); cCtx.stroke();

          const hgrd = hCtx.createLinearGradient(px, py, ex, ey);
          hgrd.addColorStop(0.0, `rgb(${hvBot},${hvBot},${hvBot})`);
          hgrd.addColorStop(1.0, `rgb(${hvTop},${hvTop},${hvTop})`);
          hCtx.strokeStyle = hgrd;
          hCtx.lineWidth = w + 0.5;
          hCtx.beginPath(); hCtx.moveTo(px, py); hCtx.quadraticCurveTo(cx, cy, ex, ey); hCtx.stroke();

          rCtx.strokeStyle = `rgba(${rv},${rv},${rv},0.72)`;
          rCtx.lineWidth = w + 0.4;
          rCtx.beginPath(); rCtx.moveTo(px, py); rCtx.quadraticCurveTo(cx, cy, ex, ey); rCtx.stroke();
        });
      }

      // Subtle natural clover trios for meadow richness
      for (let i = 0; i < 65; i++) {
        const x = rng() * size, y = rng() * size;
        const rot = rng() * Math.PI * 2;
        const rad = 2.6 + rng() * 2.2;
        const cr = 68 + Math.floor(rng() * 28);
        const cg = 118 + Math.floor(rng() * 34);
        const cb = 44 + Math.floor(rng() * 18);
        drawAt(x, y, 10, (px, py) => {
          for (let l = 0; l < 3; l++) {
            const a = rot + l * (Math.PI * 2 / 3);
            const lx = px + Math.cos(a) * rad * 1.15;
            const ly = py + Math.sin(a) * rad * 1.15;
            cCtx.fillStyle = `rgb(${cr},${cg},${cb})`;
            cCtx.beginPath(); cCtx.arc(lx, ly, rad, 0, Math.PI * 2); cCtx.fill();
            hCtx.fillStyle = 'rgb(225,225,225)';
            hCtx.beginPath(); hCtx.arc(lx, ly, rad, 0, Math.PI * 2); hCtx.fill();
            rCtx.fillStyle = 'rgb(162,162,162)';
            rCtx.beginPath(); rCtx.arc(lx, ly, rad, 0, Math.PI * 2); rCtx.fill();
          }
        });
      }
    },
    3.6,
    2.1,
    1
  );

  // 2. Packed Medieval Trail Earth, Gravel Chips & River Pebbles (512×512!)
  lib.dirt = buildLayeredPBRSet(
    512,
    (u, v) => {
      const n = tileableFbm2D(u, v, 5, 4, 71);
      const damp = tileableFbm2D(u, v, 4, 3, 79);
      const grit = tileableNoise2D(u, v, 56, 56, 83);
      const r = lerp(88, 146, n) * lerp(1.0, 0.84, damp * 0.45) + (grit - 0.5) * 24;
      const g = lerp(74, 122, n) * lerp(1.0, 0.82, damp * 0.45) + (grit - 0.5) * 20;
      const b = lerp(52, 88, n) * lerp(1.0, 0.8, damp * 0.45) + (grit - 0.5) * 16;
      const h = lerp(0.28, 0.62, n) + (grit - 0.5) * 0.14;
      return [r, g, b, h, lerp(0.97, 0.84, damp * 0.5)];
    },
    (cCtx, hCtx, rCtx, size) => {
      const rng = createSeededRandom(7321);
      const drawAt = (x, y, margin, fn) => {
        for (let oy = -1; oy <= 1; oy++) {
          const py = y + oy * size;
          if (py < -margin || py > size + margin) continue;
          for (let ox = -1; ox <= 1; ox++) {
            const px = x + ox * size;
            if (px < -margin || px > size + margin) continue;
            fn(px, py);
          }
        }
      };

      // Fine sunken soil cracks / weathered compaction fissures
      cCtx.lineCap = 'round'; hCtx.lineCap = 'round';
      for (let i = 0; i < 65; i++) {
        const x = rng() * size, y = rng() * size;
        const ang = rng() * Math.PI * 2;
        const len = 14 + rng() * 34;
        drawAt(x, y, len + 10, (px, py) => {
          const mx = px + Math.cos(ang + (rng() - 0.5) * 0.5) * len * 0.5;
          const my = py + Math.sin(ang + (rng() - 0.5) * 0.5) * len * 0.5;
          const ex = px + Math.cos(ang) * len;
          const ey = py + Math.sin(ang) * len;
          cCtx.strokeStyle = 'rgba(42,32,22,0.34)';
          cCtx.lineWidth = 1.4;
          cCtx.beginPath(); cCtx.moveTo(px, py); cCtx.quadraticCurveTo(mx, my, ex, ey); cCtx.stroke();
          hCtx.strokeStyle = 'rgba(28,28,28,0.68)';
          hCtx.lineWidth = 2.0;
          hCtx.beginPath(); hCtx.moveTo(px, py); hCtx.quadraticCurveTo(mx, my, ex, ey); hCtx.stroke();
        });
      }

      // 720 embedded gravel chips & rounded stones with crevice ring + smooth stone specular roughness
      for (let i = 0; i < 720; i++) {
        const x = rng() * size, y = rng() * size;
        const big = i > 620;
        const rx = big ? 4.5 + rng() * 7.5 : 1.4 + rng() * 3.4;
        const ry = rx * (0.62 + rng() * 0.45);
        const rot = rng() * Math.PI;
        const warm = rng();
        const base = big ? 116 + rng() * 54 : 100 + rng() * 68;
        const pr = Math.floor(base + (warm > 0.5 ? 10 : -4));
        const pg = Math.floor(base + (warm > 0.5 ? 4 : 0));
        const pb = Math.floor(base + (warm > 0.5 ? -8 : 4));
        const rv = Math.floor(158 + rng() * 54);
        const hv = Math.floor(172 + rng() * 76);

        drawAt(x, y, rx * 2 + 4, (px, py) => {
          cCtx.save(); cCtx.translate(px, py); cCtx.rotate(rot);
          cCtx.fillStyle = 'rgba(38,28,18,0.32)';
          cCtx.beginPath(); cCtx.ellipse(0.6, 0.8, rx * 1.18, ry * 1.18, 0, 0, Math.PI * 2); cCtx.fill();
          cCtx.fillStyle = `rgb(${pr},${pg},${pb})`;
          cCtx.beginPath(); cCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); cCtx.fill();
          cCtx.fillStyle = 'rgba(255,245,225,0.14)';
          cCtx.beginPath(); cCtx.ellipse(-rx * 0.2, -ry * 0.2, rx * 0.55, ry * 0.45, 0, 0, Math.PI * 2); cCtx.fill();
          cCtx.restore();

          hCtx.save(); hCtx.translate(px, py); hCtx.rotate(rot);
          const hg = hCtx.createRadialGradient(-rx * 0.15, -ry * 0.15, rx * 0.1, 0, 0, rx);
          hg.addColorStop(0.0, `rgb(${hv},${hv},${hv})`);
          hg.addColorStop(0.85, 'rgb(122,122,122)');
          hg.addColorStop(1.0, 'rgb(52,52,52)');
          hCtx.fillStyle = hg;
          hCtx.beginPath(); hCtx.ellipse(0, 0, rx * 1.05, ry * 1.05, 0, 0, Math.PI * 2); hCtx.fill();
          hCtx.restore();

          rCtx.save(); rCtx.translate(px, py); rCtx.rotate(rot);
          rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
          rCtx.beginPath(); rCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); rCtx.fill();
          rCtx.restore();
        });
      }

      // Scattered tiny dry grass stems & roadside moss specks
      for (let i = 0; i < 150; i++) {
        const x = rng() * size, y = rng() * size;
        const ang = rng() * Math.PI * 2;
        const len = 5 + rng() * 10;
        drawAt(x, y, len + 4, (px, py) => {
          if (i < 95) {
            cCtx.strokeStyle = 'rgba(132,116,66,0.55)';
            cCtx.lineWidth = 1.0;
            cCtx.beginPath(); cCtx.moveTo(px, py); cCtx.lineTo(px + Math.cos(ang) * len, py + Math.sin(ang) * len); cCtx.stroke();
          } else {
            cCtx.fillStyle = 'rgba(72,96,42,0.28)';
            cCtx.beginPath(); cCtx.arc(px, py, 2.2 + rng() * 3.8, 0, Math.PI * 2); cCtx.fill();
          }
        });
      }
    },
    4.2,
    2.0,
    1
  );

  // 3. Stratified Granite Cliff Rock with sharp fractures, lichen & moss (512×512!)
  lib.cliffRock = buildPBRSet(
    512,
    (u, v) => {
      const n = tileableFbm2D(u, v, 5, 4, 101);
      const fine = tileableNoise2D(u, v, 48, 48, 107);
      const strata = Math.sin((v * 14 + n * 2.4) * Math.PI) * 0.5 + 0.5;
      const bed = Math.sin((v * 34 + n * 1.6) * Math.PI) * 0.5 + 0.5;
      const crack = tileableNoise2D(u, v, 22, 12, 113);
      const vCrack = tileableNoise2D(u + n * 0.08, v, 10, 26, 127);
      const seam = (crack < 0.14 || vCrack < 0.09) ? -38 : 0;
      const warmTint = tileableFbm2D(u, v, 3, 3, 131);
      const base = lerp(78, 152, n * 0.52 + strata * 0.34 + bed * 0.14) + seam + (fine - 0.5) * 20;
      const moss = n > 0.66 && strata > 0.48 ? clamp((n - 0.66) * 2.1, 0, 1) : 0;
      const r = (base + warmTint * 10 - 3) * (1 - moss * 0.28) + moss * 48;
      const g = (base + warmTint * 6) * (1 - moss * 0.16) + moss * 76;
      const b = (base - 4 - warmTint * 4) * (1 - moss * 0.38) + moss * 34;
      const h = strata * 0.42 + bed * 0.16 + n * 0.3 + (seam < 0 ? -0.42 : 0.12) + (fine - 0.5) * 0.12;
      const rough = seam < 0 ? 0.97 : lerp(0.76, 0.92, moss * 0.6 + (1 - fine) * 0.4);
      return [r, g, b, h, rough];
    },
    4.8,
    1,
    false,
    1.95
  );

  // 4. Rough Medieval Fieldstone Masonry (512×512 hero masonry!)
  lib.stoneWall = buildPBRSet(
    512,
    (u, v) => {
      const rows = 8;
      const ry = v * rows;
      const rowIdx = Math.floor(ry);
      const fy = ry - rowIdx;
      const cols = 4 + (rowIdx % 2);
      const rx = u * cols + (rowIdx % 2) * 0.5;
      const colIdx = Math.floor(rx);
      const fx = rx - colIdx;

      const jitter = tileableNoise2D(colIdx / cols, rowIdx / rows, 8, 8, 211);
      const mortar = fy < 0.09 || fy > 0.92 || fx < 0.055 || fx > 0.945;
      const n = tileableFbm2D(u, v, 6, 3, 223);
      if (mortar) {
        return [122 + n * 22, 118 + n * 20, 108 + n * 16, 0.22, 0.95];
      }
      const bevel = Math.min(fy, 1 - fy, fx, 1 - fx);
      const dome = clamp(bevel * 6, 0.45, 1);
      const warm = jitter * 18 - 9;
      const base = lerp(136, 178, n) + warm;
      return [base + 4, base + 1, base - 7, dome * 0.78 + n * 0.22, 0.86];
    },
    4.6,
    2
  );

  // 5. Cobblestone Plaza & Roads (512×512!)
  lib.cobble = buildPBRSet(
    512,
    (u, v) => {
      const rows = 10;
      const ry = v * rows;
      const rowIdx = Math.floor(ry);
      const fy = ry - rowIdx;
      const cols = 10;
      const rx = u * cols + (rowIdx % 2) * 0.5;
      const colIdx = Math.floor(rx);
      const fx = rx - colIdx;
      const d = Math.hypot((fx - 0.5) * 1.05, (fy - 0.5) * 1.12);
      const n = tileableFbm2D(u, v, 6, 3, 307);
      const tint = tileableNoise2D((colIdx % cols) / cols, (rowIdx % rows) / rows, 10, 10, 311);
      if (d > 0.44) {
        // Mossy mortar
        const moss = n > 0.58 ? 22 : 0;
        return [78, 82 + moss, 68, 0.05, 0.96];
      }
      const base = lerp(124, 174, tint * 0.55 + n * 0.45);
      const dome = clamp((0.44 - d) * 3.5, 0.45, 1.0);
      return [base + 4, base + 2, base - 6, dome, 0.78];
    },
    4.2,
    4
  );

  // 6. Weathered Wattle & Daub Plaster (half-timber cottages)
  lib.plaster = buildPBRSet(
    256,
    (u, v) => {
      const n = tileableFbm2D(u, v, 4, 4, 401);
      const fine = tileableNoise2D(u, v, 32, 32, 409);
      const damp = Math.pow(clamp(1 - v, 0, 1), 3) * 0.25;
      const r = lerp(188, 224, n) - fine * 14 - damp * 52;
      const g = lerp(175, 208, n) - fine * 14 - damp * 46;
      const b = lerp(146, 176, n) - fine * 16 - damp * 40;
      return [r, g, b, n * 0.7 + fine * 0.3, 0.92];
    },
    1.9,
    1
  );

  // 7. Dark Aged Oak Wood Planks / Timber Beams (512×512!)
  lib.darkWood = buildPBRSet(
    512,
    (u, v) => {
      const grain = tileableFbm2D(u * 0.35, v * 3.2, 6, 4, 503);
      const streak = Math.sin((u * 38 + grain * 5.0) * Math.PI) * 0.5 + 0.5;
      const plankSeam = (u * 5) % 1 < 0.03 ? -26 : 0;
      const r = lerp(68, 114, grain * 0.7 + streak * 0.3) + plankSeam;
      const g = lerp(48, 84, grain * 0.7 + streak * 0.3) + plankSeam * 0.8;
      const b = lerp(32, 58, grain * 0.7 + streak * 0.3) + plankSeam * 0.6;
      return [r, g, b, grain * 0.6 + streak * 0.25 + (plankSeam < 0 ? -0.3 : 0.1), 0.82];
    },
    2.4,
    2
  );

  // 8. Warm Interior Floorboards
  lib.floorWood = buildPBRSet(
    256,
    (u, v) => {
      const grain = tileableFbm2D(u * 0.4, v * 2.6, 5, 4, 521);
      const board = Math.floor(u * 8);
      const seam = (u * 8) % 1 < 0.035;
      const hue = tileableNoise2D(board / 8, 0.2, 8, 2, 541) * 20 - 10;
      if (seam) return [42, 28, 18, 0.08, 0.92];
      return [122 + grain * 34 + hue, 88 + grain * 24 + hue * 0.8, 54 + grain * 16 + hue * 0.6, grain * 0.6 + 0.3, 0.72];
    },
    2.4,
    3
  );

  // 9. Mossy Slate Roof Shingles (512×512!)
  lib.slateRoof = buildPBRSet(
    512,
    (u, v) => {
      const rows = 12;
      const ry = v * rows;
      const ri = Math.floor(ry);
      const fy = ry - ri;
      const cols = 8;
      const rx = u * cols + (ri % 2) * 0.5;
      const ci = Math.floor(rx);
      const fx = rx - ci;
      const n = tileableFbm2D(u, v, 5, 3, 601);
      const tileTint = tileableNoise2D((ci % cols) / cols, (ri % rows) / rows, 8, 12, 607);
      const moss = n > 0.64 && tileTint > 0.45 ? (n - 0.64) * 2.4 : 0;
      const edge = fy < 0.09 || fx < 0.04;
      const base = lerp(64, 108, tileTint * 0.65 + n * 0.35) * (edge ? 0.55 : 1);
      const r = base * (1 - moss * 0.3) + moss * 68;
      const g = (base + 5) * (1 - moss * 0.1) + moss * 102;
      const b = (base + 12) * (1 - moss * 0.4) + moss * 42;
      return [r, g, b, (1 - fy * 0.65) * (edge ? 0.25 : 0.9), 0.78 + moss * 0.14];
    },
    4.0,
    3
  );

  // 10. Golden Weathered Thatch Roof (refs 5, 6, 7, 8)
  lib.thatchRoof = buildPBRSet(
    256,
    (u, v) => {
      const straw = tileableNoise2D(u, v, 48, 8, 631);
      const band = Math.sin(v * 7 * Math.PI * 2) * 0.5 + 0.5;
      const n = tileableFbm2D(u, v, 4, 3, 643);
      const r = lerp(118, 174, straw * 0.55 + n * 0.45) - (1 - band) * 18;
      const g = lerp(100, 148, straw * 0.55 + n * 0.45) - (1 - band) * 16;
      const b = lerp(62, 92, straw * 0.55 + n * 0.45) - (1 - band) * 12;
      return [r, g, b, straw * 0.55 + band * 0.45, 0.96];
    },
    3.5,
    3
  );

  // 11. Ancient Mossy Carved Ruin Stone (512×512!)
  lib.ruinStone = buildPBRSet(
    512,
    (u, v) => {
      const rows = 6;
      const ry = v * rows;
      const ri = Math.floor(ry);
      const fy = ry - ri;
      const cols = 4;
      const rx = u * cols + (ri % 2) * 0.5;
      const ci = Math.floor(rx);
      const fx = rx - ci;
      const n = tileableFbm2D(u, v, 6, 4, 701);
      const mossMask = clamp((n - 0.52) * 2.5, 0, 1);
      const seam = fy < 0.08 || fx < 0.05;
      const glyph = ri % 2 === 1 && fy > 0.35 && fy < 0.65 && (fx > 0.25 && fx < 0.75) ? (Math.sin(fx * 35) > 0.35 ? -18 : 0) : 0;
      const base = lerp(92, 144, n) + glyph;
      if (seam) return [42, 54, 36, 0.06, 0.98];
      return [
        lerp(base, 54, mossMask * 0.55),
        lerp(base + 3, 90, mossMask * 0.68),
        lerp(base - 8, 42, mossMask * 0.55),
        n * 0.55 + 0.35 + (glyph < 0 ? -0.22 : 0),
        0.9
      ];
    },
    4.6,
    2
  );

  // 12. Deeply Furrowed Realistic Tree Bark (512×512, vertical fissures, lichen & high roughness!)
  lib.bark = buildPBRSet(
    512,
    (u, v) => {
      const warp = tileableFbm2D(u, v, 4, 4, 801);
      const plate = tileableFbm2D(u * 2.0, v * 0.5, 6, 4, 809);
      const fine = tileableNoise2D(u, v, 32, 16, 823);
      // Irregular vertical bark furrows with deep dark crevices (NOT smooth sine stripes!)
      const fWave = Math.sin((u * 14 + warp * 2.8) * Math.PI * 2) * 0.5 + 0.5;
      const crack = tileableNoise2D(u + warp * 0.08, v * 0.45, 22, 6, 839);
      const fissure = clamp(Math.pow(fWave, 0.72) * 0.65 + plate * 0.35 - (crack < 0.24 ? 0.42 : 0), 0, 1);
      const n = tileableFbm2D(u, v, 6, 4, 811);
      // Subtle weathered grey-brown ridge caps + sparse pale lichen/moss flecks
      const lichen = n > 0.72 && fissure > 0.52 ? (n - 0.72) * 2.4 : 0;
      const r = lerp(26, 98, fissure) + (fine - 0.5) * 18 + lichen * 22;
      const g = lerp(19, 80, fissure) + (fine - 0.5) * 16 + lichen * 34;
      const b = lerp(14, 62, fissure) + (fine - 0.5) * 12 + lichen * 18;
      // Matte organic bark: roughness 0.90..1.0 (zero plastic shine!)
      const rough = lerp(0.99, 0.88, fissure * 0.6 + fine * 0.2);
      return [r, g, b, fissure * 0.82 + fine * 0.18, rough];
    },
    5.6,
    2
  );

  // 13. Crystalline Alpine Snow
  lib.snow = buildPBRSet(
    256,
    (u, v) => {
      const n = tileableFbm2D(u, v, 5, 4, 907);
      const glint = tileableNoise2D(u, v, 48, 48, 919);
      const base = lerp(218, 248, n) + (glint > 0.92 ? 12 : 0);
      return [base - 5, base - 1, base + 7, n, glint > 0.92 ? 0.22 : 0.78];
    },
    1.8,
    1
  );

  // 14. Rich Wet Mud & Damp Forest Earth (512×512 smooth damp sheen pockets + fine pebbles!)
  lib.mud = buildPBRSet(
    512,
    (u, v) => {
      const n = tileableFbm2D(u, v, 5, 4, 941);
      const wetPatch = clamp((tileableFbm2D(u, v, 4, 3, 953) - 0.34) * 2.3, 0, 1);
      const grit = tileableNoise2D(u, v, 52, 52, 967);
      const clod = tileableNoise2D(u, v, 22, 22, 977);
      const pebble = grit > 0.86 ? 28 : 0;
      const r = lerp(48, 82, n * 0.7 + clod * 0.3) * (1 - wetPatch * 0.32) + pebble;
      const g = lerp(35, 62, n * 0.7 + clod * 0.3) * (1 - wetPatch * 0.34) + pebble * 0.9;
      const b = lerp(25, 44, n * 0.7 + clod * 0.3) * (1 - wetPatch * 0.36) + pebble * 0.8;
      return [r, g, b, n * 0.5 + clod * 0.25 + (grit > 0.86 ? 0.36 : wetPatch * -0.22), lerp(0.88, 0.2, wetPatch)];
    },
    3.9,
    2
  );

  // 15. Forged Wrought Iron (hammer dimples, brushed scratches, oxidized rust pockets, REAL metalnessMap!)
  lib.ironMetal = buildPBRSet(
    256,
    (u, v) => {
      const hammer = tileableFbm2D(u, v, 6, 4, 1009);
      const scratch = tileableNoise2D(u * 1.4, v * 0.35, 36, 10, 1019);
      const rustMask = clamp((tileableFbm2D(u, v, 4, 3, 1031) - 0.64) * 3.4, 0, 1);
      const base = lerp(42, 74, hammer * 0.65 + scratch * 0.35);
      const r = lerp(base, 118, rustMask * 0.72);
      const g = lerp(base + 2, 62, rustMask * 0.78);
      const b = lerp(base + 6, 36, rustMask * 0.85);
      const h = hammer * 0.6 + scratch * 0.25 - rustMask * 0.12;
      const rough = lerp(lerp(0.32, 0.58, hammer), 0.92, rustMask);
      const metal = lerp(0.94, 0.18, rustMask);
      return [r, g, b, h, rough, metal];
    },
    2.8,
    1,
    true,
    1.5
  );

  // 16. Brushed Forged Steel (weapons, helmets, hinges, blades!)
  lib.steelMetal = buildPBRSet(
    256,
    (u, v) => {
      const brush = tileableFbm2D(u * 0.3, v * 6.0, 4, 4, 1049);
      const n = tileableNoise2D(u, v, 24, 6, 1061);
      const edgeWear = tileableNoise2D(u, v, 14, 14, 1069) > 0.86 ? 24 : 0;
      const base = lerp(148, 206, brush * 0.7 + n * 0.3) + edgeWear;
      return [base - 4, base, base + 8, brush * 0.5 + n * 0.5, lerp(0.34, 0.16, brush), 0.96];
    },
    1.9,
    1,
    true,
    1.1
  );

  // 17. Aged Antique Brass / Bronze (crown trim, royal gold, door handles, clock bell, lantern frames!)
  lib.brassMetal = buildPBRSet(
    256,
    (u, v) => {
      const n = tileableFbm2D(u, v, 5, 4, 1087);
      const patina = clamp((tileableFbm2D(u, v, 4, 3, 1093) - 0.68) * 3.2, 0, 1);
      const fine = tileableNoise2D(u, v, 28, 28, 1103);
      const r = lerp(lerp(166, 224, n), 74, patina * 0.72) + (fine - 0.5) * 14;
      const g = lerp(lerp(128, 184, n), 124, patina * 0.55) + (fine - 0.5) * 10;
      const b = lerp(lerp(54, 96, n), 102, patina * 0.78);
      const rough = lerp(lerp(0.22, 0.44, n), 0.84, patina);
      const metal = lerp(0.95, 0.28, patina);
      return [r, g, b, n * 0.6 + fine * 0.4, rough, metal];
    },
    2.4,
    1,
    true,
    1.35
  );

  // Special textures
  lib.pineBough = makePineBoughTex(256);
  lib.leafCluster = makeLeafClusterTex(256);
  lib.waterNormal = makeWaterNormalTex(256);
  lib.particleSoft = makeSoftParticleTex(128);
  lib.runeGlow = makeRuneTex(128, 512);
  lib.clockFace = makeClockFaceTex();
  lib.signTavern = makeSignTex('HEARTH', '& FLAGON', '#38271a', '#f5d99d');
  lib.signForge = makeSignTex('IRONBROOK', 'FORGE', '#2b2c30', '#ffb970');
  lib.signApothecary = makeSignTex('MOSSLEAF', 'APOTHECARY', '#26382b', '#b8f0be');

  return lib;
}
