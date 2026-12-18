#!/usr/bin/env bash
# Regenerates src/engine/__fixtures__/vb-parity.json from the original PICP.vb.
# Needs Windows with the .NET Framework 4 VB compiler (vbc.exe). Run from Git Bash:
#   bash scripts/vb-parity/build.sh
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
picp="$root/../Color Vision Exam - VB.Net/Color Vision Exam/PICP.vb"
vbc="/c/Windows/Microsoft.NET/Framework64/v4.0.30319/vbc.exe"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

# Copy the original utility functions unchanged: RGBToYUV through NormalizeAngle.
awk '/Private Function RGBToYUV/{on=1} /Private Function RandomDouble/{on=0} on' "$picp" \
  | tr -d '\r' > "$work/functions.vb"

awk -v f="$work/functions.vb" '
  /@@PICP_FUNCTIONS@@/ { while ((getline line < f) > 0) print line; next }
  { print }
' "$here/Harness.vb" | tr -d '\r' > "$work/Harness.vb"

(cd "$work" && "$vbc" -nologo -optimize+ -r:System.Drawing.dll -out:harness.exe Harness.vb)
mkdir -p "$root/src/engine/__fixtures__"
"$work/harness.exe" > "$root/src/engine/__fixtures__/vb-parity.json"
echo "Wrote src/engine/__fixtures__/vb-parity.json ($(wc -c < "$root/src/engine/__fixtures__/vb-parity.json") bytes)"
