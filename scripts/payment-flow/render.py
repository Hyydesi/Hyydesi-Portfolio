"""
Render scripts/payment-flow/index.html to an H.264 clip, frame by frame.

    python render.py                       # out/payment-flow.mp4, 60 fps
    python render.py --fps 30 --out x.mp4
    python render.py --stills 0 2.2 6.5    # PNG stills of those moments, for checking
    python render.py --plate --fps 30 --scale 1 --out out/plate.mp4
                                           # the /work/product-design plate (then cut with cut-plate.sh)

The page sets every style from a time t (window.render(t)), so each frame is exact:
no real-time playback, no dropped frames. Needs playwright (it drives the installed
Google Chrome) and imageio-ffmpeg for its bundled ffmpeg.
"""

import argparse
import subprocess
from pathlib import Path

import imageio_ffmpeg
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
PAGE = (HERE / "index.html").as_uri() + "?capture=1"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--fps", type=int, default=60)
    ap.add_argument("--out", default=str(HERE / "out" / "payment-flow.mp4"))
    ap.add_argument("--stills", type=float, nargs="*")
    ap.add_argument("--scale", type=float, default=1.0, help="device scale factor (supersampling)")
    ap.add_argument("--crf", type=int, default=16)
    ap.add_argument("--plate", action="store_true", help="the product-design plate, not the white square")
    a = ap.parse_args()

    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome")
        page = browser.new_page(viewport={"width": 1080, "height": 1080}, device_scale_factor=a.scale)
        page.goto(PAGE + ("&plate" if a.plate else ""))
        W, H = page.evaluate("SIZE")
        page.set_viewport_size({"width": W, "height": H})
        page.evaluate("document.fonts.ready")
        info = page.evaluate("init()")
        print("font:", info["font"], "| width of 0 at 60px:", round(info["zero"], 2))
        duration = page.evaluate("DURATION")

        if a.stills is not None:
            outdir = HERE / "out" / "stills"
            outdir.mkdir(parents=True, exist_ok=True)
            for t in a.stills:
                page.evaluate(f"render({t})")
                f = outdir / f"t{t:05.2f}.png"
                page.screenshot(path=str(f))
                print(f)
            browser.close()
            return

        out = Path(a.out)
        out.parent.mkdir(parents=True, exist_ok=True)
        frames = int(round(duration * a.fps))
        vf = f"scale={W}:{H}:flags=lanczos," if a.scale != 1 else ""
        ff = subprocess.Popen(
            [imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-y",
             "-f", "image2pipe", "-framerate", str(a.fps), "-c:v", "png", "-i", "-",
             "-vf", vf + "format=yuv420p",
             "-c:v", "libx264", "-preset", "slow", "-crf", str(a.crf),
             "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
             "-movflags", "+faststart", str(out)],
            stdin=subprocess.PIPE)
        for i in range(frames):
            page.evaluate(f"render({i / a.fps})")
            ff.stdin.write(page.screenshot(type="png"))
            if i % 60 == 0:
                print(f"  {i}/{frames}", flush=True)
        ff.stdin.close()
        ff.wait()
        browser.close()
        print(out, f"{out.stat().st_size / 1e6:.2f} MB, {frames} frames")


if __name__ == "__main__":
    main()
