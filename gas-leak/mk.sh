#!/usr/bin/env bash
# join the parts (b1-b3: helpers, captions and ink pass shared with burn-first-aid-3d) and bundle
set -e; cd "$(dirname "$0")"; cat b1.js set.js shots.js b2.js b3.js end.js > scene.js
sed -i 's/ruko|galat|bigad|nuksaan/ruko|galat|aag$|chingaari|maachis|chintuu/' scene.js
npx esbuild scene.js --bundle --outfile=scene.bundle.js --log-level=error
