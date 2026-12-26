"""Membuat gambar pustaka, pintu, dan bahan rak dari dua gambar kiriman Teungku (26 Des 2026).
   python3 bahan.py <rak.jpg> <pustaka.jpg>   (pintu.webp lama dipakai sebagai kusen)"""
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops
G = '../../assets/megah/gambar/'
rak, dalam = (Image.open(p).convert('RGB') for p in sys.argv[1:3])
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
# 3. rak: koordinat dalam lebar 2212 piksel
q = rak.width / 2212
def ambil(b, tinggi, n, mutu=80):
    c = rak.crop([round(v * q) for v in b]); s = tinggi / c.height
    c = c.resize((round(c.width * s), tinggi), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6, 55, 2))
    c.save(f'{G}rak/{n}.webp', quality=mutu, method=6); return c
B = [(120, 334), (345, 561), (574, 792), (804, 1019), (1032, 1247), (1261, 1472)]
for i, (a, b) in enumerate(B):
    ambil((616, a, 809, b), 400, f'sela{i}'); ambil((1402, a, 1596, b), 400, f'sela{i + 6}')
for j, i in enumerate((0, 1, 2, 4, 5)): ambil((848, B[i][0], 1364, B[i][1]), 440, f'bilik{j}')
for i, b in enumerate([(853,429,979,556),(854,652,977,783),(1242,652,1357,783),(853,203,1010,327),(1166,430,1357,556),(1634,430,1761,556),(1899,203,2098,327),(1634,652,1761,783),(447,653,577,783)]):
    ambil(b, 260, f'kitab{i}')
back = Image.new('RGB', (1090, 460))      # lampu tetap tipis, papan kayu di bawahnya ditarik sampai lantai
for (a, b), (c, d) in (((804, 822), (0, 40)), ((822, 893), (40, 460))): back.paste(rak.crop([round(v * q) for v in (848, a, 1364, b)]).resize((1090, d - c), Image.LANCZOS), (0, c))
back.save(G + 'rak/dinding.webp', quality=80, method=6)
def ulang(b, n, putar=False):           # bahan bingkai, dicerminkan supaya sambungannya tidak terlihat
    c = rak.crop([round(v * q) for v in b])
    s = Image.new('RGB', (c.width, c.height * 2) if putar else (c.width * 2, c.height))
    s.paste(c); s.paste(c.transpose(Image.FLIP_TOP_BOTTOM if putar else Image.FLIP_LEFT_RIGHT), (0, c.height) if putar else (c.width, 0))
    s.save(f'{G}rak/{n}.webp', quality=86, method=6)
ulang((850, 329, 1362, 349), 'papan'); ulang((640, 73, 1590, 106), 'balok'); ulang((578, 130, 616, 1490), 'tiang', True); ulang((54, 130, 91, 400), 'tepi', True)
