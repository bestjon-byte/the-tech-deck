# 📸 Stat Attack photo fetcher
#
# Gives every card in a Stat Attack pack a REAL photo from Wikimedia Commons
# (free to use, as long as we credit the photographer — this script saves the
# credit too, and the card shows it).
#
#   python3 scripts/pack-photos.py fish            # fetch missing photos for the fish pack
#   python3 scripts/pack-photos.py sweets --redo "Mars"   # fetch one card again
#   python3 scripts/pack-photos.py fish --sheet     # just make the contact sheet
#   python3 scripts/pack-photos.py planes --add "Avro Vulcan=/path/to/vulcan.jpg" "SR-71 Blackbird=/path/sr71.jpg"
#       ← use your OWN photo for a card (it's kept: later runs never replace it,
#         unless you --redo that card). No credit is shown for these.
#
# For each card it looks up a picture, in this order:
#   1. scripts/pack-photos/<pack>.json  →  { "Card name": "File:Exact commons file.jpg" }
#                                      or { "Card name": "Wikipedia article title" }
#   2. the Wikipedia article with the same name as the card (its main picture)
# Logos / fair-use pictures (not on Commons) are skipped — fix those with (1).
#
# Writes:
#   public/packs/<pack>/<slug>.jpg     (480px wide, ~30 KB each)
#   src/games/statattack/packs/photos-<pack>.json (file + credit + licence for every card)
#   /tmp/.../<pack>-sheet.jpg          (every photo with its name — LOOK at it!)
#
# Needs: Pillow (pip install pillow) and network access to *.wikipedia.org /
# *.wikimedia.org. Always check the contact sheet: Wikipedia's main picture is
# sometimes a map, a logo, or the wrong thing.
import sys, os, re, json, io, html, time, hashlib, urllib.request, urllib.error, urllib.parse
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {'User-Agent': 'stat-attack-pack-photos/1.0 (family card game; one-off fetch)'}


def get(url, tries=8):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if i == tries - 1 or e.code not in (429, 500, 502, 503, 504):
                raise
            # 429 = too many requests: wait as long as Wikimedia asks
            time.sleep(int(e.headers.get('Retry-After') or 10 * (i + 1)) + 2)
        except OSError:
            if i == tries - 1:
                raise
            time.sleep(5 * (i + 1))


def getjson(url, tries=8):
    return json.loads(get(url, tries))


def cards_of(pack):
    src = open(os.path.join(ROOT, 'src/games/statattack/packs', f'{pack}.js'), encoding='utf-8').read()
    body = re.search(r'lines:\s*`(.*?)`', src, re.S).group(1)
    return [ln.split('|')[0].strip() for ln in body.strip().split('\n') if ln.strip()]


def slug(name):
    return re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')


def strip_tags(s):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', s or ''))).strip()


def commons_file_for_article(title):
    """The main picture of a Wikipedia article, if it lives on Commons.
    (Uses the cached REST summary — the action API rate-limits much harder.)"""
    t = urllib.parse.quote(title.replace(' ', '_'), safe='')
    s = getjson(f'https://en.wikipedia.org/api/rest_v1/page/summary/{t}')
    url = (s.get('originalimage') or {}).get('source', '').split('?')[0]
    # Non-free pictures (logos, packet art) live on Wikipedia itself, not on Commons
    if '/wikipedia/commons/' not in url:
        return None, s.get('title')
    parts = url.split('/')
    name = parts[-2] if '/thumb/' in url else parts[-1]  # .../thumb/a/ab/Name.jpg/960px-Name.jpg
    return 'File:' + urllib.parse.unquote(name), s.get('title')


def file_info(file_title):
    try:
        return file_info_api(file_title)
    except urllib.error.HTTPError as e:
        if e.code != 429:
            raise
        return file_info_raw(file_title)  # the API is rate-limiting us: read the file page instead


def file_info_api(file_title):
    q = urllib.parse.urlencode({
        'action': 'query', 'format': 'json', 'prop': 'imageinfo', 'titles': file_title,
        'iiprop': 'url|extmetadata', 'iiurlwidth': 500,  # 500 = a standard size Wikimedia has ready
    })
    pages = getjson(f'https://commons.wikimedia.org/w/api.php?{q}', tries=2)['query']['pages']
    page = next(iter(pages.values()))
    if 'imageinfo' not in page:
        raise RuntimeError(f'no such file on Commons: {file_title}')
    ii = page['imageinfo'][0]
    meta = ii.get('extmetadata', {})
    val = lambda k: strip_tags(meta.get(k, {}).get('value', ''))
    return {
        'url': ii.get('thumburl') or ii['url'],
        'page': ii['descriptionurl'],
        'author': val('Artist')[:80] or 'Unknown',
        'license': val('LicenseShortName') or 'see source',
    }


def file_info_raw(file_title):
    """Same as file_info_api, worked out from the file page's wikitext."""
    name = file_title[5:].replace(' ', '_')
    page = 'https://commons.wikimedia.org/wiki/' + urllib.parse.quote(f'File:{name}')
    text = get(f'https://commons.wikimedia.org/w/index.php?title={urllib.parse.quote(f"File:{name}")}&action=raw').decode()
    m = re.search(r'^\s*\|\s*author\s*=(.*)$', text, re.I | re.M)
    author = m.group(1) if m else ''
    author = re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', author)       # [[User:x|Name]] → Name
    author = re.sub(r'\[https?://\S+ ([^\]]*)\]', r'\1', author)               # [url Name] → Name
    author = re.sub(r'\{\{[^}]*\}\}', '', author).strip(' |') or 'Unknown'
    low = text.lower()
    lic = 'see source'
    m = re.search(r'cc-(by(?:-sa)?)-(\d\.\d)', low)
    if m:
        lic = f'CC {m.group(1).upper()} {m.group(2)}'
    elif 'cc-zero' in low or '{{cc0' in low:
        lic = 'CC0'
    elif '{{pd-' in low or 'public domain' in low:
        lic = 'Public domain'
    h = hashlib.md5(name.encode()).hexdigest()
    base = f'https://upload.wikimedia.org/wikipedia/commons/{h[0]}/{h[:2]}/{urllib.parse.quote(name)}'
    thumb = f'https://upload.wikimedia.org/wikipedia/commons/thumb/{h[0]}/{h[:2]}/{urllib.parse.quote(name)}/500px-{urllib.parse.quote(name)}'
    if name.lower().endswith(('.tif', '.tiff')):
        thumb += '.jpg'
    return {'url': thumb, 'fallback': base, 'page': page, 'author': strip_tags(author)[:80], 'license': lic}


def save_jpg(data, path):
    im = Image.open(io.BytesIO(data))
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA')
        bg = Image.new('RGB', im.size, 'white')
        bg.paste(im, mask=im.split()[-1])
        im = bg
    im = im.convert('RGB')
    if im.width > 480:
        im = im.resize((480, round(im.height * 480 / im.width)), Image.LANCZOS)
    im.save(path, 'JPEG', quality=78, optimize=True, progressive=True)


def contact_sheet(pack, names, photos):
    cols, w, h = 6, 220, 170
    rows = (len(names) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * w, rows * h), '#222')
    d = ImageDraw.Draw(sheet)
    font = ImageFont.load_default(size=13) if hasattr(ImageFont, 'load_default') else None
    for i, name in enumerate(names):
        x, y = (i % cols) * w, (i // cols) * h
        p = photos.get(name)
        if p:
            im = Image.open(os.path.join(ROOT, 'public', p['file'].lstrip('/')))
            im.thumbnail((w - 8, h - 26))
            sheet.paste(im, (x + 4, y + 4))
        d.text((x + 4, y + h - 20), name[:30], fill='yellow' if p else 'red', font=font)
    out = os.path.join(os.environ.get('SHEET_DIR', '/tmp'), f'{pack}-sheet.jpg')
    sheet.save(out, quality=80)
    print('contact sheet:', out)


def main():
    pack = sys.argv[1]
    redo = set(sys.argv[sys.argv.index('--redo') + 1].split(',')) if '--redo' in sys.argv else set()
    names = cards_of(pack)
    over_path = os.path.join(ROOT, 'scripts/pack-photos', f'{pack}.json')
    overrides = json.load(open(over_path, encoding='utf-8')) if os.path.exists(over_path) else {}
    out_json = os.path.join(ROOT, 'src/games/statattack/packs', f'photos-{pack}.json')
    photos = json.load(open(out_json, encoding='utf-8')) if os.path.exists(out_json) else {}
    photos = {k: v for k, v in photos.items() if k in names}  # drop cards that were removed
    os.makedirs(os.path.join(ROOT, 'public/packs', pack), exist_ok=True)

    def save():  # after every card, so a stopped run keeps what it got
        ordered = {n: {k: v for k, v in photos[n].items() if v is not None} for n in names if n in photos}
        with open(out_json, 'w', encoding='utf-8') as f:
            json.dump(ordered, f, ensure_ascii=False, indent=1)
            f.write('\n')
        return ordered

    if '--add' in sys.argv:
        for arg in sys.argv[sys.argv.index('--add') + 1:]:
            name, path = arg.split('=', 1)
            if name not in names:
                sys.exit(f'✗ no card called "{name}" in {pack}')
            rel = f'/packs/{pack}/{slug(name)}.jpg'
            save_jpg(open(path, 'rb').read(), os.path.join(ROOT, 'public', rel.lstrip('/')))
            photos[name] = {'file': rel, 'manual': True}
            print(f'✓ {name}  ←  {path}')
        save()
        contact_sheet(pack, names, photos)
        return

    if '--sheet' not in sys.argv:
        for name in names:
            if name in photos and name not in redo and (
                    photos[name].get('manual') or overrides.get(name) == photos[name].get('from')):
                continue
            want = overrides.get(name, name)
            try:
                file_title = want if want.startswith('File:') else commons_file_for_article(want)[0]
                if not file_title:
                    print(f'✗ {name}: the Wikipedia picture is a logo / not on Commons — add a File: to {over_path}')
                    photos.pop(name, None)
                    continue
                info = file_info(file_title)
                rel = f'/packs/{pack}/{slug(name)}.jpg'
                try:
                    data = get(info['url'])
                except urllib.error.HTTPError:
                    if not info.get('fallback'):
                        raise
                    data = get(info['fallback'])  # picture smaller than 500px: no thumbnail, use the original
                save_jpg(data, os.path.join(ROOT, 'public', rel.lstrip('/')))
                photos[name] = {'file': rel, 'author': info['author'], 'license': info['license'],
                                'source': info['page'], 'from': overrides.get(name)}
                print(f'✓ {name}  ←  {file_title}  ({info["license"]})', flush=True)
                save()
            except Exception as e:  # noqa: BLE001
                print(f'✗ {name}: {e}', flush=True)
                photos.pop(name, None)
            time.sleep(3)  # be polite — Wikimedia rate-limits hard to Wikimedia
        ordered = save()
        print(f'{len(ordered)}/{len(names)} cards have a photo → {out_json}')
        photos = {n: {**v, 'from': v.get('from')} for n, v in ordered.items()}
    contact_sheet(pack, names, photos)


if __name__ == '__main__':
    main()
