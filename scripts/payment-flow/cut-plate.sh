#!/bin/sh
# Cuts the plate master (render.py --plate) into the files /work/product-design
# plays, the way scripts/product-clip.py writes them: 860 across for wider
# windows, 600 for phones, and the first frame as the poster.
#   sh cut-plate.sh <ffmpeg> [master] [name]
set -e
FF="$1"; IN="${2:-out/plate.mp4}"; NAME="${3:-payment-flow}"
OUT="$(cd "$(dirname "$0")/../.." && pwd)/public/assets/works/product"
for cut in ":860:23" "-sm:600:25"; do
  suffix="${cut%%:*}"; rest="${cut#*:}"; w="${rest%%:*}"; crf="${rest#*:}"
  "$FF" -v error -y -i "$IN" -an -vf "scale=$w:-2:flags=lanczos:out_color_matrix=bt709:out_range=tv" \
    -c:v libx264 -preset slow -crf "$crf" -pix_fmt yuv420p \
    -color_primaries bt709 -color_trc iec61966-2-1 -colorspace bt709 \
    -movflags +faststart "$OUT/$NAME$suffix.mp4"
done
"$FF" -v error -y -i "$IN" -frames:v 1 -vf "scale=860:-2:flags=lanczos" -c:v libwebp -quality 80 "$OUT/$NAME.webp"
ls -la "$OUT/$NAME"*
