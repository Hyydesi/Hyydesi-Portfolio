/**
 * The one WebGL renderer behind every voxel mark on the page (VoxelMark).
 * Browsers allow only a handful of live WebGL contexts, so rather than one per
 * tile, a single off-screen renderer draws whichever model is asked for and
 * the tile copies the frame onto its own 2D canvas.
 *
 * three.js and the models (`/assets/tools/voxels.json`) are fetched the first
 * time a mark is asked for, so a page that never shows one doesn't pay for
 * them.
 *
 * The look matches the posters rendered offline from the same data: rounded
 * voxels, a soft key light from the top left with soft shadows, seen from a
 * little above and to the right.
 */

import type * as THREE_NS from "three";

type Three = typeof THREE_NS;

type ModelData = { palette: string[]; voxels: number[] };

export type Model = {
  group: THREE_NS.Group;
  center: THREE_NS.Vector3;
  radius: number;
  /**
   * The model's box in the frame at rest, as fractions of it, with a margin
   * round it — measured once, from the first frame drawn.
   */
  crop?: { x: number; y: number; w: number; h: number };
};

/** Seen from 34° to the right and 20° above, through a long lens. */
const AZIMUTH = 34;
const ELEVATION = 20;
const FOV = 18;
/** The margin kept round the model's box, as a share of its longer side (as the posters). */
export const CROP_PAD = 0.08;

class Stage {
  private models = new Map<string, Promise<Model>>();
  private data: Promise<Record<string, ModelData>>;
  private renderer: THREE_NS.WebGLRenderer;
  private scene: THREE_NS.Scene;
  private camera: THREE_NS.PerspectiveCamera;
  private shown: THREE_NS.Group | null = null;
  private geometry: THREE_NS.BufferGeometry;

  constructor(
    private three: Three,
    RoundedBox: new (...args: number[]) => THREE_NS.BufferGeometry,
  ) {
    const T = three;
    this.data = fetch("/assets/tools/voxels.json").then((r) => r.json());
    this.renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.outputColorSpace = T.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.renderer.setClearColor(0x000000, 0);

    this.scene = new T.Scene();
    this.scene.add(new T.HemisphereLight(0xffffff, 0xb8b8c8, 1.55));
    const key = new T.DirectionalLight(0xffffff, 2.1);
    key.position.set(-4, 7, 9);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 0.1, far: 80 });
    key.shadow.radius = 4;
    key.shadow.bias = -0.0008;
    this.scene.add(key);
    const fill = new T.DirectionalLight(0xffffff, 0.45);
    fill.position.set(6, -1, 3);
    this.scene.add(fill);

    this.camera = new T.PerspectiveCamera(FOV, 1, 0.1, 500);
    this.geometry = new RoundedBox(0.97, 0.97, 0.97, 3, 0.13);
  }

  model(slug: string) {
    let model = this.models.get(slug);
    if (!model) {
      model = this.data.then((all) => this.build(all[slug]));
      this.models.set(slug, model);
    }
    return model;
  }

  private build({ palette, voxels }: ModelData): Model {
    const T = this.three;
    const group = new T.Group();
    const byColour = new Map<number, number[]>();
    for (let i = 0; i < voxels.length; i += 4) {
      const list = byColour.get(voxels[i + 3]) ?? [];
      list.push(voxels[i], voxels[i + 1], voxels[i + 2]);
      byColour.set(voxels[i + 3], list);
    }
    const matrix = new T.Matrix4();
    for (const [colour, list] of byColour) {
      const material = new T.MeshStandardMaterial({
        color: new T.Color(palette[colour]),
        roughness: 0.72,
        metalness: 0,
      });
      const mesh = new T.InstancedMesh(this.geometry, material, list.length / 3);
      for (let i = 0; i < list.length; i += 3) {
        mesh.setMatrixAt(i / 3, matrix.makeTranslation(list[i], list[i + 1], list[i + 2]));
      }
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
    const sphere = new T.Box3().setFromObject(group).getBoundingSphere(new T.Sphere());
    return { group, center: sphere.center, radius: sphere.radius };
  }

  /**
   * Draws `model` turned by `yaw` and tipped by `pitch` (degrees) into a
   * square `size` pixels across, and hands back the frame.
   */
  draw(model: Model, size: number, yaw = 0, pitch = 0) {
    if (this.shown !== model.group) {
      if (this.shown) this.scene.remove(this.shown);
      this.scene.add(model.group);
      this.shown = model.group;
    }
    model.group.rotation.set((pitch * Math.PI) / 180, (yaw * Math.PI) / 180, 0);

    const az = (AZIMUTH * Math.PI) / 180;
    const el = (ELEVATION * Math.PI) / 180;
    const dist = (model.radius / Math.sin((FOV / 2) * (Math.PI / 180))) * 0.98;
    const { x, y, z } = model.center;
    this.camera.position.set(
      x + dist * Math.cos(el) * Math.sin(az),
      y + dist * Math.sin(el),
      z + dist * Math.cos(el) * Math.cos(az),
    );
    this.camera.lookAt(model.center);

    const canvas = this.renderer.domElement;
    if (canvas.width !== size || canvas.height !== size) this.renderer.setSize(size, size, false);
    this.renderer.render(this.scene, this.camera);
    if (!model.crop) model.crop = measure(canvas);
    return canvas;
  }
}

/** The opaque box of a frame, with CROP_PAD round it, kept inside the frame. */
function measure(frame: HTMLCanvasElement) {
  const probe = document.createElement("canvas");
  const n = 160;
  probe.width = probe.height = n;
  const ctx = probe.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { x: 0, y: 0, w: 1, h: 1 };
  ctx.drawImage(frame, 0, 0, n, n);
  const alpha = ctx.getImageData(0, 0, n, n).data;
  let [l, t, r, b] = [n, n, 0, 0];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (alpha[(y * n + x) * 4 + 3] < 8) continue;
      l = Math.min(l, x);
      t = Math.min(t, y);
      r = Math.max(r, x + 1);
      b = Math.max(b, y + 1);
    }
  }
  if (r <= l || b <= t) return { x: 0, y: 0, w: 1, h: 1 };
  const pad = CROP_PAD * Math.max(r - l, b - t);
  l = Math.max(0, l - pad);
  t = Math.max(0, t - pad);
  r = Math.min(n, r + pad);
  b = Math.min(n, b + pad);
  return { x: l / n, y: t / n, w: (r - l) / n, h: (b - t) / n };
}

let stage: Promise<Stage> | null = null;

export function voxelStage() {
  stage ??= Promise.all([
    import("three"),
    import("three/examples/jsm/geometries/RoundedBoxGeometry.js"),
  ]).then(
    ([three, { RoundedBoxGeometry }]) =>
      new Stage(three, RoundedBoxGeometry as unknown as new (...args: number[]) => THREE_NS.BufferGeometry),
  );
  return stage;
}
