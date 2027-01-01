"""Blender --background --factory-startup --python tools/blender/build.py -- [names...]   (no names = all)"""
import sys, os, random, time, traceback
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import lib, player, weapons, enemies, bosses, props, pickups, holiday, goals, ruins, castle

OUT = os.path.normpath(os.path.join(HERE, '../../public/models'))
names = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
bad = 0
for n in names or list(lib.REGISTRY):
    t = time.time(); random.seed(lib.seed_of(n))
    try:
        # write next to the target and swap, so a running game never reads half a file
        tmp = os.path.join(OUT, f'.{n}.tmp.glb'); tris = lib.REGISTRY[n]().build(tmp); os.replace(tmp, os.path.join(OUT, f'{n}.glb'))
        print(f'BUILT {n} tris={tris} {time.time() - t:.1f}s')
    except Exception:
        bad += 1; print(f'FAILED {n}'); traceback.print_exc()
sys.exit(1 if bad else 0)
