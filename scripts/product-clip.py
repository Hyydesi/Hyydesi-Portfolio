"""
One recording made ready for a plate on /work/product-design.

    python scripts/product-clip.py <recording> --name surfcash-badge --kind phone --speed 1.7
    python scripts/product-clip.py Scene-1.mp4 --name surfcash-site --kind film --inpaint 1060,660,146,48

writes, in public/assets/works/product:

    <name>.mp4      the plate for wider windows, 860 across
    <name>-sm.mp4   the same for phones, 600 across
    <name>.webp     its first frame, shown until the clip plays

and prints the entry to add to `productFlows` (src/data/projects.ts).

Each file is the whole plate (573.18 × 374 in Figma, Product Design 646:45803)
with the plate's ground, #f8f8f8, painted in — not a clip with a transparent
ground laid over it. That is what lets one H.264 file play everywhere: in
every browser, in the browsers inside Instagram, Facebook or Zalo, and on
older or slower phones, decoded by the phone's own hardware, at about half
the weight of a clip carrying transparency (WebM VP9 alpha for Chrome, HEVC
alpha for Safari). The price: a different plate colour means making the files
again.

`--kind phone` is a phone recorded on a still, plain ground (flat, or a slight
gradient), the phone itself not moving. The ground is fitted as a smooth
surface from what the clip shows round the phone, the phone's silhouette is
everything the ground doesn't reach, and its rim is unmixed against the
ground so its edge stays soft. Off the phone, what is lighter than the ground
is kept and what is darker is kept as shadow (the tap dot and its shadow).
The phone is then scaled and placed where Figma stands the first one: 322.82
tall, its top 28.88 down, centred across — so every phone lines up, however
each recording framed it.

`--kind film` is a recording of a site, set in the plate as Figma frames it:
498 × 295 at 38,39, its corners rounded 8, with a light shadow under it. `--inpaint x,y,w,h` paints a box
of the recording (in its own pixels) out from its surroundings, frame by
frame: a tool's badge in a corner, say, over a plain ground.

`--speed` plays the recording that much faster (1.7 for the Surfcash flows).
Everything comes out at 30 frames a second, without sound.

Needs numpy, opencv-python-headless, pillow and imageio-ffmpeg (which brings
its own ffmpeg), e.g. in a venv:

    python3 -m venv .venv-clips && .venv-clips/bin/pip install numpy opencv-python-headless pillow imageio-ffmpeg
"""

import argparse
import re
import subprocess
import sys
from pathlib import Path

import cv2
import imageio_ffmpeg
import numpy as np
from PIL import Image

FF = imageio_ffmpeg.get_ffmpeg_exe()
OUT = Path(__file__).resolve().parent.parent / "public" / "assets" / "works" / "product"

# The plate, and what goes in it, in Figma's units.
CARD_W, CARD_H = 573.18, 374
GROUND = np.array([248, 248, 248], np.float32)
PHONE_TOP, PHONE_H, PHONE_CX = 28.88, 322.82, 286.17
FILM_BOX, FILM_RADIUS = (38, 39, 498, 295), 8
# A light shadow under the framed site: dropped this far, this soft (the
# blur's sigma), this dark at its heart.
FILM_SHADOW = (6, 10, 0.10)

# Each cut: its width, and how hard it is squeezed (x264's CRF).
CUTS = {"": (860, 23), "-sm": (600, 25)}
# The longest side the phone is cut out at before it is placed.
WORK = 960
FPS = 30


def probe(src: Path) -> tuple[int, int]:
    info = subprocess.run([FF, "-i", str(src)], capture_output=True, text=True).stderr
    m = re.search(r"Video: .*?, (\d{2,5})x(\d{2,5})", info)
    if not m:
        sys.exit(f"no video stream in {src}")
    return int(m.group(1)), int(m.group(2))


def frames(src: Path, speed: float, size: tuple[int, int]):
    """The recording's frames as RGB arrays, sped up and at `size`."""
    w, h = size
    vf = f"setpts=PTS/{speed},fps={FPS},scale={w}:{h}:flags=lanczos"
    p = subprocess.Popen([FF, "-v", "error", "-i", str(src), "-vf", vf, "-f", "rawvideo",
                          "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    n = w * h * 3
    while True:
        b = p.stdout.read(n)
        if len(b) < n:
            break
        yield np.frombuffer(b, np.uint8).reshape(h, w, 3)
    p.wait()


def encoder(out: Path, w: int, h: int, crf: int):
    # Tagged sRGB, so browsers show the ground as the CSS #f8f8f8 beside it
    # rather than through a video gamma.
    return subprocess.Popen(
        [FF, "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}",
         "-r", str(FPS), "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv",
         "-c:v", "libx264", "-preset", "slow", "-crf", str(crf), "-pix_fmt", "yuv420p",
         "-color_primaries", "bt709", "-color_trc", "iec61966-2-1", "-colorspace", "bt709",
         "-movflags", "+faststart", "-an", str(out)],
        stdin=subprocess.PIPE)


def plate_size(width: int) -> tuple[int, int]:
    return width, int(round(width * CARD_H / CARD_W / 2)) * 2


# --- phones -----------------------------------------------------------------

class PhoneMatte:
    """Cuts a still phone out of a still, plain ground (see the module's notes)."""

    def __init__(self, samples: list[np.ndarray]):
        stack = np.stack(samples).astype(np.float32)
        median = np.median(stack, axis=0)
        h, w, _ = median.shape
        self.h, self.w = h, w

        # The ground: a quadratic surface, fitted first to the frame's outer
        # band, then again to everything that agrees with that first fit.
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        yy /= h
        xx /= w
        terms = np.stack([np.ones_like(xx), xx, yy, xx * xx, yy * yy, xx * yy], -1)
        ground = (xx < 0.05) | (xx > 0.95) | (yy < 0.05) | (yy > 0.95)
        for _ in range(3):
            with np.errstate(all="ignore"):
                coef = [np.linalg.lstsq(terms[ground], median[..., c][ground], rcond=None)[0] for c in range(3)]
                plate = np.dstack([terms @ c for c in coef]).astype(np.float32)
            ground = np.abs(median - plate).max(2) < 4
        self.plate = plate
        self.plateL = plate.mean(2)

        k = np.ones((3, 3), np.uint8)
        sil = np.zeros((h, w), bool)
        for f in samples[:: max(1, len(samples) // 12)]:
            d = np.abs(f.astype(np.float32) - plate).max(2)
            n, lab = cv2.connectedComponents((d <= 5).astype(np.uint8), connectivity=4)
            edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
            reach = np.isin(lab, edge[edge > 0])
            n, lab, stats, _ = cv2.connectedComponentsWithStats((~reach).astype(np.uint8), connectivity=8)
            if n < 2:
                sys.exit("couldn't find the phone: is the ground plain and the phone still?")
            sil |= lab == 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])
        ys, xs = np.nonzero(sil)
        self.box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)

        # The rim: a band either side of the silhouette's edge, unmixed
        # against the ground, the bezel's colour taken from the nearest pixel
        # well inside.
        self.core = cv2.erode(sil.astype(np.uint8), k, iterations=2).astype(bool)
        ring = cv2.dilate(sil.astype(np.uint8), k, iterations=1).astype(bool) & ~self.core
        _, labels = cv2.distanceTransformWithLabels((~self.core).astype(np.uint8), cv2.DIST_L2, 5,
                                                    labelType=cv2.DIST_LABEL_PIXEL)
        zy, zx = np.nonzero(self.core)
        ly = np.zeros(labels.max() + 1, int)
        lx = np.zeros(labels.max() + 1, int)
        ly[labels[zy, zx]] = zy
        lx[labels[zy, zx]] = zx
        self.ry, self.rx = np.nonzero(ring)
        self.ny, self.nx = ly[labels[self.ry, self.rx]], lx[labels[self.ry, self.rx]]
        self.ring_ground = plate[self.ry, self.rx]
        self.k = k

    def onto_ground(self, f: np.ndarray) -> np.ndarray:
        """The frame with its ground swapped for the plate's."""
        fi = f.astype(np.float32)
        L = fi.mean(2)
        a = np.zeros(L.shape, np.float32)
        rgb = fi.copy()
        off = (np.abs(L - self.plateL) > 5).astype(np.uint8)
        off = cv2.morphologyEx(off, cv2.MORPH_OPEN, self.k).astype(bool) & ~self.core
        lighter = off & (L > self.plateL)
        darker = off & (L < self.plateL)
        a[lighter] = 1
        a[darker] = (self.plateL[darker] - L[darker]) / self.plateL[darker]
        rgb[darker] = 0
        a[self.core] = 1
        c = fi[self.ry, self.rx]
        fg = fi[self.ny, self.nx]
        v = fg - self.ring_ground
        w = c - self.ring_ground
        den = (v * v).sum(1)
        ra = np.where(den > 300, (w * v).sum(1) / np.maximum(den, 1),
                      (np.abs(w).max(1) > 3).astype(np.float32)).clip(0, 1)
        a[self.ry, self.rx] = ra
        rgb[self.ry, self.rx] = fg
        a = a[..., None]
        return (rgb * a + GROUND * (1 - a)).clip(0, 255).astype(np.uint8)

    def place(self, f: np.ndarray, size: tuple[int, int]) -> np.ndarray:
        """The phone scaled and set where Figma stands it, in a plate of `size`."""
        W, H = size
        x0, y0, x1, y1 = self.box
        s = (PHONE_H / CARD_H * H) / (y1 - y0)
        scaled = cv2.resize(f, (round(self.w * s), round(self.h * s)),
                            interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC)
        tx = round(PHONE_CX / CARD_W * W - s * (x0 + x1) / 2)
        ty = round(PHONE_TOP / CARD_H * H - s * y0)
        m = np.float32([[1, 0, tx], [0, 1, ty]])
        return cv2.warpAffine(scaled, m, (W, H), flags=cv2.INTER_NEAREST,
                              borderMode=cv2.BORDER_CONSTANT, borderValue=tuple(int(v) for v in GROUND))


# --- films ------------------------------------------------------------------

def film_frame(f: np.ndarray, size: tuple[int, int], mask: np.ndarray,
               shade: np.ndarray) -> np.ndarray:
    """A site's frame framed in the plate as Figma frames it, corners rounded."""
    W, H = size
    k = W / CARD_W
    x, y, bw, bh = (round(v * k) for v in FILM_BOX)
    fh, fw, _ = f.shape
    s = max(bw / fw, bh / fh)
    scaled = cv2.resize(f, (round(fw * s), round(fh * s)), interpolation=cv2.INTER_AREA)
    sy, sx = (scaled.shape[0] - bh) // 2, (scaled.shape[1] - bw) // 2
    pic = scaled[sy:sy + bh, sx:sx + bw].astype(np.float32)
    plate = np.empty((H, W, 3), np.float32)
    plate[:] = GROUND
    plate *= 1 - shade
    region = plate[y:y + bh, x:x + bw]
    plate[y:y + bh, x:x + bw] = pic * mask + region * (1 - mask)
    return plate.clip(0, 255).astype(np.uint8)


def rounded_mask(size: tuple[int, int]) -> np.ndarray:
    W, _ = size
    k = W / CARD_W
    bw, bh = round(FILM_BOX[2] * k), round(FILM_BOX[3] * k)
    r = FILM_RADIUS * k
    up = 4
    big = np.zeros((bh * up, bw * up), np.uint8)
    R = round(r * up)
    cv2.rectangle(big, (R, 0), (bw * up - R - 1, bh * up - 1), 255, -1)
    cv2.rectangle(big, (0, R), (bw * up - 1, bh * up - R - 1), 255, -1)
    for cx, cy in [(R, R), (bw * up - R - 1, R), (R, bh * up - R - 1), (bw * up - R - 1, bh * up - R - 1)]:
        cv2.circle(big, (cx, cy), R, 255, -1, lineType=cv2.LINE_AA)
    small = cv2.resize(big, (bw, bh), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    return small[..., None]


def film_shadow(size: tuple[int, int], mask: np.ndarray) -> np.ndarray:
    """How much the frame's shadow darkens each point of the plate."""
    W, H = size
    k = W / CARD_W
    x, y, bw, bh = (round(v * k) for v in FILM_BOX)
    drop, blur, depth = FILM_SHADOW
    shade = np.zeros((H, W), np.float32)
    dy = round(drop * k)
    shade[y + dy:y + dy + bh, x:x + bw] = mask[..., 0][: max(0, min(bh, H - y - dy))]
    shade = cv2.GaussianBlur(shade, (0, 0), blur * k)
    return (shade * depth)[..., None]


# --- run ----------------------------------------------------------------------

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("src", type=Path)
    ap.add_argument("--name", required=True, help="file name, e.g. surfcash-badge")
    ap.add_argument("--kind", choices=["phone", "film"], required=True)
    ap.add_argument("--speed", type=float, default=1.0)
    ap.add_argument("--inpaint", help="x,y,w,h of a box to paint out (film only, source pixels)")
    args = ap.parse_args()

    sw, sh = probe(args.src)
    OUT.mkdir(parents=True, exist_ok=True)
    sizes = {suffix: plate_size(w) for suffix, (w, _) in CUTS.items()}
    encs = {suffix: encoder(OUT / f"{args.name}{suffix}.mp4", *sizes[suffix], CUTS[suffix][1])
            for suffix in CUTS}
    first = None

    if args.kind == "phone":
        s = WORK / max(sw, sh)
        work = (int(round(sw * s / 2)) * 2, int(round(sh * s / 2)) * 2)
        samples = [f.copy() for i, f in enumerate(frames(args.src, args.speed, work)) if i % 6 == 0]
        matte = PhoneMatte(samples[:80] if len(samples) <= 80 else samples[:: len(samples) // 80 + 1])
        x0, y0, x1, y1 = matte.box
        print(f"phone at {x0},{y0}–{x1},{y1} of {work[0]}×{work[1]}")
        n = 0
        for f in frames(args.src, args.speed, work):
            g = matte.onto_ground(f)
            for suffix, enc in encs.items():
                out = matte.place(g, sizes[suffix])
                if suffix == "" and first is None:
                    first = out
                enc.stdin.write(out.tobytes())
            n += 1
    else:
        mask = np.zeros((sh, sw), np.uint8)
        if args.inpaint:
            x, y, w, h = (int(v) for v in args.inpaint.split(","))
            mask[y:y + h, x:x + w] = 255
        rounds = {suffix: rounded_mask(sizes[suffix]) for suffix in CUTS}
        shades = {suffix: film_shadow(sizes[suffix], rounds[suffix]) for suffix in CUTS}
        n = 0
        for f in frames(args.src, args.speed, (sw, sh)):
            if args.inpaint:
                f = cv2.inpaint(f, mask, 6, cv2.INPAINT_TELEA)
            for suffix, enc in encs.items():
                out = film_frame(f, sizes[suffix], rounds[suffix], shades[suffix])
                if suffix == "" and first is None:
                    first = out
                enc.stdin.write(out.tobytes())
            n += 1

    for enc in encs.values():
        enc.stdin.close()
        enc.wait()
    Image.fromarray(first).save(OUT / f"{args.name}.webp", quality=80, method=6)

    print(f"{n} frames, {n / FPS:.1f}s")
    for suffix in [*CUTS, ".webp"]:
        p = OUT / (f"{args.name}{suffix}.mp4" if suffix != ".webp" else f"{args.name}.webp")
        print(f"  {p.name:32} {p.stat().st_size / 1024:7.0f} KB")
    print(f'\n  {{ video: plate("{args.name}") }},')


if __name__ == "__main__":
    main()
