#!/usr/bin/env bash
# Exporta e renderiza as 6 casas + capa (paisagem e retrato) e converte para WebP.
# PYTHON=/caminho/venv/bin/python scripts/render/all.sh <pasta-de-trabalho>
set -euo pipefail
cd "$(dirname "$0")/../.."
OUT=${1:-render-out}; PY=${PYTHON:-python3}; S=${SAMPLES:-64}
mkdir -p "$OUT"
node scripts/render/export.mjs "$OUT"
r() { "$PY" scripts/render/render.py "$OUT" "$1" "$OUT/$2.png" --cam aerea --samples "$S" --w "$3" --h "$4"; }
r ampliado hero 2000 1125
r ampliado hero-retrato 900 1200
for m in refugio ampliado resort q-padrao q-dupla q-esquina; do r $m $m 1280 800; done
"$PY" - "$OUT" <<'P'
import glob, sys
from PIL import Image
for f in glob.glob(sys.argv[1] + '/*.png'):
    im = Image.open(f).convert('RGB')
    im.save(f[:-4] + '.webp', quality=82, method=6)
    w = 1000 if im.width > 1280 else 640
    im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(f'{f[:-4]}-{w}.webp', quality=80, method=6)
P
