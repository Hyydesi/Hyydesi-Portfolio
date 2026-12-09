/**
 * The stone at the heart's centre: a chipped, faceted rock (a convex hull of
 * scattered points on a tall, pointed ellipsoid, so every face is a flat
 * chip) in orange glass, its facets flashing as it turns. It carries the beat's light: its own glow and a
 * warm point light that lights the heart's inner wall from inside.
 */

import type * as THREE_NS from "three";
import type { ConvexGeometry as ConvexGeometryT } from "three/examples/jsm/geometries/ConvexGeometry.js";

/** Where it sits, in the heart's model units: in the ventricles, clear of the walls. */
export const STONE_AT: [number, number, number] = [0.15, -0.6, 0.18];

/** Small, repeatable random numbers, so the stone is the same on every visit. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeHeartStone(
  T: typeof THREE_NS,
  ConvexGeometry: typeof ConvexGeometryT,
) {
  const rand = seeded(7);
  const points: THREE_NS.Vector3[] = [];
  for (let i = 0; i < 26; i++) {
    const y = rand() * 2 - 1;
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(1 - y * y) * (0.78 + rand() * 0.22);
    // Tall and pointed at both ends, a little flat front to back.
    points.push(
      new T.Vector3(Math.cos(a) * r * 0.32, y * 0.5, Math.sin(a) * r * 0.26),
    );
  }
  points.push(
    new T.Vector3(0.02, 0.6, 0.01),
    new T.Vector3(-0.03, -0.55, 0.02),
  );
  const geometry = new ConvexGeometry(points);

  // Orange glass: a deep amber body, mirror-smooth facets with a rainbow
  // sheen, light gathered in the middle and darker at the rims (as glass
  // looks when lit from inside), and facets that flash as it turns.
  const uniforms = { uTime: { value: 0 } };
  const material = new T.MeshPhysicalMaterial({
    color: 0xd9581a,
    emissive: 0xff6a1a,
    emissiveIntensity: 0.3,
    roughness: 0.03,
    metalness: 0,
    ior: 1.8,
    specularIntensity: 1,
    specularColor: 0xffffff,
    clearcoat: 1,
    clearcoatRoughness: 0,
    iridescence: 0.8,
    iridescenceIOR: 1.6,
    envMapIntensity: 3,
    flatShading: true,
  });
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uTime;")
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        { float rim=pow(1.0-abs(dot(normal,normalize(vViewPosition))),2.0);
          totalEmissiveRadiance*=1.0-0.75*rim;
          float h=fract(sin(dot(floor(normal*6.0),vec3(12.9898,78.233,37.719)))*43758.5453);
          float flash=pow(max(0.0,sin(uTime*2.6+h*40.0)),28.0);
          totalEmissiveRadiance+=vec3(1.0,0.93,0.82)*flash*1.6; }`,
      );
  };
  const mesh = new T.Mesh(geometry, material);
  mesh.position.set(...STONE_AT);
  mesh.rotation.set(0.15, 0.4, -0.2);
  mesh.scale.setScalar(0.8);

  const light = new T.PointLight(0xff7a2a, 0, 3.5, 1.4);
  light.position.set(...STONE_AT);

  return { mesh, light, geometry, material, uniforms };
}
