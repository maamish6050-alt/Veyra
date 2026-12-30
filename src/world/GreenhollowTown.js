// GREENHOLLOW — Main Living Medieval Fantasy Town (faithfully inspired by refs 5-12!)
// Includes:
// - Circular cobblestone town square & animated tiered stone fountain at (0, 0)
// - Clock & Bell Tower Guildhall on the north square (ref 6!)
// - Accessible Tavern, Blacksmith Forge, Apothecary, Elder's Cottage, Stables & 6 Village Cottages
// - 3 Arched Stone Bridges with curved walkable deck colliders + stone parapets
// - 2 Wooden River Piers + gently bobbing moored wooden rowboats
// - Greenhollow Watermill with rotating wooden waterwheel splashing foam particles
// - Market Square Stalls with striped awnings & baskets + street lanterns
// - Golden Acre Farmlands (fences, tilled rows, green crops, golden wheat, round haystacks)
// - Crossroad wooden signposts

import * as THREE from 'three';
import {
  TOWN_HEIGHT,
  WATER_LEVEL,
  BRIDGES,
  LOCATIONS,
  CASTLE_DISTRICT_HOUSES,
  getTerrainHeight,
  getRiverX,
  getRiverHalfWidth
} from './terrainData.js';
import {
  createBuildingMaterials,
  buildAccessibleHouse,
  buildBlacksmithWorkshop,
  buildStables,
  buildRoundTurretHouse,
  buildTwinGableVilla,
  buildOctagonManor,
  buildSteppedTownhouse,
  buildArchedCourtyardHouse,
  buildArmoryShop,
  localToWorld
} from './Buildings.js';
import { batchStaticMeshes } from '../utils/MeshBatcher.js';

export function buildGreenhollowTown(textures, collisions, interactions, lightPool) {
  const group = new THREE.Group();
  group.name = 'greenhollow_town';

  const mats = createBuildingMaterials(textures);
  const doorsList = [];
  const fireLights = [];
  const interiorLODs = [];
  const smokeEmitters = [];
  const rowboats = [];

  // 1. ULTRA-REALISTIC MULTI-TIERED STONE FOUNTAIN at Center of Plaza (0, TOWN_HEIGHT, 0)
  const fountain = new THREE.Group();
  fountain.position.set(0, TOWN_HEIGHT, 0);

  // Subtle wet dark mossy stone material for submerged basin & pedestal base
  const wetStoneMat = new THREE.MeshStandardMaterial({
    map: textures.stoneWall.map,
    normalMap: textures.stoneWall.normalMap,
    color: '#6b7570',
    roughness: 0.38,
    metalness: 0.08
  });

  // Stepped circular dressed-stone apron dais
  const dais1 = new THREE.Mesh(new THREE.CylinderGeometry(4.45, 4.75, 0.22, 32), mats.stone);
  dais1.position.y = 0.11;
  dais1.receiveShadow = true;
  const dais2 = new THREE.Mesh(new THREE.CylinderGeometry(3.85, 4.05, 0.2, 32), mats.stone);
  dais2.position.y = 0.28;
  dais2.receiveShadow = true;
  fountain.add(dais1, dais2);

  // Sculpted LatheGeometry main stone basin shell (hollow interior!)
  const basinProfile = [
    new THREE.Vector2(0.01, 0.36),
    new THREE.Vector2(3.15, 0.36),
    new THREE.Vector2(3.18, 0.88),
    new THREE.Vector2(3.52, 0.96),
    new THREE.Vector2(3.58, 1.08),
    new THREE.Vector2(3.26, 1.1),
    new THREE.Vector2(3.12, 1.02),
    new THREE.Vector2(2.96, 0.48),
    new THREE.Vector2(0.01, 0.48)
  ];
  const basinShell = new THREE.Mesh(new THREE.LatheGeometry(basinProfile, 36), mats.stone);
  basinShell.castShadow = true;
  basinShell.receiveShadow = true;
  fountain.add(basinShell);

  // Submerged mossy pebble basin floor
  const bedFloor = new THREE.Mesh(new THREE.CircleGeometry(3.0, 28), wetStoneMat);
  bedFloor.rotation.x = -Math.PI / 2;
  bedFloor.position.y = 0.5;
  bedFloor.receiveShadow = true;
  fountain.add(bedFloor);

  // Sculpted stone pedestal & dual scalloped catch bowls
  const pedProfile = [
    new THREE.Vector2(0.88, 0.48),
    new THREE.Vector2(0.76, 0.72),
    new THREE.Vector2(0.48, 1.08),
    new THREE.Vector2(0.42, 1.55),
    new THREE.Vector2(0.54, 1.85),
    new THREE.Vector2(1.58, 2.12),
    new THREE.Vector2(1.74, 2.34),
    new THREE.Vector2(1.52, 2.38),
    new THREE.Vector2(1.36, 2.18),
    new THREE.Vector2(0.38, 2.02),
    new THREE.Vector2(0.34, 2.68),
    new THREE.Vector2(0.82, 2.94),
    new THREE.Vector2(0.92, 3.08),
    new THREE.Vector2(0.72, 3.1),
    new THREE.Vector2(0.24, 2.98),
    new THREE.Vector2(0.22, 3.45),
    new THREE.Vector2(0.34, 3.62),
    new THREE.Vector2(0.14, 3.85),
    new THREE.Vector2(0.01, 3.92)
  ];
  const pedestal = new THREE.Mesh(new THREE.LatheGeometry(pedProfile, 28), wetStoneMat);
  pedestal.castShadow = true;
  pedestal.receiveShadow = true;
  fountain.add(pedestal);

  // Glowing carved cyan Aether lotus crystal crowning the fountain spire!
  const crownCrystalMat = new THREE.MeshStandardMaterial({
    color: '#7ef8ff',
    emissive: '#1cc8f0',
    emissiveIntensity: 1.5,
    roughness: 0.1,
    metalness: 0.35
  });
  const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), crownCrystalMat);
  crownGem.position.y = 4.18;
  crownGem.scale.set(0.85, 1.45, 0.85);
  crownGem.userData.dynamic = true;
  fountain.add(crownGem);

  if (lightPool) {
    lightPool.registerSource({
      position: new THREE.Vector3(0, TOWN_HEIGHT + 4.1, 0),
      color: '#6cecff',
      intensity: 3.0,
      distance: 14,
      decay: 1.4,
      kind: 'crystal',
      flickerPhase: 0.0
    });
  }

  // Carved radial coping stones + 2 curved stone plaza benches framing the fountain!
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.56), mats.stone);
    cap.position.set(Math.cos(a) * 3.35, 1.12, Math.sin(a) * 3.35);
    cap.rotation.y = -a + Math.PI / 2;
    cap.castShadow = true;
    fountain.add(cap);
  }
  for (const bAng of [Math.PI * 0.25, Math.PI * 1.25]) {
    const bg = new THREE.Group();
    const dist = 5.4;
    bg.position.set(Math.cos(bAng) * dist, 0, Math.sin(bAng) * dist);
    bg.rotation.y = -bAng + Math.PI / 2;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.16, 0.62), mats.stone);
    seat.position.y = 0.52;
    seat.castShadow = true;
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.48, 0.52), mats.stone);
    legL.position.set(-0.85, 0.24, 0);
    const legR = legL.clone(); legR.position.x = 0.85;
    bg.add(seat, legL, legR);
    fountain.add(bg);
  }

  // Brass water spigots around upper & middle bowls
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.26, 7), mats.brass);
    sp.rotation.z = Math.PI / 2;
    sp.rotation.y = -a;
    sp.position.set(Math.cos(a) * 0.34, 3.38, Math.sin(a) * 0.34);
    fountain.add(sp);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.28, 7), mats.brass);
    sp.rotation.z = Math.PI / 2;
    sp.rotation.y = -a;
    sp.position.set(Math.cos(a) * 1.54, 2.26, Math.sin(a) * 1.54);
    fountain.add(sp);
  }

  // Realistic animated GLSL Fountain Water Shader (concentric splash rings, Fresnel sky reflection, specular sparkles!)
  const fountainUniforms = {
    uTime: { value: 0 },
    uNormalMap: { value: textures.waterNormal },
    uSunDir: { value: new THREE.Vector3(0.45, 0.72, 0.45).normalize() },
    uSkyHorizon: { value: new THREE.Color('#d2e2ec') },
    uSkyZenith: { value: new THREE.Color('#4c85bf') }
  };
  const fWaterMat = new THREE.ShaderMaterial({
    uniforms: fountainUniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 vLocal;
      varying vec3 vWorldPos;
      void main() {
        vLocal = position.xy;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform sampler2D uNormalMap;
      uniform vec3 uSunDir;
      uniform vec3 uSkyHorizon;
      uniform vec3 uSkyZenith;
      varying vec2 vLocal;
      varying vec3 vWorldPos;
      void main() {
        float r = length(vLocal);
        vec2 uv1 = vLocal * 0.45 + vec2(uTime * 0.08, -uTime * 0.06);
        vec2 uv2 = vLocal * 0.72 + vec2(-uTime * 0.07, uTime * 0.09);
        vec3 n1 = texture2D(uNormalMap, uv1).rgb * 2.0 - 1.0;
        vec3 n2 = texture2D(uNormalMap, uv2).rgb * 2.0 - 1.0;
        // Expanding concentric ripples from center & middle bowl drop ring!
        float rip1 = sin(r * 16.0 - uTime * 6.5) * 0.14;
        float rip2 = sin(abs(r - 2.18) * 18.0 - uTime * 8.0) * 0.16 * smoothstep(0.95, 0.0, abs(r - 2.18));
        vec3 N = normalize(vec3((n1.x + n2.x) * 0.42 + rip1 + rip2, 1.35, (n1.y + n2.y) * 0.42 + rip1));

        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = clamp(pow(1.0 - max(dot(N, V), 0.0), 3.0) * 0.78 + 0.14, 0.14, 0.92);
        vec3 skyRefl = mix(uSkyHorizon, uSkyZenith, 0.55);
        vec3 H = normalize(uSunDir + V);
        float spec = pow(max(dot(N, H), 0.0), 140.0) * 1.9;

        // Clear turquoise-emerald fountain depth + white splash ring foam!
        vec3 deepCol = vec3(0.08, 0.34, 0.42);
        vec3 shallowCol = vec3(0.24, 0.68, 0.74);
        vec3 baseCol = mix(deepCol, shallowCol, smoothstep(0.6, 2.9, r));
        float splashFoam = smoothstep(0.32, 0.0, abs(r - 2.18)) * (0.45 + 0.35 * sin(uTime * 11.0 + vLocal.x * 12.0));
        float rimFoam = smoothstep(2.65, 3.05, r) * 0.18;

        vec3 col = mix(baseCol, skyRefl, fresnel) + vec3(1.0, 0.96, 0.88) * spec;
        col = mix(col, vec3(0.92, 0.98, 1.0), clamp(splashFoam + rimFoam, 0.0, 0.82));
        gl_FragColor = vec4(col, clamp(0.76 + fresnel * 0.16 + splashFoam * 0.2, 0.72, 0.95));
      }
    `
  });

  const basinWater = new THREE.Mesh(new THREE.CircleGeometry(3.04, 36), fWaterMat);
  basinWater.rotation.x = -Math.PI / 2;
  basinWater.position.y = 0.94;
  basinWater.userData.dynamic = true;
  const bowlWater = new THREE.Mesh(new THREE.CircleGeometry(1.48, 28), fWaterMat);
  bowlWater.rotation.x = -Math.PI / 2;
  bowlWater.position.y = 2.28;
  bowlWater.userData.dynamic = true;
  const topWater = new THREE.Mesh(new THREE.CircleGeometry(0.76, 20), fWaterMat);
  topWater.rotation.x = -Math.PI / 2;
  topWater.position.y = 3.04;
  topWater.userData.dynamic = true;
  fountain.add(basinWater, bowlWater, topWater);

  // Flowing Animated Water Arc Jets (scrolling foamy GLSL streaks from upper & middle brass spigots!)
  const jetUniforms = { uTime: fountainUniforms.uTime };
  const jetMat = new THREE.ShaderMaterial({
    uniforms: jetUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float flow1 = sin(vUv.x * 26.0 - uTime * 14.0) * 0.5 + 0.5;
        float flow2 = sin(vUv.x * 48.0 - uTime * 21.0 + vUv.y * 8.0) * 0.5 + 0.5;
        float foam = smoothstep(0.25, 0.9, flow1 * 0.6 + flow2 * 0.5);
        vec3 col = mix(vec3(0.55, 0.84, 0.92), vec3(0.97, 0.99, 1.0), foam);
        float alpha = (0.55 + foam * 0.38) * smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
        gl_FragColor = vec4(col, alpha);
      }
    `
  });

  const jets = [];
  // 4 upper arcs spilling from top spire into middle scalloped bowl
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(Math.cos(a) * 0.42, 3.38, Math.sin(a) * 0.42),
      new THREE.Vector3(Math.cos(a) * 0.88, 3.65, Math.sin(a) * 0.88),
      new THREE.Vector3(Math.cos(a) * 1.15, 2.28, Math.sin(a) * 1.15)
    );
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.042, 6, false), jetMat);
    tube.userData.dynamic = true;
    fountain.add(tube);
    jets.push(tube);
  }
  // 6 sweeping lower arcs spilling from middle bowl into outer main basin
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(Math.cos(a) * 1.62, 2.26, Math.sin(a) * 1.62),
      new THREE.Vector3(Math.cos(a) * 2.02, 2.38, Math.sin(a) * 2.02),
      new THREE.Vector3(Math.cos(a) * 2.18, 0.94, Math.sin(a) * 2.18)
    );
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.048, 6, false), jetMat);
    tube.userData.dynamic = true;
    fountain.add(tube);
    jets.push(tube);
  }

  // Sparkling Fountain Splash Droplets & Rising Mist (ONE GPU Points draw call!)
  const fMistCount = 64;
  const fmPos = new Float32Array(fMistCount * 3);
  const fmPhase = new Float32Array(fMistCount);
  for (let i = 0; i < fMistCount; i++) {
    const a = (i / fMistCount) * Math.PI * 2 * 6;
    const rad = i % 2 === 0 ? 2.18 + (Math.random() - 0.5) * 0.45 : 1.12 + (Math.random() - 0.5) * 0.3;
    fmPos[i * 3] = Math.cos(a) * rad;
    fmPos[i * 3 + 1] = i % 2 === 0 ? 0.96 : 2.3;
    fmPos[i * 3 + 2] = Math.sin(a) * rad;
    fmPhase[i] = Math.random();
  }
  const fmGeo = new THREE.BufferGeometry();
  fmGeo.setAttribute('position', new THREE.BufferAttribute(fmPos, 3));
  fmGeo.setAttribute('aPhase', new THREE.BufferAttribute(fmPhase, 1));
  const fmMat = new THREE.ShaderMaterial({
    uniforms: { uTime: fountainUniforms.uTime, uMap: { value: textures.particleSoft } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float uTime;
      attribute float aPhase;
      varying float vAlpha;
      void main() {
        float c = fract(uTime * 0.95 + aPhase);
        vec3 p = position;
        p.y += sin(c * 3.14159) * 0.52;
        vAlpha = sin(c * 3.14159) * 0.55;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp((0.35 + c * 0.65) * 320.0 / max(1.0, -mv.z), 2.5, 28.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      varying float vAlpha;
      void main() {
        vec4 t = texture2D(uMap, gl_PointCoord);
        gl_FragColor = vec4(0.92, 0.98, 1.0, t.a * vAlpha);
      }
    `
  });
  const fMistPoints = new THREE.Points(fmGeo, fmMat);
  fMistPoints.userData.dynamic = true;
  fountain.add(fMistPoints);

  group.add(fountain);
  collisions.addCylinder(0, 0, 3.85, TOWN_HEIGHT - 1, TOWN_HEIGHT + 3.5);

  // Low flush stone edging rings around cobblestone plaza (never floats!)
  const curbGeo = new THREE.CylinderGeometry(15.6, 15.8, 0.14, 36, 1, true);
  const curb = new THREE.Mesh(curbGeo, mats.stone);
  curb.position.set(0, TOWN_HEIGHT + 0.05, 0);
  curb.receiveShadow = true;
  group.add(curb);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.25;
    const lx = Math.cos(a) * 11.4;
    const lz = Math.sin(a) * 11.4;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 3.4, 7), mats.iron);
    post.position.set(lx, TOWN_HEIGHT + 1.7, lz);
    post.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.08), mats.iron);
    arm.position.set(lx - Math.cos(a) * 0.28, TOWN_HEIGHT + 3.3, lz - Math.sin(a) * 0.28);
    arm.rotation.y = -a;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 7), mats.glassLit);
    bulb.position.set(lx - Math.cos(a) * 0.52, TOWN_HEIGHT + 3.12, lz - Math.sin(a) * 0.52);
    if (lightPool) {
      lightPool.registerSource({
        position: bulb.position,
        color: '#ffbd69',
        intensity: 3.2,
        distance: 13,
        decay: 1.5,
        kind: 'lantern'
      });
    }
    group.add(post, arm, bulb);
    collisions.addCylinder(lx, lz, 0.22, TOWN_HEIGHT, TOWN_HEIGHT + 3.5);
  }

  // 2. ACCESSIBLE CLOCK & BELL TOWER GUILDHALL (Hollow Interior + Climbing Stairs + Lookout Deck!)
  const towerG = new THREE.Group();
  towerG.name = 'clock_bell_tower';
  const tx = 0;
  const tz = -22.5;
  const ty = getTerrainHeight(tx, tz);
  towerG.position.set(tx, ty, tz);

  const addTowBox = (w, h, d, lx, ly, lz, mat, collide = false, castShadow = true) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(lx, ly, lz);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    towerG.add(m);
    if (collide) {
      collisions.addBox({ cx: tx + lx, cz: tz + lz, halfW: w * 0.5, halfD: d * 0.5, rotY: 0, minY: ty + ly - h * 0.5, maxY: ty + ly + h * 0.5 });
    }
    return m;
  };

  // Grounded stone floor slab + threshold step (zero Z-fighting!)
  const tFloorY = 0.22;
  addTowBox(6.2, 0.65, 6.2, 0, tFloorY - 0.325, 0, mats.stone, false, false);
  addTowBox(2.4, 0.14, 0.75, 0, tFloorY - 0.07, 3.15, mats.stone, false, false);
  collisions.addFlatDeck(tx, tz, 3.05, 3.05, 0, ty + tFloorY);

  // Interior zone only encloses the lower stone shaft so the open Belfry Balcony zooms out panoramically!
  if (collisions.addInteriorZone) {
    collisions.addInteriorZone({
      cx: tx,
      cz: tz,
      halfW: 2.38,
      halfD: 2.38,
      rotY: 0,
      minY: ty + tFloorY - 0.2,
      maxY: ty + 11.4,
      maxCamDist: 2.25
    });
  }

  // Hollow 5.8m × 5.8m stone tower shaft (wall thick 0.45m, inner clear 4.9m × 4.9m, height 12.2m)
  const twH = 12.2;
  const twThick = 0.45;
  addTowBox(twThick, twH, 5.8, -2.675, twH * 0.5, 0, mats.stone, true); // West wall
  addTowBox(twThick, twH, 5.8, 2.675, twH * 0.5, 0, mats.stone, true);  // East wall
  addTowBox(4.9, twH, twThick, 0, twH * 0.5, -2.675, mats.stone, true); // North wall
  // South front wall split around welcoming 2.0m × 2.85m doorway!
  addTowBox(1.45, twH, twThick, -1.725, twH * 0.5, 2.675, mats.stone, true);
  addTowBox(1.45, twH, twThick, 1.725, twH * 0.5, 2.675, mats.stone, true);
  addTowBox(2.0, twH - 2.85, twThick, 0, 2.85 + (twH - 2.85) * 0.5, 2.675, mats.stone, true);
  // Decorative oak door jamb frame
  addTowBox(0.16, 2.85, 0.52, -1.02, 1.425, 2.68, mats.timber, false, false);
  addTowBox(0.16, 2.85, 0.52, 1.02, 1.425, 2.68, mats.timber, false, false);
  addTowBox(2.24, 0.2, 0.54, 0, 2.95, 2.68, mats.timber, false, false);

  // Openable Guildhall Tower Door ([E] Interact, swings INWARD!)
  {
    const dState = { open: false, angle: 0, targetAngle: 0 };
    const pivot = new THREE.Group();
    pivot.userData.dynamic = true;
    pivot.position.set(-0.95, tFloorY, 2.66);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.75, 0.14), mats.timberDark);
    leaf.position.set(0.95, 1.375, 0);
    leaf.castShadow = true;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 6), mats.brass);
    knob.position.set(1.62, 1.28, 0.11);
    const knobIn = knob.clone(); knobIn.position.z = -0.11;
    leaf.add(knob, knobIn);
    pivot.add(leaf);
    towerG.add(pivot);

    const doorCol = collisions.addBox({ cx: tx, cz: tz + 2.66, halfW: 0.98, halfD: 0.18, rotY: 0, minY: ty + tFloorY - 0.1, maxY: ty + tFloorY + 2.85 });
    doorsList.push({
      state: dState,
      pivots: [pivot],
      update: (dt) => {
        dState.angle += (dState.targetAngle - dState.angle) * Math.min(1, dt * 7);
        pivot.rotation.y = dState.angle; // +angle swings inward (-Z)
      }
    });
    interactions.register({
      id: 'clock_tower_door',
      position: new THREE.Vector3(tx, ty + tFloorY + 1.3, tz + 2.8),
      radius: 3.6,
      getLabel: () => (dState.open ? 'Close Clock Tower Door' : 'Enter Clock Tower'),
      onInteract: (ctx) => {
        dState.open = !dState.open;
        dState.targetAngle = dState.open ? Math.PI * 0.54 : 0;
        doorCol.enabled = !dState.open;
        ctx.audio.playDoorToggle(dState.open);
      }
    });
  }

  // Interior 4-Flight Wooden Switchback Staircase climbing up to y = 12.2m!
  const addStairFlight = (x0, z0, y0, x1, z1, y1, width, steps, alongZ) => {
    for (let s = 0; s < steps; s++) {
      const t = (s + 0.5) / steps;
      const sx = x0 + (x1 - x0) * t;
      const sz = z0 + (z1 - z0) * t;
      const sy = y0 + (y1 - y0) * t;
      const treadW = alongZ ? width : Math.abs(x1 - x0) / steps + 0.08;
      const treadD = alongZ ? Math.abs(z1 - z0) / steps + 0.08 : width;
      addTowBox(treadW, 0.14, treadD, sx, sy - 0.07, sz, mats.timber, false, false);
    }
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    const halfW = alongZ ? width * 0.5 : Math.abs(x1 - x0) * 0.5 + 0.1;
    const halfD = alongZ ? Math.abs(z1 - z0) * 0.5 + 0.1 : width * 0.5;
    // Match exact addRampDeck direction (localZ -halfD -> yStart, +halfD -> yEnd)
    const rev = alongZ ? (z1 < z0) : (x1 < x0);
    collisions.addRampDeck(
      tx + cx,
      tz + cz,
      halfW,
      halfD,
      0,
      ty + (rev ? y1 : y0),
      ty + (rev ? y0 : y1),
      alongZ
    );
  };
  const addLanding = (cx, cz, w, d, ly) => {
    addTowBox(w, 0.2, d, cx, ly - 0.1, cz, mats.timberDark, false, false);
    collisions.addFlatDeck(tx + cx, tz + cz, w * 0.5 + 0.08, d * 0.5 + 0.08, 0, ty + ly);
  };

  // Central wooden newel core pillar for architectural realism
  addTowBox(0.56, 12.2, 0.56, 0, 6.1, 0, mats.timberDark, true, false);
  // Flight 1 (West side going North): 0.22 -> 3.22
  addStairFlight(-1.75, 1.35, tFloorY, -1.75, -1.25, 3.22, 1.25, 10, true);
  addLanding(-1.75, -1.85, 1.3, 1.25, 3.22);
  // Flight 2 (North side going East): 3.22 -> 6.22
  addStairFlight(-1.1, -1.85, 3.22, 1.1, -1.85, 6.22, 1.25, 10, false);
  addLanding(1.75, -1.85, 1.3, 1.25, 6.22);
  // Flight 3 (East side going South): 6.22 -> 9.22
  addStairFlight(1.75, -1.2, 6.22, 1.75, 1.2, 9.22, 1.25, 10, true);
  addLanding(1.75, 1.85, 1.3, 1.25, 9.22);
  // Flight 4 (South side going West): 9.22 -> 12.22 (emerges onto open observation deck!)
  addStairFlight(1.1, 1.85, 9.22, -1.2, 1.85, 12.22, 1.25, 10, false);

  // Subtle warm stairwell lanterns lighting the climb
  for (const [lx, ly, lz] of [[0, 3.8, 0.48], [0, 8.6, -0.48]]) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 7), mats.glassLit);
    bulb.position.set(lx, ly, lz);
    towerG.add(bulb);
  }

  // --- UPPER WRAP-AROUND PANORAMIC OBSERVATION DECK & OPEN BELFRY (y = 12.22m!) ---
  const deckY = 12.22;
  // Split solid wood floor deck around Flight 4 stair hatch opening (x ∈ [-1.2..+1.1], z ∈ [+1.22..+2.45])
  addTowBox(7.2, 0.34, 4.6, 0, deckY - 0.17, -1.3, mats.timberDark, false, true);   // North/Center main platform
  addTowBox(2.4, 0.34, 2.6, -2.4, deckY - 0.17, 2.3, mats.timberDark, false, true); // SW corner beside hatch
  addTowBox(2.4, 0.34, 2.6, 2.4, deckY - 0.17, 2.3, mats.timberDark, false, true);  // SE corner beside hatch
  addTowBox(2.4, 0.34, 1.15, 0, deckY - 0.17, 3.025, mats.timberDark, false, true); // South balcony rim
  collisions.addFlatDeck(tx, tz - 1.3, 3.6, 2.3, 0, ty + deckY);
  collisions.addFlatDeck(tx - 2.4, tz + 2.3, 1.2, 1.3, 0, ty + deckY);
  collisions.addFlatDeck(tx + 2.4, tz + 2.3, 1.2, 1.3, 0, ty + deckY);
  collisions.addFlatDeck(tx, tz + 3.025, 1.2, 0.58, 0, ty + deckY);

  // Sturdy wooden perimeter lookout railings (solid colliders so player can't walk off!)
  const railH = 1.08;
  addTowBox(7.2, railH, 0.18, 0, deckY + railH * 0.5, -3.5, mats.timber, true);
  addTowBox(7.2, railH, 0.18, 0, deckY + railH * 0.5, 3.5, mats.timber, true);
  addTowBox(0.18, railH, 7.2, -3.5, deckY + railH * 0.5, 0, mats.timber, true);
  addTowBox(0.18, railH, 7.2, 3.5, deckY + railH * 0.5, 0, mats.timber, true);

  // Open 4-Corner Timber Belfry Posts seated cleanly on outer stone shaft corners (leaves stair exit 100% clear!)
  for (const px of [-2.65, 2.65]) {
    for (const pz of [-2.65, 2.65]) {
      addTowBox(0.36, 3.6, 0.36, px, deckY + 1.8, pz, mats.timberDark, true);
    }
  }
  const bellCap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.58, 0.9, 12), mats.brass);
  bellCap.position.set(0, deckY + 2.75, 0);
  const bBeam = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.24, 0.28), mats.timberDark);
  bBeam.position.set(0, deckY + 3.32, 0);
  const tSpire = new THREE.Mesh(new THREE.ConeGeometry(4.6, 6.8, 4), mats.slate);
  tSpire.rotation.y = Math.PI / 4;
  tSpire.position.y = deckY + 6.95;
  tSpire.castShadow = true;
  towerG.add(bellCap, bBeam, tSpire);

  // Working 3D Clock faces on front & back stone facades (live hour + minute hands!)
  const clockMat = new THREE.MeshStandardMaterial({ map: textures.clockFace, roughness: 0.42 });
  const clockBezelMat = new THREE.MeshStandardMaterial({ color: '#9f7d3a', roughness: 0.36, metalness: 0.8 });
  const clockHandMat = new THREE.MeshStandardMaterial({ color: '#1b1611', roughness: 0.42, metalness: 0.72 });
  const clockHands = [];
  const makeWorkingClockFace = (zPos, rotY) => {
    const cg = new THREE.Group();
    cg.position.set(0, 9.6, zPos);
    cg.rotation.y = rotY;
    cg.userData.dynamic = true;

    const dial = new THREE.Mesh(new THREE.CircleGeometry(1.15, 24), clockMat);
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.065, 8, 28), clockBezelMat);
    bezel.position.z = 0.02;

    const hourPivot = new THREE.Group();
    hourPivot.position.z = 0.055;
    hourPivot.userData.dynamic = true;
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.62, 0.03), clockHandMat);
    hBar.position.y = 0.27;
    const hTip = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.16, 4), clockHandMat);
    hTip.position.y = 0.63;
    hTip.rotation.y = Math.PI / 4;
    hourPivot.add(hBar, hTip);

    const minPivot = new THREE.Group();
    minPivot.position.z = 0.085;
    minPivot.userData.dynamic = true;
    const mBar = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.90, 0.025), clockHandMat);
    mBar.position.y = 0.41;
    const mTip = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.14, 4), clockHandMat);
    mTip.position.y = 0.90;
    mTip.rotation.y = Math.PI / 4;
    minPivot.add(mBar, mTip);

    const secPivot = new THREE.Group();
    secPivot.position.z = 0.105;
    secPivot.userData.dynamic = true;
    const sBar = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.96, 0.015), clockBezelMat);
    sBar.position.y = 0.42;
    secPivot.add(sBar);

    const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.09, 10), clockBezelMat);
    pin.rotation.x = Math.PI / 2;
    pin.position.z = 0.08;

    cg.add(dial, bezel, hourPivot, minPivot, secPivot, pin);
    towerG.add(cg);
    clockHands.push({ hourPivot, minPivot, secPivot });
  };
  makeWorkingClockFace(2.94, 0);
  makeWorkingClockFace(-2.94, Math.PI);

  // Warm beacon lantern at the belfry lookout deck
  if (lightPool) {
    lightPool.registerSource({
      position: new THREE.Vector3(tx, ty + deckY + 1.9, tz),
      color: '#ffcf86',
      intensity: 6.5,
      distance: 16,
      decay: 1.4,
      kind: 'lantern'
    });
  }
  group.add(towerG);

  // 3. ALL 8 DEDICATED NPC BROWN-WOODEN HOMES + 8 EXTRA COZY BROWN-OAK COTTAGES (18 town structures total!)
  // Every house sits 20m–122m clear of the river & bridges and 18.9m+ apart from neighbors!
  const buildingDefs = [
    // 8 Dedicated Turnaround NPC Residences:
    { name: 'Hearth & Flagon Tavern', type: 'tavern', bx: -26.0, bz: 18.0, rotY: Math.PI * 0.68, width: 10.2, depth: 8.2, roofStyle: 'slate' },
    { name: "Elder's Study", type: 'cottage', bx: 26.0, bz: -26.0, rotY: -Math.PI * 0.35, width: 8.8, depth: 7.4, roofStyle: 'slate' },
    { name: 'Mossleaf Apothecary', type: 'apothecary', bx: -24.0, bz: -24.0, rotY: Math.PI * 0.28, width: 8.4, depth: 7.2, roofStyle: 'slate' },
    { name: "Gareth's Trading House", type: 'cottage', bx: 34.0, bz: -4.0, rotY: -Math.PI * 0.52, width: 9.0, depth: 7.4, roofStyle: 'slate' },
    { name: 'Hearthside Bakery', type: 'cottage', bx: 10.0, bz: 42.0, rotY: Math.PI * 0.94, width: 8.2, depth: 6.8, roofStyle: 'thatch' },
    { name: "Watchman's Barracks", type: 'cottage', bx: -20.0, bz: 54.0, rotY: Math.PI * 0.85, width: 8.8, depth: 7.0, roofStyle: 'slate' },
    { name: 'Golden Acre Farmhouse', type: 'cottage', bx: 74.0, bz: 6.0, rotY: -Math.PI * 0.48, width: 8.6, depth: 7.2, roofStyle: 'thatch' },
    // 8 Additional Cozy Brown-Oak Residential Cottages expanding Greenhollow!
    { name: 'Cedar Cottage', type: 'cottage', bx: 48.0, bz: -24.0, rotY: -Math.PI * 0.45, width: 8.0, depth: 6.6, roofStyle: 'thatch' },
    { name: 'Pinewood Cottage', type: 'cottage', bx: 54.0, bz: 28.0, rotY: -Math.PI * 0.78, width: 8.2, depth: 6.8, roofStyle: 'slate' },
    { name: 'Brookside Cottage', type: 'cottage', bx: 22.0, bz: 58.0, rotY: Math.PI * 0.88, width: 7.8, depth: 6.4, roofStyle: 'thatch' },
    { name: 'Northgate Cottage', type: 'cottage', bx: -6.0, bz: -54.0, rotY: 0.14, width: 7.8, depth: 6.4, roofStyle: 'thatch' },
    { name: 'Westmill Home', type: 'cottage', bx: -108.0, bz: 28.0, rotY: Math.PI * 0.45, width: 8.2, depth: 6.8, roofStyle: 'slate' },
    { name: 'Meadow Cottage', type: 'cottage', bx: -122.0, bz: -32.0, rotY: Math.PI * 0.35, width: 8.0, depth: 6.6, roofStyle: 'thatch' },
    { name: 'Hilltop House', type: 'cottage', bx: 44.0, bz: -52.0, rotY: -Math.PI * 0.25, width: 8.4, depth: 6.8, roofStyle: 'slate' },
    { name: 'Timberline Cottage', type: 'cottage', bx: -16.0, bz: -70.0, rotY: 0.22, width: 7.8, depth: 6.4, roofStyle: 'thatch' }
  ];

  for (const bd of buildingDefs) {
    const by = getTerrainHeight(bd.bx, bd.bz);
    group.add(
      buildAccessibleHouse({
        ...bd,
        by,
        mats,
        textures,
        collisions,
        interactions,
        doorsList,
        fireLights,
        lightPool,
        smokeEmitters,
        interiorLODs
      })
    );
  }

  // Ironbrook Blacksmith Forge
  const forgeY = getTerrainHeight(LOCATIONS.blacksmith.x, LOCATIONS.blacksmith.z);
  group.add(
    buildBlacksmithWorkshop({
      bx: LOCATIONS.blacksmith.x,
      by: forgeY,
      bz: LOCATIONS.blacksmith.z,
      rotY: -Math.PI * 0.72,
      mats,
      textures,
      collisions,
      interactions,
      fireLights,
      lightPool,
      smokeEmitters,
      interiorLODs
    })
  );

  // Ironvale Armory — Weapons Shop right off the south side of Greenhollow Square!
  const armY = getTerrainHeight(LOCATIONS.armory.x, LOCATIONS.armory.z);
  group.add(
    buildArmoryShop({
      name: 'Ironvale Armory',
      bx: LOCATIONS.armory.x,
      by: armY,
      bz: LOCATIONS.armory.z,
      rotY: Math.PI, // Faces North straight toward central fountain plaza!
      mats,
      collisions,
      interactions,
      doorsList,
      fireLights,
      lightPool,
      smokeEmitters,
      interiorLODs
    })
  );

  // Riverbend Creature Stables across the mid bridge
  const stableY = getTerrainHeight(LOCATIONS.stables.x, LOCATIONS.stables.z);
  group.add(
    buildStables({
      bx: LOCATIONS.stables.x,
      by: stableY,
      bz: LOCATIONS.stables.z,
      rotY: Math.PI * 0.45,
      mats,
      collisions,
      lightPool
    })
  );

  // 4 earlier distinct houses + 16 NEW UNIQUE ROYAL DISTRICT HOUSES wrapping around Highspire Citadel!
  // Driven directly from CASTLE_DISTRICT_HOUSES (same source Vegetation.js uses to erase ALL trees!)
  for (const hd of CASTLE_DISTRICT_HOUSES) {
    const hy = getTerrainHeight(hd.bx, hd.bz);
    const common = {
      name: hd.name,
      bx: hd.bx,
      by: hy,
      bz: hd.bz,
      rotY: hd.rotY,
      roofColor: hd.roofColor,
      wallColor: hd.wallColor,
      mats,
      collisions,
      interactions,
      doorsList,
      fireLights,
      lightPool,
      smokeEmitters,
      interiorLODs
    };
    if (hd.kind === 'turret') group.add(buildRoundTurretHouse(common));
    else if (hd.kind === 'villa') group.add(buildTwinGableVilla(common));
    else if (hd.kind === 'octagon') group.add(buildOctagonManor(common));
    else if (hd.kind === 'stepped') group.add(buildSteppedTownhouse(common));
    else if (hd.kind === 'courtyard') group.add(buildArchedCourtyardHouse(common));
  }

  // Also check exact bridge approach clearances & remove any excess curb overlap
  const stallDefs = [
    { x: -8.4, z: -6.8, rot: Math.PI * 0.25, col: '#9c3b32' },
    { x: 8.2, z: -7.2, rot: -Math.PI * 0.25, col: '#35608a' },
    { x: 9.4, z: 5.8, rot: -Math.PI * 0.65, col: '#c98e32' },
    { x: -9.2, z: 6.0, rot: Math.PI * 0.62, col: '#3f7348' },
    { x: 2.2, z: 10.6, rot: Math.PI, col: '#844672' }
  ];
  for (const s of stallDefs) {
    const sg = new THREE.Group();
    const sy = getTerrainHeight(s.x, s.z);
    sg.position.set(s.x, sy, s.z);
    sg.rotation.y = s.rot;
    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.05, 1.15), mats.timber);
    counter.position.y = 0.46;
    counter.castShadow = true;
    sg.add(counter);
    for (const px of [-1.35, 1.35]) {
      for (const pz of [-0.5, 0.5]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.35, 0.12), mats.timber);
        post.position.set(px, 1.18, pz);
        sg.add(post);
      }
    }
    const awningMat = new THREE.MeshStandardMaterial({ color: s.col, roughness: 0.9 });
    const awning = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.1, 1.75), awningMat);
    awning.position.set(0, 2.42, 0.05);
    awning.rotation.x = 0.22;
    awning.castShadow = true;
    sg.add(awning);
    // Goods crates
    for (let k = -1; k <= 1; k++) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.5), mats.timber);
      crate.position.set(k * 0.78, 1.05, 0);
      const goods = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), new THREE.MeshStandardMaterial({ color: k === 0 ? '#e39c34' : k < 0 ? '#c93a2b' : '#78ad44', roughness: 0.7 }));
      goods.position.set(k * 0.78, 1.24, 0);
      sg.add(crate, goods);
    }
    group.add(sg);
    collisions.addBox({ cx: s.x, cz: s.z, halfW: 1.48, halfD: 0.62, rotY: s.rot, minY: sy, maxY: sy + 1.4 });
  }

  // 5. PURE HANDCRAFTED ALL-TIMBER ARCHED SUSPENSION BRIDGES (ZERO grey stone blocks underneath!)
  // Clean curved oak-plank deck, slender cross-braced round timber river pilings,
  // curved dark-oak X-braced handrails, carved timber gateway lantern arches, teal/gold banners & iron chains!
  const bannerMatTeal = new THREE.MeshStandardMaterial({ color: '#246d7a', roughness: 0.85, side: THREE.DoubleSide });
  const bannerMatGold = new THREE.MeshStandardMaterial({ color: '#c4963f', roughness: 0.72, side: THREE.DoubleSide });

  for (const br of BRIDGES) {
    const rx = br.x;
    const span = br.halfWidth * 2 + 12.6;
    const bw = br.width;
    const bankY = Math.max(getTerrainHeight(rx - span * 0.52, br.z), getTerrainHeight(rx + span * 0.52, br.z), TOWN_HEIGHT - 0.1);
    const archRise = 2.65;

    const bg = new THREE.Group();
    bg.position.set(rx, 0, br.z);

    const segs = 16;
    const deckHAt = (lx) => {
      const t = lx / (span * 0.5);
      return bankY + (1 - t * t) * archRise;
    };

    // Smooth curved brown-oak plank roadway + laminated timber arch stringers + X-braced wooden railings
    for (let i = 0; i < segs; i++) {
      const x0 = -span * 0.5 + (i / segs) * span;
      const x1 = -span * 0.5 + ((i + 1) / segs) * span;
      const xm = (x0 + x1) * 0.5;
      const y0 = deckHAt(x0);
      const y1 = deckHAt(x1);
      const ym = (y0 + y1) * 0.5;
      const segLen = Math.hypot(x1 - x0, y1 - y0) + 0.12;
      const tilt = Math.atan2(y1 - y0, x1 - x0);

      // Warm oak plank deck
      const plankDeck = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.28, bw), mats.floor);
      plankDeck.position.set(xm, ym - 0.14, 0);
      plankDeck.rotation.z = tilt;
      plankDeck.castShadow = true;
      plankDeck.receiveShadow = true;
      bg.add(plankDeck);

      // Cross plank ribs for realistic handcrafted texture
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, bw - 0.35), mats.timberDark);
      slat.position.set(xm, ym + 0.01, 0);
      slat.rotation.z = tilt;
      bg.add(slat);

      for (const side of [-1, 1]) {
        const edgeZ = side * (bw * 0.5 - 0.18);
        // Dark-oak side arch stringer beam under deck
        const beam = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.08, 0.52, 0.3), mats.timberDark);
        beam.position.set(xm, ym - 0.4, edgeZ);
        beam.rotation.z = tilt;
        beam.castShadow = true;
        bg.add(beam);

        // Smooth top handrail + mid rail
        const topRail = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.08, 0.16, 0.2), mats.timberDark);
        topRail.position.set(xm, ym + 1.12, edgeZ);
        topRail.rotation.z = tilt;
        topRail.castShadow = true;
        bg.add(topRail);

        const midRail = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.08, 0.1, 0.13), mats.timber);
        midRail.position.set(xm, ym + 0.55, edgeZ);
        midRail.rotation.z = tilt;
        bg.add(midRail);

        // Decorative wooden X-bracing inside each railing bay
        const diagA = new THREE.Mesh(new THREE.BoxGeometry(segLen * 1.04, 0.07, 0.08), mats.timber);
        diagA.position.set(xm, ym + 0.58, edgeZ);
        diagA.rotation.z = tilt + 0.54;
        const diagB = new THREE.Mesh(new THREE.BoxGeometry(segLen * 1.04, 0.07, 0.08), mats.timber);
        diagB.position.set(xm, ym + 0.58, edgeZ);
        diagB.rotation.z = tilt - 0.54;
        bg.add(diagA, diagB);

        const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.24, 0.18), mats.timberDark);
        post.position.set(x0, y0 + 0.62, edgeZ);
        post.castShadow = true;
        bg.add(post);
      }
    }

    // Slender cross-braced ROUND BROWN-OAK river pilings (NO massive grey stone piers!)
    for (const px of [-span * 0.26, 0, span * 0.26]) {
      const py = deckHAt(px);
      const pileH = py - WATER_LEVEL + 4.8;
      for (const pz of [-bw * 0.42, bw * 0.42]) {
        const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, pileH, 8), mats.timberDark);
        pile.position.set(px, WATER_LEVEL - 2.4 + pileH * 0.5, pz);
        pile.castShadow = true;
        bg.add(pile);
      }
      // Horizontal oak cross-beam tying each pair of pilings cleanly under the bridge
      const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, bw + 0.1), mats.timberDark);
      crossBeam.position.set(px, py - 0.65, 0);
      bg.add(crossBeam);
      // Diagonal brace X between left & right pilings
      const xBrace = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, bw * 0.96), mats.timber);
      xBrace.position.set(px, WATER_LEVEL + (py - WATER_LEVEL) * 0.42, 0);
      xBrace.rotation.x = 0.52;
      const xBrace2 = xBrace.clone();
      xBrace2.rotation.x = -0.52;
      bg.add(xBrace, xBrace2);
    }

    // Pure carved brown-oak gateway lantern arches at BOTH bridge entrances!
    for (const endSide of [-1, 1]) {
      const px = endSide * (span * 0.48);
      const py = deckHAt(px);
      for (const side of [-1, 1]) {
        const pz = side * (bw * 0.5 + 0.18);
        // Solid heavy dark-oak anchor column embedded cleanly into bank
        const column = new THREE.Mesh(new THREE.BoxGeometry(0.42, 7.6, 0.42), mats.timberDark);
        column.position.set(px, py + 1.2, pz);
        column.castShadow = true;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.62), mats.timber);
        cap.position.set(px, py + 5.05, pz);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.95), mats.iron);
        arm.position.set(px, py + 4.7, pz - side * 0.42);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 7, 7), mats.glassLit);
        lamp.position.set(px, py + 4.35, pz - side * 0.78);
        if (lightPool) {
          lightPool.registerSource({
            position: new THREE.Vector3(rx + px, py + 4.35, br.z + pz - side * 0.78),
            color: '#ffbe66',
            intensity: 3.4,
            distance: 14,
            decay: 1.5,
            kind: 'lantern'
          });
        }
        const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 1.55), side > 0 ? bannerMatTeal : bannerMatGold);
        banner.position.set(px + endSide * 0.32, py + 3.0, pz);
        banner.rotation.y = Math.PI / 2;
        bg.add(column, cap, arm, lamp, banner);
      }
      // Overhead timber arch lintel tying the gateway posts together
      const header = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, bw + 0.95), mats.timberDark);
      header.position.set(px, py + 4.88, 0);
      header.castShadow = true;
      bg.add(header);
    }

    // Swooping iron suspension chains connecting both wooden gateway arches
    for (const side of [-1, 1]) {
      const zOff = side * (bw * 0.5 + 0.18);
      const endX = span * 0.48;
      const endY = deckHAt(endX) + 4.65;
      const midY = bankY + archRise + 1.32;
      const chainCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-endX, endY, zOff),
        new THREE.Vector3(0, midY, zOff),
        new THREE.Vector3(endX, endY, zOff)
      );
      const chainMesh = new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 18, 0.055, 6, false), mats.iron);
      bg.add(chainMesh);
    }

    group.add(bg);

    collisions.addWalkableDeck({
      cx: rx,
      cz: br.z,
      halfW: span * 0.52,
      halfD: bw * 0.5 - 0.15,
      rotY: 0,
      heightFn: (wx) => deckHAt(wx - rx) + 0.02
    });
    for (const side of [-1, 1]) {
      collisions.addBox({
        cx: rx,
        cz: br.z + side * (bw * 0.5 - 0.18),
        halfW: span * 0.48,
        halfD: 0.24,
        minY: bankY - 1,
        maxY: bankY + archRise + 2.5
      });
    }
  }

  // 6. Greenhollow Watermill with Rotating Wooden Waterwheel (refs 5, 7, 8!)
  const millZ = LOCATIONS.watermill.z;
  const millRx = getRiverX(millZ) + getRiverHalfWidth(millZ);
  const millX = millRx + 3.2;
  const millY = Math.max(WATER_LEVEL + 2.2, getTerrainHeight(millX, millZ));
  const millG = new THREE.Group();
  millG.position.set(millX, millY, millZ);
  const mFound = new THREE.Mesh(new THREE.BoxGeometry(8.2, 5.2, 9.2), mats.stone);
  mFound.position.y = -1.2;
  const mBody = new THREE.Mesh(new THREE.BoxGeometry(7.8, 4.6, 8.8), mats.timber);
  mBody.position.y = 3.5;
  mBody.castShadow = true;
  mBody.receiveShadow = true;
  const mRoofL = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.25, 10.0), mats.slate);
  mRoofL.position.set(-2.1, 7.1, 0); mRoofL.rotation.z = 0.62;
  const mRoofR = mRoofL.clone();
  mRoofR.position.x = 2.1; mRoofR.rotation.z = -0.62;
  millG.add(mFound, mBody, mRoofL, mRoofR);

  // Rotating waterwheel facing river (-X side!)
  const wheelGroup = new THREE.Group();
  wheelGroup.userData.dynamic = true;
  wheelGroup.position.set(-4.35, WATER_LEVEL - millY + 1.65, 0);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.16, 7, 20), mats.timber);
  rim.rotation.y = Math.PI / 2;
  wheelGroup.add(rim);
  const rim2 = rim.clone();
  rim2.position.x = -0.95;
  wheelGroup.add(rim2);
  for (let p = 0; p < 12; p++) {
    const a = (p / 12) * Math.PI * 2;
    const paddle = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 0.65), mats.timber);
    paddle.position.set(-0.47, Math.sin(a) * 2.68, Math.cos(a) * 2.68);
    paddle.rotation.x = -a;
    wheelGroup.add(paddle);
    if (p % 2 === 0) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.12, 5.2, 0.12), mats.timber);
      spoke.position.set(-0.47, 0, 0);
      spoke.rotation.x = a;
      wheelGroup.add(spoke);
    }
  }
  millG.add(wheelGroup);
  group.add(millG);
  collisions.addBox({ cx: millX, cz: millZ, halfW: 4.1, halfD: 4.5, minY: millY - 2, maxY: millY + 7 });

  // 7. Two Wooden River Piers & Bobbing Moored Rowboats (clear of bridges!)
  for (const [pz, side] of [[18, 1], [62, -1]]) {
    const prx = getRiverX(pz) + side * (getRiverHalfWidth(pz) - 0.8);
    const py = WATER_LEVEL + 0.55;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.24, 2.4), mats.timber);
    pier.position.set(prx - side * 1.4, py, pz);
    pier.castShadow = true;
    pier.receiveShadow = true;
    group.add(pier);
    for (const px of [-2.0, 2.0]) {
      for (const zOff of [-0.9, 0.9]) {
        const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.8, 6), mats.timber);
        pile.position.set(prx - side * 1.4 + px, WATER_LEVEL - 0.4, pz + zOff);
        group.add(pile);
      }
    }
    // Small wooden rowboat gently floating beside pier
    const boat = new THREE.Group();
    boat.userData.dynamic = true;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.48, 3.2), mats.timber);
    hull.castShadow = true;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.36), mats.timber);
    seat.position.y = 0.2;
    boat.add(hull, seat);
    const bx = prx - side * 4.5;
    boat.position.set(bx, WATER_LEVEL + 0.08, pz + 2.5);
    boat.rotation.y = side * 0.25;
    group.add(boat);
    rowboats.push({ boat, phase: pz * 0.2 });
  }

  // 8. GOLDEN ACRE FARMLANDS — Full PBR Tilled Soil, Split-Rail Fence, Gate Arch & Realistic Crops!
  // Zero wild grass grows inside this compound (excluded inside Vegetation.js isInsideFarmPlot!).
  const fx = LOCATIONS.farmlands.x;
  const fz = LOCATIONS.farmlands.z;
  const fMinX = fx - 16.0, fMaxX = fx + 14.5;
  const fMinZ = fz - 13.5, fMaxZ = fz + 23.5;

  // PBR Tilled Dark Soil (using real mud/dirt normal, roughness & crevice AO maps!)
  const soilMap = textures.mud.map.clone();
  soilMap.needsUpdate = true;
  soilMap.wrapS = soilMap.wrapT = THREE.RepeatWrapping;
  soilMap.repeat.set(5, 6);
  const soilNorm = textures.mud.normalMap.clone();
  soilNorm.needsUpdate = true;
  soilNorm.wrapS = soilNorm.wrapT = THREE.RepeatWrapping;
  soilNorm.repeat.set(5, 6);
  const soilMat = new THREE.MeshStandardMaterial({
    map: soilMap,
    normalMap: soilNorm,
    roughnessMap: textures.mud.roughnessMap,
    aoMap: textures.mud.aoMap,
    aoMapIntensity: 0.9,
    normalScale: new THREE.Vector2(1.85, 1.85),
    color: '#7a5e44',
    roughness: 0.92,
    metalness: 0.02
  });

  // Raised dark tilled earth base covering vegetable & wheat beds cleanly (covers terrain grass!)
  const vegBedW = 19.0, vegBedD = 14.5;
  const vegBedY = getTerrainHeight(fx - 4.0, fz - 5.0);
  const vegBed = new THREE.Mesh(new THREE.BoxGeometry(vegBedW, 0.24, vegBedD), soilMat);
  vegBed.position.set(fx - 4.0, vegBedY + 0.04, fz - 5.0);
  vegBed.receiveShadow = true;
  group.add(vegBed);

  const wheatBedW = 24.5, wheatBedD = 15.0;
  const wheatBedY = getTerrainHeight(fx - 1.5, fz + 14.5);
  const wheatBed = new THREE.Mesh(new THREE.BoxGeometry(wheatBedW, 0.24, wheatBedD), soilMat);
  wheatBed.position.set(fx - 1.5, wheatBedY + 0.04, fz + 14.5);
  wheatBed.receiveShadow = true;
  group.add(wheatBed);

  // PBR Leafy Vegetable Material & Furrowed Ridges with Rosette Cabbages + Orange Carrots
  const cropLeafMat = new THREE.MeshStandardMaterial({
    map: textures.grass.map,
    normalMap: textures.grass.normalMap,
    roughnessMap: textures.grass.roughnessMap,
    aoMap: textures.grass.aoMap,
    aoMapIntensity: 0.85,
    color: '#6fb34a',
    roughness: 0.78
  });
  const cropHeartMat = new THREE.MeshStandardMaterial({
    color: '#9fd46e',
    roughness: 0.72
  });
  const carrotMat = new THREE.MeshStandardMaterial({ color: '#d96b27', roughness: 0.8 });

  const ridgeGeo = new THREE.CylinderGeometry(0.46, 0.62, 16.0, 7);
  ridgeGeo.rotateZ(Math.PI / 2);
  ridgeGeo.scale(1, 0.42, 1.0);
  for (let row = 0; row < 6; row++) {
    const rz = fz - 10.6 + row * 2.2;
    const ry = getTerrainHeight(fx - 4.0, rz) + 0.14;
    const ridge = new THREE.Mesh(ridgeGeo, soilMat);
    ridge.position.set(fx - 4.0, ry + 0.06, rz);
    ridge.receiveShadow = true;
    group.add(ridge);

    const isCarrotRow = row % 2 === 1;
    for (let k = 0; k < 11; k++) {
      const cx = fx - 11.2 + k * 1.44;
      const cy = ry + 0.22;
      if (isCarrotRow) {
        const crown = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.16, 6), carrotMat);
        crown.rotation.x = Math.PI;
        crown.position.set(cx, cy + 0.04, rz);
        group.add(crown);
        for (let l = 0; l < 4; l++) {
          const la = (l / 4) * Math.PI * 2 + k * 0.4;
          const frond = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 4), cropLeafMat);
          frond.position.set(cx + Math.cos(la) * 0.1, cy + 0.22, rz + Math.sin(la) * 0.1);
          frond.rotation.z = Math.cos(la) * 0.42;
          frond.rotation.x = Math.sin(la) * 0.42;
          group.add(frond);
        }
      } else {
        // Multi-leaf rosette cabbage clump
        const heart = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), cropHeartMat);
        heart.scale.set(1.05, 0.78, 1.05);
        heart.position.set(cx, cy + 0.14, rz);
        heart.castShadow = true;
        group.add(heart);
        for (let l = 0; l < 5; l++) {
          const la = (l / 5) * Math.PI * 2 + row * 0.6;
          const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 5), cropLeafMat);
          leaf.scale.set(1.15, 0.42, 0.75);
          leaf.position.set(cx + Math.cos(la) * 0.24, cy + 0.1, rz + Math.sin(la) * 0.24);
          leaf.rotation.y = -la;
          leaf.rotation.z = -0.35;
          group.add(leaf);
        }
      }
    }
  }

  // PBR Golden Wheat Field (textured multi-stalk curving sheaves with plump wheat heads!)
  const wheatMat = new THREE.MeshStandardMaterial({
    map: textures.thatchRoof.map,
    normalMap: textures.thatchRoof.normalMap,
    roughnessMap: textures.thatchRoof.roughnessMap,
    aoMap: textures.thatchRoof.aoMap,
    aoMapIntensity: 0.78,
    color: '#e6c366',
    roughness: 0.84
  });
  const sheafParts = [];
  for (let s = 0; s < 5; s++) {
    const a = (s / 5) * Math.PI * 2;
    const stalk = new THREE.CylinderGeometry(0.018, 0.028, 0.96, 4);
    stalk.translate(Math.cos(a) * 0.06, 0.48, Math.sin(a) * 0.06);
    stalk.rotateZ(Math.cos(a) * 0.18);
    stalk.rotateX(Math.sin(a) * 0.18);
    sheafParts.push(stalk);
    const head = new THREE.CylinderGeometry(0.048, 0.032, 0.28, 5);
    head.translate(Math.cos(a) * 0.21, 0.95, Math.sin(a) * 0.21);
    head.rotateZ(Math.cos(a) * 0.28);
    head.rotateX(Math.sin(a) * 0.28);
    sheafParts.push(head);
  }
  const mergeParts = (arr) => {
    let vt = 0, it = 0;
    for (const g of arr) { vt += g.attributes.position.count; it += g.index ? g.index.count : g.attributes.position.count; }
    const p = new Float32Array(vt * 3), n = new Float32Array(vt * 3), u = new Float32Array(vt * 2), idx = new Uint32Array(it);
    let vo = 0, io = 0;
    for (const g of arr) {
      p.set(g.attributes.position.array, vo * 3);
      n.set(g.attributes.normal.array, vo * 3);
      u.set(g.attributes.uv.array, vo * 2);
      if (g.index) { for (let i = 0; i < g.index.count; i++) idx[io + i] = g.index.array[i] + vo; io += g.index.count; }
      else { for (let i = 0; i < g.attributes.position.count; i++) idx[io + i] = vo + i; io += g.attributes.position.count; }
      vo += g.attributes.position.count;
      g.dispose();
    }
    const mg = new THREE.BufferGeometry();
    mg.setAttribute('position', new THREE.BufferAttribute(p, 3));
    mg.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    mg.setAttribute('uv', new THREE.BufferAttribute(u, 2));
    mg.setIndex(new THREE.BufferAttribute(idx, 1));
    return mg;
  };
  const wheatGeo = mergeParts(sheafParts);
  const wheatCount = 360;
  const wMesh = new THREE.InstancedMesh(wheatGeo, wheatMat, wheatCount);
  wMesh.castShadow = false;
  wMesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const wCol = new THREE.Color();
  for (let i = 0; i < wheatCount; i++) {
    const colIdx = i % 24;
    const rowIdx = Math.floor(i / 24);
    const wx = fx - 12.6 + colIdx * 0.96 + (Math.random() - 0.5) * 0.34;
    const wz = fz + 8.0 + rowIdx * 0.92 + (Math.random() - 0.5) * 0.34;
    dummy.position.set(wx, getTerrainHeight(wx, wz) + 0.14, wz);
    dummy.rotation.set((Math.random() - 0.5) * 0.12, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.12);
    const sc = 0.85 + Math.random() * 0.42;
    dummy.scale.set(sc, sc * (0.9 + Math.random() * 0.25), sc);
    dummy.updateMatrix();
    wMesh.setMatrixAt(i, dummy.matrix);
    wCol.setRGB(0.92 + Math.random() * 0.14, 0.85 + Math.random() * 0.15, 0.72 + Math.random() * 0.16);
    wMesh.setColorAt(i, wCol);
  }
  wMesh.instanceMatrix.needsUpdate = true;
  if (wMesh.instanceColor) wMesh.instanceColor.needsUpdate = true;
  group.add(wMesh);

  // PROPER ENCLOSED PBR SPLIT-RAIL FARM FENCE (stone footings, dark-wood posts, 3 rails & arched entry gate!)
  const fenceWoodMat = new THREE.MeshPhysicalMaterial({
    map: textures.darkWood.map,
    normalMap: textures.darkWood.normalMap,
    roughnessMap: textures.darkWood.roughnessMap,
    aoMap: textures.darkWood.aoMap,
    aoMapIntensity: 0.9,
    normalScale: new THREE.Vector2(1.5, 1.5),
    color: '#9c7852',
    roughness: 0.88
  });
  const addFenceSpan = (x1, z1, x2, z2) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const mx = (x1 + x2) * 0.5;
    const mz = (z1 + z2) * 0.5;
    const rotY = Math.atan2(x2 - x1, z2 - z1);
    const my = getTerrainHeight(mx, mz);
    const steps = Math.max(1, Math.round(len / 3.2));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = x1 + (x2 - x1) * t;
      const pz = z1 + (z2 - z1) * t;
      const py = getTerrainHeight(px, pz);
      // Stone collar footing
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.22, 6), mats.stone);
      foot.position.set(px, py + 0.08, pz);
      group.add(foot);
      // Weathered timber fence post
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.48, 0.18), fenceWoodMat);
      post.position.set(px, py + 0.74, pz);
      post.castShadow = true;
      post.receiveShadow = true;
      group.add(post);
      // Pyramid rain cap
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.12, 4), fenceWoodMat);
      cap.rotation.y = Math.PI / 4;
      cap.position.set(px, py + 1.52, pz);
      group.add(cap);
    }
    // Three sturdy horizontal rails + solid collider!
    for (const ry of [0.42, 0.84, 1.24]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.11, len), fenceWoodMat);
      rail.position.set(mx, my + ry, mz);
      rail.rotation.y = rotY;
      rail.castShadow = true;
      group.add(rail);
    }
    collisions.addBox({ cx: mx, cz: mz, halfW: 0.2, halfD: len * 0.5, rotY, minY: my, maxY: my + 1.45 });
  };

  // Perimeter fence leaving a wide 4.2m walkable arched entry gate on the West side (facing Bram's farmhouse!)
  addFenceSpan(fMinX, fMinZ, fMaxX, fMinZ); // North
  addFenceSpan(fMaxX, fMinZ, fMaxX, fMaxZ); // East
  addFenceSpan(fMaxX, fMaxZ, fMinX, fMaxZ); // South
  addFenceSpan(fMinX, fMinZ, fMinX, fz - 2.2); // West-North segment
  addFenceSpan(fMinX, fz + 2.0, fMinX, fMaxZ); // West-South segment

  // Rustic wooden Farm Entry Gate Arch & Hanging Lantern!
  const gateY = getTerrainHeight(fMinX, fz - 0.1);
  for (const gz of [fz - 2.2, fz + 2.0]) {
    const gp = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.15, 0.28), fenceWoodMat);
    gp.position.set(fMinX, gateY + 1.58, gz);
    gp.castShadow = true;
    group.add(gp);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 4.9), fenceWoodMat);
  beam.position.set(fMinX, gateY + 3.05, fz - 0.1);
  beam.castShadow = true;
  group.add(beam);
  const gLantern = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.22), mats.glassLit);
  gLantern.position.set(fMinX - 0.18, gateY + 2.65, fz - 0.1);
  group.add(gLantern);
  if (lightPool) {
    lightPool.registerSource({
      position: new THREE.Vector3(fMinX - 0.2, gateY + 2.65, fz - 0.1),
      color: '#ffbe6b', intensity: 4.5, distance: 14, decay: 1.4, kind: 'lantern'
    });
  }

  // PBR Round Haystacks & Stacked Straw Bales inside the farm yard
  const hayPBRMat = new THREE.MeshStandardMaterial({
    map: textures.thatchRoof.map,
    normalMap: textures.thatchRoof.normalMap,
    roughnessMap: textures.thatchRoof.roughnessMap,
    aoMap: textures.thatchRoof.aoMap,
    aoMapIntensity: 0.85,
    color: '#d8b664',
    roughness: 0.94
  });
  for (const [hx, hz] of [[fx + 9.5, fz - 4.0], [fx + 10.5, fz + 1.2], [fx + 10.0, fz + 16.5]]) {
    const hy = getTerrainHeight(hx, hz);
    const hStack = new THREE.Mesh(new THREE.ConeGeometry(1.55, 2.25, 12), hayPBRMat);
    hStack.position.set(hx, hy + 1.08, hz);
    hStack.castShadow = true;
    hStack.receiveShadow = true;
    const band = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.05, 6, 16), fenceWoodMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(hx, hy + 0.72, hz);
    group.add(hStack, band);
    collisions.addCylinder(hx, hz, 1.4, hy, hy + 2.2);
  }

  // 9. Crossroad Wooden Signposts guiding players organically!
  const addSignpost = (sx, sz, rotY) => {
    const sy = getTerrainHeight(sx, sz);
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    sg.rotation.y = rotY;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.7, 6), mats.timber);
    post.position.y = 1.35;
    sg.add(post);
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.24, 0.08), mats.timber);
    b1.position.set(0.55, 2.35, 0);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.24, 0.08), mats.timber);
    b2.position.set(-0.48, 2.0, 0.08);
    b2.rotation.y = Math.PI * 0.35;
    sg.add(b1, b2);
    group.add(sg);
    collisions.addCylinder(sx, sz, 0.2, sy, sy + 2.8);
  };
  addSignpost(12, 12, 0.4);
  addSignpost(-10, -28, 1.1);
  addSignpost(44, -18, 0.2);

  // Build ALL chimney smoke puffs across the whole village as ONE single GPU Points draw call!
  const smokeTotal = smokeEmitters.length * 5;
  const smOrigin = new Float32Array(smokeTotal * 3);
  const smPhase = new Float32Array(smokeTotal);
  let si = 0;
  for (const em of smokeEmitters) {
    for (let k = 0; k < 5; k++) {
      smOrigin[si * 3] = em.x;
      smOrigin[si * 3 + 1] = em.y;
      smOrigin[si * 3 + 2] = em.z;
      smPhase[si] = k * 0.2 + Math.random() * 0.1;
      si++;
    }
  }
  const smGeo = new THREE.BufferGeometry();
  smGeo.setAttribute('position', new THREE.BufferAttribute(smOrigin, 3));
  smGeo.setAttribute('aPhase', new THREE.BufferAttribute(smPhase, 1));
  smGeo.computeBoundingSphere();
  if (smGeo.boundingSphere) smGeo.boundingSphere.radius += 16;

  const smokeUniforms = {
    uTime: { value: 0 },
    uMap: { value: textures.particleSoft }
  };
  const smMat = new THREE.ShaderMaterial({
    uniforms: smokeUniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float uTime;
      attribute float aPhase;
      varying float vAlpha;
      void main() {
        float c = fract(uTime * 0.18 + aPhase);
        vec3 p = position;
        p.x += c * 2.8 + sin(uTime * 0.8 + aPhase * 8.0) * 0.4;
        p.y += c * 8.5;
        p.z += c * 1.4;
        vAlpha = sin(c * 3.14159) * 0.26;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp((1.2 + c * 3.8) * 320.0 / max(1.0, -mv.z), 3.0, 96.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      varying float vAlpha;
      void main() {
        vec4 t = texture2D(uMap, gl_PointCoord);
        gl_FragColor = vec4(0.78, 0.80, 0.81, t.a * vAlpha);
      }
    `
  });
  const smokePoints = new THREE.Points(smGeo, smMat);
  smokePoints.userData.dynamic = true;
  smokePoints.name = 'greenhollow_smoke';
  group.add(smokePoints);

  // Batch static town geometry & each building's interior group by material (cuts ~500+ draw calls -> ~35!)
  const skipSet = new Set();
  for (let i = 0; i < interiorLODs.length; i++) {
    skipSet.add(interiorLODs[i].group);
    batchStaticMeshes(interiorLODs[i].group);
  }
  for (let i = 0; i < fireLights.length; i++) {
    fireLights[i].flame.userData.dynamic = true;
  }
  for (let i = 0; i < doorsList.length; i++) {
    if (doorsList[i].pivots) {
      doorsList[i].pivots.forEach((p) => { p.userData.dynamic = true; });
    }
  }
  const savedTownDraws = batchStaticMeshes(group, skipSet);

  let interiorCullAccum = 1.0;

  return {
    group,
    doorsList,
    interiorLODs,
    savedTownDraws,
    setWetness(wet) {
      mats.stone.roughness = 0.9 - wet * 0.42;
      mats.stone.metalness = wet * 0.08;
      mats.stone.clearcoat = wet * 0.72;
      mats.slate.roughness = 0.82 - wet * 0.46;
      mats.slate.metalness = wet * 0.14;
      mats.slate.clearcoat = wet * 0.85;
      mats.thatch.roughness = 0.96 - wet * 0.24;
      mats.woodWall.roughness = 0.86 - wet * 0.34;
      mats.woodWall.clearcoat = wet * 0.56;
      mats.timber.roughness = 0.84 - wet * 0.34;
      mats.timber.clearcoat = wet * 0.54;
      mats.timberDark.roughness = 0.88 - wet * 0.36;
      mats.timberDark.clearcoat = wet * 0.58;
    },
    update(time, dt, skyState, camPos, interiorDist = 38, gameHour = null) {
      smokeUniforms.uTime.value = time;
      // Live Clock Tower hands synced smoothly to the in-game day/night hour (clockwise from both sides!)
      const hVal = gameHour != null ? gameHour : 9.0;
      const hr12 = ((hVal % 12) + 12) % 12;
      const minVal = (hVal - Math.floor(hVal)) * 60;
      const hourAngle = -(hr12 / 12) * Math.PI * 2;
      const minAngle = -(minVal / 60) * Math.PI * 2;
      const secAngle = -((time % 60) / 60) * Math.PI * 2;
      for (let i = 0; i < clockHands.length; i++) {
        clockHands[i].hourPivot.rotation.z = hourAngle;
        clockHands[i].minPivot.rotation.z = minAngle;
        clockHands[i].secPivot.rotation.z = secAngle;
      }
      // Animate swinging doors
      for (let i = 0; i < doorsList.length; i++) doorsList[i].update(dt);
      // Spin waterwheel steadily!
      wheelGroup.rotation.x -= dt * 0.85;
      // Gently bob moored rowboats
      for (let i = 0; i < rowboats.length; i++) {
        const rb = rowboats[i];
        rb.boat.position.y = WATER_LEVEL + 0.08 + Math.sin(time * 1.4 + rb.phase) * 0.08;
        rb.boat.rotation.z = Math.sin(time * 1.1 + rb.phase) * 0.04;
      }
      // Gentle organic pulse (shader drives realistic turbulent flame licking!)
      for (let i = 0; i < fireLights.length; i++) {
        const fl = fireLights[i];
        fl.flame.scale.y = 0.96 + Math.sin(time * 8 + fl.phase) * 0.05;
      }
      // Emissive window glow synced cleanly to sunset/night (actual PointLights handled by LightPoolManager!)
      mats.glassLit.emissiveIntensity = 0.18 + skyState.lanternGlow * 1.35;
      // Update ultra-realistic fountain GLSL shader & crown crystal gently!
      fountainUniforms.uTime.value = time;
      fountainUniforms.uSunDir.value.copy(skyState.sunDir);
      fountainUniforms.uSkyHorizon.value.copy(skyState.horizonColor);
      fountainUniforms.uSkyZenith.value.copy(skyState.zenithColor);
      crownGem.rotation.y = time * 1.1;
      crownGem.position.y = 4.18 + Math.sin(time * 2.2) * 0.04;

      // Interior Prop LOD Culling (throttled ~5Hz so CPU cost is near zero!)
      if (camPos) {
        interiorCullAccum += dt;
        if (interiorCullAccum > 0.2) {
          interiorCullAccum = 0;
          const dSqMax = interiorDist * interiorDist;
          for (let i = 0; i < interiorLODs.length; i++) {
            const it = interiorLODs[i];
            it.group.visible = camPos.distanceToSquared(it.pos) < dSqMax;
          }
        }
      }
    }
  };
}
