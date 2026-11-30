#!/usr/bin/env python3
"""
linecount.py - the standing line-count block for ROADMAP.md (Getting Even Cattier!).

House convention (Riders of the Nine Planes): every version ships with a fresh
breakdown by language at the TOP of the roadmap, between

    <!-- LINECOUNT:START -->   ... generated ...   <!-- LINECOUNT:END -->

never hand-edited. Run it as the first step of a release.

    python tools/linecount.py            rewrite the block in ROADMAP.md
    python tools/linecount.py --print    print it, change nothing

EXCLUDED: live/vendor/ (Phaser, WebFont loader, Rosebud helpers - third-party,
vendored verbatim), tools/vendor_src/, _playbooks/ (carried copies of the
shared DPS playbooks), node_modules, UE5 Intermediate/Binaries/Saved, _ex/.
Documentation is counted separately from code.
"""
import argparse, json, os, re, sys

for _s in ('stdout', 'stderr'):
    try:
        getattr(sys, _s).reconfigure(encoding='utf-8', errors='replace')
    except Exception:
        pass

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
ROADMAP = os.path.join(ROOT, 'ROADMAP.md')
START, END = '<!-- LINECOUNT:START -->', '<!-- LINECOUNT:END -->'
SKIP_DIRS = {'.git', 'node_modules', 'dist-desktop', 'vendor', 'vendor_src', '_playbooks', '_ex', '_out',
             'Intermediate', 'Binaries', 'Saved', 'DerivedDataCache', '.vs', '__pycache__', 'source code versions',
             'target', 'polyitch'}   # v3.56: cargo cache + live/polyitch (generated glue/Wasm, rebuilt by polyitch)
LANGS = [
    ('JavaScript', ('.js', '.mjs', '.cjs'), 'the game (main.js), the Fronts, the Encore layer, the kernel twin, smoke + probe harnesses'),
    ('C99', ('.c', '.h'), 'the sector kernel (tools/wasm/cattier_kernel.c), compiled to Wasm by polyitch and adopted in-game; parity-checked against cattier-kernel.js'),
    ('Zig', ('.zig',), 'the Dog Star route chart (zig/main.zig), Wasm, twin-checked by graft_audit'),
    ('Rust', ('.rs',), 'the ace callsigns, K9 tags and wolf callsigns (rust/src/lib.rs), Wasm via wasm-bindgen, twin-checked by graft_audit'),
    ('Go', ('.go',), 'the Wolf Moon pack formations (go/main.go), TinyGo Wasm, twin-checked by graft_audit'),
    ('WAT', ('.wat',), 'the Pound Singularity infall spirals and gravity wells (wat/singularity.wat), hand-written WebAssembly text, twin-checked by graft_audit'),
    ('C++', ('.cpp', '.hpp'), 'the UE5 module (ue5/Source)'),
    ('C#', ('.cs',), 'UnrealBuildTool rules'),
    ('Python', ('.py',), 'packager, release recipe, offline vendoring, line count, Steam kit'),
    ('HTML', ('.html',), 'the page shell'),
]
DOCS = ('.md',)


def count(path):
    try:
        with open(path, encoding='utf-8', errors='replace') as f:
            return sum(1 for _ in f)
    except OSError:
        return 0


def survey():
    code = {name: [0, 0] for name, _, _ in LANGS}
    docs = [0, 0]
    for dp, dns, fns in os.walk(ROOT):
        dns[:] = [d for d in dns if d not in SKIP_DIRS]
        for fn in fns:
            ext = os.path.splitext(fn)[1].lower()
            p = os.path.join(dp, fn)
            if ext in DOCS:
                docs[0] += count(p); docs[1] += 1
                continue
            for name, exts, _ in LANGS:
                if ext in exts:
                    code[name][0] += count(p); code[name][1] += 1
    return code, docs


def block():
    v = json.load(open(os.path.join(ROOT, 'live', 'export-metadata.json'), encoding='utf-8'))['version']
    code, docs = survey()
    rows = [f'| **{n}** | {code[n][0]:,} | {code[n][1]} | {what} |' for n, _, what in LANGS if code[n][1]]
    total = sum(c[0] for c in code.values())
    files = sum(c[1] for c in code.values())
    return '\n'.join([
        START, '', f'## Line count - v{v}', '',
        '*Regenerated every version by `tools/linecount.py`, in this spot. Never hand-edited.*', '',
        '| Language | Lines | Files | What it is |', '|---|---:|---:|---|',
        *rows,
        f'| **Total code** | **{total:,}** | **{files}** | |',
        f'| Documentation (.md) | {docs[0]:,} | {docs[1]} | roadmap, batch notes, docs/ (_playbooks excluded) |',
        '', '*Excluded: live/vendor (Phaser 3.70.0, WebFont loader, Rosebud helpers, fonts), _playbooks, UE5 Intermediate/Binaries.*',
        '', END])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--print', action='store_true')
    a = ap.parse_args()
    b = block()
    if a.print:
        print(b); return 0
    text = open(ROADMAP, encoding='utf-8').read() if os.path.isfile(ROADMAP) else ''
    if START in text and END in text:
        text = re.sub(re.escape(START) + r'.*?' + re.escape(END), lambda _: b, text, flags=re.S)
    else:
        lines = text.split('\n', 1)
        text = (lines[0] + '\n\n' + b + '\n' + (lines[1] if len(lines) > 1 else '')) if text else b + '\n'
    open(ROADMAP, 'w', encoding='utf-8', newline='\n').write(text)
    print(b.split('\n')[2] + ' -> ROADMAP.md')
    return 0


if __name__ == '__main__':
    sys.exit(main())
