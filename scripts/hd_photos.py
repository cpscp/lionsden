"""Fotos oficiais recortadas (FotMob, 192px) ampliadas para HD com Real-ESRGAN.

Só reprocessa jogadores cuja foto de origem mudou. Saída: assets/players-hd/{fotmob_id}.webp
(768x768 com transparência) e data/player-photos.json com a versão de cada foto.
Modo --check: só indica se há trabalho a fazer (sem precisar de torch)."""
import hashlib, io, json, os, sys, time
import requests

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'players-hd')
MAN = os.path.join(ROOT, 'data', 'player-photos.json')
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130 Safari/537.36"}
COACH_IDS = [361759]
SIZE = 768


def ids():
    sq = json.load(open(os.path.join(ROOT, 'data', 'squad.json'), encoding='utf-8'))
    out = [int(p['fotmob_id']) for p in sq.get('squad') or [] if p.get('fotmob_id')]
    return out + [c for c in COACH_IDS if c not in out]


def load_man():
    try:
        return json.load(open(MAN, encoding='utf-8'))
    except Exception:
        return {"players": {}}


def src(fid):
    r = requests.get(f"https://images.fotmob.com/image_resources/playerimages/{fid}.png", headers=UA, timeout=30)
    if r.status_code != 200 or len(r.content) < 2000:
        return None
    return r.content


def main():
    check = '--check' in sys.argv
    man = load_man(); P = man.setdefault('players', {})
    todo = []
    for fid in ids():
        b = src(fid)
        if not b:
            continue
        h = hashlib.sha1(b).hexdigest()[:10]
        if P.get(str(fid), {}).get('src') == h and os.path.exists(os.path.join(OUT, f'{fid}.webp')):
            continue
        todo.append((fid, b, h))
    # retratos do Transfermarkt (Trading Card): assets/portraits/<id>.jpg → assets/portraits-hd/<id>.webp
    PR = man.setdefault('portraits', {})
    ptodo = []
    pdir = os.path.join(ROOT, 'assets', 'portraits')
    for f in sorted(os.listdir(pdir)) if os.path.isdir(pdir) else []:
        if not f.endswith('.jpg'):
            continue
        b = open(os.path.join(pdir, f), 'rb').read()
        h = hashlib.sha1(b).hexdigest()[:10]
        fid = f[:-4]
        if PR.get(fid, {}).get('src') == h and os.path.exists(os.path.join(ROOT, 'assets', 'portraits-hd', f'{fid}.webp')):
            continue
        ptodo.append((fid, b, h))
    print(f"Fotos HD: {len(todo)} por processar · retratos: {len(ptodo)}")
    if check:
        with open(os.environ.get('GITHUB_OUTPUT', os.devnull), 'a') as fh:
            fh.write(f"todo={'true' if (todo or ptodo) else 'false'}\n")
        return
    if not todo and not ptodo:
        return
    import numpy as np, torch
    from PIL import Image, ImageFilter
    from spandrel import ModelLoader
    model = ModelLoader().load_from_file(os.path.join(ROOT, '.models', 'RealESRGAN_x4plus.pth')).eval()
    os.makedirs(OUT, exist_ok=True)
    for fid, b, h in todo:
        t = time.time()
        im = Image.open(io.BytesIO(b)).convert('RGBA')
        a = np.asarray(im).astype(np.float32) / 255
        with torch.no_grad():
            o = model(torch.from_numpy(a[..., :3]).permute(2, 0, 1)[None]).clamp(0, 1)[0].permute(1, 2, 0).numpy()
        W = o.shape[1]
        bic = np.asarray(im.convert('RGB').resize((W, W), Image.BICUBIC)).astype(np.float32) / 255
        rgb = 0.55 * o + 0.45 * bic  # mantém textura natural da pele (sem efeito "plástico")
        alpha = Image.fromarray((a[..., 3] * 255).astype('uint8')).resize((W, W), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2))
        out = Image.fromarray((rgb * 255).round().astype('uint8')).convert('RGBA'); out.putalpha(alpha)
        if W != SIZE:
            out = out.resize((SIZE, SIZE), Image.LANCZOS)
        out.save(os.path.join(OUT, f'{fid}.webp'), 'WEBP', quality=88, method=6)
        P[str(fid)] = {"src": h, "v": hashlib.sha1(open(os.path.join(OUT, f'{fid}.webp'), 'rb').read()).hexdigest()[:8]}
        print(fid, 'ok', round(time.time() - t, 1), 's')
    os.makedirs(os.path.join(ROOT, 'assets', 'portraits-hd'), exist_ok=True)
    for fid, b, h in ptodo:
        im = Image.open(io.BytesIO(b)).convert('RGB')
        a = np.asarray(im).astype(np.float32) / 255
        with torch.no_grad():
            o = model(torch.from_numpy(a).permute(2, 0, 1)[None]).clamp(0, 1)[0].permute(1, 2, 0).numpy()
        bic = np.asarray(im.resize((o.shape[1], o.shape[0]), Image.BICUBIC)).astype(np.float32) / 255
        rgb = 0.6 * o + 0.4 * bic
        Image.fromarray((rgb * 255).round().astype('uint8')).save(os.path.join(ROOT, 'assets', 'portraits-hd', f'{fid}.webp'), 'WEBP', quality=88, method=6)
        PR[fid] = {"src": h}
        print('retrato', fid, 'ok')
    man['updated'] = time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())
    man['source'] = 'FotMob (foto oficial recortada) ampliada 4x com Real-ESRGAN'
    json.dump(man, open(MAN, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
