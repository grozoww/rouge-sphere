#!/bin/bash
# Builds everything in 5 parallel headless Blenders. tools/blender/build_all.sh [names...]
cd "$(dirname "$0")/../.."
names=("$@"); [ ${#names[@]} -eq 0 ] && names=($(grep -hA1 '^@model' tools/blender/*.py | sed -n 's/^def \([a-z_]*\).*/\1/p'))
printf '%s\n' "${names[@]}" | xargs -P 5 -n 6 /Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python tools/blender/build.py -- 2>&1 | grep -E 'BUILT|FAILED|Error|line [0-9]+, in|Traceback'
exit 0
