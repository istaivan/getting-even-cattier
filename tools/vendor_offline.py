#!/usr/bin/env python3
"""
vendor_offline.py - make live/ run with the network unplugged (v2.84).

Seed-and-expand "touch once, then leave": every runtime URL the Rosebud export
hotlinks (Phaser via esm.sh, art/audio on rosebud.ai / play.rosebud.ai, the
WebFont loader, the Rosebud helper scripts, the Google Fonts it asks for) is
downloaded ONCE, BYTE-IDENTICAL, into live/, recorded in
live/vendor/offline-manifest.json (url -> path, sha256, bytes), and the
references are rewritten to the local relative path.

  python tools/vendor_offline.py            download missing + rewrite
  python tools/vendor_offline.py --check    exit 1 if any runtime URL remains

Rules honoured:
  * Music bytes are copied, never re-encoded (Music System untouched).
  * Streaming-service link fields (spotifyUrl, soundcloudUrl, appleUrl,
    tidalUrl, amazonUrl) are LINKS a player clicks, not runtime loads, and are
    left exactly as they are.
  * Idempotent: a file already present with the manifest's sha256 is reused.
  * Licences: Phaser (MIT, npm phaser@3.70.0), WebFont Loader (Apache-2.0),
    fonts (SIL OFL 1.1, Google Fonts), game art/audio (the author's own
    Rosebud uploads, Douglas P. Stoothoff).
"""
import argparse, hashlib, json, os, re, sys, urllib.request

for _s in ('stdout', 'stderr'):
    try:
        getattr(sys, _s).reconfigure(encoding='utf-8', errors='replace')
    except Exception:
        pass

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
LIVE = os.path.join(ROOT, 'live')
MANIFEST = os.path.join(LIVE, 'vendor', 'offline-manifest.json')
SOURCES = ['index.html', 'main.js', 'gameScene.js', 'CattierFronts.js']
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
URL_RE = re.compile(r"""https?://(?:play\.rosebud\.ai|rosebud\.ai|esm\.sh|ajax\.googleapis\.com|storage\.googleapis\.com)/[^'"\s)`]+(?: [^'"\s)`<>]+)*(?=['"`])|https?://(?:play\.rosebud\.ai|rosebud\.ai|esm\.sh|ajax\.googleapis\.com|storage\.googleapis\.com)/[^'"\s)`]+""")
LINK_KEY_RE = re.compile(r"(spotify|soundcloud|apple|tidal|amazon)Url\s*:\s*['\"]$", re.I)
FONT_FAMILIES = ['Press Start 2P', 'Russo One', 'UnifrakturCook', 'Noto Sans Music']
PHASER_LOCAL = os.path.join(ROOT, 'tools', 'vendor_src', 'phaser.esm.js')
PHASER_SHIM = """// Offline Phaser 3.70.0 entry (replaces https://esm.sh/phaser@3.70.0).
import * as Phaser from './phaser.esm.js';
globalThis.Phaser = globalThis.Phaser || Phaser;
export default Phaser;
export * from './phaser.esm.js';
"""


def sha(b):
    return hashlib.sha256(b).hexdigest()


def fetch(url):
    req = urllib.request.Request(url.replace(' ', '%20'), headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def fetch_any(url):
    """Same bytes, alternate Rosebud mirrors: as-is, host swapped, query dropped."""
    base = url.split('?')[0]
    alts = [url]
    if '://play.rosebud.ai/' in url:
        alts.append(url.replace('://play.rosebud.ai/', '://rosebud.ai/'))
    elif '://rosebud.ai/' in url:
        alts.append(url.replace('://rosebud.ai/', '://play.rosebud.ai/'))
    alts += [a.split('?')[0] for a in alts if a.split('?')[0] != a] or [base]
    err = None
    for a in alts:
        try:
            return fetch(a), a
        except Exception as e:  # try next mirror
            err = e
    raise err


def local_name(url):
    host = url.split('/')[2]
    path = url.split('?')[0].split('/', 3)[3]
    if host == 'esm.sh':
        return 'vendor/phaser.js'
    if host == 'ajax.googleapis.com':
        return 'vendor/' + path.rsplit('/', 1)[-1]
    if host == 'storage.googleapis.com':
        return 'vendor/rosebud/' + path.rsplit('/', 1)[-1]
    name = path.rsplit('/', 1)[-1]
    name = re.sub(r'[^A-Za-z0-9._-]', '_', name)
    return 'assets/cdn/' + name


def is_link_field(text, start):
    return bool(LINK_KEY_RE.search(text[max(0, start - 40):start]))


def runtime_urls(text):
    return [m for m in URL_RE.finditer(text) if not is_link_field(text, m.start())]


def vendor_fonts(man):
    css_url = 'https://fonts.googleapis.com/css2?' + '&'.join(
        'family=' + f.replace(' ', '+') for f in FONT_FAMILIES) + '&display=swap'
    css_path = os.path.join(LIVE, 'vendor', 'fonts', 'fonts.css')
    if os.path.isfile(css_path) and 'fonts' in man:
        return
    css = fetch(css_url).decode('utf-8')
    os.makedirs(os.path.dirname(css_path), exist_ok=True)
    files = {}
    def repl(m):
        u = m.group(1)
        fn = sha(u.encode())[:12] + '.' + u.rsplit('.', 1)[-1]
        p = os.path.join(LIVE, 'vendor', 'fonts', fn)
        if not os.path.isfile(p):
            open(p, 'wb').write(fetch(u))
        files[fn] = {'url': u, 'sha256': sha(open(p, 'rb').read())}
        return f'url({fn})'
    css = re.sub(r'url\((https://fonts\.gstatic\.com/[^)]+)\)', repl, css)
    open(css_path, 'w', encoding='utf-8', newline='\n').write(css)
    man['fonts'] = {'css': css_url, 'families': FONT_FAMILIES, 'files': files}
    print(f'  fonts: {len(files)} font files, {len(FONT_FAMILIES)} families')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    args = ap.parse_args()

    remaining = []
    for src in SOURCES:
        p = os.path.join(LIVE, src)
        if os.path.isfile(p):
            t = open(p, encoding='utf-8').read()
            remaining += [(src, m.group(0)) for m in runtime_urls(t)]
            if 'google:' in t and 'WebFont.load' in t:
                remaining.append((src, 'WebFont google: config'))
    if args.check:
        for s, u in remaining:
            print(f'  ONLINE  {s}: {u}')
        print('OFFLINE OK' if not remaining else f'OFFLINE FAIL ({len(remaining)})')
        return 0 if not remaining else 1

    man = json.load(open(MANIFEST, encoding='utf-8')) if os.path.isfile(MANIFEST) else {}
    man.setdefault('assets', {})
    failed = []
    for src in SOURCES:
        p = os.path.join(LIVE, src)
        if not os.path.isfile(p):
            continue
        text = open(p, encoding='utf-8', newline='').read()
        out, last, n = [], 0, 0
        for m in runtime_urls(text):
            url = m.group(0)
            rel = local_name(url)
            dst = os.path.join(LIVE, *rel.split('/'))
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            if not os.path.isfile(dst):
                if url.startswith('https://esm.sh/'):
                    # npm phaser@3.70.0 dist/phaser.esm.js (byte-identical) + a
                    # default-export shim, since main.js does `import Phaser from 'phaser'`
                    esm = os.path.join(LIVE, 'vendor', 'phaser.esm.js')
                    if not os.path.isfile(esm):
                        open(esm, 'wb').write(open(PHASER_LOCAL, 'rb').read())
                    data = PHASER_SHIM.encode('utf-8')
                else:
                    try:
                        data, got = fetch_any(url)
                    except Exception as e:
                        failed.append((src, url, str(e)))
                        continue
                open(dst, 'wb').write(data)
            data = open(dst, 'rb').read()
            prev = man['assets'].get(url)
            if prev and prev['sha256'] != sha(data):
                raise SystemExit(f'sha256 drift for {url}: manifest {prev["sha256"]} disk {sha(data)}')
            man['assets'][url] = {'path': rel, 'sha256': sha(data), 'bytes': len(data)}
            # index.html is relative to live/; JS loader paths are relative to the page
            local = ('./' + rel) if src == 'index.html' else rel
            out.append(text[last:m.start()]); out.append(local); last = m.end(); n += 1
        out.append(text[last:])
        text = ''.join(out)
        if 'WebFont.load' in text and 'google:' in text:
            text = re.sub(r"google:\s*\{(\s*)families:\s*(\[[^\]]*\])",
                          r"custom: {\1families: \2,\1urls: ['vendor/fonts/fonts.css']", text)
        open(p, 'w', encoding='utf-8', newline='').write(text)
        print(f'  {src}: {n} runtime URL(s) localised')
    vendor_fonts(man)
    os.makedirs(os.path.dirname(MANIFEST), exist_ok=True)
    json.dump(man, open(MANIFEST, 'w', encoding='utf-8'), indent=1, sort_keys=True)
    total = sum(a['bytes'] for a in man['assets'].values())
    print(f'  manifest: {len(man["assets"])} assets, {total/1048576:.1f} MB -> live/vendor/offline-manifest.json')
    for s, u, e in failed:
        print(f'  FAILED  {s}: {u}  ({e}) - reference left online')
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
