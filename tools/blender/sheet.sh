#!/bin/bash
# tools/blender/sheet.sh out.png view cols cell_px [real] names...
cd "$(dirname "$0")/../.."
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python tools/blender/sheet.py -- "$@" 2>&1 | grep -E 'Error|line [0-9]+, in|Saved'
exit 0
