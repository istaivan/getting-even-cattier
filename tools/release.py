#!/usr/bin/env python3
"""
release.py - ship one beat of Getting Even Cattier! (the Riders method).

Four zips + a portable Windows EXE, every one kept forever:

  1. linecount        tools/linecount.py rewrites the ROADMAP block
  2. gates            offline check, kernel parity, graft audit (C/Zig/Rust/Go/WAT Wasm == JS twins),
                      muted smoke (network-refused)
  3. zips             tools/package_zips.py -> itch / FULL / ARCHIVE_FULL
  4. electron-builder --win portable dir  -> dist-desktop/
  5. EXE              rename to the house version, copy to the root as
                      catblaster2-vX_YY-win64.exe
  6. win-unpacked     dist-desktop/win-unpacked -> catblaster2-vX_YY-win-unpacked.zip
                      (root folder win-unpacked/)
  7. probe            boot the packaged win-unpacked EXE muted/offline, read version
  8. receipt          _out/release-vX_YY.sha256 + _out/release-vX_YY.log

  python tools/release.py            refuses if ANY artifact of this version exists
  python tools/release.py --skip-smoke
One heavy job at a time; every step is logged. Nothing prior is ever deleted.
"""
import argparse, glob, hashlib, json, os, shutil, subprocess, sys, time, zipfile

for _s in ('stdout', 'stderr'):
    try:
        getattr(sys, _s).reconfigure(encoding='utf-8', errors='replace')
    except Exception:
        pass

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SLUG = 'catblaster2'
VER = json.load(open(os.path.join(ROOT, 'live', 'export-metadata.json'), encoding='utf-8'))['version']
TAG = VER.replace('.', '_')
OUT = os.path.join(ROOT, '_out')
LOG = os.path.join(OUT, f'release-v{TAG}.log')
ART = {
    'itch': f'{SLUG}-v{TAG}-itch.zip',
    'full': f'{SLUG}-v{TAG}_FULL.zip',
    'archive': f'{SLUG}-v{TAG}_ARCHIVE_FULL.zip',
    'unpacked': f'{SLUG}-v{TAG}-win-unpacked.zip',
    'exe': f'{SLUG}-v{TAG}-win64.exe',
}
HOUSE_EXE = os.path.join(ROOT, 'dist-desktop', f'GettingEvenCattier-v{VER}.0-win64.exe')


def log(m):
    line = time.strftime('%H:%M:%S ') + m
    print(line, flush=True)
    with open(LOG, 'a', encoding='utf-8') as f:
        f.write(line + '\n')


def run(label, cmd, timeout=3600, fatal=True):
    log(f'>> {label}: {" ".join(cmd)}')
    r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, encoding='utf-8', errors='replace',
                       timeout=timeout, shell=False)
    tail = '\n'.join((r.stdout + '\n' + r.stderr).strip().splitlines()[-6:])
    log(f'<< {label} exit {r.returncode}\n{tail}')
    if r.returncode and fatal:
        raise SystemExit(f'RELEASE STOPPED at {label}')
    return r.returncode


def sha256(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 22), b''):
            h.update(chunk)
    return h.hexdigest()


def zip_unpacked(src_dir, dst):
    tmp = dst + '.part'
    n = 0
    with zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for dp, dns, fns in os.walk(src_dir):
            dns.sort()
            for fn in sorted(fns):
                full = os.path.join(dp, fn)
                rel = 'win-unpacked/' + os.path.relpath(full, src_dir).replace(os.sep, '/')
                z.write(full, rel)
                n += 1
    with zipfile.ZipFile(tmp) as z:
        if z.testzip():
            raise SystemExit('win-unpacked zip CRC failure')
    os.replace(tmp, dst)
    return n


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--skip-smoke', action='store_true')
    a = ap.parse_args()
    os.makedirs(OUT, exist_ok=True)
    clash = [n for n in ART.values() if os.path.exists(os.path.join(ROOT, n))]
    if clash or os.path.exists(HOUSE_EXE):
        raise SystemExit(f'REFUSING: v{VER} artifacts already exist ({", ".join(clash) or HOUSE_EXE}). '
                         'Bump the version for a new beat; artifacts are kept forever.')
    open(LOG, 'w').close()
    log(f'release v{VER} begins')
    run('linecount', [sys.executable, 'tools/linecount.py'])
    run('offline gate', [sys.executable, 'tools/vendor_offline.py', '--check'])
    run('kernel parity', ['node', 'tools/kernel_parity.mjs'])
    run('graft audit (C/Zig/Rust/Go/WAT Wasm == JS twins)', ['node', 'tools/graft_audit.mjs'])
    if not a.skip_smoke:
        run('smoke (muted, network refused)', ['node', 'tools/smoke.mjs'], timeout=600)
    run('zips', [sys.executable, 'tools/package_zips.py'])

    builder = os.path.join('node_modules', 'electron-builder', 'out', 'cli', 'cli.js')
    before = set(glob.glob(os.path.join(ROOT, 'dist-desktop', '*.exe')))
    run('electron-builder', ['node', builder, '--win', 'portable', 'dir'], timeout=5400)
    fresh = sorted(set(glob.glob(os.path.join(ROOT, 'dist-desktop', '*.exe'))) - before, key=os.path.getmtime)
    fresh = [e for e in fresh if 'win64' in os.path.basename(e)] or fresh
    if not fresh:
        raise SystemExit('NO EXE PRODUCED')
    src = fresh[-1]
    if os.path.abspath(src) != os.path.abspath(HOUSE_EXE):
        os.rename(src, HOUSE_EXE)
    root_exe = os.path.join(ROOT, ART['exe'])
    shutil.copy2(HOUSE_EXE, root_exe)
    log(f'exe: {ART["exe"]} {os.path.getsize(root_exe)/1e6:.1f} MB (house copy {os.path.basename(HOUSE_EXE)})')

    unpacked = os.path.join(ROOT, 'dist-desktop', 'win-unpacked')
    n = zip_unpacked(unpacked, os.path.join(ROOT, ART['unpacked']))
    log(f'win-unpacked zip: {n} files')

    inner = glob.glob(os.path.join(unpacked, '*.exe'))
    inner = [e for e in inner if 'uninstall' not in e.lower()]
    run('probe packaged exe', ['node', 'tools/probe_wrap.mjs', inner[0]], timeout=180)

    lines = []
    for key in ('itch', 'full', 'archive', 'unpacked', 'exe'):
        p = os.path.join(ROOT, ART[key])
        lines.append(f'{sha256(p)}  {ART[key]}  ({os.path.getsize(p)/1e6:.1f} MB)')
    rec = os.path.join(OUT, f'release-v{TAG}.sha256')
    open(rec, 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
    log('digests:\n' + '\n'.join(lines))
    log(f'RELEASE OK v{VER}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
