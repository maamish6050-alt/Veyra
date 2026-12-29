// Subtle Cinematic Weather-Reactive Color Grading ShaderPass
// Runs right between UnrealBloomPass and OutputPass (ZERO duplicate tone mapping!).
// Adjusts natural saturation, micro-contrast, subtle weather temperature balance, and soft vignette.

import * as THREE from 'three';

export const ColorGradingShader = {
  uniforms: {
    tDiffuse: { value: null },
    uSaturation: { value: 1.04 },
    uContrast: { value: 1.04 },
    uTint: { value: new THREE.Vector3(1.02, 1.0, 0.97) },
    uVignette: { value: 0.22 },
    uLightning: { value: 0.0 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uSaturation;
    uniform float uContrast;
    uniform vec3 uTint;
    uniform float uVignette;
    uniform float uLightning;
    varying vec2 vUv;

    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = tex.rgb;

      // Subtle weather temperature tint
      col *= uTint;

      // Brief crisp cool-white lightning highlight
      col += vec3(0.08, 0.10, 0.14) * uLightning;

      // Natural luminance-preserving saturation
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);

      // Gentle linear contrast around mid-grey (preserves shadow & highlight detail!)
      col = max(vec3(0.0), (col - 0.18) * uContrast + 0.18);

      // Soft cinematic lens vignette
      vec2 d = vUv - 0.5;
      float vig = 1.0 - dot(d, d) * uVignette;
      col *= clamp(vig, 0.72, 1.0);

      gl_FragColor = vec4(col, tex.a);
    }
  `
};
