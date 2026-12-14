#!/usr/bin/env python3
"""
Put the user's pictures into photos/<spot-id>/1.jpg, 2.jpg, 3.jpg ... by matching the
FOLDER or FILE NAME to a tourist-spot name, resize them for phones, and write photos/manifest.json.

    python3 tools/build_photos.py  <folder-or-zip-of-pictures>  [--dry-run]

Matching looks at the folder names and the file name, e.g.
    Puraran Beach/IMG_0012.jpg       -> puraran-beach
    maribina-falls (2).jpg           -> maribina-falls
    Hinik Hinik Falls 3.png          -> hinik-hinik-falls
"""
import difflib, json, os, re, shutil, sys, tempfile, unicodedata, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EXT = {'.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif'}
MAX_SIDE = 1600
SPOTS = json.loads((ROOT / 'data' / 'spots.json').read_text(encoding='utf8'))
NOISE = {'img', 'image', 'photo', 'pic', 'dsc', 'copy', 'jpg', 'jpeg', 'png', 'whatsapp', 'screenshot', 'edited'}


def norm(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()


def tokens(s):
    return [t for t in norm(s).split() if not t.isdigit() and t not in NOISE]


SPOT_KEYS = [(sp['id'], norm(sp['name']), tokens(sp['name'])) for sp in SPOTS]


def score(text, name_n, name_t):
    """0..1 — how well a folder/file name points at one spot."""
    t_n = norm(text)
    if not t_n:
        return 0.0
    if name_n.replace(' ', '') in t_n.replace(' ', ''):          # "hinikhinikfalls" contains "hinikhinik falls"
        return 1.0
    cand = tokens(text)
    if not cand or not name_t:
        return 0.0
    hit = 0.0
    for nt in name_t:
        best = max((difflib.SequenceMatcher(None, nt, ct).ratio() for ct in cand), default=0)
        if best >= 0.84:
            hit += 1
    return hit / len(name_t) if hit / len(name_t) >= 0.6 else 0.0


def match(path, base):
    """Try folders from the closest one outward, then the file name. Returns (spot_id, why) or (None, reason)."""
    rel = path.relative_to(base)
    parts = [p for p in list(rel.parts[:-1])[::-1]] + [rel.stem]
    parts = [rel.stem] + list(rel.parts[:-1])[::-1] if False else parts   # closest folder first, file name last
    for text in parts:
        scored = sorted(((score(text, n, t), i) for i, n, t in SPOT_KEYS), reverse=True)
        if scored and scored[0][0] > 0:
            top = [i for s, i in scored if s == scored[0][0]]
            if len(top) == 1:
                return top[0], text
            return None, f'ambiguous between {", ".join(top)} ("{text}")'
    return None, 'no spot name found in the folder or file name'


def save_image(src, dst):
    try:
        from PIL import Image, ImageOps
    except ImportError:
        shutil.copyfile(src, dst.with_suffix(src.suffix.lower())); return dst.with_suffix(src.suffix.lower())
    with Image.open(src) as im:
        im = ImageOps.exif_transpose(im)
        im.thumbnail((MAX_SIDE, MAX_SIDE))
        out = dst.with_suffix('.jpg')
        im.convert('RGB').save(out, 'JPEG', quality=82, optimize=True, progressive=True)
        return out


def natural(p):
    return [int(x) if x.isdigit() else x.lower() for x in re.split(r'(\d+)', str(p))]


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    dry = '--dry-run' in sys.argv
    if not args:
        sys.exit(__doc__)
    src = Path(args[0]).expanduser()
    tmp = None
    if src.suffix.lower() == '.zip':
        tmp = tempfile.mkdtemp(prefix='ec_photos_')
        with zipfile.ZipFile(src) as z:
            for m in z.infolist():                                     # no path tricks out of the temp folder
                if m.is_dir() or '..' in Path(m.filename).parts:
                    continue
                z.extract(m, tmp)
        src = Path(tmp)
    files = sorted((p for p in src.rglob('*') if p.is_file() and not any(x.startswith(('.', '__MACOSX')) for x in p.relative_to(src).parts)), key=natural)
    groups, skipped = {}, []
    for f in files:
        if f.suffix.lower() not in EXT:
            skipped.append((f.relative_to(src), 'not a supported picture type' + (' (HEIC: export as JPG first)' if f.suffix.lower() in ('.heic', '.heif') else '')))
            continue
        sid, why = match(f, src)
        if sid:
            groups.setdefault(sid, []).append(f)
        else:
            skipped.append((f.relative_to(src), why))

    manifest = {}
    for sid, fl in groups.items():
        out_dir = ROOT / 'photos' / sid
        if not dry:
            if out_dir.exists():
                shutil.rmtree(out_dir)
            out_dir.mkdir(parents=True)
        manifest[sid] = []
        for n, f in enumerate(fl, 1):
            if dry:
                manifest[sid].append(f'photos/{sid}/{n}.jpg'); continue
            out = save_image(f, out_dir / str(n))
            manifest[sid].append(f'photos/{sid}/{out.name}')
    if not dry:
        existing = {}
        mf = ROOT / 'photos' / 'manifest.json'
        if mf.exists():
            try: existing = json.loads(mf.read_text(encoding='utf8'))
            except Exception: pass
        existing.update(manifest)
        existing = {k: existing[k] for k in sorted(existing) if (ROOT / 'photos' / k).is_dir()}
        mf.write_text(json.dumps(existing, indent=1), encoding='utf8')
    if tmp:
        shutil.rmtree(tmp, ignore_errors=True)

    names = {sp['id']: sp['name'] for sp in SPOTS}
    print(f'{"DRY RUN — " if dry else ""}{sum(len(v) for v in manifest.values())} pictures placed for {len(manifest)}/{len(SPOTS)} spots\n')
    for sid in sorted(manifest, key=lambda k: names[k]):
        n = len(manifest[sid]); print(f'  {"OK " if n >= 3 else "<3 "} {names[sid]:<36} {n} picture{"s" if n != 1 else ""}')
    missing = [names[i] for i in names if i not in manifest]
    short = [names[i] for i in manifest if len(manifest[i]) < 3]
    if short: print(f'\nSpots with fewer than 3 pictures: {", ".join(short)}')
    if missing: print(f'\nSpots with no picture yet: {", ".join(missing)}')
    if skipped:
        print(f'\n{len(skipped)} file(s) could not be matched:')
        for p, why in skipped[:40]: print(f'  {p}  —  {why}')


if __name__ == '__main__':
    main()
