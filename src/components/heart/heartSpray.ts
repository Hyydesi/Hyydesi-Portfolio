/**
 * The spurt a click on the heart sets off, in pixels: from each of the five
 * open ends (three on top, two on the right) a jet of orange shoots out, arcs over and falls away,
 * drawn as square cells snapped to the same screen grid as the pointer's
 * pixel window, so the liquid reads as pixel art over the glass heart.
 *
 * Each drop is one cell. Many of them, close together, make a stream a few
 * cells wide; the colour runs from amber at the openings through orange to a
 * deep red-orange as it falls, a few cells catch the light, and at the end of
 * its life the stream breaks up cell by cell rather than fading.
 *
 * The drops live in the scene, not in the turning heart, so a stream keeps
 * its arc once it has left.
 */

import type * as THREE_NS from "three";
import { openings } from "./heartField";

/** Drops per opening per spurt, how long a spurt pours, and how long a drop lasts. */
const PER_OPENING = 220;
const POUR = 0.7;
const LIFE = [1.2, 1.8] as const;
const MAX = PER_OPENING * openings.length * 2;
/** How hard the drops leave, how much they scatter, how wide a stream starts, and how hard they fall. */
const SPEED = [2.4, 3.0] as const;
const SPREAD = 0.05;
const WIDTH = 0.035;
const GRAVITY = 6.5;

const vertexShader = /* glsl */ `
attribute float aAge, aLife, aSeed;
uniform vec2 uRes;
uniform float uPx;
varying float vT, vSeed;
void main() {
  float t = aAge / aLife;
  vT = t; vSeed = aSeed;
  vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  // Snap to the centre of a grid cell, in drawing-buffer pixels.
  vec2 px = (clip.xy / clip.w * 0.5 + 0.5) * uRes;
  px = (floor(px / uPx) + 0.5) * uPx;
  gl_Position = vec4((px / uRes * 2.0 - 1.0) * clip.w, clip.z, clip.w);
  gl_PointSize = step(0.0, aAge) * step(t, 1.0) * uPx;
}`;

const fragmentShader = /* glsl */ `
varying float vT, vSeed;
void main() {
  // Breaks up cell by cell towards the end.
  if (vSeed < smoothstep(0.6, 1.0, vT)) discard;
  float k = clamp(vT * 1.15 + (vSeed - 0.5) * 0.3, 0.0, 1.0);
  vec3 col = mix(vec3(1.0, 0.68, 0.22), vec3(1.0, 0.4, 0.07), smoothstep(0.0, 0.45, k));
  col = mix(col, vec3(0.82, 0.14, 0.05), smoothstep(0.45, 1.0, k));
  col *= 0.9 + 0.2 * fract(vSeed * 13.7);
  // a few cells catch the light
  col = mix(col, vec3(1.0, 0.93, 0.8), step(0.96, fract(vSeed * 71.3)) * (1.0 - vT));
  gl_FragColor = vec4(col, 1.0);
}`;

export function makeHeartSpray(T: typeof THREE_NS) {
  const pos = new Float32Array(MAX * 3);
  const vel = new Float32Array(MAX * 3);
  const off = new Float32Array(MAX * 3);
  const age = new Float32Array(MAX).fill(99);
  const life = new Float32Array(MAX).fill(1);
  const seed = new Float32Array(MAX);
  /** Which opening a waiting drop leaves from, so it rides with the heart until it goes. */
  const from = new Int8Array(MAX);

  const geometry = new T.BufferGeometry();
  const dynamic = (a: Float32Array, n: number) =>
    new T.BufferAttribute(a, n).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("position", dynamic(pos, 3));
  geometry.setAttribute("aAge", dynamic(age, 1));
  geometry.setAttribute("aLife", dynamic(life, 1));
  geometry.setAttribute("aSeed", dynamic(seed, 1));

  const uniforms = {
    uRes: { value: new T.Vector2(1, 1) },
    uPx: { value: 8 },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    // Pixel art over the glass: drawn on top, never hidden behind the heart.
    // (Transparent, so it is drawn after the glass rather than before it,
    // where the glass would cover and blur it.)
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const points = new T.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 2;
  points.visible = false;

  let head = 0;
  let live = false;
  const at = new T.Vector3();
  const dir = new T.Vector3();

  /** The pixel grid, in drawing-buffer pixels: its cell and the buffer's size. */
  const setGrid = (px: number, width: number, height: number) => {
    uniforms.uPx.value = px;
    uniforms.uRes.value.set(width, height);
  };

  /** Start a spurt from the heart as `heart` (its group) stands now. */
  const emit = (heart: THREE_NS.Object3D) => {
    heart.updateWorldMatrix(true, false);
    openings.forEach((o, which) => {
      dir.copy(o.dir).transformDirection(heart.matrixWorld);
      // One push per opening; drops after it follow the same arc (so they
      // run together as a stream), a little weaker as the spurt runs out.
      const push = SPEED[0] + Math.random() * (SPEED[1] - SPEED[0]);
      for (let k = 0; k < PER_OPENING; k++) {
        const i = head;
        head = (head + 1) % MAX;
        const speed =
          push *
          (1 - 0.3 * (k / PER_OPENING)) *
          (1 + (Math.random() - 0.5) * 0.06);
        for (let c = 0; c < 3; c++) {
          vel[i * 3 + c] =
            [dir.x, dir.y, dir.z][c] * speed + (Math.random() - 0.5) * SPREAD;
          off[i * 3 + c] = (Math.random() - 0.5) * WIDTH;
        }
        age[i] = -(k / PER_OPENING) * POUR;
        life[i] = LIFE[0] + Math.random() * (LIFE[1] - LIFE[0]);
        seed[i] = Math.random();
        from[i] = which;
      }
    });
    live = true;
    points.visible = true;
    geometry.attributes.aLife.needsUpdate = true;
    geometry.attributes.aSeed.needsUpdate = true;
  };

  const update = (dt: number, heart: THREE_NS.Object3D) => {
    if (!live) return;
    let any = false;
    for (let i = 0; i < MAX; i++) {
      const a = age[i];
      if (a > life[i]) continue;
      any = true;
      age[i] = a + dt;
      if (a < 0) {
        // Waiting its turn: held at its opening, riding with the heart.
        at.copy(openings[from[i]].at);
        heart.localToWorld(at);
        pos[i * 3] = at.x + off[i * 3];
        pos[i * 3 + 1] = at.y + off[i * 3 + 1];
        pos[i * 3 + 2] = at.z + off[i * 3 + 2];
        continue;
      }
      vel[i * 3 + 1] -= GRAVITY * dt;
      pos[i * 3] += vel[i * 3] * dt;
      pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
      pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
    }
    live = any;
    points.visible = any;
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.aAge.needsUpdate = true;
  };

  const dispose = () => {
    geometry.dispose();
    material.dispose();
  };

  return { mesh: points, setGrid, emit, update, dispose };
}
