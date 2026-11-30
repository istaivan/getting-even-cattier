#!/usr/bin/env python3
"""
package_zips.py - itch / FULL / ARCHIVE_FULL for Getting Even Cattier! (Cat Blaster II).

Modelled on Rider Of The Nine Planes tools/package_zips.py (the DPS release
method). The fourth zip of a beat, *-win-unpacked.zip, is made by
tools/release.py after electron-builder has produced dist-desktop/win-unpacked.

  catblaster2-vX_YY-itch.zip          lean playable: live/ at the zip ROOT
                                      (index.html at root). Kind=HTML on itch.
  catblaster2-vX_YY_FULL.zip          same playable at root + authored source
                                      (tools, docs, _playbooks, desktop, ue5
                                      authored parts, ROADMAP, notes). Kind=HTML,
                                      capped at ITCH_HTML_FILE_CAP files.
  catblaster2-vX_YY_ARCHIVE_FULL.zip  the whole blossoming of the tree: all of
                                      FULL + art masters (assets/), prior source
                                      versions, store screenshots/JPGs, docs.
                                      Always emitted (the house beat is FOUR zips).

Layout change at v2.84: v2.40/v2.50 FULL zips nested the game under live/.
From v2.84 the playable sits at the zip root in itch AND FULL (Riders style),
so either zip uploads to itch as-is.

WHY NOT Compress-Archive: it writes BACKSLASH separators; itch unpacks on
Linux and every JS/asset 404s. Entries here are forward-slash, explicitly.

  python tools/package_zips.py            build this version's three zips
  python tools/package_zips.py --force    overwrite THIS version's zips only

*** PACKAGING IS ADDITIVE. IT NEVER DELETES OR OVERWRITES A PRIOR VERSION. ***
"""
import argparse, json, os, re, sys, zipfile

for _s in ('stdout', 'stderr'):
    try:
        getattr(sys, _s).reconfigure(encoding='utf-8', errors='replace')
    except Exception:
        pass

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
LIVE = os.path.join(ROOT, 'live')
SLUG = 'catblaster2'
ITCH_HTML_FILE_CAP = 1000

SKIP_DIRS = {'.git', '__pycache__', 'node_modules', 'dist-desktop', 'win-unpacked',
             'Intermediate', 'Saved', 'Binaries', 'DerivedDataCache', '.vs', '_ex', '_out',
             'target'}   # v3.56: cargo build cache for rust/ (~125 MB), rebuilt by polyitch; never shipped
SKIP_FILES = {'.DS_Store', 'Thumbs.db', 'desktop.ini'}
SKIP_EXTS = ('.zip', '.exe', '.blockmap', '.o', '.obj', '.pdb')
FULL_SOURCE_ROOTS = ('tools', 'docs', '_playbooks', 'desktop', 'ue5', 'steam', 'zig', 'rust', 'go', 'wat')   # v3.56: polyglot sources (+go in v3.94, +wat in v4.32)
FULL_SOURCE_SKIP = {'vendor_src', 'shots', 'shots_raw', 'source', 'output'}   # vendor_src duplicates live/vendor; shots + steam raw captures/texture dumps go to ARCHIVE
FULL_ROOT_FILES = ('ROADMAP.md', 'AGENTS.md', 'package.json', 'package-lock.json', 'index.html', 'Cargo.toml', 'Cargo.lock')


def read_version():
    meta = json.load(open(os.path.join(LIVE, 'export-metadata.json'), encoding='utf-8'))
    v = str(meta['version'])
    main = open(os.path.join(LIVE, 'main.js'), encoding='utf-8').read()
    m = re.search(r"CATTIER_VERSION\s*=\s*'([^']+)'", main)
    if not m or m.group(1) != v:
        raise SystemExit(f'version carriers disagree: export-metadata {v} vs main.js {m and m.group(1)}')
    return v


def walk(base, skip_dirs=SKIP_DIRS):
    for dirpath, dirnames, filenames in os.walk(base):
        dirnames[:] = sorted(d for d in dirnames if d not in skip_dirs)
        for fn in sorted(filenames):
            if fn in SKIP_FILES or fn.lower().endswith(SKIP_EXTS):
                continue
            full = os.path.join(dirpath, fn)
            yield full, os.path.relpath(full, base).replace(os.sep, '/')


def playable():
    return list(walk(LIVE))


def authored():
    out = []
    for r in FULL_SOURCE_ROOTS:
        base = os.path.join(ROOT, r)
        if os.path.isdir(base):
            out += [(f, r + '/' + rel) for f, rel in walk(base, SKIP_DIRS | FULL_SOURCE_SKIP)]
    for fn in sorted(os.listdir(ROOT)):
        p = os.path.join(ROOT, fn)
        if os.path.isfile(p) and (fn in FULL_ROOT_FILES or re.match(r'BATCH_NOTE_v[\d.]+\.md$', fn)):
            out.append((p, '_source/' + fn if fn == 'index.html' else fn))
    return out


def archive_extra(taken):
    out = []
    for full, rel in walk(ROOT):
        if rel.startswith('live/'):
            continue
        if rel == 'index.html':
            rel = '_source/index.html'
        if rel not in taken:
            out.append((full, rel))
    return out


def write_zip(path, entries, force):
    if os.path.exists(path) and not force:
        raise SystemExit(f'REFUSING to overwrite {os.path.basename(path)} (use --force for THIS version only)')
    tmp = path + '.part'
    seen = set()
    with zipfile.ZipFile(tmp, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for full, rel in entries:
            rel = rel.replace('\\', '/')
            if rel in seen:
                continue
            seen.add(rel)
            store = rel.lower().endswith(('.mp3', '.ogg', '.webp', '.jpg', '.png', '.woff2', '.zip'))
            z.write(full, rel, compress_type=zipfile.ZIP_STORED if store else zipfile.ZIP_DEFLATED)
    os.replace(tmp, path)
    return len(seen)


def verify(path, need_root_index):
    with zipfile.ZipFile(path) as z:
        bad = z.testzip()
        names = z.namelist()
    if bad:
        raise SystemExit(f'{os.path.basename(path)}: CRC failure at {bad}')
    if any('\\' in n for n in names):
        raise SystemExit(f'{os.path.basename(path)}: backslash entry found')
    if need_root_index and 'index.html' not in names:
        raise SystemExit(f'{os.path.basename(path)}: index.html not at zip root')
    return len(names)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--force', action='store_true')
    args = ap.parse_args()
    v = read_version()
    tag = v.replace('.', '_')
    prior = sorted(f for f in os.listdir(ROOT) if f.startswith(SLUG + '-v') and f.endswith(('.zip', '.exe')))
    print(f'Getting Even Cattier! v{v} - prior builds on disk (kept forever):')
    for f in prior:
        print(f'  {f}  {os.path.getsize(os.path.join(ROOT, f))/1e6:.1f} MB')

    play = playable()
    src = authored()
    full = play + src
    if len(full) > ITCH_HTML_FILE_CAP:
        raise SystemExit(f'FULL would carry {len(full)} files > itch cap {ITCH_HTML_FILE_CAP}')
    taken = {r for _, r in full}
    arch = full + archive_extra(taken)

    plan = [(f'{SLUG}-v{tag}-itch.zip', play, True),
            (f'{SLUG}-v{tag}_FULL.zip', full, True),
            (f'{SLUG}-v{tag}_ARCHIVE_FULL.zip', arch, True)]
    for name, entries, root_index in plan:
        p = os.path.join(ROOT, name)
        if os.path.exists(p) and not args.force:
            raise SystemExit(f'REFUSING to overwrite {name} (use --force for THIS version only)')
    for name, entries, root_index in plan:
        p = os.path.join(ROOT, name)
        n = write_zip(p, entries, args.force)
        m = verify(p, root_index)
        print(f'  wrote {name}: {n} files, {os.path.getsize(p)/1e6:.1f} MB  (verified {m} entries, forward-slash, CRC ok)')
    print('PACKAGE OK')
    return 0


if __name__ == '__main__':
    sys.exit(main())
