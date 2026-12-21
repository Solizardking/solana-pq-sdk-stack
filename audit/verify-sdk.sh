#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
sha256sum -c audit/SDK-INPUTS.sha256
lean="${LEAN_BIN:-lean}"
"$lean" --version | grep -F '611c117bfaf7b7ae1cfcf246ce6fba31e8f509e9'
report="$(mktemp)"
trap 'rm -f "$report"' EXIT
"$lean" formal/RegistryInspector.lean | tee "$report"
diff -u audit/RegistryInspector.axioms.txt "$report"
