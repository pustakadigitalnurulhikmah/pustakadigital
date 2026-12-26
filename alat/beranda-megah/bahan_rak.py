"""Bahan rak dari dua foto kiriman Teungku (26 Des 2026) yang bingkainya sama persis.
   python3 bahan_rak.py <rak-kosong.jpg> <rak-bertanaman.jpg>"""
import sys, glob, os
from PIL import Image, ImageFilter, ImageChops
G = '../../assets/megah/gambar/rak/'
kosong, hijau = (Image.open(p).convert('RGB') for p in sys.argv[1:3])
q = kosong.width / 2212                 # koordinat dalam lebar 2212 piksel
kotak = lambda b: [round(v * q) for v in b]
for f in glob.glob(G + '*.webp'): os.remove(f)
def simpan(c, tinggi, n):
    s = tinggi / c.height
    c.resize((round(c.width * s), tinggi), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6, 50, 2)).save(f'{G}{n}.webp', quality=80, method=6)
B = [(120, 334), (345, 561), (574, 792), (1032, 1247), (1261, 1472)]       # lima papan foto (papan miring dilewati)
for i, (a, b) in enumerate(B):
    simpan(hijau.crop(kotak((93, a, 577, b))), 440, f'kiri{i}')
    simpan(hijau.crop(kotak((1634, a, 2118, b))), 440, f'kanan{i}')
    simpan(kosong.crop(kotak((848, a, 1364, b))), 440, f'tengah{i}')
    if i: simpan(hijau.crop(kotak((616, a, 809, b))), 400, f'sela{i}')
    simpan(hijau.crop(kotak((1402, a, 1596, b))), 400, f'sela{i + 5}')
# sulur yang melewati bibir papan
simpan(hijau.crop(kotak((93, 556, 577, 576))), 40, 'sulur0'); simpan(hijau.crop(kotak((1634, 556, 2118, 576))), 40, 'sulur1')
# bilik penutup: papan bawah tengah + satu tanaman dari papan yang sama di tempat ketiga
def tanam(dasar, b, tengah, skala=1.18):
    p, k = hijau.crop(kotak(b)), kosong.crop(kotak(b))
    m = ImageChops.difference(p, k).convert('L').filter(ImageFilter.GaussianBlur(2)).point(lambda v: 255 if v > 9 else 0)
    m = m.filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.GaussianBlur(3))
    tepi = Image.new('L', m.size); tepi.paste(255, (8, 8, m.width - 8, m.height - 8)); m = ImageChops.multiply(m, tepi.filter(ImageFilter.GaussianBlur(4)))
    u = (round(p.width * skala), round(p.height * skala)); p, m = p.resize(u, Image.LANCZOS), m.resize(u)
    dasar.paste(p, (round(dasar.width * tengah - u[0] / 2), round((b[3] - 1261) * q - u[1])), m)
for i, b in enumerate([(290, 1296, 450, 1462), (1780, 1318, 1915, 1460), (1424, 1296, 1546, 1466)]):
    d = kosong.crop(kotak((848, 1261, 1364, 1472))); tanam(d, b, .83); simpan(d, 440, f'akhir{i}')
def ulang(b, n, putar=False):           # bahan bingkai, dicerminkan supaya sambungannya tidak terlihat
    c = kosong.crop(kotak(b))
    s = Image.new('RGB', (c.width, c.height * 2) if putar else (c.width * 2, c.height))
    s.paste(c); s.paste(c.transpose(Image.FLIP_TOP_BOTTOM if putar else Image.FLIP_LEFT_RIGHT), (0, c.height) if putar else (c.width, 0))
    s.save(f'{G}{n}.webp', quality=86, method=6)
ulang((850, 329, 1362, 349), 'papan'); ulang((640, 73, 1590, 106), 'balok'); ulang((578, 130, 616, 1490), 'tiang', True); ulang((54, 130, 91, 1300), 'tepi', True)
