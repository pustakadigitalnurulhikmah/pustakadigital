"""Membuat gambar pustaka dan pintu dari gambar kiriman Teungku (26 Des 2026).
   python3 bahan.py <pustaka.jpg> [--pintu]   (pintu.webp lama dipakai sebagai kusen). Rak: bahan_rak.py"""
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops
G = '../../assets/megah/gambar/'
dalam = Image.open(sys.argv[1]).convert('RGB')
W, H = 2560, 1436
# 1. bagian dalam pustaka
r = dalam.resize((W, round(dalam.height * W / dalam.width)), Image.LANCZOS)
y = (r.height - H) // 2; pus = r.crop((0, y, W, y + H))
def simpan(im, n):
    im.save(f'{G}{n}.webp', quality=82, method=6); im.resize((1712, 960), Image.LANCZOS).save(f'{G}hp/{n}.webp', quality=80, method=6)
simpan(pus, 'pustaka')
# 2. pustaka yang sama di balik pintu: diperkecil 1,09 dan digeser 8/430, sesuai rumus babak 4 di utama.js
if '--pintu' in sys.argv:
    k = [(40,1260),(44,1100),(56,930),(66,800),(75,600),(90,500),(96,390),(104,300),(118,250),(146,195),(200,118),(285,52),(400,8),(470,-6),
         (570,-6),(640,8),(752,52),(840,118),(895,195),(922,250),(940,300),(948,390),(953,500),(960,600),(970,800),(982,930),(996,1100),(1002,1260)]
    p = Image.open(G + 'pintu.webp').convert('RGB'); m = Image.new('L', (W, H)); ImageDraw.Draw(m).polygon([(x + 760, v) for x, v in k], fill=255)
    kecil = pus.resize((round(W / 1.09), round(H / 1.09)), Image.LANCZOS); isi = Image.new('RGB', (W, H))
    atas = round(8 / 430 * H / 1.09); kiri = (W - kecil.width) // 2
    isi.paste(kecil.crop((0, 0, kecil.width, atas)).transpose(Image.FLIP_TOP_BOTTOM), (kiri, 0)); isi.paste(kecil, (kiri, atas))
    lembut = m.filter(ImageFilter.GaussianBlur(16)).point(lambda v: min(255, max(0, int((v - 128) * 2 * .5 + 128)))) # bayangan kusen
    isi = Image.composite(isi, Image.new('RGB', (W, H), (14, 9, 5)), lembut)
    simpan(Image.composite(isi, p, m.filter(ImageFilter.GaussianBlur(1.2))), 'pintu')
