"""Fotos oficiais dos jogadores da Loja Verde (lojaverde.sporting.pt → "Compra por jogador").

Cada jogador tem uma foto base e uma foto 'festejo' (em ação/pose) da época atual, com o nome
<slug>-sporting-AAAA-AA[-festejo].jpg. O fundo é removido (rembg) para a Trading Card.
Saída: assets/players-lv/<fotmob_id>-{base,festejo}.webp e data/player-lv.json.
Modo --check: só indica se há fotos novas (sem rembg)."""
import io, json, os, re, sys, time, unicodedata
import requests

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'players-lv')
MAN = os.path.join(ROOT, 'data', 'player-lv.json')
UA = {"User-Agent": "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36"}
PAGES = ["https://lojaverde.sporting.pt/", "https://lojaverde.sporting.pt/collections/shop-by-player-list"]
MODEL = 'birefnet-general+smartfill'
RX = re.compile(r'cdn/shop/files/([a-z0-9-]+?)-sporting-(\d{4}-\d{2})(-festejo)?\.(jpg|jpeg|png|webp)\?v=(\d+)', re.I)


def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def found():
    out = {}
    for u in PAGES:
        try:
            h = requests.get(u, headers=UA, timeout=40).text
        except Exception as e:
            print('aviso', u, e); continue
        if not RX.search(h):
            print('aviso: Loja Verde sem fotos de jogadores na resposta (', len(h), 'bytes) — tenta mais tarde')
        for sl, season, fest, ext, v in RX.findall(h):
            k = out.setdefault(sl, {'season': season})
            if season > k['season']:
                out[sl] = k = {'season': season}
            if season == k['season']:
                k['festejo' if fest else 'base'] = f"https://lojaverde.sporting.pt/cdn/shop/files/{sl}-sporting-{season}{fest}.{ext}?v={v}&width=1100"
    return out


def squad_map():
    sq = json.load(open(os.path.join(ROOT, 'data', 'squad.json'), encoding='utf-8'))
    m = {}
    for p in sq.get('squad') or []:
        if not p.get('fotmob_id'):
            continue
        s = slug(p['name']); parts = s.split('-')
        for k in {s, parts[0] + '-' + parts[-1]}:
            m[k] = str(p['fotmob_id'])
    return m


def main():
    check = '--check' in sys.argv
    try:
        man = json.load(open(MAN, encoding='utf-8'))
    except Exception:
        man = {"players": {}}
    P = man.setdefault('players', {})
    smap = squad_map()
    todo = []
    for sl, d in found().items():
        fid = smap.get(sl) or next((v for k, v in smap.items() if k.endswith('-' + sl.split('-')[-1]) and (k.split('-')[0] == sl.split('-')[0] or '-' not in sl)), None)
        if not fid:
            print('sem correspondência no plantel:', sl); continue
        for kind in ('base', 'festejo'):
            url = d.get(kind)
            if url and (P.get(fid, {}).get(kind) != url or P.get(fid, {}).get('model') != MODEL or not os.path.exists(os.path.join(OUT, f'{fid}-{kind}.webp'))):
                todo.append((fid, kind, url, d['season']))
    # Jogadores do plantel ainda sem foto: tenta os nomes de ficheiro habituais diretamente no CDN
    sq = json.load(open(os.path.join(ROOT, 'data', 'squad.json'), encoding='utf-8'))
    season = max([r.get('season', '') for r in P.values()] + ['2026-27'])
    for p in sq.get('squad') or []:
        fid = str(p.get('fotmob_id') or '')
        if not fid or (P.get(fid, {}).get('festejo') and P.get(fid, {}).get('model') == MODEL):
            continue
        sl = slug(p['name']); cands = [sl, sl.split('-')[-1]]
        for c in dict.fromkeys(cands):
            got = {}
            for kind, suf in (('base', ''), ('festejo', '-festejo')):
                u = f"https://lojaverde.sporting.pt/cdn/shop/files/{c}-sporting-{season}{suf}.jpg?width=1100"
                try:
                    r = requests.head(u, headers=UA, timeout=20, allow_redirects=True)
                    if r.ok and 'image' in r.headers.get('content-type', ''):
                        got[kind] = u
                except Exception:
                    pass
            if got:
                for kind, u in got.items():
                    if P.get(fid, {}).get(kind) != u or P.get(fid, {}).get('model') != MODEL:
                        todo.append((fid, kind, u, season))
                break
    # Se as páginas não responderem, reprocessa a partir dos URLs já conhecidos (o CDN das imagens continua acessível)
    if not todo:
        for fid, rec in P.items():
            if rec.get('model') != MODEL:
                for kind in ('base', 'festejo'):
                    if rec.get(kind):
                        todo.append((fid, kind, rec[kind], rec.get('season', '')))
    print('Loja Verde: fotos por processar:', len(todo))
    if check:
        with open(os.environ.get('GITHUB_OUTPUT', os.devnull), 'a') as fh:
            fh.write(f"lv={'true' if todo else 'false'}\n")
        return
    if not todo:
        return
    from PIL import Image
    from rembg import remove, new_session
    import numpy as np
    from scipy import ndimage
    sess = new_session('birefnet-general')
    os.makedirs(OUT, exist_ok=True)
    for fid, kind, url, season in todo:
        try:
            r = requests.get(url, headers=UA, timeout=60); r.raise_for_status()
            im = Image.open(io.BytesIO(r.content)).convert('RGB')
            cut = remove(im, session=sess)
            # Buracos dentro da silhueta: só se preenchem os que NÃO têm a cor do fundo do estúdio
            # (ex.: riscas verdes da camisola). Espaços entre braços e cabeça ficam transparentes.
            orig = np.array(im).astype(np.int16)
            a = np.array(cut.getchannel('A'))
            border = np.concatenate([orig[:6].reshape(-1, 3), orig[-6:].reshape(-1, 3), orig[:, :6].reshape(-1, 3), orig[:, -6:].reshape(-1, 3)])
            bgc = np.median(border, axis=0)
            holes = ndimage.binary_fill_holes(a > 128) & (a < 128)
            lab, n = ndimage.label(holes)
            rgb = np.array(cut.convert('RGB')).astype(np.uint8)
            for k in range(1, n + 1):
                m = lab == k
                col = orig[m].mean(axis=0)
                if np.abs(col - bgc).max() > 38:  # não é fundo → é parte do jogador
                    a[m] = 255
                    rgb[m] = orig[m].astype(np.uint8)
            cut = Image.fromarray(rgb).convert('RGBA')
            cut.putalpha(Image.fromarray(a.astype('uint8')))
            bb = cut.getbbox()
            if bb:
                cut = cut.crop(bb)
            if cut.height > 1200:
                cut = cut.resize((round(cut.width * 1200 / cut.height), 1200), Image.LANCZOS)
            cut.save(os.path.join(OUT, f'{fid}-{kind}.webp'), 'WEBP', quality=88, method=6)
            P.setdefault(fid, {})[kind] = url
            P[fid]['season'] = season
            P[fid]['model'] = MODEL
            P[fid]['v'] = str(int(time.time()))[-7:]
            print(fid, kind, 'ok')
        except Exception as e:
            print('erro', fid, kind, e)
    man['updated'] = time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())
    man['source'] = 'Loja Verde (lojaverde.sporting.pt) — fotos oficiais por jogador, fundo removido'
    json.dump(man, open(MAN, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
